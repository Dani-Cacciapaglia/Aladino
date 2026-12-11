import { z } from 'zod'

/**
 * Client minimo per l'API di Groq (compatibile con OpenAI), senza SDK:
 * una dipendenza in meno e nessun conflitto di versioni.
 *
 * Usa le Structured Outputs in modalità `strict`, supportate dai modelli
 * openai/gpt-oss-20b e openai/gpt-oss-120b: la risposta rispetta lo schema
 * JSON. La validiamo comunque con zod, perché un 200 non garantisce il senso.
 */

export class LlmError extends Error {
  constructor(
    message: string,
    readonly kind: 'timeout' | 'rate_limit' | 'http' | 'schema' | 'network',
    readonly status?: number,
  ) {
    super(message)
    this.name = 'LlmError'
  }
}

export type JsonSchema = Record<string, unknown>

export type ChatJsonRequest<T> = {
  apiKey: string
  baseUrl: string
  model: string
  system: string
  user: string
  schemaName: string
  jsonSchema: JsonSchema
  parse: z.ZodType<T>
  timeoutMs: number
  maxTokens: number
  temperature?: number
  fetchImpl?: typeof fetch
}

const ChatResponse = z.object({
  choices: z
    .array(z.object({ message: z.object({ content: z.string().nullable() }) }))
    .min(1),
  usage: z
    .object({ prompt_tokens: z.number(), completion_tokens: z.number(), total_tokens: z.number() })
    .partial()
    .optional(),
})

export type ChatJsonResult<T> = { data: T; usage: { total_tokens?: number } | undefined; ms: number }

export async function chatJson<T>(req: ChatJsonRequest<T>): Promise<ChatJsonResult<T>> {
  const started = Date.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), req.timeoutMs)
  const doFetch = req.fetchImpl ?? fetch

  const body: Record<string, unknown> = {
    model: req.model,
    temperature: req.temperature ?? 0.4,
    max_completion_tokens: req.maxTokens,
    messages: [
      { role: 'system', content: req.system },
      { role: 'user', content: req.user },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: req.schemaName, strict: true, schema: req.jsonSchema },
    },
  }
  // I modelli gpt-oss ragionano prima di rispondere: per compiti brevi basta poco.
  if (req.model.startsWith('openai/gpt-oss')) body.reasoning_effort = 'low'

  let response: Response
  try {
    response = await doFetch(`${req.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${req.apiKey}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    clearTimeout(timer)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new LlmError(`Timeout dopo ${req.timeoutMs} ms`, 'timeout')
    }
    throw new LlmError(`Rete: ${error instanceof Error ? error.message : String(error)}`, 'network')
  }
  clearTimeout(timer)

  if (response.status === 429) throw new LlmError('Limite di richieste raggiunto', 'rate_limit', 429)
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new LlmError(`HTTP ${response.status}: ${text.slice(0, 300)}`, 'http', response.status)
  }

  const parsed = ChatResponse.safeParse(await response.json())
  if (!parsed.success) throw new LlmError('Risposta di forma inattesa', 'schema')
  const content = parsed.data.choices[0]!.message.content ?? ''

  let json: unknown
  try {
    json = JSON.parse(content)
  } catch {
    throw new LlmError('Il modello non ha restituito JSON', 'schema')
  }
  const data = req.parse.safeParse(json)
  if (!data.success) throw new LlmError(`JSON fuori schema: ${z.prettifyError(data.error)}`, 'schema')

  return { data: data.data, usage: parsed.data.usage, ms: Date.now() - started }
}

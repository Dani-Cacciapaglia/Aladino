import { z } from 'zod'

// Nota: questo modulo legge segreti. Va importato solo da route handler e
// codice server (cartella lib/server), mai da componenti 'use client'.

/**
 * Variabili d'ambiente, lette quando servono (non all'import).
 * Tutte facoltative: senza chiavi il sito funziona in "modalità demo"
 * (catalogo JSON, estrazione a regole, spiegazioni scritte a mano).
 */
const EnvSchema = z.object({
  GROQ_API_KEY: z.string().min(10).optional(),
  GROQ_BASE_URL: z.url().default('https://api.groq.com/openai/v1'),
  GROQ_MODEL_PITCH: z.string().default('openai/gpt-oss-120b'),
  GROQ_MODEL_EXTRACT: z.string().default('openai/gpt-oss-20b'),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(9000),
  SUPABASE_URL: z.url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
})

export type Env = z.infer<typeof EnvSchema>

let cached: Env | undefined

export function getEnv(): Env {
  if (cached) return cached
  const parsed = EnvSchema.safeParse({
    GROQ_API_KEY: process.env.GROQ_API_KEY || undefined,
    GROQ_BASE_URL: process.env.GROQ_BASE_URL || undefined,
    GROQ_MODEL_PITCH: process.env.GROQ_MODEL_PITCH || undefined,
    GROQ_MODEL_EXTRACT: process.env.GROQ_MODEL_EXTRACT || undefined,
    LLM_TIMEOUT_MS: process.env.LLM_TIMEOUT_MS || undefined,
    SUPABASE_URL: process.env.SUPABASE_URL || undefined,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
  })
  if (!parsed.success) {
    // Una variabile presente ma malformata è un errore vero: meglio fermarsi subito.
    throw new Error(`Variabili d'ambiente non valide: ${z.prettifyError(parsed.error)}`)
  }
  cached = parsed.data
  return cached
}

export function hasLlm(env = getEnv()): env is Env & { GROQ_API_KEY: string } {
  return Boolean(env.GROQ_API_KEY)
}

export function hasDatabase(env = getEnv()): env is Env & { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string } {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)
}

/** Solo per i test. */
export function resetEnvCache(): void {
  cached = undefined
}

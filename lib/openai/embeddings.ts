import { env } from '@/lib/env'
import { VECTOR_DIM, OPENAI_EMBEDDING_MODEL, OLLAMA_EMBEDDING_MODEL } from '@/lib/constants'
import type { EmbeddingVector } from '@/types'
import { mockEmbed } from './mock'

const OPENAI_EMBEDDING_URL = 'https://api.openai.com/v1/embeddings'

interface OpenAIEmbeddingPayload {
  data: Array<{ embedding: number[] }>
}

interface OllamaEmbeddingPayload {
  embeddings: number[][]
}

function validateEmbeddingDimension(embedding: number[]): embedding is EmbeddingVector {
  return embedding.length === VECTOR_DIM
}

export async function embedBatch(texts: string[]): Promise<EmbeddingVector[]> {
  if (texts.length === 0) {
    return []
  }

  const chunks: Array<string[]> = []
  for (let i = 0; i < texts.length; i += 20) {
    chunks.push(texts.slice(i, i + 20))
  }

  const embeddings: EmbeddingVector[] = []

  for (const chunk of chunks) {
    // if credentials are missing, return a deterministic mock embedding for local prototype
    const useOllama = env.EMBEDDING_PROVIDER === 'ollama'
    const missingOpenAI = !env.OPENAI_API_KEY && !useOllama
    const missingOllama = useOllama && !env.OLLAMA_BASE_URL
    if (missingOpenAI || missingOllama) {
      const response = mockEmbed(chunk)
      response.forEach((embedding, index) => {
        if (!validateEmbeddingDimension(embedding)) {
          throw new Error(`Embedding dimension mismatch for item ${index}; expected ${VECTOR_DIM}`)
        }
        embeddings.push(embedding)
      })
      continue
    }

    const response = await (useOllama ? embedWithOllama(chunk) : embedWithOpenAI(chunk))
    response.forEach((embedding, index) => {
      if (!validateEmbeddingDimension(embedding)) {
        throw new Error(`Embedding dimension mismatch for item ${index}; expected ${VECTOR_DIM}`)
      }
      embeddings.push(embedding)
    })
  }

  return embeddings
}

export async function embedText(text: string): Promise<EmbeddingVector> {
  const [embedding] = await embedBatch([text])
  return embedding
}

async function embedWithOpenAI(texts: string[]): Promise<EmbeddingVector[]> {
  const response = await fetch(OPENAI_EMBEDDING_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_EMBEDDING_MODEL,
      input: texts,
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`OpenAI embedding request failed: ${response.status} ${body}`)
  }

  const payload = (await response.json()) as OpenAIEmbeddingPayload

  return payload.data.map((item) => item.embedding)
}

async function embedWithOllama(texts: string[]): Promise<EmbeddingVector[]> {
  const ollamaBaseUrl = env.OLLAMA_BASE_URL
  if (!ollamaBaseUrl) {
    throw new Error('OLLAMA_BASE_URL is required when EMBEDDING_PROVIDER=ollama')
  }

  const url = `${ollamaBaseUrl.replace(/\/$/, '')}/embed`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OLLAMA_EMBEDDING_MODEL,
      input: texts,
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Ollama embedding request failed: ${response.status} ${body}`)
  }

  const payload = (await response.json()) as OllamaEmbeddingPayload
  return payload.embeddings
}

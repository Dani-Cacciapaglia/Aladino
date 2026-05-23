import { env } from '@/lib/env'

export const VECTOR_DIM = env.EMBEDDING_PROVIDER === 'ollama' ? 768 : 1536
export const MMR_LAMBDA = 0.6
export const MMR_K = 5
export const SIMILARITY_THRESHOLD = 0.3
export const MAX_CANDIDATES = 30
export const PITCH_MAX_TOKENS = 300
export const ARCHETYPES = ['explorer', 'creator', 'strategist', 'caretaker', 'dreamer'] as const
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export const AVOID_OPTIONS = ['tech', 'alcohol', 'clothing', 'bulky', 'kitsch', 'experiences', 'sweets'] as const
export const OPENAI_EMBEDDING_MODEL = 'text-embedding-3-small'
export const OPENAI_PITCH_MODEL = 'gpt-4o-mini'
export const OLLAMA_EMBEDDING_MODEL = 'nomic-embed-text'
export const GROQ_PITCH_MODEL = 'llama3-70b-8192'

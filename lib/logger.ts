import { env } from '@/lib/env'

const formatMessage = (message: string, meta?: Record<string, unknown>) => {
  const entry = {
    timestamp: new Date().toISOString(),
    service: 'il-re-dei-regali',
    message,
    ...(meta ? { meta } : {}),
  }

  if (process.env.NODE_ENV === 'production') {
    return JSON.stringify(entry)
  }

  return `${entry.timestamp} [il-re-dei-regali] ${message}${meta ? ` ${JSON.stringify(meta)}` : ''}`
}

const safeMeta = (meta?: Record<string, unknown>) => {
  if (!meta) {
    return undefined
  }

  const filtered: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(meta)) {
    if (key.toLowerCase().includes('key') || key.toLowerCase().includes('token') || key.toLowerCase().includes('secret')) {
      continue
    }
    filtered[key] = value
  }
  return filtered
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => {
    console.info(formatMessage(message, safeMeta(meta)))
  },
  warn: (message: string, meta?: Record<string, unknown>) => {
    console.warn(formatMessage(message, safeMeta(meta)))
  },
  error: (message: string, error?: unknown, meta?: Record<string, unknown>) => {
    const mergedMeta = { ...safeMeta(meta), ...(error instanceof Error ? { stack: error.stack } : {}) }
    console.error(formatMessage(message, mergedMeta))
  },
  isProduction: process.env.NODE_ENV === 'production' || env.AI_PROVIDER === 'groq',
}

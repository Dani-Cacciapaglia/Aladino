/**
 * Log strutturati su una riga (JSON in produzione). Non registrare mai il
 * testo libero dell'utente né chiavi: qui passano solo conteggi e codici.
 */
type Meta = Record<string, unknown>

const SECRET = /key|token|secret|password|free_text/i

function clean(meta?: Meta): Meta | undefined {
  if (!meta) return undefined
  return Object.fromEntries(Object.entries(meta).filter(([k]) => !SECRET.test(k)))
}

function write(level: 'info' | 'warn' | 'error', event: string, meta?: Meta) {
  const entry = { level, event, at: new Date().toISOString(), ...clean(meta) }
  const line = process.env.NODE_ENV === 'production' ? JSON.stringify(entry) : `[${level}] ${event} ${meta ? JSON.stringify(clean(meta)) : ''}`
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.info(line)
}

export const log = {
  info: (event: string, meta?: Meta) => write('info', event, meta),
  warn: (event: string, meta?: Meta) => write('warn', event, meta),
  error: (event: string, error: unknown, meta?: Meta) =>
    write('error', event, { ...meta, error: error instanceof Error ? error.message : String(error) }),
}

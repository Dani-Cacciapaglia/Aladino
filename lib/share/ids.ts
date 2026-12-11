import { RESULT_COUNT } from '@/lib/matching/pipeline'

const ID = /^[a-z0-9-]{3,80}$/

/**
 * Gli id dei regali da mettere nell'immagine di condivisione, dal parametro
 * `regali=a,b,c`. Solo id validi, niente doppioni, al massimo 5: l'immagine
 * non contiene MAI il nome della persona né il testo libero.
 */
export function parseShareIds(raw: string | null): string[] {
  if (!raw) return []
  return [...new Set(raw.split(',').map((s) => s.trim()))].filter((s) => ID.test(s)).slice(0, RESULT_COUNT)
}

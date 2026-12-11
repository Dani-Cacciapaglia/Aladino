/**
 * Limite di richieste per IP, in memoria (per istanza). Protegge le quote
 * gratuite dell'LLM da abusi banali; non è una difesa contro attacchi seri.
 */
const WINDOW_MS = 60_000
const hits = new Map<string, number[]>()

export function allow(ip: string, maxPerMinute = 12, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= maxPerMinute) {
    hits.set(ip, recent)
    return false
  }
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.delete(hits.keys().next().value!)
  return true
}

export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'sconosciuto'
}

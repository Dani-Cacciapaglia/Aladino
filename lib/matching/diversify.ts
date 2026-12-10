import type { Gift } from '@/lib/domain/schemas'
import { ARCHETYPE_IDS, CATEGORY_IDS, INTEREST_IDS } from '@/lib/domain/vocabulary'

/**
 * Vettore descrittivo di un regalo, costruito SOLO dai metadati del catalogo:
 * categoria (peso alto), interessi, archetipi, rischio. Serve a misurare quanto
 * due regali si somigliano, senza modelli di embedding né chiamate esterne.
 * Quando il catalogo crescerà si potrà concatenare un embedding testuale
 * calcolato offline (vedi supabase/migrations: colonna `embedding`).
 */
export function featureVector(gift: Gift): number[] {
  const category = CATEGORY_IDS.map((c) => (c === gift.category ? 1.6 : 0))
  const interests = INTEREST_IDS.map((i) => (gift.interests.includes(i) ? 1 : 0))
  const archetypes = ARCHETYPE_IDS.map((a) => gift.archetypes[a] * 0.6)
  return [...category, ...interests, ...archetypes, gift.risk / 5]
}

export function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    dot += x * y
    na += x * x
    nb += y * y
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb)
}

export type Scored = { gift: Gift; relevance: number }

/** Sotto questa frazione del migliore un regalo non viene mai mostrato. */
export const HARD_FLOOR = 0.4

/**
 * Maximal Marginal Relevance con due vincoli in più:
 * - al massimo `maxPerCategory` regali della stessa categoria;
 * - nessun regalo sotto `floor` × la pertinenza del migliore (niente riempitivi).
 *
 * Se i vincoli lasciano meno di k regali (catalogo piccolo o filtri stretti) si
 * allentano in quest'ordine: prima la categoria (meglio due oggetti pertinenti
 * che un'idea a caso), poi la soglia di pertinenza, ma mai sotto HARD_FLOOR:
 * meglio 3 idee buone che 5 con due riempitivi. La pagina lo dice all'utente.
 *
 * lambda alto = più pertinenza; lambda basso = più varietà.
 */
export function diversify(
  candidates: readonly Scored[],
  k = 5,
  lambda = 0.65,
  maxPerCategory = 1,
  floor = 0.6,
): Scored[] {
  const pool = [...candidates].sort((a, b) => b.relevance - a.relevance || a.gift.id.localeCompare(b.gift.id))
  if (pool.length === 0) return []
  const top = pool[0]!.relevance
  const vectors = new Map(pool.map((c) => [c.gift.id, featureVector(c.gift)]))
  const selected: Scored[] = []

  const pickNext = (cap: number, minRelevance: number): Scored | undefined => {
    let best: Scored | undefined
    let bestScore = -Infinity
    for (const candidate of pool) {
      if (selected.includes(candidate) || candidate.relevance < minRelevance) continue
      const sameCategory = selected.filter((s) => s.gift.category === candidate.gift.category).length
      if (sameCategory >= cap) continue
      const v = vectors.get(candidate.gift.id)!
      const redundancy = selected.reduce((max, s) => Math.max(max, cosine(v, vectors.get(s.gift.id)!)), 0)
      const score = lambda * candidate.relevance - (1 - lambda) * redundancy
      if (score > bestScore) {
        bestScore = score
        best = candidate
      }
    }
    return best
  }

  const stages: Array<[cap: number, minRelevance: number]> = [
    [maxPerCategory, top * floor],
    [maxPerCategory + 1, top * floor],
    [maxPerCategory + 1, top * HARD_FLOOR],
    [k, top * HARD_FLOOR],
  ]
  for (const [cap, minRelevance] of stages) {
    while (selected.length < Math.min(k, pool.length)) {
      const next = pickNext(cap, minRelevance)
      if (!next) break
      selected.push(next)
    }
  }
  return selected
}

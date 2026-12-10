import type { Gift, Profile, ScoreBreakdown } from '@/lib/domain/schemas'
import { cosine, diversify, featureVector, type Scored } from './diversify'
import { hardFilter, type RejectReason } from './filter'
import { scoreGift } from './score'

export const MAX_CANDIDATES = 30
export const RESULT_COUNT = 5

export type Recommendation = {
  gift: Gift
  score: ScoreBreakdown
  is_wildcard: boolean
}

export type RecommendOutput = {
  picks: Recommendation[]
  considered: number
  rejected: Record<RejectReason, number>
}

/**
 * Il cuore del Re: filtri rigidi → punteggio → primi 30 → diversificazione
 * → eventuale "jolly". Deterministico: stesse risposte, stessi regali.
 *
 * `excludeIds` = regali già mostrati e scartati dall'utente ("↻ sostituisci").
 */
export function recommend(profile: Profile, catalog: readonly Gift[], excludeIds: readonly string[] = []): RecommendOutput {
  const { kept, rejected } = hardFilter(catalog, profile.answers)
  const available = kept.filter((g) => !excludeIds.includes(g.id))

  const scored = available
    .map((gift) => ({ gift, score: scoreGift(gift, profile) }))
    .sort((a, b) => b.score.total - a.score.total || a.gift.id.localeCompare(b.gift.id))
    .slice(0, MAX_CANDIDATES)

  const byId = new Map(scored.map((s) => [s.gift.id, s.score]))
  const pool: Scored[] = scored.map((s) => ({ gift: s.gift, relevance: s.score.total }))
  const chosen = diversify(pool, RESULT_COUNT)

  const picks: Recommendation[] = chosen.map((c) => ({ gift: c.gift, score: byId.get(c.gift.id)!, is_wildcard: false }))
  addWildcard(picks, scored, profile)

  return { picks, considered: available.length, rejected }
}

/**
 * Con rischio 4–5 almeno un regalo deve essere audace (rischio ≥ 4). Se manca,
 * sostituisce l'ultimo con il candidato audace più pertinente (≥ 85% del
 * punteggio dell'ultimo scelto) di una categoria non ancora presente.
 */
function addWildcard(
  picks: Recommendation[],
  scored: Array<{ gift: Gift; score: ScoreBreakdown }>,
  profile: Profile,
): void {
  if (profile.answers.risk < 4 || picks.length === 0) return
  if (picks.some((p) => p.gift.risk >= 4)) {
    const bold = picks.find((p) => p.gift.risk >= 4)!
    bold.is_wildcard = true
    return
  }
  const last = picks[picks.length - 1]!
  const keptVectors = picks.slice(0, -1).map((p) => featureVector(p.gift))
  const candidates = scored.filter(
    (s) =>
      s.gift.risk >= 4 &&
      !picks.some((p) => p.gift.id === s.gift.id) &&
      s.score.total >= last.score.total * 0.85 &&
      !picks.slice(0, -1).some((p) => p.gift.category === s.gift.category),
  )
  // Il jolly è audace e diverso, ma deve restare pertinente: si premia la
  // pertinenza, con un bonus per la distanza dagli altri regali.
  let best: (typeof candidates)[number] | undefined
  let bestValue = -Infinity
  for (const c of candidates) {
    const v = featureVector(c.gift)
    const distance = 1 - keptVectors.reduce((m, k) => Math.max(m, cosine(v, k)), 0)
    const value = c.score.total * (0.75 + 0.25 * distance)
    if (value > bestValue) {
      bestValue = value
      best = c
    }
  }
  if (best) picks[picks.length - 1] = { gift: best.gift, score: best.score, is_wildcard: true }
}

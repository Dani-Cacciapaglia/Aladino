import { createHash, randomUUID } from 'node:crypto'
import type { Answers, MatchResponse, Pick } from '@/lib/domain/schemas'
import { getCatalog } from '@/lib/catalog/load'
import { buildProfile } from '@/lib/llm/extract'
import { writePitches } from '@/lib/llm/pitch'
import { recommend } from '@/lib/matching/pipeline'
import { loadActiveGifts, saveSession, db } from './db'
import { getEnv, hasLlm } from './env'
import { log } from './log'

/** Cache in memoria (per istanza): stesse risposte → stessi risultati per 24 ore. */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const CACHE_MAX = 500
const cache = new Map<string, { at: number; value: MatchResponse }>()

function cacheKey(answers: Answers, excludeIds: readonly string[]): string {
  return createHash('sha256')
    .update(JSON.stringify({ answers, excludeIds: [...excludeIds].sort() }))
    .digest('hex')
}

export async function match(answers: Answers, excludeIds: readonly string[] = []): Promise<MatchResponse> {
  const started = Date.now()
  const key = cacheKey(answers, excludeIds)
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    log.info('match.cache_hit')
    return hit.value
  }

  const env = getEnv()
  const llmBase = hasLlm(env)
    ? { apiKey: env.GROQ_API_KEY, baseUrl: env.GROQ_BASE_URL, timeoutMs: env.LLM_TIMEOUT_MS }
    : undefined

  const [{ gifts, source }, { profile, error: extractError }] = await Promise.all([
    getCatalog(db() ? loadActiveGifts : undefined),
    buildProfile(answers, llmBase && { ...llmBase, model: env.GROQ_MODEL_EXTRACT }),
  ])
  if (extractError) log.warn('match.extract_fallback', { error: extractError })

  const { picks, considered, rejected } = recommend(profile, gifts, excludeIds)
  const chosen = picks.map((p) => p.gift)

  // Spiegazioni: modello grande; se è al limite di richieste, quello piccolo; poi quelle scritte a mano.
  let outcome = await writePitches(chosen, profile, llmBase && { ...llmBase, model: env.GROQ_MODEL_PITCH })
  if (outcome.errorKind === 'rate_limit' && llmBase) {
    log.warn('match.pitch_rate_limited', { model: env.GROQ_MODEL_PITCH })
    outcome = await writePitches(chosen, profile, { ...llmBase, model: env.GROQ_MODEL_EXTRACT })
  }
  if (outcome.error) log.warn('match.pitch_fallback', { error: outcome.error })

  const result: Pick[] = picks.map((p) => {
    const pitch = outcome.pitches.get(p.gift.id)!
    return { gift: p.gift, score: p.score, pitch: pitch.text, pitch_source: pitch.source, is_wildcard: p.is_wildcard }
  })

  const latencyMs = Date.now() - started
  let sessionId: string = randomUUID()
  try {
    sessionId =
      (await saveSession({
        profile,
        pickIds: result.map((r) => r.gift.id),
        pitchSources: result.map((r) => r.pitch_source),
        catalogSource: source,
        latencyMs,
      })) ?? sessionId
  } catch (error) {
    log.error('match.save_failed', error)
  }

  const notice =
    result.length === 0
      ? 'Con questi vincoli il Re non trova nulla: prova ad allargare il budget o a togliere qualche esclusione.'
      : result.length < 5
        ? 'Il catalogo per questi vincoli è ancora piccolo: ecco quello che il Re ha trovato.'
        : null

  const value: MatchResponse = {
    session_id: sessionId,
    picks: result,
    profile: { interests: profile.interests, anchors: profile.anchors, extraction: profile.extraction },
    notice,
  }

  log.info('match.done', {
    latencyMs,
    considered,
    rejected,
    extraction: profile.extraction,
    llmPitches: result.filter((r) => r.pitch_source === 'llm').length,
    catalog: source,
  })

  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!)
  cache.set(key, { at: Date.now(), value })
  return value
}


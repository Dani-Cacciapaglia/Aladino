import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Feedback, Profile } from '@/lib/domain/schemas'
import { getEnv, hasDatabase } from './env'

let client: SupabaseClient | undefined

/** Client con service role: SOLO lato server. Null se il database non è configurato. */
export function db(): SupabaseClient | null {
  const env = getEnv()
  if (!hasDatabase(env)) return null
  client ??= createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}

export async function loadActiveGifts(): Promise<unknown[]> {
  const c = db()
  if (!c) return []
  const { data, error } = await c
    .from('gifts')
    .select(
      'id,name,description,category,price_min,price_max,archetypes,risk,contains,interests,not_for,occasions,delivery,fallback_pitch,keywords,affiliate_url,merchant,image_url,price_checked_at,active',
    )
    .eq('active', true)
    .limit(5000)
  if (error) throw new Error(`Lettura catalogo: ${error.message}`)
  // numeric arriva come stringa da PostgREST: lo riportiamo a numero
  return (data ?? []).map((row) => ({ ...row, price_min: Number(row.price_min), price_max: Number(row.price_max) }))
}

export async function saveSession(input: {
  profile: Profile
  pickIds: string[]
  pitchSources: string[]
  catalogSource: string
  latencyMs: number
}): Promise<string | null> {
  const c = db()
  if (!c) return null
  const a = input.profile.answers
  const { data, error } = await c
    .from('sessions')
    .insert({
      relation: a.relation,
      occasion: a.occasion,
      deadline: a.deadline,
      budget_min: a.budget_min,
      budget_max: a.budget_max,
      archetype: a.archetype,
      exclusions: a.exclusions,
      risk: a.risk,
      had_free_text: Boolean(a.free_text),
      interests: input.profile.interests,
      extraction: input.profile.extraction,
      pick_ids: input.pickIds,
      pitch_sources: input.pitchSources,
      catalog_source: input.catalogSource,
      latency_ms: input.latencyMs,
    })
    .select('id')
    .single()
  if (error) throw new Error(`Salvataggio sessione: ${error.message}`)
  const id = (data as { id: string }).id
  await c.from('events').insert(input.pickIds.map((gift_id) => ({ session_id: id, gift_id, signal: 'mostrato' })))
  return id
}

export async function saveEvent(feedback: Feedback): Promise<boolean> {
  const c = db()
  if (!c) return false
  const { error } = await c.from('events').insert({
    session_id: feedback.session_id,
    gift_id: feedback.gift_id,
    signal: feedback.signal,
    reason: feedback.reason ?? null,
  })
  if (error) throw new Error(`Salvataggio evento: ${error.message}`)
  return true
}

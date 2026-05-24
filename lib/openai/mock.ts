import { VECTOR_DIM } from '@/lib/constants'
import type { EmbeddingVector } from '@/types'
import type { GiftPitch, GiftRow, SessionProfile } from '@/types'

function textToSeed(text: string) {
  let s = 0
  for (let i = 0; i < text.length; i++) s += text.charCodeAt(i)
  return s
}

export function mockEmbed(texts: string[]): EmbeddingVector[] {
  return texts.map((t, idx) => {
    const seed = textToSeed(t) + idx
    const v: number[] = new Array(VECTOR_DIM)
    for (let i = 0; i < VECTOR_DIM; i++) {
      // small deterministic variation per position
      v[i] = ((seed + i * 131) % 1000) / 1000
    }
    return v
  })
}

export function mockGeneratePitches(gifts: GiftRow[], profile: SessionProfile): GiftPitch[] {
  return gifts.map((g) => {
    const p1 = `${profile.profile_text.split('.').slice(0, 1).join('').trim()} — ${g.name} stands out because of its ${g.category} nature.`
    const p2 = `It's a thoughtful match for someone described as "${profile.profile_text.slice(0, 60)}..." and aligns with their preferences.`
    const pitch = `${p1} ${p2}`
    return { gift_id: g.id ?? g.name, pitch }
  })
}

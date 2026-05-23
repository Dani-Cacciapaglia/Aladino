export type Relation = 'partner' | 'friend' | 'family' | 'colleague' | 'self'
export type Archetype = 'explorer' | 'creator' | 'strategist' | 'caretaker' | 'dreamer'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type FeedbackSignal = 'liked' | 'disliked' | 'purchased'
export type GiftCategory = 'experience' | 'product' | 'subscription' | 'wellness' | 'home' | 'food' | 'travel'

export type Gift = {
  id: number
  name: string
  description: string
  category: GiftCategory
  subcategory: string | null
  price_min: number
  price_max: number
  archetype_scores: Record<Archetype, number>
  risk_level: number
  avoid_tags: string[]
  season_affinity: string[]
  affiliate_url: string | null
  image_url: string | null
  active: boolean
  created_at: string
}

export type SessionRecord = {
  id: number
  budget_min: number
  budget_max: number
  relation: Relation
  archetype: Archetype
  season: Season
  avoid_tags: string[]
  risk_score: number
  free_text: string | null
  extracted_keywords: string[]
  profile_embedding: number[] | null
  results: unknown | null
  created_at: string
}

export type FeedbackRecord = {
  id: number
  session_id: number
  gift_id: number
  signal: FeedbackSignal
  created_at: string
}

export type QuestionnaireAnswers = {
  budget_min: number
  budget_max: number
  relation: Relation
  archetype: Archetype
  season: Season
  avoid_tags: string[]
  risk_score: number
  free_text?: string
}

export type MatchGiftResult = Gift & {
  similarity: number
}

export type Pitch = {
  gift_id: number
  pitch: string
}

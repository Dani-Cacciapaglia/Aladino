export type RelationType = 'partner' | 'friend' | 'parent' | 'sibling' | 'colleague' | 'child' | 'other'
export type ArchetypeType = 'explorer' | 'creator' | 'strategist' | 'caretaker' | 'dreamer'
export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter'
export type FeedbackSignal = 'liked' | 'disliked' | 'purchased'
export type GiftCategory = 'experience' | 'object' | 'digital' | 'consumable' | 'personalized'

export type ArchetypeScores = {
  explorer: number
  creator: number
  strategist: number
  caretaker: number
  dreamer: number
}

export type Vector = number[]
export type EmbeddingVector = Vector

export type GiftRow = {
  id: string
  name: string
  description: string
  category: GiftCategory
  subcategory: string | null
  price_min: number
  price_max: number
  archetype_scores: ArchetypeScores
  risk_level: number
  avoid_tags: string[]
  season_affinity: SeasonType[]
  affiliate_url: string | null
  image_url: string | null
  active: boolean
  created_at: string
}

export type GiftInsert = Omit<GiftRow, 'id' | 'created_at'> & {
  embedding: Vector
}

export type SessionRow = {
  id: string
  session_token: string
  budget_min: number
  budget_max: number
  relation: RelationType
  archetype: ArchetypeType
  season: SeasonType
  avoid_tags: string[]
  risk_score: number
  free_text: string | null
  extracted_keywords: string[]
  profile_embedding: Vector | null
  results: unknown | null
  created_at: string
}

export type SessionInsert = Omit<SessionRow, 'id' | 'created_at'>

export type FeedbackRow = {
  id: string
  session_id: string
  gift_id: string
  signal: FeedbackSignal
  created_at: string
}

export type FeedbackInsert = Omit<FeedbackRow, 'id' | 'created_at'>

export type QuestionnaireAnswers = {
  budget_min: number
  budget_max: number
  relation: RelationType
  archetype: ArchetypeType
  season: SeasonType
  avoid_tags: string[]
  risk_score: number
  free_text?: string
}

export type SessionProfile = {
  relation: RelationType
  archetype: ArchetypeType
  season: SeasonType
  risk_score: number
  avoid_tags: string[]
  free_text?: string
  profile_text: string
  profile_embedding?: Vector
}

export type Gift = Omit<GiftRow, 'active' | 'created_at'> & {
  active: boolean
}

export type GiftPitch = {
  gift_id: string
  pitch: string
}

export type MatchResult = Gift & {
  similarity: number
  pitch: string
}

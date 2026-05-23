import { z } from 'zod'

export const RelationSchema = z.enum(['partner', 'friend', 'parent', 'sibling', 'colleague', 'child', 'other'])
export const ArchetypeSchema = z.enum(['explorer', 'creator', 'strategist', 'caretaker', 'dreamer'])
export const SeasonSchema = z.enum(['spring', 'summer', 'autumn', 'winter'])
export const GiftCategorySchema = z.enum(['experience', 'object', 'digital', 'consumable', 'personalized'])
export const FeedbackSignalSchema = z.enum(['liked', 'disliked', 'purchased'])

export const QuestionnaireSchema = z.object({
  budget_min: z.number().int().nonnegative(),
  budget_max: z.number().int().nonnegative(),
  relation: RelationSchema,
  archetype: ArchetypeSchema,
  season: SeasonSchema,
  avoid_tags: z.array(z.string().min(1)).optional().default([]),
  risk_score: z.number().int().min(1).max(10),
  free_text: z.string().max(500).optional(),
})

export const FeedbackSchema = z.object({
  session_id: z.string().uuid(),
  gift_id: z.string().uuid(),
  signal: FeedbackSignalSchema,
})

export const GiftPitchSchema = z.object({
  gift_id: z.string().uuid(),
  pitch: z.string().min(1),
})

export const MatchResultSchema = z.object({
  gift_id: z.string().uuid(),
  pitch: z.string().min(1),
  similarity: z.number().nonnegative(),
})

export const MatchResponseSchema = z.object({
  results: z.array(MatchResultSchema),
})

export type QuestionnaireInput = z.infer<typeof QuestionnaireSchema>
export type FeedbackInput = z.infer<typeof FeedbackSchema>
export type GiftPitchResponse = z.infer<typeof GiftPitchSchema>
export type MatchResponse = z.infer<typeof MatchResponseSchema>

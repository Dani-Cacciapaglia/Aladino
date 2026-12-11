import { z } from 'zod'
import {
  ARCHETYPE_IDS,
  CATEGORY_IDS,
  DEADLINE_IDS,
  DELIVERY_IDS,
  EXCLUSION_IDS,
  INTEREST_IDS,
  OCCASION_IDS,
  RELATION_IDS,
} from './vocabulary'

export const RelationSchema = z.enum(RELATION_IDS)
export const OccasionSchema = z.enum(OCCASION_IDS)
export const DeadlineSchema = z.enum(DEADLINE_IDS)
export const DeliverySchema = z.enum(DELIVERY_IDS)
export const ArchetypeSchema = z.enum(ARCHETYPE_IDS)
export const CategorySchema = z.enum(CATEGORY_IDS)
export const ExclusionSchema = z.enum(EXCLUSION_IDS)
export const InterestSchema = z.enum(INTEREST_IDS)

const unit = z.number().min(0).max(1)

/** Punteggio 0–1 per ciascun archetipo: quanto il regalo piace a quel tipo di persona. */
export const ArchetypeScoresSchema = z.object({
  esploratore: unit,
  creativo: unit,
  stratega: unit,
  custode: unit,
  sognatore: unit,
})
export type ArchetypeScores = z.infer<typeof ArchetypeScoresSchema>

/** Le risposte del gioco, come arrivano dal browser. */
export const AnswersSchema = z
  .object({
    recipient_name: z.string().trim().max(40).optional(),
    relation: RelationSchema,
    occasion: OccasionSchema,
    deadline: DeadlineSchema,
    budget_min: z.number().int().min(0).max(5000),
    budget_max: z.number().int().min(1).max(5000),
    archetype: ArchetypeSchema,
    exclusions: z.array(ExclusionSchema).max(EXCLUSION_IDS.length).default([]),
    risk: z.number().int().min(1).max(5),
    free_text: z.string().trim().max(400).optional(),
  })
  .refine((a) => a.budget_max > a.budget_min, { message: 'budget_max deve superare budget_min', path: ['budget_max'] })
export type Answers = z.infer<typeof AnswersSchema>
export type AnswersInput = z.input<typeof AnswersSchema>

/**
 * Un prodotto del catalogo.
 * Regola d'oro: ogni campo serve al filtro, al punteggio o alla spiegazione.
 */
export const GiftSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{3,80}$/, 'id: minuscole, numeri e trattini'),
    name: z.string().min(3).max(90),
    description: z.string().min(20).max(400),
    category: CategorySchema,
    price_min: z.number().min(0),
    price_max: z.number().min(0),
    archetypes: ArchetypeScoresSchema,
    /** 1 = sicuro per chiunque, 5 = audace. */
    risk: z.number().int().min(1).max(5),
    /** Cosa il regalo è o contiene: serve alle esclusioni dell'utente. */
    contains: z.array(ExclusionSchema).default([]),
    interests: z.array(InterestSchema).min(1).max(6),
    /** Relazioni per cui NON va bene (es. un regalo romantico per un collega). */
    not_for: z.array(RelationSchema).default([]),
    /** Occasioni in cui funziona particolarmente bene. Vuoto = ovunque. */
    occasions: z.array(OccasionSchema).default([]),
    delivery: DeliverySchema,
    /** Una frase scritta a mano, usata se l'LLM non risponde o sbaglia. */
    fallback_pitch: z.string().min(30).max(280),
    /** Parole chiave italiane extra per la ricerca testuale. */
    keywords: z.array(z.string().min(2)).max(15).default([]),
    affiliate_url: z.url().nullable().default(null),
    merchant: z.string().nullable().default(null),
    image_url: z.url().nullable().default(null),
    /** Ultimo controllo a mano di prezzo e link (AAAA-MM-GG). Oltre 60 giorni va ricontrollato. */
    price_checked_at: z.iso.date().nullable().default(null),
    active: z.boolean().default(true),
  })
  .refine((g) => g.price_max >= g.price_min, { message: 'price_max < price_min', path: ['price_max'] })
export type Gift = z.infer<typeof GiftSchema>
export type GiftInput = z.input<typeof GiftSchema>

/** Quello che sappiamo della persona dopo l'estrazione dal testo libero. */
export const ProfileSchema = z.object({
  answers: AnswersSchema,
  interests: z.array(InterestSchema),
  keywords: z.array(z.string()),
  /** Dettagli concreti detti dall'utente: la spiegazione DEVE citarne almeno uno. */
  anchors: z.array(z.string()),
  extraction: z.enum(['llm', 'regole', 'nessuna']),
})
export type Profile = z.infer<typeof ProfileSchema>

export const ScoreBreakdownSchema = z.object({
  archetype: z.number(),
  interests: z.number(),
  risk: z.number(),
  occasion: z.number(),
  price: z.number(),
  total: z.number(),
})
export type ScoreBreakdown = z.infer<typeof ScoreBreakdownSchema>

export const PickSchema = z.object({
  gift: GiftSchema,
  score: ScoreBreakdownSchema,
  pitch: z.string(),
  pitch_source: z.enum(['llm', 'modello']),
  is_wildcard: z.boolean(),
})
export type Pick = z.infer<typeof PickSchema>

export const MatchResponseSchema = z.object({
  session_id: z.string(),
  picks: z.array(PickSchema),
  profile: z.object({
    interests: z.array(InterestSchema),
    anchors: z.array(z.string()),
    extraction: z.enum(['llm', 'regole', 'nessuna']),
  }),
  notice: z.string().nullable(),
})
export type MatchResponse = z.infer<typeof MatchResponseSchema>

/** Perché un regalo è stato scartato ("Perché no?"). */
export const FEEDBACK_REASONS = {
  ce_lha_gia: 'Ce l’ha già',
  banale: 'Troppo banale',
  non_suo_stile: 'Non è il suo stile',
  costa_troppo: 'Costa troppo',
} as const
export type FeedbackReason = keyof typeof FEEDBACK_REASONS
export const FEEDBACK_REASON_IDS = Object.keys(FEEDBACK_REASONS) as [FeedbackReason, ...FeedbackReason[]]

export const FeedbackSchema = z.object({
  session_id: z.string().min(8).max(64),
  gift_id: z.string().min(3).max(80),
  signal: z.enum(['salvato', 'scartato', 'clic_negozio']),
  reason: z.enum(FEEDBACK_REASON_IDS).optional(),
})
export type Feedback = z.infer<typeof FeedbackSchema>

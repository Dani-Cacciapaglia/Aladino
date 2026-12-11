import { z } from 'zod'
import pagesJson from '@/data/pagine.json'
import { bundledCatalog } from '@/lib/catalog/load'
import { budgetBand, BUDGET_IDS, prefillHref, type BudgetId } from '@/lib/domain/prefill'
import { AnswersSchema, ArchetypeSchema, DeadlineSchema, ExclusionSchema, InterestSchema, OccasionSchema, RelationSchema, type Profile } from '@/lib/domain/schemas'
import { recommend, type Recommendation } from '@/lib/matching/pipeline'

/**
 * Pagine statiche per occasione (/idee/[slug]): testi scritti a mano in
 * data/pagine.json, regali calcolati dal motore SENZA LLM e senza testo
 * libero, spiegazioni = le frasi scritte a mano del catalogo.
 */
export const IdeaPageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,90}$/),
  title: z.string().min(10).max(70),
  h1: z.string().min(10).max(90),
  intro: z.string().min(80).max(500),
  answers: z.object({
    relation: RelationSchema,
    occasion: OccasionSchema,
    deadline: DeadlineSchema,
    budget: z.enum(BUDGET_IDS as [BudgetId, ...BudgetId[]]),
    archetype: ArchetypeSchema,
    exclusions: z.array(ExclusionSchema),
    risk: z.number().int().min(1).max(5),
  }),
  /** Interessi della pagina: scelti da noi, non estratti da un testo. */
  interests: z.array(InterestSchema).max(4),
})
export type IdeaPage = z.infer<typeof IdeaPageSchema>

export const IdeaPagesSchema = z.array(IdeaPageSchema).superRefine((pages, ctx) => {
  const seen = new Set<string>()
  pages.forEach((p, i) => {
    if (seen.has(p.slug)) ctx.addIssue({ code: 'custom', message: `slug duplicato: ${p.slug}`, path: [i, 'slug'] })
    seen.add(p.slug)
  })
})

let cached: IdeaPage[] | undefined
export function ideaPages(): IdeaPage[] {
  cached ??= IdeaPagesSchema.parse(pagesJson)
  return cached
}

export function ideaPage(slug: string): IdeaPage | undefined {
  return ideaPages().find((p) => p.slug === slug)
}

export function pageProfile(page: IdeaPage): Profile {
  const band = budgetBand(page.answers.budget)
  const { budget: _budget, ...rest } = page.answers
  return {
    answers: AnswersSchema.parse({ ...rest, budget_min: band.min, budget_max: band.max }),
    interests: page.interests,
    keywords: [],
    anchors: [],
    extraction: 'nessuna',
  }
}

/** I regali della pagina, dal catalogo incluso nel codice (la pagina è statica). */
export function pagePicks(page: IdeaPage): Recommendation[] {
  return recommend(pageProfile(page), bundledCatalog()).picks
}

export function pageGameHref(page: IdeaPage): string {
  return prefillHref(page.answers)
}

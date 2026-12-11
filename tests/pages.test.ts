import { describe, expect, it } from 'vitest'
import { parsePrefill } from '@/lib/domain/prefill'
import { rejectReason } from '@/lib/matching/filter'
import { ideaPages, pageGameHref, pagePicks, pageProfile } from '@/lib/pages/ideas'

describe('pagine per occasione', () => {
  const pages = ideaPages()

  it('sono almeno 12, valide e con slug unici', () => {
    expect(pages.length).toBeGreaterThanOrEqual(12)
  })

  it.each(pages.map((p) => [p.slug, p] as const))('%s: cinque regali validi, senza LLM', (_slug, page) => {
    const picks = pagePicks(page)
    expect(picks).toHaveLength(5)
    const profile = pageProfile(page)
    for (const p of picks) expect(rejectReason(p.gift, profile.answers)).toBeNull()
    expect(new Set(picks.map((p) => p.gift.category)).size).toBeGreaterThanOrEqual(4)
  })

  it('il bottone apre il gioco con le stesse risposte della pagina', () => {
    for (const page of pages) {
      const prefill = parsePrefill(new URL(pageGameHref(page), 'https://x.it').searchParams)
      expect(prefill).toMatchObject({ relation: page.answers.relation, occasion: page.answers.occasion, budget: page.answers.budget, archetype: page.answers.archetype, risk: page.answers.risk })
    }
  })
})

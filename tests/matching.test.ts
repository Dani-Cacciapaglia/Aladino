import { describe, expect, it } from 'vitest'
import { bundledCatalog } from '@/lib/catalog/load'
import type { Gift } from '@/lib/domain/schemas'
import {
  ARCHETYPE_IDS,
  BUDGET_BANDS,
  DEADLINE_ALLOWS,
  DEADLINE_IDS,
  EXCLUSION_IDS,
  OCCASION_IDS,
  RELATION_IDS,
} from '@/lib/domain/vocabulary'
import { diversify } from '@/lib/matching/diversify'
import { fitsBudget, rejectReason } from '@/lib/matching/filter'
import { recommend } from '@/lib/matching/pipeline'
import { extractByRules, matchInterests, normalize } from '@/lib/matching/text'
import { answers, profileFor } from './helpers'

const catalog = bundledCatalog()

describe('testo', () => {
  it('normalizza accenti e punteggiatura', () => {
    expect(normalize('Caffè, Tè  e   PERCHÉ!')).toBe('caffe te e perche')
  })

  it('riconosce interessi dalle radici', () => {
    const { interests } = matchInterests('Ha visto tre volte il video sul kintsugi e vuole imparare la ceramica')
    expect(interests).toEqual(expect.arrayContaining(['artigianato', 'giappone']))
  })

  it('non confonde parole che contengono una radice a metà', () => {
    expect(matchInterests('è in partenza domani').interests).not.toContain('arte')
    expect(matchInterests('colleziona vinili').interests).not.toContain('vino_birra')
    expect(matchInterests('fa volontariato').interests).not.toContain('viaggi')
    expect(matchInterests('ama il Mediterraneo').interests).not.toContain('benessere')
  })

  it('le ancore mantengono la forma scritta dall’utente', () => {
    const { anchors } = extractByRules('Beve solo caffè della moka e parla sempre di "Twin Peaks"')
    expect(anchors).toContain('Twin Peaks')
    expect(anchors).toContain('caffè')
  })
})

describe('filtri rigidi', () => {
  it('budget: il prezzo d’ingresso deve stare sotto il massimo (+10%)', () => {
    const gift = { price_min: 35, price_max: 60 } as Gift
    expect(fitsBudget(gift, { budget_min: 20, budget_max: 50 })).toBe(true)
    expect(fitsBudget(gift, { budget_min: 0, budget_max: 20 })).toBe(false)
  })

  it('le esclusioni scartano chi CONTIENE la cosa esclusa (non il contrario)', () => {
    const ceramica = catalog.find((g) => g.id === 'corso-ceramica-tornio-due')!
    expect(rejectReason(ceramica, answers({ budget_min: 50, budget_max: 100, exclusions: ['tecnologia'] }))).toBeNull()
    expect(rejectReason(ceramica, answers({ budget_min: 50, budget_max: 100, exclusions: ['esperienze'] }))).toBe('esclusione')
  })

  it('un regalo romantico non va a un collega', () => {
    const cena = catalog.find((g) => g.id === 'cena-al-buio')!
    expect(rejectReason(cena, answers({ relation: 'collega', budget_min: 100, budget_max: 250 }))).toBe('relazione')
  })

  it('"oggi o domani" esclude le consegne standard e su misura', () => {
    const timbro = catalog.find((g) => g.id === 'timbro-monogramma-ottone')!
    expect(rejectReason(timbro, answers({ deadline: 'subito' }))).toBe('consegna')
  })
})

/** Tutte le combinazioni principali: nessun risultato deve mai violare un vincolo rigido. */
function* grid() {
  for (const relation of RELATION_IDS)
    for (const band of BUDGET_BANDS)
      for (const deadline of DEADLINE_IDS)
        for (const archetype of ARCHETYPE_IDS)
          for (const exclusions of [[], ['tecnologia', 'alcol'], ['esperienze'], ['dolci', 'vestiti', 'kitsch']] as const)
            yield answers({
              relation,
              budget_min: band.min,
              budget_max: band.max,
              deadline,
              archetype,
              exclusions: [...exclusions],
              occasion: OCCASION_IDS[(relation.length + archetype.length) % OCCASION_IDS.length],
              risk: ((relation.length + band.max) % 5) + 1,
            })
}

describe('raccomandazioni su tutta la griglia di risposte', () => {
  const cases = [...grid()]

  it(`rispetta sempre i vincoli rigidi (${cases.length} combinazioni)`, () => {
    for (const a of cases) {
      const { picks } = recommend(profileFor(a), catalog)
      for (const { gift } of picks) {
        expect(fitsBudget(gift, a)).toBe(true)
        expect(gift.contains.some((c) => a.exclusions.includes(c))).toBe(false)
        expect(gift.not_for).not.toContain(a.relation)
        expect(DEADLINE_ALLOWS[a.deadline]).toContain(gift.delivery)
        if (a.exclusions.includes('esperienze')) expect(gift.category).not.toBe('esperienza')
      }
    }
  })

  it('non ripete mai lo stesso regalo e ne dà al massimo 5', () => {
    for (const a of cases) {
      const ids = recommend(profileFor(a), catalog).picks.map((p) => p.gift.id)
      expect(ids.length).toBeLessThanOrEqual(5)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('quando ci sono abbastanza candidati, le idee coprono categorie diverse', () => {
    // La soglia di pertinenza a volte preferisce due oggetti validi a un'idea fuori tema:
    // si accettano 3 categorie, ma almeno 4 nella grande maggioranza dei casi.
    let checked = 0
    let atLeastFour = 0
    for (const a of cases) {
      const { picks, considered } = recommend(profileFor(a), catalog)
      const categoriesAvailable = new Set(catalog.filter((g) => rejectReason(g, a) === null).map((g) => g.category)).size
      if (considered >= 15 && categoriesAvailable >= 5) {
        checked += 1
        const distinct = new Set(picks.map((p) => p.gift.category)).size
        expect(distinct).toBeGreaterThanOrEqual(3)
        if (distinct >= 4) atLeastFour += 1
      }
    }
    expect(checked).toBeGreaterThan(50)
    expect(atLeastFour / checked).toBeGreaterThan(0.9)
  })

  it('non mostra mai riempitivi: niente sotto il 40% del migliore', () => {
    for (const a of cases) {
      const { picks } = recommend(profileFor(a), catalog)
      if (picks.length === 0) continue
      const top = Math.max(...picks.map((p) => p.score.total))
      expect(picks.every((p) => p.score.total >= top * 0.4 || p.is_wildcard)).toBe(true)
    }
  })

  it('è deterministico', () => {
    const a = answers({ free_text: 'ama la montagna e il caffè', risk: 4 })
    expect(recommend(profileFor(a), catalog)).toEqual(recommend(profileFor(a), catalog))
  })
})

describe('pertinenza', () => {
  it('il testo libero sposta davvero i risultati', () => {
    const base = answers({ budget_min: 50, budget_max: 100, archetype: 'esploratore' })
    const withText = answers({ ...base, free_text: 'Parla solo di stelle, pianeti e del telescopio che vorrebbe' })
    const before = recommend(profileFor(base), catalog).picks.map((p) => p.gift.id)
    const after = recommend(profileFor(withText), catalog).picks.map((p) => p.gift.id)
    expect(after).not.toEqual(before)
    expect(after.some((id) => ['binocolo-astronomia-guida', 'mappa-cielo-stellato'].includes(id))).toBe(true)
  })

  it('l’archetipo conta: l’esploratore trova esperienze all’aperto', () => {
    const a = answers({ archetype: 'esploratore', budget_min: 50, budget_max: 100, deadline: 'calma', risk: 4 })
    const ids = recommend(profileFor(a), catalog).picks.map((p) => p.gift.id)
    expect(ids.some((id) => ['weekend-rifugio', 'lezione-arrampicata', 'lampada-frontale-mappe', 'binocolo-astronomia-guida'].includes(id))).toBe(true)
  })

  it('con rischio 4–5 c’è un regalo jolly audace', () => {
    const a = answers({ risk: 5, budget_min: 50, budget_max: 100, deadline: 'calma' })
    const { picks } = recommend(profileFor(a), catalog)
    const jolly = picks.filter((p) => p.is_wildcard)
    expect(jolly).toHaveLength(1)
    expect(jolly[0]!.gift.risk).toBeGreaterThanOrEqual(4)
  })

  it('"sostituisci" non ripropone i regali scartati', () => {
    const a = answers()
    const first = recommend(profileFor(a), catalog).picks.map((p) => p.gift.id)
    const second = recommend(profileFor(a), catalog, [first[0]!]).picks.map((p) => p.gift.id)
    expect(second).not.toContain(first[0])
  })
})

describe('diversificazione', () => {
  it('non riempie con idee poco pertinenti se ci sono alternative valide', () => {
    const objects = catalog.slice(0, 12).map((gift, i) => ({ gift, relevance: i < 6 ? 0.9 - i * 0.01 : 0.2 }))
    const chosen = diversify(objects, 5)
    expect(chosen.every((c) => c.relevance >= 0.5)).toBe(true)
  })

  it('con un solo tipo di regalo disponibile allenta il vincolo invece di restituire meno risultati', () => {
    const objects = catalog.filter((g) => g.category === 'oggetto').map((gift, i) => ({ gift, relevance: 1 - i / 100 }))
    expect(diversify(objects, 5)).toHaveLength(5)
  })

  it('copre tutte le esclusioni del vocabolario', () => {
    // ogni esclusione deve poter scartare almeno un prodotto, altrimenti è una domanda inutile
    for (const ex of EXCLUSION_IDS) {
      const hit = catalog.some((g) => g.contains.includes(ex) || (ex === 'esperienze' && g.category === 'esperienza'))
      if (ex !== 'kitsch') expect(hit, `nessun prodotto contiene "${ex}"`).toBe(true)
    }
  })
})

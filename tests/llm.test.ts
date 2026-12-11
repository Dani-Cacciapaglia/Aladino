import { describe, expect, it, vi } from 'vitest'
import { bundledCatalog } from '@/lib/catalog/load'
import { buildProfile } from '@/lib/llm/extract'
import { LlmError } from '@/lib/llm/groq'
import { fallbackPitch, passesWhyRule, personalTerms, writePitches } from '@/lib/llm/pitch'
import { answers, profileFor } from './helpers'

const catalog = bundledCatalog()
const gift = (id: string) => catalog.find((g) => g.id === id)!

function fakeGroq(content: unknown, status = 200) {
  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
    new Response(
      JSON.stringify({ choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] }),
      { status },
    ),
  )
}

const deps = (fetchImpl: typeof fetch) => ({
  apiKey: 'gsk_test_000000',
  baseUrl: 'https://api.groq.com/openai/v1',
  model: 'openai/gpt-oss-20b',
  timeoutMs: 2000,
  fetchImpl,
})

describe('estrazione del profilo', () => {
  it('senza chiave usa le regole', async () => {
    const { profile } = await buildProfile(answers({ free_text: 'ama le piante e il suo orto sul balcone' }))
    expect(profile.extraction).toBe('regole')
    expect(profile.interests).toContain('giardinaggio')
  })

  it('chiama Groq con structured outputs strict e il modello giusto', async () => {
    const fetchImpl = fakeGroq({ interests: ['giardinaggio'], keywords: ['orto'], anchors: ['orto sul balcone'] })
    const { profile } = await buildProfile(answers({ free_text: 'ama le piante e il suo orto sul balcone' }), deps(fetchImpl as unknown as typeof fetch))
    expect(profile.extraction).toBe('llm')
    const [url, init] = fetchImpl.mock.calls[0]!
    expect(String(url)).toBe('https://api.groq.com/openai/v1/chat/completions')
    const body = JSON.parse(String(init!.body))
    expect(body.model).toBe('openai/gpt-oss-20b')
    expect(body.response_format.type).toBe('json_schema')
    expect(body.response_format.json_schema.strict).toBe(true)
    expect(body.response_format.json_schema.schema.additionalProperties).toBe(false)
    expect(body.reasoning_effort).toBe('low')
  })

  it('scarta le ancore che non compaiono nel testo (niente dettagli inventati)', async () => {
    const fetchImpl = fakeGroq({ interests: ['musica'], keywords: ['vinile'], anchors: ['ama i Beatles', 'vinili'] })
    const { profile } = await buildProfile(answers({ free_text: 'colleziona vinili da anni' }), deps(fetchImpl as unknown as typeof fetch))
    expect(profile.anchors).toEqual(['vinili'])
  })

  it('se Groq risponde 429 torna alle regole e lo segnala', async () => {
    const fetchImpl = fakeGroq('limite', 429)
    const { profile, error } = await buildProfile(answers({ free_text: 'corre la maratona' }), deps(fetchImpl as unknown as typeof fetch))
    expect(profile.extraction).toBe('regole')
    expect(profile.interests).toContain('sport')
    expect(error).toMatch(/Limite/)
  })

  it('un interesse fuori vocabolario fa fallire la validazione e si torna alle regole', async () => {
    const fetchImpl = fakeGroq({ interests: ['astrologia'], keywords: [], anchors: [] })
    const { profile } = await buildProfile(answers({ free_text: 'legge romanzi gialli' }), deps(fetchImpl as unknown as typeof fetch))
    expect(profile.extraction).toBe('regole')
    expect(profile.interests).toContain('libri')
  })
})

describe('regola del perché', () => {
  const p = profileFor(answers({ archetype: 'creativo', free_text: 'Ha visto tre volte il video sul kintsugi' }))

  it('accetta una spiegazione che cita un dettaglio', () => {
    expect(passesWhyRule('Dopo quel video sul kintsugi, mettere le mani nell’argilla è il passo naturale.', personalTerms(p, gift('corso-ceramica-tornio-due')))).toBe(true)
  })

  it('rifiuta una spiegazione generica', () => {
    expect(passesWhyRule('Un regalo perfetto che renderà felice chiunque.', personalTerms(p, gift('corso-ceramica-tornio-due')))).toBe(false)
  })

  it('l’archetipo conta come dettaglio personale, ma le etichette neutre non creano falsi positivi', () => {
    const custode = profileFor(answers({ archetype: 'custode' }))
    const g = gift('coperta-lana-merino')
    // "Cuore di casa" è l'etichetta mostrata: "a casa" o "domani" non bastano a rendere personale una frase
    expect(passesWhyRule('Da usare a casa, già da domani sera.', personalTerms(custode, g))).toBe(false)
    expect(passesWhyRule('Per chi custodisce le serate di famiglia sul divano.', personalTerms(custode, g))).toBe(true)
  })

  it('la spiegazione di riserva aggancia il dettaglio solo se richiama il prodotto', () => {
    const q = profileFor(answers({ free_text: 'Ha visto il video sul kintsugi e vuole imparare la ceramica' }))
    expect(fallbackPitch(gift('corso-ceramica-tornio-due'), q)).toMatch(/^Hai scritto «ceramica»: tre ore/)
    // legame solo indiretto (artigianato): niente "Hai scritto"
    expect(fallbackPitch(gift('kit-shibori-indaco'), q)).toBe(gift('kit-shibori-indaco').fallback_pitch)
    expect(fallbackPitch(gift('olio-extravergine-frantoio'), q)).toBe(gift('olio-extravergine-frantoio').fallback_pitch)
  })
})

describe('spiegazioni', () => {
  const p = profileFor(answers({ archetype: 'creativo', free_text: 'Ha visto tre volte il video sul kintsugi' }))
  const gifts = [gift('corso-ceramica-tornio-due'), gift('kit-shibori-indaco')]

  it('tiene le spiegazioni personali e sostituisce quelle generiche', async () => {
    const fetchImpl = fakeGroq({
      pitches: [
        { gift_id: 'corso-ceramica-tornio-due', pitch: 'Dopo il video sul kintsugi, al tornio capirà come nasce un pezzo.' },
        { gift_id: 'kit-shibori-indaco', pitch: 'Un regalo perfetto per chiunque.' },
      ],
    })
    const { pitches } = await writePitches(gifts, p, deps(fetchImpl as unknown as typeof fetch))
    expect(pitches.get('corso-ceramica-tornio-due')!.source).toBe('llm')
    expect(pitches.get('kit-shibori-indaco')!.source).toBe('modello')
  })

  it('su timeout usa le spiegazioni scritte a mano per tutti', async () => {
    const slow = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
        }),
    )
    const out = await writePitches(gifts, p, { ...deps(slow as unknown as typeof fetch), timeoutMs: 50 })
    expect(out.errorKind).toBe('timeout')
    expect([...out.pitches.values()].every((x) => x.source === 'modello')).toBe(true)
  })

  it('LlmError espone il tipo di errore', () => {
    expect(new LlmError('x', 'rate_limit', 429).kind).toBe('rate_limit')
  })
})

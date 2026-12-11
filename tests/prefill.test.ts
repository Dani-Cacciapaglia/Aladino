import { describe, expect, it } from 'vitest'
import { firstOpenStep, parsePrefill, prefillHref } from '@/lib/domain/prefill'

const q = (s: string) => new URLSearchParams(s)

describe('gioco precompilato dall’URL', () => {
  it('legge i parametri validi e ignora quelli sconosciuti', () => {
    expect(parsePrefill(q('relazione=fratello&occasione=compleanno&budget=b100&tipo=creativo&evita=alcol,boh,alcol&rischio=4&nome=Giulia'))).toEqual({
      relation: 'fratello',
      occasion: 'compleanno',
      budget: 'b100',
      archetype: 'creativo',
      exclusions: ['alcol'],
      risk: 4,
    })
    expect(parsePrefill(q('relazione=capo&rischio=9&budget=gratis'))).toEqual({})
  })

  it('andata e ritorno: il link ricostruisce le stesse risposte', () => {
    const p = { relation: 'collega', occasion: 'secret_santa', deadline: 'subito', budget: 'b20', exclusions: ['kitsch', 'alcol'], risk: 2 } as const
    const href = prefillHref({ ...p, exclusions: [...p.exclusions] })
    expect(href.startsWith('/gioco?')).toBe(true)
    expect(parsePrefill(new URL(href, 'https://x.it').searchParams)).toEqual({ ...p, exclusions: [...p.exclusions] })
  })

  it('non mette mai nome o testo libero nel link', () => {
    const href = prefillHref({ relation: 'amico', recipient_name: 'Giulia', free_text: 'segreto' } as never)
    expect(href).not.toMatch(/Giulia|segreto/)
  })

  it('parte dal primo passo senza risposta', () => {
    expect(firstOpenStep({})).toBe(1)
    expect(firstOpenStep({ relation: 'amico', occasion: 'natale' })).toBe(3)
    expect(firstOpenStep({ relation: 'amico', occasion: 'natale', budget: 'b50', archetype: 'custode' })).toBe(5)
    expect(firstOpenStep({ relation: 'amico', occasion: 'natale', budget: 'b50', archetype: 'custode', exclusions: ['alcol'] })).toBe(6)
    expect(firstOpenStep({ relation: 'amico', occasion: 'natale', budget: 'b50', archetype: 'custode', risk: 2 })).toBe(7)
  })
})

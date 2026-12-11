import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { importCsv, parseCsv, toCsv } from '@/lib/catalog/csv'
import { coverage, poorestCells, stalePrices } from '@/lib/catalog/coverage'
import { bundledCatalog } from '@/lib/catalog/load'
import type { Gift } from '@/lib/domain/schemas'

const catalog = bundledCatalog()

describe('CSV del catalogo', () => {
  it('gestisce virgolette, virgole e a capo dentro le celle', () => {
    expect(parseCsv('a,b\n"x, y","detto ""così""\nsu due righe"\n', ',')).toEqual([
      ['a', 'b'],
      ['x, y', 'detto "così"\nsu due righe'],
    ])
  })

  it('esporta e reimporta il catalogo senza perdere nulla', () => {
    const { gifts, errors } = importCsv(toCsv(catalog))
    expect(errors).toEqual([])
    expect(gifts).toEqual(catalog)
  })

  it('il modello CSV del repository è valido', () => {
    const { gifts, errors } = importCsv(readFileSync('data/catalog-template.csv', 'utf8'))
    expect(errors).toEqual([])
    expect(gifts).toHaveLength(3)
    expect(gifts[2]!.price_checked_at).toBe('2026-12-01')
  })

  it('accetta il punto e virgola e i decimali con la virgola (Excel italiano)', () => {
    const g = catalog[0]!
    const values: Record<string, string> = {
      id: 'prova-excel',
      name: g.name,
      description: 'Descrizione con una virgola, e un punto e virgola; tutto tra virgolette.',
      category: g.category,
      price_min: '59,50',
      price_max: '€ 90',
      esploratore: '0,6',
      creativo: '0,9',
      stratega: '0,1',
      custode: '0,4',
      sognatore: '0,7',
      risk: '3',
      contains: 'esperienze',
      interests: 'arte | artigianato',
      delivery: 'digitale',
      fallback_pitch: g.fallback_pitch,
      active: 'sì',
    }
    const header = Object.keys(values).join(';')
    const row = Object.values(values)
      .map((v) => (/[;,"]/.test(v) ? `"${v}"` : v))
      .join(';')
    const { gifts, errors } = importCsv(`${header}\r\n${row}\r\n`)
    expect(errors).toEqual([])
    expect(gifts[0]).toMatchObject({ price_min: 59.5, price_max: 90, interests: ['arte', 'artigianato'], active: true })
    expect(gifts[0]!.archetypes.creativo).toBe(0.9)
  })

  it('riporta gli errori riga per riga, senza fermarsi al primo', () => {
    const header = toCsv([]).trim()
    const good = toCsv([catalog[0]!]).split('\n')[1]!
    const bad1 = good.replace(/^[^,]+,/, 'ID CON SPAZI,')
    const bad2 = good.replace(',esperienza,', ',astronave,').replace(/^[^,]+,/, 'altro-id,')
    const { gifts, errors } = importCsv([header, good, bad1, bad2, good].join('\n'))
    expect(gifts).toHaveLength(1)
    expect(errors.map((e) => e.line)).toEqual([3, 4, 5])
    expect(errors[0]!.messages.join()).toMatch(/^id:/)
    expect(errors[1]!.messages.join()).toMatch(/category/)
    expect(errors[2]!.messages.join()).toMatch(/duplicato/)
  })

  it('segnala colonne mancanti o sconosciute', () => {
    const { errors } = importCsv('id,nome\nx,y\n')
    expect(errors[0]!.line).toBe(1)
    expect(errors[0]!.messages.join(' ')).toMatch(/mancanti.*sconosciute/s)
  })
})

describe('salute del catalogo', () => {
  it('conta le celle fascia × categoria e trova le più povere', () => {
    expect(coverage(catalog)).toHaveLength(30)
    const poorest = poorestCells(catalog)
    expect(poorest.length).toBeLessThanOrEqual(10)
    for (let i = 1; i < poorest.length; i++) expect(poorest[i]!.count).toBeGreaterThanOrEqual(poorest[i - 1]!.count)
  })

  it('segnala i prezzi verificati da più di 60 giorni', () => {
    const g = catalog[0]!
    const gifts: Gift[] = [
      { ...g, id: 'fresco', price_checked_at: '2026-11-20' },
      { ...g, id: 'vecchio', price_checked_at: '2026-09-01' },
      { ...g, id: 'mai', price_checked_at: null },
    ]
    const { never, old } = stalePrices(gifts, new Date('2026-12-11T12:00:00Z'))
    expect(never.map((x) => x.id)).toEqual(['mai'])
    expect(old.map((x) => x.gift.id)).toEqual(['vecchio'])
    expect(old[0]!.days).toBe(101)
  })
})

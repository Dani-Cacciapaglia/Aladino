import { GiftSchema, type Gift } from '@/lib/domain/schemas'
import { ARCHETYPE_IDS } from '@/lib/domain/vocabulary'

/**
 * Catalogo ⇄ CSV (un foglio Google Sheets / Excel, una riga per prodotto).
 *
 * - Colonne = campi di GiftSchema; i 5 punteggi degli archetipi hanno una
 *   colonna ciascuno (esploratore … sognatore).
 * - Le liste (contains, interests, not_for, occasions, keywords) sono separate da "|".
 * - Separatore "," o ";" (Excel in italiano esporta con ";"): si capisce dall'intestazione.
 * - Numeri con la virgola ("12,50") accettati.
 */
export const CSV_COLUMNS = [
  'id',
  'name',
  'description',
  'category',
  'price_min',
  'price_max',
  ...ARCHETYPE_IDS,
  'risk',
  'contains',
  'interests',
  'not_for',
  'occasions',
  'delivery',
  'fallback_pitch',
  'keywords',
  'affiliate_url',
  'merchant',
  'image_url',
  'price_checked_at',
  'active',
] as const

const LIST_COLUMNS = new Set(['contains', 'interests', 'not_for', 'occasions', 'keywords'])
const REQUIRED = new Set(['id', 'name', 'description', 'category', 'price_min', 'price_max', ...ARCHETYPE_IDS, 'risk', 'interests', 'delivery', 'fallback_pitch'])

/** Parser CSV (RFC 4180): virgolette, virgolette raddoppiate, a capo dentro le celle. */
export function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === delimiter) {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

export function detectDelimiter(firstLine: string): ',' | ';' {
  return (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','
}

export type RowError = { line: number; id?: string; messages: string[] }
export type ImportResult = { gifts: Gift[]; errors: RowError[] }

function toNumber(raw: string): number | string {
  const t = raw.trim().replace(/\s|€/g, '').replace(',', '.')
  const n = Number(t)
  return t !== '' && Number.isFinite(n) ? n : raw
}

function toBool(raw: string): boolean | string {
  const t = raw.trim().toLowerCase()
  if (t === '' || ['true', 'vero', 'si', 'sì', '1', 'x'].includes(t)) return true
  if (['false', 'falso', 'no', '0'].includes(t)) return false
  return raw
}

function list(raw: string): string[] {
  return raw
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Legge il CSV e valida ogni riga con GiftSchema. Le righe con errori non entrano nel catalogo. */
export function importCsv(text: string): ImportResult {
  const firstLine = text.replace(/^﻿/, '').split(/\r?\n/, 1)[0] ?? ''
  const rows = parseCsv(text, detectDelimiter(firstLine))
  const header = (rows.shift() ?? []).map((h) => h.trim().toLowerCase())
  const errors: RowError[] = []

  const missing = [...REQUIRED].filter((c) => !header.includes(c))
  const unknown = header.filter((h) => h && !(CSV_COLUMNS as readonly string[]).includes(h))
  if (missing.length > 0 || unknown.length > 0) {
    errors.push({
      line: 1,
      messages: [
        ...(missing.length ? [`colonne mancanti: ${missing.join(', ')}`] : []),
        ...(unknown.length ? [`colonne sconosciute: ${unknown.join(', ')} (attese: ${CSV_COLUMNS.join(', ')})`] : []),
      ],
    })
    return { gifts: [], errors }
  }

  const gifts: Gift[] = []
  const seen = new Map<string, number>()
  rows.forEach((cells, i) => {
    const line = i + 2
    const raw: Record<string, string> = {}
    header.forEach((h, j) => (raw[h] = (cells[j] ?? '').trim()))
    const candidate: Record<string, unknown> = {}
    const archetypes: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(raw)) {
      if ((ARCHETYPE_IDS as readonly string[]).includes(key)) archetypes[key] = toNumber(value)
      else if (LIST_COLUMNS.has(key)) candidate[key] = list(value)
      else if (key === 'price_min' || key === 'price_max' || key === 'risk') candidate[key] = toNumber(value)
      else if (key === 'active') candidate[key] = toBool(value)
      else if (['affiliate_url', 'merchant', 'image_url', 'price_checked_at'].includes(key)) candidate[key] = value === '' ? null : value
      else candidate[key] = value
    }
    candidate.archetypes = archetypes

    const parsed = GiftSchema.safeParse(candidate)
    const id = typeof candidate.id === 'string' && candidate.id ? candidate.id : undefined
    if (!parsed.success) {
      errors.push({
        line,
        id,
        messages: parsed.error.issues.map((issue) => `${issue.path.join('.') || 'riga'}: ${issue.message}`),
      })
      return
    }
    const previous = seen.get(parsed.data.id)
    if (previous) {
      errors.push({ line, id, messages: [`id duplicato (già alla riga ${previous})`] })
      return
    }
    seen.set(parsed.data.id, line)
    gifts.push(parsed.data)
  })
  return { gifts, errors }
}

function cell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/** Il catalogo come CSV (per partire dal catalogo esistente nel foglio). */
export function toCsv(gifts: readonly Gift[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  for (const g of gifts) {
    const values = CSV_COLUMNS.map((col) => {
      if ((ARCHETYPE_IDS as readonly string[]).includes(col)) return String(g.archetypes[col as keyof Gift['archetypes']])
      const v = g[col as keyof Gift]
      if (Array.isArray(v)) return v.join('|')
      if (v === null || v === undefined) return ''
      return String(v)
    })
    lines.push(values.map(cell).join(','))
  }
  return lines.join('\n') + '\n'
}

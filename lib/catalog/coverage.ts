import type { Gift } from '@/lib/domain/schemas'
import { BUDGET_BANDS, CATEGORIES, CATEGORY_IDS, type Category } from '@/lib/domain/vocabulary'

export const TARGET_PER_CELL = 8
export const PRICE_MAX_AGE_DAYS = 60

type Band = (typeof BUDGET_BANDS)[number]

/** Stessa regola del filtro di budget (prezzo d'ingresso +10%, tolleranza in basso). */
export function inBand(gift: Gift, band: Band): boolean {
  return gift.price_min <= band.max * 1.1 && gift.price_max >= band.min * 0.8
}

export type Cell = { band: Band; category: Category; count: number }

export function coverage(gifts: readonly Gift[]): Cell[] {
  const active = gifts.filter((g) => g.active)
  return BUDGET_BANDS.flatMap((band) =>
    CATEGORY_IDS.map((category) => ({ band, category, count: active.filter((g) => g.category === category && inBand(g, band)).length })),
  )
}

/** Le celle fascia × categoria più povere: la lista della spesa per chi cura il catalogo. */
export function poorestCells(gifts: readonly Gift[], n = 10): Cell[] {
  return coverage(gifts)
    .filter((c) => c.count < TARGET_PER_CELL)
    .sort((a, b) => a.count - b.count || BUDGET_BANDS.indexOf(a.band) - BUDGET_BANDS.indexOf(b.band))
    .slice(0, n)
}

export function describeCell(c: Cell): string {
  return `${CATEGORIES[c.category]} · ${c.band.label}: ${c.count} (ne servono ${TARGET_PER_CELL - c.count})`
}

/** Prodotti con prezzo mai verificato o verificato da più di 60 giorni. */
export function stalePrices(gifts: readonly Gift[], today = new Date()): { never: Gift[]; old: Array<{ gift: Gift; days: number }> } {
  const never: Gift[] = []
  const old: Array<{ gift: Gift; days: number }> = []
  for (const gift of gifts) {
    if (!gift.active) continue
    if (!gift.price_checked_at) {
      never.push(gift)
      continue
    }
    const days = Math.floor((today.getTime() - new Date(`${gift.price_checked_at}T00:00:00Z`).getTime()) / 86_400_000)
    if (days > PRICE_MAX_AGE_DAYS) old.push({ gift, days })
  }
  return { never, old: old.sort((a, b) => b.days - a.days) }
}

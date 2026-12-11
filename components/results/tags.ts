import type { Category } from '@/lib/domain/vocabulary'

/** Colori delle etichette di categoria (contrasto ≥ 4,5:1 sul proprio sfondo). */
export const TAG_COLORS: Record<Category, string> = {
  esperienza: 'bg-[#f1e8ff] text-[#4b2a7b]',
  oggetto: 'bg-[#e3f1ec] text-[#1f5a47]',
  fai_da_te: 'bg-[#ffe7df] text-[#8a3a2c]',
  da_gustare: 'bg-[#fff1c9] text-[#6b4e00]',
  personalizzato: 'bg-[#e6eeff] text-[#23408a]',
  digitale: 'bg-[#eceff3] text-[#334155]',
}

export function priceLabel(gift: { price_min: number; price_max: number }): string {
  return gift.price_min === gift.price_max ? `€${gift.price_min}` : `€${gift.price_min}–${gift.price_max}`
}

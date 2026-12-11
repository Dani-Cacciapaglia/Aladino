import type { Answers, Gift } from '@/lib/domain/schemas'
import { DEADLINE_ALLOWS } from '@/lib/domain/vocabulary'

export type RejectReason = 'inattivo' | 'prezzo' | 'esclusione' | 'relazione' | 'consegna'

/**
 * Il prezzo del regalo deve stare DENTRO il budget con una tolleranza del 10%
 * sul massimo. Si confronta il prezzo minimo del prodotto: un regalo 35–60 €
 * è valido per la fascia 20–50 € (lo si trova a 35 €), non per 0–20 €.
 */
export function fitsBudget(gift: Gift, answers: Pick<Answers, 'budget_min' | 'budget_max'>): boolean {
  const ceiling = answers.budget_max * 1.1
  const floor = answers.budget_min * 0.8
  return gift.price_min <= ceiling && gift.price_max >= floor
}

export function rejectReason(gift: Gift, answers: Answers): RejectReason | null {
  if (!gift.active) return 'inattivo'
  if (!fitsBudget(gift, answers)) return 'prezzo'
  if (gift.contains.some((tag) => answers.exclusions.includes(tag))) return 'esclusione'
  if (answers.exclusions.includes('esperienze') && gift.category === 'esperienza') return 'esclusione'
  if (gift.not_for.includes(answers.relation)) return 'relazione'
  if (!DEADLINE_ALLOWS[answers.deadline].includes(gift.delivery)) return 'consegna'
  return null
}

/** Filtri rigidi: nessun punteggio può riportare dentro un regalo scartato qui. */
export function hardFilter(gifts: readonly Gift[], answers: Answers) {
  const kept: Gift[] = []
  const rejected: Record<RejectReason, number> = { inattivo: 0, prezzo: 0, esclusione: 0, relazione: 0, consegna: 0 }
  for (const gift of gifts) {
    const reason = rejectReason(gift, answers)
    if (reason) rejected[reason] += 1
    else kept.push(gift)
  }
  return { kept, rejected }
}

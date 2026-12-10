import type { Gift, Profile, ScoreBreakdown } from '@/lib/domain/schemas'
import { contentWords } from './text'

/**
 * Pesi del punteggio. Sommano a 1. Sono il primo posto da toccare quando
 * l'evaluazione (npm run eval) o i dati di scarto dicono che qualcosa non va.
 */
export const WEIGHTS = {
  archetype: 0.34,
  interests: 0.3,
  risk: 0.16,
  occasion: 0.1,
  price: 0.1,
} as const

/** Quanto il regalo piace all'archetipo scelto (già 0–1 nel catalogo). */
function archetypeFit(gift: Gift, profile: Profile): number {
  return gift.archetypes[profile.answers.archetype]
}

/**
 * Interessi: sovrapposizione tra gli interessi estratti e quelli del regalo,
 * più un piccolo bonus per le parole del testo libero che compaiono nelle
 * keyword o nel nome del prodotto. Senza testo libero vale 0.5 per tutti
 * (neutro: non deve premiare né punire nessuno).
 */
function interestFit(gift: Gift, profile: Profile): number {
  if (profile.interests.length === 0 && profile.keywords.length === 0) return 0.5
  const overlap = gift.interests.filter((i) => profile.interests.includes(i)).length
  const interestPart = profile.interests.length === 0 ? 0 : Math.min(1, overlap / Math.min(2, profile.interests.length))
  const haystack = new Set(contentWords([gift.name, gift.description, ...gift.keywords].join(' ')))
  const wordHits = profile.keywords.filter((k) => haystack.has(k) || [...haystack].some((h) => h.startsWith(k.slice(0, 5)) && k.length >= 5)).length
  const wordPart = Math.min(1, wordHits / 2)
  return Math.min(1, 0.8 * interestPart + 0.4 * wordPart)
}

/** 1 se il rischio coincide, 0 a distanza 4. */
function riskFit(gift: Gift, profile: Profile): number {
  return 1 - Math.abs(gift.risk - profile.answers.risk) / 4
}

function occasionFit(gift: Gift, profile: Profile): number {
  if (gift.occasions.length === 0) return 0.6
  return gift.occasions.includes(profile.answers.occasion) ? 1 : 0.3
}

/** Premia i regali che usano bene il budget: né troppo sotto né al limite. */
function priceFit(gift: Gift, profile: Profile): number {
  const { budget_min, budget_max } = profile.answers
  const target = budget_min + (budget_max - budget_min) * 0.6
  const mid = (gift.price_min + gift.price_max) / 2
  const span = Math.max(1, budget_max - budget_min)
  return Math.max(0, 1 - Math.abs(mid - target) / span)
}

export function scoreGift(gift: Gift, profile: Profile): ScoreBreakdown {
  const archetype = archetypeFit(gift, profile)
  const interests = interestFit(gift, profile)
  const risk = riskFit(gift, profile)
  const occasion = occasionFit(gift, profile)
  const price = priceFit(gift, profile)
  const total =
    WEIGHTS.archetype * archetype +
    WEIGHTS.interests * interests +
    WEIGHTS.risk * risk +
    WEIGHTS.occasion * occasion +
    WEIGHTS.price * price
  const round = (n: number) => Math.round(n * 1000) / 1000
  return {
    archetype: round(archetype),
    interests: round(interests),
    risk: round(risk),
    occasion: round(occasion),
    price: round(price),
    total: round(total),
  }
}

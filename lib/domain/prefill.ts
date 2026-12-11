import {
  ARCHETYPE_IDS,
  BUDGET_BANDS,
  DEADLINE_IDS,
  EXCLUSION_IDS,
  OCCASION_IDS,
  RELATION_IDS,
  type Archetype,
  type Deadline,
  type Exclusion,
  type Occasion,
  type Relation,
} from './vocabulary'

export type BudgetId = (typeof BUDGET_BANDS)[number]['id']
export const BUDGET_IDS = BUDGET_BANDS.map((b) => b.id) as BudgetId[]

/**
 * Risposte precompilate del gioco, lette dall'URL (`/gioco?relazione=…`).
 * Servono alle pagine per occasione ("apri il gioco già compilato") e ai
 * link della home. Il nome e il testo libero NON passano mai dall'URL:
 * finirebbero nei log dei server e nella cronologia.
 */
export type Prefill = {
  relation?: Relation
  occasion?: Occasion
  deadline?: Deadline
  budget?: BudgetId
  archetype?: Archetype
  exclusions?: Exclusion[]
  risk?: number
}

const PARAM = {
  relation: 'relazione',
  occasion: 'occasione',
  deadline: 'entro',
  budget: 'budget',
  archetype: 'tipo',
  exclusions: 'evita',
  risk: 'rischio',
} as const

function oneOf<T extends string>(ids: readonly T[], value: string | null | undefined): T | undefined {
  return value != null && (ids as readonly string[]).includes(value) ? (value as T) : undefined
}

type ParamSource = { get(name: string): string | null }

/** Legge i parametri ignorando in silenzio quelli sconosciuti o malformati. */
export function parsePrefill(params: ParamSource): Prefill {
  const out: Prefill = {}
  const relation = oneOf(RELATION_IDS, params.get(PARAM.relation))
  const occasion = oneOf(OCCASION_IDS, params.get(PARAM.occasion))
  const deadline = oneOf(DEADLINE_IDS, params.get(PARAM.deadline))
  const budget = oneOf(BUDGET_IDS, params.get(PARAM.budget))
  const archetype = oneOf(ARCHETYPE_IDS, params.get(PARAM.archetype))
  if (relation) out.relation = relation
  if (occasion) out.occasion = occasion
  if (deadline) out.deadline = deadline
  if (budget) out.budget = budget
  if (archetype) out.archetype = archetype
  const evita = params.get(PARAM.exclusions)
  if (evita) {
    const xs = [...new Set(evita.split(',').map((x) => oneOf(EXCLUSION_IDS, x.trim())))].filter((x): x is Exclusion => Boolean(x))
    if (xs.length > 0) out.exclusions = xs
  }
  const risk = Number(params.get(PARAM.risk))
  if (Number.isInteger(risk) && risk >= 1 && risk <= 5) out.risk = risk
  return out
}

/** Costruisce il link `/gioco?…` per un insieme di risposte. */
export function prefillHref(prefill: Prefill): string {
  const q = new URLSearchParams()
  if (prefill.relation) q.set(PARAM.relation, prefill.relation)
  if (prefill.occasion) q.set(PARAM.occasion, prefill.occasion)
  if (prefill.deadline) q.set(PARAM.deadline, prefill.deadline)
  if (prefill.budget) q.set(PARAM.budget, prefill.budget)
  if (prefill.archetype) q.set(PARAM.archetype, prefill.archetype)
  if (prefill.exclusions?.length) q.set(PARAM.exclusions, prefill.exclusions.join(','))
  if (prefill.risk) q.set(PARAM.risk, String(prefill.risk))
  const s = q.toString()
  return s ? `/gioco?${s}` : '/gioco'
}

/**
 * Il primo passo del gioco a cui manca una risposta: chi arriva con il gioco
 * già compilato parte da lì (può sempre tornare indietro). Il passo 5
 * (esclusioni) e il 7 (dettaglio) sono facoltativi: se tutto il resto c'è,
 * si parte dal 7, dove il dettaglio personale fa la differenza.
 */
export function firstOpenStep(p: Prefill): number {
  if (!p.relation) return 1
  if (!p.occasion) return 2
  if (!p.budget) return 3
  if (!p.archetype) return 4
  if (!p.exclusions && !p.risk) return 5
  if (!p.risk) return 6
  return 7
}

export function budgetBand(id: BudgetId) {
  return BUDGET_BANDS.find((b) => b.id === id)!
}

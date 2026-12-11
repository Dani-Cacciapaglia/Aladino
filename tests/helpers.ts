import { AnswersSchema, type Answers, type AnswersInput, type Profile } from '@/lib/domain/schemas'
import { extractByRules } from '@/lib/matching/text'

export function answers(overrides: Partial<AnswersInput> = {}): Answers {
  return AnswersSchema.parse({
    relation: 'amico',
    occasion: 'compleanno',
    deadline: 'settimana',
    budget_min: 20,
    budget_max: 50,
    archetype: 'creativo',
    exclusions: [],
    risk: 3,
    ...overrides,
  })
}

export function profileFor(a: Answers): Profile {
  return { answers: a, ...extractByRules(a.free_text), extraction: a.free_text ? 'regole' : 'nessuna' }
}

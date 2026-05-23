import type { QuestionnaireAnswers } from '@/types'

export type UserProfile = {
  relation: string
  archetype: string
  season: string
  avoid_tags: string[]
  risk_score: number
  free_text?: string
  semanticProfile: string
}

export function buildProfile(answers: QuestionnaireAnswers): UserProfile {
  const semanticProfile = [
    answers.relation,
    answers.archetype,
    answers.season,
    answers.free_text ?? '',
    answers.avoid_tags.join(' '),
  ]
    .filter(Boolean)
    .join(' ')

  return {
    relation: answers.relation,
    archetype: answers.archetype,
    season: answers.season,
    avoid_tags: answers.avoid_tags,
    risk_score: answers.risk_score,
    free_text: answers.free_text,
    semanticProfile,
  }
}

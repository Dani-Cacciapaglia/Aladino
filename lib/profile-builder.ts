import type { QuestionnaireAnswers } from '@/types'

function describeRisk(risk_score: number): string {
  if (risk_score <= 3) {
    return 'bassa tolleranza al rischio'
  }
  if (risk_score <= 7) {
    return 'moderata tolleranza al rischio'
  }
  return 'alta tolleranza al rischio'
}

export function buildProfileText(answers: QuestionnaireAnswers): string {
  const avoidances = answers.avoid_tags.length > 0
    ? `Non interessato a: ${answers.avoid_tags.join(', ')}.`
    : ''

  const freeText = answers.free_text?.trim() ? `Informazioni personali: ${answers.free_text.trim()}.` : ''

  return [
    `Regalo per una persona ${answers.relation}.`,
    `Archetipo principale: ${answers.archetype}.`,
    `Stagione prevista: ${answers.season}.`,
    `Livello di rischio: ${describeRisk(answers.risk_score)} (${answers.risk_score}/10).`,
    avoidances,
    freeText,
  ]
    .filter(Boolean)
    .join(' ')
}

export function buildEmbeddingSource(answers: QuestionnaireAnswers): string {
  return buildProfileText(answers)
}

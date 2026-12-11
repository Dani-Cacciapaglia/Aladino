'use client'

import type { AnswersInput, FeedbackReason, MatchResponse } from '@/lib/domain/schemas'

const KEY = 'rdr:answers'
const RESULTS_KEY = 'rdr:results'

function read<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // modalità privata o storage pieno: il flusso continua comunque
  }
}

/** Le risposte restano nel browser (sessionStorage): niente account, niente cookie. */
export function saveAnswers(answers: AnswersInput): void {
  write(KEY, answers)
}

export function loadAnswers(): AnswersInput | null {
  return read<AnswersInput>(KEY)
}

/** Gli ultimi risultati mostrati, per il biglietto: restano solo in questa scheda. */
export type StoredResults = { recipient_name?: string; picks: MatchResponse['picks']; saved: string[] }

export function saveResults(results: StoredResults): void {
  write(RESULTS_KEY, results)
}

export function loadResults(): StoredResults | null {
  return read<StoredResults>(RESULTS_KEY)
}

export function track(body: { session_id: string; gift_id: string; signal: 'salvato' | 'scartato' | 'clic_negozio'; reason?: FeedbackReason }): void {
  const payload = JSON.stringify(body)
  // sendBeacon sopravvive alla navigazione verso il negozio
  if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
    navigator.sendBeacon('/api/feedback', new Blob([payload], { type: 'application/json' }))
    return
  }
  void fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true })
}

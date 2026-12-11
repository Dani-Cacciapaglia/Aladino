'use client'

import type { AnswersInput } from '@/lib/domain/schemas'

const KEY = 'rdr:answers'

/** Le risposte restano nel browser (sessionStorage): niente account, niente cookie. */
export function saveAnswers(answers: AnswersInput): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(answers))
  } catch {
    // modalità privata o storage pieno: il flusso continua comunque via URL
  }
}

export function loadAnswers(): AnswersInput | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as AnswersInput) : null
  } catch {
    return null
  }
}

export function track(body: { session_id: string; gift_id: string; signal: 'salvato' | 'scartato' | 'clic_negozio'; reason?: string }): void {
  const payload = JSON.stringify(body)
  // sendBeacon sopravvive alla navigazione verso il negozio
  if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
    navigator.sendBeacon('/api/feedback', new Blob([payload], { type: 'application/json' }))
    return
  }
  void fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true })
}

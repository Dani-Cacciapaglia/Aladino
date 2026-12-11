import { describe, expect, it } from 'vitest'
import { FEEDBACK_REASON_IDS, FeedbackSchema } from '@/lib/domain/schemas'
import { cardText } from '@/lib/share/card'
import { parseShareIds } from '@/lib/share/ids'

describe('condivisione', () => {
  it('l’immagine accetta solo id validi, senza doppioni, massimo 5', () => {
    expect(parseShareIds('a-b-c,a-b-c,Giulia,<script>,xx,uno,due,tre,quattro,cinque')).toEqual(['a-b-c', 'uno', 'due', 'tre', 'quattro'])
    expect(parseShareIds(null)).toEqual([])
  })

  it('il biglietto toglie il riferimento a chi regala', () => {
    expect(cardText('Hai scritto «disegna sempre»: un corso da seguire la sera.')).toBe('Un corso da seguire la sera.')
    expect(cardText('Tre ore al tornio.')).toBe('Tre ore al tornio.')
  })
})

describe('perché no', () => {
  it('ogni motivo mostrato è accettato da /api/feedback', () => {
    for (const reason of FEEDBACK_REASON_IDS) {
      expect(FeedbackSchema.safeParse({ session_id: '12345678', gift_id: 'abc', signal: 'scartato', reason }).success).toBe(true)
    }
    expect(FeedbackSchema.safeParse({ session_id: '12345678', gift_id: 'abc', signal: 'scartato', reason: 'brutto' }).success).toBe(false)
  })
})

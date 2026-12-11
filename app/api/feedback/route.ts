import { NextResponse } from 'next/server'
import { z } from 'zod'
import { FeedbackSchema } from '@/lib/domain/schemas'
import { saveEvent } from '@/lib/server/db'
import { log } from '@/lib/server/log'
import { allow, clientIp } from '@/lib/server/rate-limit'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!allow(`fb:${clientIp(request.headers)}`, 60)) {
    return NextResponse.json({ error: 'Troppe richieste' }, { status: 429 })
  }
  const parsed = FeedbackSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Segnale non valido', details: z.flattenError(parsed.error) }, { status: 400 })
  }
  try {
    const stored = await saveEvent(parsed.data)
    return NextResponse.json({ ok: true, stored })
  } catch (error) {
    log.error('api.feedback', error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}

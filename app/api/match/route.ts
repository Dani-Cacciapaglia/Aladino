import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AnswersSchema } from '@/lib/domain/schemas'
import { log } from '@/lib/server/log'
import { match } from '@/lib/server/match-service'
import { allow, clientIp } from '@/lib/server/rate-limit'

export const runtime = 'nodejs'

const BodySchema = z.object({
  answers: AnswersSchema,
  exclude_ids: z.array(z.string().max(80)).max(50).default([]),
})

export async function POST(request: Request) {
  if (!allow(clientIp(request.headers))) {
    return NextResponse.json({ error: 'Troppe richieste: riprova tra un minuto.' }, { status: 429 })
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON non valido' }, { status: 400 })
  }
  const parsed = BodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Risposte non valide', details: z.flattenError(parsed.error) }, { status: 400 })
  }
  try {
    const result = await match(parsed.data.answers, parsed.data.exclude_ids)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    log.error('api.match', error)
    return NextResponse.json({ error: 'Il Re ha avuto un mancamento. Riprova tra poco.' }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import { bundledCatalog } from '@/lib/catalog/load'
import { db } from '@/lib/server/db'
import { getEnv, hasLlm } from '@/lib/server/env'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Stato del servizio. Chiamato anche dal job pianificato che tiene sveglio
 * Supabase (il piano gratuito va in pausa dopo 7 giorni senza attività).
 */
export async function GET() {
  const client = db()
  let database: 'non_configurato' | 'ok' | 'errore' = 'non_configurato'
  if (client) {
    const { error } = await client.rpc('ping')
    database = error ? 'errore' : 'ok'
  }
  return NextResponse.json({
    ok: database !== 'errore',
    database,
    llm: hasLlm(getEnv()) ? 'configurato' : 'demo',
    catalog_bundled: bundledCatalog().length,
  })
}

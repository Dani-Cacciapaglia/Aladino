import { z } from 'zod'
import catalogJson from '@/data/catalog.json'
import { GiftSchema, type Gift } from '@/lib/domain/schemas'

export const CatalogSchema = z.array(GiftSchema).superRefine((gifts, ctx) => {
  const seen = new Set<string>()
  gifts.forEach((g, i) => {
    if (seen.has(g.id)) ctx.addIssue({ code: 'custom', message: `id duplicato: ${g.id}`, path: [i, 'id'] })
    seen.add(g.id)
  })
})

let bundled: Gift[] | undefined

/** Catalogo incluso nel codice (data/catalog.json), validato una volta sola. */
export function bundledCatalog(): Gift[] {
  bundled ??= CatalogSchema.parse(catalogJson)
  return bundled
}

type CacheEntry = { gifts: Gift[]; loadedAt: number }
let remote: CacheEntry | undefined
const TTL_MS = 10 * 60 * 1000

/**
 * Il catalogo intero sta in memoria: con poche migliaia di prodotti è più
 * veloce filtrare in TypeScript che interrogare il database a ogni richiesta.
 * `loader` legge da Supabase; se fallisce si torna al catalogo incluso.
 */
export async function getCatalog(loader?: () => Promise<unknown[]>): Promise<{ gifts: Gift[]; source: 'database' | 'file' }> {
  if (!loader) return { gifts: bundledCatalog(), source: 'file' }
  if (remote && Date.now() - remote.loadedAt < TTL_MS) return { gifts: remote.gifts, source: 'database' }
  try {
    const rows = await loader()
    const gifts = CatalogSchema.parse(rows)
    if (gifts.length === 0) return { gifts: bundledCatalog(), source: 'file' }
    remote = { gifts, loadedAt: Date.now() }
    return { gifts, source: 'database' }
  } catch {
    return { gifts: remote?.gifts ?? bundledCatalog(), source: remote ? 'database' : 'file' }
  }
}

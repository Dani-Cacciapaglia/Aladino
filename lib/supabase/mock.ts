import fs from 'fs'
import path from 'path'
import { env } from '@/lib/env'
import type { GiftRow, GiftInsert } from '@/types'

const samplePath = path.join(process.cwd(), 'data', 'sample-catalog.json')
let sampleCatalog: GiftRow[] | null = null

function loadSampleFromFile() {
  try {
    const raw = fs.readFileSync(samplePath, 'utf-8')
    return JSON.parse(raw) as any[]
  } catch (err) {
    return []
  }
}

async function loadSample() {
  if (sampleCatalog) return sampleCatalog

  // If the developer enabled the JSON API, prefer fetching from it for richer behavior
  if ((env as any).PROTOTYPE_USE_JSON_API === '1') {
    try {
      const res = await fetch('http://localhost:5454/catalog')
      if (res.ok) {
        const arr = (await res.json()) as any[]
        sampleCatalog = arr.map((item, i) => ({
          id: String(item.id ?? i + 1),
          name: item.name,
          description: item.description,
          category: item.category,
          subcategory: item.subcategory ?? null,
          price_min: item.price_min,
          price_max: item.price_max,
          archetype_scores: item.archetype_scores,
          risk_level: item.risk_level,
          avoid_tags: item.avoid_tags ?? [],
          season_affinity: item.season_affinity ?? [],
          affiliate_url: item.affiliate_url ?? null,
          image_url: item.image_url ?? null,
          active: true,
          created_at: new Date().toISOString(),
        }))
        return sampleCatalog
      }
    } catch (err) {
      // ignore and fallback to file
    }
  }

  const arr = loadSampleFromFile()
  sampleCatalog = arr.map((item, i) => ({
    id: String(i + 1),
    name: item.name,
    description: item.description,
    category: item.category,
    subcategory: item.subcategory ?? null,
    price_min: item.price_min,
    price_max: item.price_max,
    archetype_scores: item.archetype_scores,
    risk_level: item.risk_level,
    avoid_tags: item.avoid_tags ?? [],
    season_affinity: item.season_affinity ?? [],
    affiliate_url: item.affiliate_url ?? null,
    image_url: item.image_url ?? null,
    active: true,
    created_at: new Date().toISOString(),
  }))
  return sampleCatalog
}

function createChain(data: GiftRow[]) {
  return {
    select(selectStr?: string) {
      return this
    },
    async in(column: string, values: string[]) {
      // return rows matching by name when column is 'name'
      if (column === 'name') {
        const matched = data.filter((row) => values.map((v) => v.trim().toLowerCase()).includes(row.name.trim().toLowerCase()))
        return { data: matched.map((r) => ({ name: r.name })), error: null }
      }
      return { data: [], error: null }
    },
    async insert(inserts: GiftInsert[]) {
      // pretend insert succeeded
      return { data: inserts.map((i, idx) => ({ id: String(1000 + idx), ...i })), error: null }
    },
    // basic from select for listing
    order() {
      return this
    },
    limit() {
      return this
    },
  }
}

export function createMockSupabase() {
  return {
    from(table: string) {
      // return an object that resolves to the sample data
      const get = async () => {
        const data = await loadSample()
        return createChain(data)
      }

      // Expose methods similar to supabase client: caller will usually chain .from(...).select() or .from(...).insert()
      // We return a proxy that resolves async methods when called.
      const proxy = new Proxy(
        {},
        {
          get(_, prop) {
            return async (...args: any[]) => {
              const chain = await get()
                  // @ts-ignore
                  const fn = chain[prop as keyof typeof chain]
                  if (typeof fn === 'function') return (fn as any).apply(chain, args)
                  return fn
            }
          },
        },
      )

      return proxy as any
    },
  }
}

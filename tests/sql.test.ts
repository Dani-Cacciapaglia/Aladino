import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { vector } from '@electric-sql/pglite-pgvector'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { bundledCatalog } from '@/lib/catalog/load'

/**
 * Esegue la migrazione vera su un Postgres in memoria (PGlite + pgvector):
 * verifica che lo schema si crei, sia rieseguibile e accetti il catalogo.
 */
const migration = readFileSync('supabase/migrations/0001_init.sql', 'utf8')
// PGlite non ha i ruoli di Supabase: li creiamo per far passare le policy.
const supabaseRoles = `
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;`

let db: PGlite

beforeAll(async () => {
  db = await PGlite.create({ extensions: { vector } })
  await db.exec(supabaseRoles)
  await db.exec(migration)
})

afterAll(async () => {
  await db.close()
})

async function insertGift(g: ReturnType<typeof bundledCatalog>[number]) {
  await db.query(
    `insert into public.gifts (id, name, description, category, price_min, price_max, archetypes, risk, contains,
       interests, not_for, occasions, delivery, fallback_pitch, keywords, affiliate_url, merchant, image_url, active)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
     on conflict (id) do nothing`,
    [
      g.id, g.name, g.description, g.category, g.price_min, g.price_max, JSON.stringify(g.archetypes), g.risk,
      g.contains, g.interests, g.not_for, g.occasions, g.delivery, g.fallback_pitch, g.keywords,
      g.affiliate_url, g.merchant, g.image_url, g.active,
    ],
  )
}

describe('migrazione SQL', () => {
  it('è rieseguibile senza errori', async () => {
    await expect(db.exec(migration)).resolves.toBeDefined()
  })

  it('accetta tutto il catalogo incluso', async () => {
    for (const g of bundledCatalog()) await insertGift(g)
    const { rows } = await db.query<{ n: number }>('select count(*)::int as n from public.gifts')
    expect(rows[0]!.n).toBe(bundledCatalog().length)
  })

  it('rifiuta una esclusione fuori vocabolario', async () => {
    const g = { ...bundledCatalog()[0]!, id: 'prova-tag-sbagliato', contains: ['razzi'] as never }
    await expect(insertGift(g)).rejects.toThrow(/check/i)
  })

  it('rifiuta un prezzo massimo sotto il minimo', async () => {
    const g = { ...bundledCatalog()[0]!, id: 'prova-prezzo', price_min: 50, price_max: 10 }
    await expect(insertGift(g)).rejects.toThrow(/price_range/)
  })

  it('la ricerca testuale italiana riconosce le radici (in OR, non in AND)', async () => {
    // plainto_tsquery mette i termini in AND: "ceramiche fatte al tornio" troverebbe solo
    // i prodotti con TUTTE le parole. Per le parole chiave serve l'OR, ordinato per rango.
    const orQuery = `replace(plainto_tsquery('italian', $1)::text, '&', '|')::tsquery`
    const { rows } = await db.query<{ id: string }>(
      `select id from public.gifts where search @@ ${orQuery} order by ts_rank(search, ${orQuery}) desc, id`,
      ['ceramiche fatte al tornio'],
    )
    // "tornite" e "fatta a mano" fanno salire anche le tazzine: le radici funzionano davvero
    expect(rows.slice(0, 2).map((r) => r.id).sort()).toEqual(['corso-ceramica-tornio-due', 'tazza-artigianale-caffe'])
  })

  it('accetta un embedding a 384 dimensioni e calcola la distanza coseno', async () => {
    const v = `[${Array.from({ length: 384 }, (_, i) => (i % 7) / 7).join(',')}]`
    await db.query('update public.gifts set embedding = $1::vector where id = $2', [v, 'corso-ceramica-tornio-due'])
    const { rows } = await db.query<{ d: number }>(
      'select (embedding <=> $1::vector) as d from public.gifts where id = $2',
      [v, 'corso-ceramica-tornio-due'],
    )
    expect(rows[0]!.d).toBeCloseTo(0, 5)
  })

  it('statistiche e pulizia funzionano', async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.sessions (relation, occasion, deadline, budget_min, budget_max, archetype, risk, extraction)
       values ('amico','compleanno','settimana',20,50,'creativo',3,'regole') returning id`,
    )
    const sessionId = rows[0]!.id
    await db.query(`insert into public.events (session_id, gift_id, signal) values ($1,'kit-shibori-indaco','mostrato'), ($1,'kit-shibori-indaco','clic_negozio')`, [sessionId])
    const stats = await db.query<{ click_rate: string }>(`select click_rate from public.gift_stats where id = 'kit-shibori-indaco'`)
    expect(Number(stats.rows[0]!.click_rate)).toBe(1)
    const purged = await db.query<{ n: number }>('select public.purge_old_sessions(0) as n')
    expect(purged.rows[0]!.n).toBeGreaterThanOrEqual(1)
  })
})

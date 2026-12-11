/**
 * Carica data/catalog.json su Supabase (upsert per id).
 * Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed
 * Prima esegui supabase/migrations/0001_init.sql nell'editor SQL di Supabase.
 */
import { createClient } from '@supabase/supabase-js'
import { bundledCatalog } from '@/lib/catalog/load'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Servono SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (vedi .env.example).')
  process.exit(1)
}

const gifts = bundledCatalog()
const client = createClient(url, key, { auth: { persistSession: false } })
const { error } = await client.from('gifts').upsert(gifts, { onConflict: 'id' })
if (error) {
  console.error('Caricamento fallito:', error.message)
  process.exit(1)
}
console.log(`Catalogo caricato: ${gifts.length} prodotti.`)

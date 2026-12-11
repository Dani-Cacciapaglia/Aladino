/**
 * Importa il catalogo da un CSV (es. esportato da Google Sheets) in data/catalog.json.
 *
 *   npm run catalog:import -- prodotti.csv               unisce: aggiorna gli id presenti, aggiunge i nuovi
 *   npm run catalog:import -- prodotti.csv --sostituisci  il CSV diventa l'intero catalogo
 *   npm run catalog:import -- prodotti.csv --prova        controlla e basta, non scrive nulla
 *
 * Formato: vedi data/catalog-template.csv e lib/catalog/csv.ts. Se anche una
 * sola riga ha errori non scrive nulla ed elenca gli errori riga per riga.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { CatalogSchema } from '@/lib/catalog/load'
import { importCsv } from '@/lib/catalog/csv'
import catalogJson from '@/data/catalog.json'

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--'))
const replace = args.includes('--sostituisci')
const dryRun = args.includes('--prova')
if (!file) {
  console.error('Uso: npm run catalog:import -- <file.csv> [--sostituisci] [--prova]')
  process.exit(1)
}

const { gifts, errors } = importCsv(readFileSync(file, 'utf8'))
if (errors.length > 0) {
  console.error(`${errors.length} righe con errori (nulla è stato scritto):\n`)
  for (const e of errors) {
    console.error(`Riga ${e.line}${e.id ? ` (${e.id})` : ''}:`)
    for (const m of e.messages) console.error(`  - ${m}`)
  }
  process.exit(1)
}

const current = CatalogSchema.parse(catalogJson)
const incoming = new Map(gifts.map((g) => [g.id, g]))
const next = replace ? gifts : [...current.map((g) => incoming.get(g.id) ?? g), ...gifts.filter((g) => !current.some((c) => c.id === g.id))]
const added = gifts.filter((g) => !current.some((c) => c.id === g.id)).length
const updated = gifts.length - added
const removed = replace ? current.filter((c) => !incoming.has(c.id)).length : 0

const final = CatalogSchema.parse(next)
console.log(`CSV valido: ${gifts.length} righe → ${added} nuovi, ${updated} aggiornati${replace ? `, ${removed} tolti` : ''}. Catalogo: ${final.length} prodotti.`)
if (dryRun) {
  console.log('Modalità prova: data/catalog.json non è stato toccato.')
} else {
  writeFileSync('data/catalog.json', JSON.stringify(final, null, 2) + '\n')
  console.log('Scritto data/catalog.json. Ora: npm run catalog:check')
}

/**
 * Esporta data/catalog.json in CSV, da importare in Google Sheets come punto di partenza.
 *   npm run catalog:export -- catalogo.csv
 */
import { writeFileSync } from 'node:fs'
import { bundledCatalog } from '@/lib/catalog/load'
import { toCsv } from '@/lib/catalog/csv'

const file = process.argv[2] ?? 'catalogo.csv'
writeFileSync(file, toCsv(bundledCatalog()))
console.log(`Esportati ${bundledCatalog().length} prodotti in ${file}.`)

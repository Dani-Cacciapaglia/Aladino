import { readFile } from 'fs/promises'
import { join } from 'path'
import { seedCatalog } from '@/lib/catalog-seed'

async function main() {
  const catalogPath = join(process.cwd(), 'data', 'sample-catalog.json')
  const catalogRaw = await readFile(catalogPath, 'utf8')
  const catalog = JSON.parse(catalogRaw)

  const result = await seedCatalog(catalog)
  console.log(`Catalog seeding complete: inserted=${result.inserted}, skipped=${result.skipped}`)
}

main().catch((error) => {
  console.error('Seed script failed', error)
  process.exit(1)
})

import { seedCatalog } from '@/lib/catalog-seed'

async function main() {
  console.log('Seed catalog script placeholder. Implement embedding generation and Supabase upload.')
  await seedCatalog([])
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

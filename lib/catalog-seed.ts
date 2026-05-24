import { z } from 'zod'
import type { GiftCategory, ArchetypeScores, Vector, GiftInsert } from '@/types'
import { supabaseAdmin } from '@/lib/supabase'
import { embedBatch } from '@/lib/openai/embeddings'

const CatalogProductSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(['experience', 'object', 'digital', 'consumable', 'personalized']),
  subcategory: z.string().min(1).optional(),
  price_min: z.number().min(0),
  price_max: z.number().min(0),
  archetype_scores: z.object({
    explorer: z.number().min(0).max(1),
    creator: z.number().min(0).max(1),
    strategist: z.number().min(0).max(1),
    caretaker: z.number().min(0).max(1),
    dreamer: z.number().min(0).max(1),
  }),
  risk_level: z.number().int().min(1).max(5),
  avoid_tags: z.array(z.string()).optional().default([]),
  season_affinity: z.array(z.enum(['spring', 'summer', 'autumn', 'winter'])).optional().default([]),
  affiliate_url: z.string().url().optional(),
  image_url: z.string().url().optional(),
  embedding_source: z.string().min(1),
})

export type CatalogProduct = z.infer<typeof CatalogProductSchema>

function normalizeProductName(name: string): string {
  return name.trim().toLowerCase()
}

function validateProducts(products: unknown[]): CatalogProduct[] {
  return products.map((product) => CatalogProductSchema.parse(product))
}

export async function seedCatalog(products: unknown[]): Promise<{ inserted: number; skipped: number }> {
  const validatedProducts = validateProducts(products)
  const uniqueMap = new Map<string, CatalogProduct>()

  for (const product of validatedProducts) {
    const key = normalizeProductName(product.name)
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, product)
    }
  }

  const uniqueProducts = Array.from(uniqueMap.values())
  const embeddings = await embedBatch(uniqueProducts.map((item) => item.embedding_source))

  const existingNames = await fetchExistingGiftNames(uniqueProducts.map((item) => item.name))
  const inserts: GiftInsert[] = []

  for (let index = 0; index < uniqueProducts.length; index += 1) {
    const product = uniqueProducts[index]
    if (existingNames.has(product.name.trim().toLowerCase())) {
      continue
    }

    inserts.push({
      name: product.name,
      description: product.description,
      category: product.category as GiftCategory,
      subcategory: product.subcategory ?? null,
      price_min: product.price_min,
      price_max: product.price_max,
      archetype_scores: product.archetype_scores as ArchetypeScores,
      risk_level: product.risk_level,
      avoid_tags: product.avoid_tags,
      season_affinity: product.season_affinity,
      embedding: embeddings[index],
      affiliate_url: product.affiliate_url ?? null,
      image_url: product.image_url ?? null,
      active: true,
    })
  }

  if (inserts.length === 0) {
    return { inserted: 0, skipped: validatedProducts.length }
  }

  const { error } = await supabaseAdmin.from('gifts').insert(inserts)
  if (error) {
    throw new Error(`Supabase insert failed: ${error.message}`)
  }

  return {
    inserted: inserts.length,
    skipped: validatedProducts.length - inserts.length,
  }
}

async function fetchExistingGiftNames(names: string[]): Promise<Set<string>> {
  const normalized = names.map((name) => name.trim().toLowerCase())
  const { data, error } = await supabaseAdmin
    .from('gifts')
    .select('name')
    .in('name', names)

  if (error) {
    throw new Error(`Failed to query existing gift names: ${error.message}`)
  }

  const existing = new Set<string>()
  data?.forEach((row: any) => {
    if (typeof row.name === 'string') {
      existing.add(row.name.trim().toLowerCase())
    }
  })

  return existing
}

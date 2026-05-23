import type { Gift } from '@/types'

export const catalogSeed: Array<Omit<Gift, 'id' | 'created_at' | 'active'>> = []

export function formatEmbeddingSource(item: Omit<Gift, 'id' | 'created_at' | 'active'> & { embedding_source: string }) {
  return {
    ...item,
    embedding_source: item.embedding_source,
  }
}

export async function seedCatalog(items: Array<ReturnType<typeof formatEmbeddingSource>>) {
  // TODO: generate embeddings and insert into Supabase gifts table.
  return items
}

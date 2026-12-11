import type { MetadataRoute } from 'next'
import { ideaPages } from '@/lib/pages/ideas'
import { siteUrl } from '@/lib/site/url'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/idee`, changeFrequency: 'weekly', priority: 0.8 },
    ...ideaPages().map((p) => ({ url: `${base}/idee/${p.slug}`, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ]
}

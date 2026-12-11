import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site/url'

export default function robots(): MetadataRoute.Robots {
  return {
    // Gioco, risultati e biglietto sono personali: non vanno indicizzati.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/gioco', '/risultati', '/biglietto'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}

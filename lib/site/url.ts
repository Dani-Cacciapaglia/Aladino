/**
 * Indirizzo pubblico del sito, per link assoluti (sitemap, Open Graph, JSON-LD).
 * NEXT_PUBLIC_SITE_URL in produzione; su Vercel ripiega sull'URL del deploy.
 */
export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
    'http://localhost:3000'
  return raw.replace(/\/+$/, '')
}

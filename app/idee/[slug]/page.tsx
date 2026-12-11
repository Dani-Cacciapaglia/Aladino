import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Crown } from '@/components/brand/Crown'
import { priceLabel, TAG_COLORS } from '@/components/results/tags'
import { CATEGORIES } from '@/lib/domain/vocabulary'
import { ideaPage, ideaPages, pageGameHref, pagePicks } from '@/lib/pages/ideas'
import { siteUrl } from '@/lib/site/url'

export const dynamicParams = false

export function generateStaticParams() {
  return ideaPages().map((p) => ({ slug: p.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = ideaPage((await params).slug)
  if (!page) return {}
  const description = page.intro.split('. ').slice(0, 2).join('. ').slice(0, 160)
  return {
    title: `${page.title} — Il Re dei Regali`,
    description,
    alternates: { canonical: `/idee/${page.slug}` },
    openGraph: { title: page.title, description, type: 'article', locale: 'it_IT', url: `/idee/${page.slug}` },
  }
}

export default async function IdeaPage({ params }: Props) {
  const page = ideaPage((await params).slug)
  if (!page) notFound()
  const picks = pagePicks(page)
  const gameHref = pageGameHref(page)
  const others = ideaPages().filter((p) => p.slug !== page.slug).slice(0, 6)

  // Dati strutturati: un elenco di prodotti, con fascia di prezzo indicativa.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page.title,
    url: `${siteUrl()}/idee/${page.slug}`,
    numberOfItems: picks.length,
    itemListElement: picks.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: p.gift.name,
        description: p.gift.description,
        category: CATEGORIES[p.gift.category],
        ...(p.gift.image_url ? { image: p.gift.image_url } : {}),
        offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: p.gift.price_min, highPrice: p.gift.price_max, ...(p.gift.affiliate_url ? { url: p.gift.affiliate_url } : {}) },
      },
    })),
  }

  return (
    <main className="min-h-dvh bg-crema">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <header className="bg-notte text-crema">
        <nav className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-5" aria-label="Principale">
          <Link href="/" className="flex items-center gap-2.5 text-crema">
            <Crown className="text-corona" size={30} />
            <span className="font-display text-lg font-extrabold tracking-tight">Il Re dei Regali</span>
          </Link>
          <Link href="/idee" className="text-[15px] text-lilla hover:text-corona">
            Tutte le idee
          </Link>
        </nav>
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-5 pb-12 pt-6">
          <p className="self-start rounded-full bg-corona/15 px-3.5 py-2 text-sm font-semibold text-corona">{page.title}</p>
          <h1 className="text-[clamp(34px,5vw,52px)] font-extrabold leading-[1.02]">{page.h1}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-lilla">{page.intro}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={gameHref} className="rounded-full bg-fiocco px-7 py-4 text-lg font-bold text-notte hover:brightness-110">
              Rendile più sue: fai il gioco
            </Link>
            <span className="text-sm text-lilla-2">Risposte già compilate: aggiungi solo quello che sai.</span>
          </div>
        </div>
      </header>

      <section className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-10" aria-labelledby="scelte">
        <h2 id="scelte" className="px-1 text-[28px] font-extrabold">Le cinque scelte del Re</h2>
        <ol className="flex flex-col gap-3.5">
          {picks.map((p, i) => (
            <li key={p.gift.id} className="flex flex-col gap-2.5 rounded-carta border-[1.5px] border-sabbia bg-white p-[18px]">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${TAG_COLORS[p.gift.category]}`}>
                  {i + 1} · {CATEGORIES[p.gift.category]}
                  {p.is_wildcard ? ' · jolly' : ''}
                </span>
                <span className="text-sm font-semibold text-inchiostro">{priceLabel(p.gift)}</span>
              </div>
              <h3 className="text-xl font-bold leading-tight">{p.gift.name}</h3>
              <p className="text-[15px] leading-relaxed text-inchiostro">{p.gift.fallback_pitch}</p>
              <p className="text-sm leading-relaxed text-inchiostro/90">{p.gift.description}</p>
              {p.gift.affiliate_url && (
                <a href={p.gift.affiliate_url} target="_blank" rel="sponsored noopener" className="flex min-h-11 items-center justify-center rounded-[14px] bg-notte text-[15px] font-semibold text-crema">
                  Vai al negozio{p.gift.merchant ? ` · ${p.gift.merchant}` : ''}
                </a>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-col items-center gap-3 rounded-carta bg-notte px-6 py-8 text-center text-crema">
          <p className="font-display text-2xl font-extrabold">Nessuna ti convince?</p>
          <p className="max-w-md text-lilla">Queste valgono per tanti. Con un dettaglio che conosci solo tu, il Re sceglie per quella persona.</p>
          <Link href={gameHref} className="rounded-full bg-fiocco px-6 py-3.5 font-bold text-notte hover:brightness-110">
            Fai il gioco in 90 secondi
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-14" aria-labelledby="altre">
        <h2 id="altre" className="mb-4 text-xl font-bold">Altre idee</h2>
        <ul className="flex flex-wrap gap-2.5">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/idee/${o.slug}`} className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-notte bg-white px-4 text-[15px] font-semibold hover:bg-notte hover:text-crema">
                {o.title}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-xs leading-relaxed text-inchiostro">
          Alcuni link sono affiliati: se acquisti riceviamo una piccola commissione, che non cambia il prezzo né l’ordine dei consigli. Prezzi indicativi.
        </p>
      </section>
    </main>
  )
}

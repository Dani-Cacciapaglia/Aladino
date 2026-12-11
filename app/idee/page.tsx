import type { Metadata } from 'next'
import Link from 'next/link'
import { Crown } from '@/components/brand/Crown'
import { ideaPages } from '@/lib/pages/ideas'

export const metadata: Metadata = {
  title: 'Idee regalo per occasione — Il Re dei Regali',
  description: 'Idee regalo scelte dal Re per occasioni e persone precise: Secret Santa, laurea, anniversario, nonni, ultimo minuto. Ognuna con il suo perché.',
  alternates: { canonical: '/idee' },
}

export default function IdeePage() {
  return (
    <main className="min-h-dvh bg-crema">
      <header className="bg-notte text-crema">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-5 pb-12 pt-6">
          <Link href="/" className="flex items-center gap-2.5 self-start text-crema">
            <Crown className="text-corona" size={30} />
            <span className="font-display text-lg font-extrabold tracking-tight">Il Re dei Regali</span>
          </Link>
          <h1 className="pt-6 text-[clamp(34px,5vw,52px)] font-extrabold leading-[1.02]">Idee pronte, per chi ha fretta</h1>
          <p className="max-w-2xl text-lg text-lilla">Cinque regali per ogni situazione, già scelti dal Re. Per una scelta su misura, il gioco resta la strada migliore.</p>
        </div>
      </header>
      <ul className="mx-auto grid max-w-3xl grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3.5 px-4 py-10">
        {ideaPages().map((p) => (
          <li key={p.slug}>
            <Link href={`/idee/${p.slug}`} className="flex h-full flex-col gap-2 rounded-carta border-[1.5px] border-sabbia bg-white p-5 hover:border-notte">
              <span className="font-display text-lg font-bold leading-tight">{p.title}</span>
              <span className="text-sm leading-relaxed text-inchiostro">{p.h1}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

import Link from 'next/link'
import { Crown } from '@/components/brand/Crown'
import { OCCASIONS, type Occasion } from '@/lib/domain/vocabulary'
import { ideaPages } from '@/lib/pages/ideas'

const HIGHLIGHTED: Occasion[] = ['natale', 'compleanno', 'anniversario', 'laurea', 'secret_santa', 'festa_mamma']

const OATH = [
  'Niente tazze “Il papà più bello del mondo”',
  'Niente buoni generici “tanto sceglie lui”',
  'Niente regalo che andrebbe bene a chiunque',
  'Niente idee introvabili o inventate',
]

const STEPS = [
  { n: '1', title: 'Racconti la persona', text: 'Relazione, che tipo è, cosa non sopporta, quanto vuoi rischiare. Carte da toccare, non caselle da riempire.' },
  { n: '2', title: 'Il Re scarta il banale', text: 'Filtriamo budget, tempi e anti-regali, poi scegliamo cinque idee diverse tra loro: mai tre libri di fila.' },
  { n: '3', title: 'Scegli o scambia', text: 'Ogni idea ha il suo perché. Non ti convince? Scartala e il Re ne propone un’altra.' },
]

export default function Home() {
  return (
    <main>
      <header className="bg-notte text-crema">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5" aria-label="Principale">
          <Link href="/" className="flex items-center gap-2.5 text-crema no-underline">
            <Crown className="text-corona" size={34} />
            <span className="font-display text-[22px] font-extrabold tracking-tight">Il Re dei Regali</span>
          </Link>
          <div className="flex flex-wrap items-center gap-6 text-[15px]">
            <a href="#come" className="text-lilla hover:text-corona">Come funziona</a>
            <Link href="/idee" className="text-lilla hover:text-corona">Idee pronte</Link>
            <Link href="/gioco" className="rounded-full bg-fiocco px-5 py-3 font-semibold text-notte hover:brightness-110">
              Inizia
            </Link>
          </div>
        </nav>

        <section className="mx-auto flex max-w-6xl flex-wrap items-center gap-14 px-6 pb-24 pt-12">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-6">
            <p className="self-start rounded-full bg-corona/15 px-3.5 py-2 text-sm font-semibold text-corona">
              Sette domande · circa 90 secondi · gratis
            </p>
            <h1 className="text-[clamp(44px,6vw,76px)] font-extrabold leading-[0.98] tracking-[-0.035em]">
              Smetti di regalare cose a caso.
            </h1>
            <p className="max-w-xl text-xl leading-relaxed text-lilla">
              Raccontaci chi è. Ti diamo cinque regali scelti per quella persona — e il motivo per cui le piaceranno davvero.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/gioco" className="rounded-full bg-fiocco px-8 py-[18px] text-lg font-bold text-notte hover:brightness-110">
                Trova il regalo giusto
              </Link>
              <a href="#esempio" className="px-2 py-[18px] font-medium text-crema underline-offset-4 hover:underline">
                Guarda un esempio →
              </a>
            </div>
          </div>

          <figure id="esempio" className="flex min-w-0 flex-[1_1_360px] flex-col gap-3.5" aria-label="Esempio di risultato">
            <div className="-rotate-[1.5deg] rounded-[28px] bg-crema p-7 text-notte shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
              <p className="mb-1.5 text-[13px] font-semibold uppercase tracking-wider text-fiocco-scuro">Per Giulia · sorella · 50–100 €</p>
              <h2 className="mb-3 text-[28px] font-bold leading-tight">Corso di ceramica al tornio per due</h2>
              <p className="mb-5 leading-relaxed text-inchiostro">
                Ti ha raccontato tre volte del video sul kintsugi: tre ore al tornio trasformano quella fissazione in un pezzo
                suo. E il secondo posto è per te.
              </p>
              <div className="flex flex-wrap gap-2 text-[13px] font-semibold">
                <span className="rounded-full bg-[#f1e8ff] px-3 py-1.5 text-[#4b2a7b]">Esperienza</span>
                <span className="rounded-full bg-[#ffe7df] px-3 py-1.5 text-[#8a3a2c]">Sorprendente</span>
              </div>
            </div>
            <figcaption className="mx-6 rotate-[1.2deg] rounded-[22px] bg-[#3a2758] px-5 py-4 text-[15px] text-lilla">
              + altre 4 idee, tutte di categoria diversa
            </figcaption>
          </figure>
        </section>
      </header>

      <section id="come" className="mx-auto max-w-6xl px-6 pb-16 pt-24">
        <h2 className="mb-3 text-[clamp(34px,4vw,48px)] font-extrabold">Come funziona</h2>
        <p className="mb-10 max-w-2xl text-lg text-inchiostro">
          Niente moduli infiniti. Un gioco breve, poi una selezione curata da un catalogo reale: ogni regalo esiste e si
          compra davvero.
        </p>
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {STEPS.map((s) => (
            <li key={s.n} className="flex flex-col gap-3 rounded-carta border-[1.5px] border-sabbia bg-white p-7">
              <span className="font-display text-[44px] font-extrabold text-fiocco-scuro">{s.n}</span>
              <h3 className="text-[21px] font-bold">{s.title}</h3>
              <p className="leading-relaxed text-inchiostro">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16" aria-labelledby="giuramento">
        <div className="flex flex-wrap items-center gap-8 rounded-[32px] bg-corona px-10 py-12">
          <div className="min-w-0 flex-[1_1_320px]">
            <h2 id="giuramento" className="mb-3 text-[clamp(30px,3.5vw,42px)] font-extrabold leading-tight">Il giuramento del Re</h2>
            <p className="text-lg text-[#3d2e10]">Le cose che non ti proporremo mai, a meno che tu non ce le chieda.</p>
          </div>
          <ul className="grid min-w-0 flex-[2_1_480px] grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {OATH.map((line) => (
              <li key={line} className="rounded-2xl bg-crema px-[18px] py-4 font-semibold">{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="occasioni" className="mx-auto max-w-6xl px-6 pb-20 pt-8">
        <h2 className="mb-7 text-[clamp(30px,3.5vw,42px)] font-extrabold">Per ogni occasione (anche all’ultimo minuto)</h2>
        <ul className="flex flex-wrap gap-3">
          {HIGHLIGHTED.map((o) => (
            <li key={o}>
              <Link
                href={`/gioco?occasione=${o}`}
                className="inline-block rounded-full border-[1.5px] border-notte bg-white px-6 py-4 font-semibold hover:bg-notte hover:text-crema"
              >
                {OCCASIONS[o]}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/gioco?entro=subito"
              className="inline-block rounded-full border-[1.5px] border-fiocco bg-[#ffe7df] px-6 py-4 font-semibold text-[#8a3a2c]"
            >
              Mi serve entro domani
            </Link>
          </li>
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16" aria-labelledby="idee-pronte">
        <h2 id="idee-pronte" className="mb-3 text-[clamp(30px,3.5vw,42px)] font-extrabold">Idee pronte, per chi ha fretta</h2>
        <p className="mb-7 max-w-2xl text-lg text-inchiostro">Cinque regali già scelti per le situazioni più comuni. Ognuna si apre nel gioco con le risposte già compilate.</p>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3.5">
          {ideaPages()
            .slice(0, 6)
            .map((p) => (
              <li key={p.slug}>
                <Link href={`/idee/${p.slug}`} className="flex h-full flex-col gap-1.5 rounded-carta border-[1.5px] border-sabbia bg-white p-5 hover:border-notte">
                  <span className="font-display text-lg font-bold leading-tight">{p.title}</span>
                  <span className="text-sm text-inchiostro">{p.h1}</span>
                </Link>
              </li>
            ))}
        </ul>
        <Link href="/idee" className="mt-5 inline-flex min-h-11 items-center font-semibold text-fiocco-scuro underline-offset-4 hover:underline">
          Tutte le idee pronte →
        </Link>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 pb-14 pt-10 text-sm text-inchiostro">
        <p className="max-w-2xl leading-relaxed">
          Trasparenza: alcuni link sono affiliati. Se acquisti, riceviamo una piccola commissione; non cambia il prezzo né
          l’ordine dei consigli. Non salviamo il testo che scrivi sulla persona.
        </p>
        <p>© Il Re dei Regali</p>
      </footer>
    </main>
  )
}

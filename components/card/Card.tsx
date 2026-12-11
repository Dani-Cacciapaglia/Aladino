'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Crown } from '@/components/brand/Crown'
import { loadResults, type StoredResults } from '@/lib/client/storage'
import { cardText } from '@/lib/share/card'

type Status = 'idle' | 'shared' | 'copied' | 'error'

/**
 * Biglietto stampabile con il perché del regalo. Tutto resta nel browser:
 * nome e testo si modificano qui e non vengono mai inviati al server.
 */
export function Card() {
  const params = useSearchParams()
  const giftId = params.get('regalo')
  const [results, setResults] = useState<StoredResults | null | undefined>(undefined)
  const [to, setTo] = useState('')
  const [message, setMessage] = useState('')
  const [signature, setSignature] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  const pick = results?.picks.find((p) => p.gift.id === giftId) ?? results?.picks[0]

  useEffect(() => {
    const r = loadResults()
    setResults(r)
    const p = r?.picks.find((x) => x.gift.id === giftId) ?? r?.picks[0]
    if (p) setMessage(cardText(p.pitch))
    if (r?.recipient_name) setTo(r.recipient_name)
  }, [giftId])

  if (results === undefined) return <main className="min-h-dvh bg-crema" />
  if (!pick) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-crema px-6 text-center">
        <p className="text-lg">Il biglietto nasce dai risultati del gioco, e qui non ne vedo.</p>
        <Link href="/gioco" className="rounded-full bg-fiocco px-6 py-3 font-bold text-notte">
          Fai il gioco
        </Link>
      </main>
    )
  }

  const text = [to.trim() ? `Per ${to.trim()}` : null, pick.gift.name, message.trim(), signature.trim() ? `— ${signature.trim()}` : null]
    .filter(Boolean)
    .join('\n\n')

  async function share() {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: pick!.gift.name, text })
        setStatus('shared')
        return
      }
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(text)
        setStatus('copied')
      } catch {
        setStatus('error')
      }
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  const field = 'w-full rounded-xl border-[1.5px] border-dashed border-sabbia bg-transparent px-2 py-1 hover:border-inchiostro/40 focus:border-notte print:hidden'

  return (
    <main className="min-h-dvh bg-crema print:bg-white">
      <div className="mx-auto flex max-w-[560px] flex-col gap-5 px-5 pb-12 pt-6 print:max-w-none print:p-0">
        <div className="flex items-center justify-between print:hidden">
          <Link href="/risultati" aria-label="Torna ai regali" className="flex size-11 items-center justify-center rounded-full bg-notte text-crema">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </Link>
          <h1 className="text-xl font-extrabold">Il biglietto</h1>
          <span className="size-11" />
        </div>
        <p className="text-[15px] text-inchiostro print:hidden">
          Il perché del Re è scritto per te: ritoccalo con parole tue, poi stampalo o mandalo. Tocca un testo per modificarlo.
        </p>

        <article className="relative flex flex-col gap-5 rounded-[28px] border-[1.5px] border-sabbia bg-white p-8 shadow-[0_18px_40px_rgba(36,22,58,0.12)] print:mx-auto print:mt-[15mm] print:w-[148mm] print:shadow-none">
          <div className="flex items-center justify-between">
            <Crown className="text-fiocco-scuro" size={34} />
            <span className="text-xs font-semibold uppercase tracking-widest text-inchiostro">Un regalo con il suo perché</span>
          </div>
          <label className={`flex flex-col gap-1 font-display text-2xl font-extrabold ${to.trim() ? '' : 'print:hidden'}`}>
            <span className="sr-only">Per chi</span>
            <span className="flex items-baseline gap-2">
              <span aria-hidden="true">Per</span>
              <input value={to} onChange={(e) => setTo(e.target.value)} maxLength={40} placeholder="nome" className={`${field} min-h-11`} />
              <span className="hidden print:inline">{to}</span>
            </span>
          </label>
          <h2 className="text-[26px] font-bold leading-tight">{pick.gift.name}</h2>
          <label className="flex flex-col gap-1">
            <span className="sr-only">Il perché</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} maxLength={600} className={`${field} text-[17px] leading-relaxed`} />
            <p className="hidden whitespace-pre-wrap text-[17px] leading-relaxed print:block">{message}</p>
          </label>
          <label className={`flex items-baseline justify-end gap-2 text-lg italic ${signature.trim() ? '' : 'print:hidden'}`}>
            <span className="sr-only">Firma</span>
            <span aria-hidden="true">—</span>
            <input value={signature} onChange={(e) => setSignature(e.target.value)} maxLength={40} placeholder="la tua firma" className={`${field} min-h-11 max-w-[60%] text-right`} />
            <span className="hidden print:inline">{signature}</span>
          </label>
        </article>

        <div className="flex flex-col gap-2.5 print:hidden">
          <button type="button" onClick={() => window.print()} className="min-h-[52px] rounded-full bg-fiocco font-bold text-notte hover:brightness-110">
            Stampa il biglietto
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => void share()} className="min-h-[52px] rounded-full bg-notte font-semibold text-crema">
              Condividi
            </button>
            <button type="button" onClick={() => void copy()} className="min-h-[52px] rounded-full border-[1.5px] border-notte font-semibold">
              Copia il testo
            </button>
          </div>
          <p className="min-h-5 text-center text-sm text-inchiostro" aria-live="polite">
            {status === 'copied' && 'Testo copiato.'}
            {status === 'shared' && 'Inviato.'}
            {status === 'error' && 'Il browser non mi lascia copiare: seleziona il testo a mano.'}
          </p>
          {results && results.picks.length > 1 && (
            <nav aria-labelledby="altri" className="flex flex-wrap justify-center gap-2 pt-3">
              <p id="altri" className="w-full text-center text-sm font-semibold text-inchiostro">Biglietto per un altro regalo</p>
              {results.picks
                .filter((p) => p.gift.id !== pick.gift.id)
                .map((p) => (
                  <Link key={p.gift.id} href={`/biglietto?regalo=${encodeURIComponent(p.gift.id)}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-3.5 text-sm font-semibold">
                    {p.gift.name}
                  </Link>
                ))}
            </nav>
          )}
        </div>
      </div>
    </main>
  )
}


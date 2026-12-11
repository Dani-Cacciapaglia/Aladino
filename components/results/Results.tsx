'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Crown } from '@/components/brand/Crown'
import { ShareList } from './ShareList'
import { loadAnswers, saveResults, track } from '@/lib/client/storage'
import { FEEDBACK_REASON_IDS, FEEDBACK_REASONS, type AnswersInput, type FeedbackReason, type MatchResponse, type Pick } from '@/lib/domain/schemas'
import { ARCHETYPES, CATEGORIES, EXCLUSIONS, INTERESTS, RELATIONS, type Category } from '@/lib/domain/vocabulary'

const TAG_COLORS: Record<Category, string> = {
  esperienza: 'bg-[#f1e8ff] text-[#4b2a7b]',
  oggetto: 'bg-[#e3f1ec] text-[#1f5a47]',
  fai_da_te: 'bg-[#ffe7df] text-[#8a3a2c]',
  da_gustare: 'bg-[#fff1c9] text-[#6b4e00]',
  personalizzato: 'bg-[#e6eeff] text-[#23408a]',
  digitale: 'bg-[#eceff3] text-[#334155]',
}

type State =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: MatchResponse }

async function fetchMatch(answers: AnswersInput, excludeIds: string[]): Promise<MatchResponse> {
  const res = await fetch('/api/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers, exclude_ids: excludeIds }),
  })
  const body = (await res.json().catch(() => null)) as (MatchResponse & { error?: string }) | null
  if (!res.ok || !body) throw new Error(body?.error ?? 'Qualcosa è andato storto.')
  return body
}

function price(gift: Pick['gift']): string {
  return gift.price_min === gift.price_max ? `€${gift.price_min}` : `€${gift.price_min}–${gift.price_max}`
}

export function Results() {
  const reduceMotion = useReducedMotion()
  const [answers, setAnswers] = useState<AnswersInput | null>(null)
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [discarded, setDiscarded] = useState<string[]>([])
  const [replacing, setReplacing] = useState<string | null>(null)
  /** Carta su cui è aperto il "Perché no?" (dopo ↻, prima di sostituire). */
  const [asking, setAsking] = useState<string | null>(null)

  const run = useCallback(async (a: AnswersInput, exclude: string[]) => {
    setState({ kind: 'loading' })
    try {
      setState({ kind: 'ready', data: await fetchMatch(a, exclude) })
    } catch (error) {
      setState({ kind: 'error', message: error instanceof Error ? error.message : String(error) })
    }
  }, [])

  useEffect(() => {
    const a = loadAnswers()
    if (!a) {
      setState({ kind: 'missing' })
      return
    }
    setAnswers(a)
    void run(a, [])
  }, [run])

  // Il biglietto (/biglietto) legge gli ultimi risultati da questa scheda.
  const recipientName = answers?.recipient_name?.trim() || undefined
  useEffect(() => {
    if (state.kind === 'ready') saveResults({ recipient_name: recipientName, picks: state.data.picks, saved: [...saved] })
  }, [state, saved, recipientName])

  /**
   * Scarta un regalo e lo sostituisce con il primo nuovo che il Re propone.
   * Un solo evento "scartato" per regalo, con il motivo se l'utente l'ha dato.
   */
  async function replace(pick: Pick, reason?: FeedbackReason) {
    if (!answers || state.kind !== 'ready') return
    setAsking(null)
    setReplacing(pick.gift.id)
    track({ session_id: state.data.session_id, gift_id: pick.gift.id, signal: 'scartato', ...(reason ? { reason } : {}) })
    const shown = state.data.picks.map((p) => p.gift.id)
    const exclude = [...new Set([...discarded, ...shown])]
    setDiscarded((d) => [...d, pick.gift.id])
    try {
      const next = await fetchMatch(answers, exclude)
      const fresh = next.picks.find((p) => !shown.includes(p.gift.id))
      setState((s) =>
        s.kind !== 'ready'
          ? s
          : {
              kind: 'ready',
              data: {
                ...s.data,
                picks: fresh ? s.data.picks.map((p) => (p.gift.id === pick.gift.id ? fresh : p)) : s.data.picks.filter((p) => p.gift.id !== pick.gift.id),
                notice: fresh ? s.data.notice : 'Per questi vincoli il Re ha finito le idee: prova a cambiare budget o esclusioni.',
              },
            },
      )
    } finally {
      setReplacing(null)
    }
  }

  function toggleSave(pick: Pick) {
    if (state.kind !== 'ready') return
    setSaved((s) => {
      const next = new Set(s)
      if (next.has(pick.gift.id)) next.delete(pick.gift.id)
      else {
        next.add(pick.gift.id)
        track({ session_id: state.data.session_id, gift_id: pick.gift.id, signal: 'salvato' })
      }
      return next
    })
  }

  const name = recipientName

  return (
    <main className="min-h-dvh bg-crema">
      <header className="rounded-b-[32px] bg-notte px-5 pb-7 pt-6 text-crema">
        <div className="mx-auto flex max-w-[640px] flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <Link href="/gioco" aria-label="Modifica le risposte" className="flex size-11 items-center justify-center rounded-full bg-[#3a2758]">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </Link>
            <Crown className="text-corona" size={30} />
            <span className="size-11" />
          </div>
          <h1 className="text-[30px] font-extrabold leading-[1.05]">
            {state.kind === 'ready'
              ? `Il Re ha scelto ${state.data.picks.length} regal${state.data.picks.length === 1 ? 'o' : 'i'}${name ? ` per ${name}` : ''}`
              : 'Il Re sta scegliendo…'}
          </h1>
          {answers && (
            <ul className="flex flex-wrap gap-1.5 text-xs font-semibold text-lilla" aria-label="Le tue risposte">
              <li className="rounded-full bg-[#3a2758] px-2.5 py-1.5">{RELATIONS[answers.relation]}</li>
              <li className="rounded-full bg-[#3a2758] px-2.5 py-1.5">
                {answers.budget_min}–{answers.budget_max} €
              </li>
              <li className="rounded-full bg-[#3a2758] px-2.5 py-1.5">{ARCHETYPES[answers.archetype].label}</li>
              {(answers.exclusions ?? []).map((e) => (
                <li key={e} className="rounded-full bg-[#3a2758] px-2.5 py-1.5">
                  No {EXCLUSIONS[e].toLowerCase()}
                </li>
              ))}
              {state.kind === 'ready' &&
                state.data.profile.interests.map((i) => (
                  <li key={i} className="rounded-full bg-corona/20 px-2.5 py-1.5 text-corona">
                    {INTERESTS[i]}
                  </li>
                ))}
            </ul>
          )}
        </div>
      </header>

      <div className="mx-auto flex max-w-[640px] flex-col gap-3.5 px-4 pb-10 pt-5" aria-live="polite" aria-busy={state.kind === 'loading'}>
        {state.kind === 'loading' && <Skeleton />}
        {state.kind === 'missing' && (
          <Message text="Non abbiamo ancora le tue risposte." action={{ href: '/gioco', label: 'Inizia il gioco' }} />
        )}
        {state.kind === 'error' && <Message text={state.message} action={{ href: '/gioco', label: 'Riprova' }} />}
        {state.kind === 'ready' && (
          <>
            {state.data.notice && <p className="rounded-2xl bg-corona/30 px-4 py-3 text-sm text-notte">{state.data.notice}</p>}
            <AnimatePresence initial={!reduceMotion}>
              {state.data.picks.map((pick, i) => (
                <motion.article
                  key={pick.gift.id}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0, y: 24, rotate: i % 2 ? 1.5 : -1.5 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, delay: reduceMotion ? 0 : i * 0.15, ease: 'easeOut' }}
                  className="flex flex-col gap-2.5 rounded-carta border-[1.5px] border-sabbia bg-white p-[18px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${TAG_COLORS[pick.gift.category]}`}>
                      {CATEGORIES[pick.gift.category]}
                      {pick.is_wildcard ? ' · jolly' : ''}
                    </span>
                    <span className="text-sm font-semibold text-inchiostro">{price(pick.gift)}</span>
                  </div>
                  {pick.gift.image_url && (
                    <Image
                      src={pick.gift.image_url}
                      alt={pick.gift.name}
                      width={600}
                      height={375}
                      sizes="(max-width: 640px) 100vw, 600px"
                      className="aspect-[16/10] w-full rounded-2xl bg-sabbia object-cover"
                    />
                  )}
                  <h2 className="text-xl font-bold leading-tight">{pick.gift.name}</h2>
                  <p className="text-[15px] leading-relaxed text-inchiostro">{pick.pitch}</p>
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSave(pick)}
                      aria-pressed={saved.has(pick.gift.id)}
                      aria-label={saved.has(pick.gift.id) ? 'Togli dai preferiti' : 'Salva tra i preferiti'}
                      className={`flex size-11 flex-none items-center justify-center rounded-[14px] border-[1.5px] ${
                        saved.has(pick.gift.id) ? 'border-fiocco bg-[#ffe7df]' : 'border-sabbia bg-white'
                      }`}
                    >
                      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={saved.has(pick.gift.id) ? '#ff5a3c' : 'none'} stroke="#b23a22" strokeWidth="2" strokeLinejoin="round">
                        <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAsking((a) => (a === pick.gift.id ? null : pick.gift.id))}
                      disabled={replacing !== null}
                      aria-expanded={asking === pick.gift.id}
                      aria-controls={`perche-no-${pick.gift.id}`}
                      aria-label={`Scarta “${pick.gift.name}” e proponi un'alternativa`}
                      className={`flex size-11 flex-none items-center justify-center rounded-[14px] border-[1.5px] disabled:opacity-50 ${
                        asking === pick.gift.id ? 'border-notte bg-[#eceff3]' : 'border-sabbia bg-white'
                      }`}
                    >
                      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4a3d5c" strokeWidth="2" strokeLinecap="round" className={replacing === pick.gift.id ? 'animate-spin' : ''}>
                        <path d="M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4" />
                      </svg>
                    </button>
                    {pick.gift.affiliate_url ? (
                      <a
                        href={pick.gift.affiliate_url}
                        target="_blank"
                        rel="sponsored noopener"
                        onClick={() => track({ session_id: state.data.session_id, gift_id: pick.gift.id, signal: 'clic_negozio' })}
                        className="flex min-h-11 flex-1 items-center justify-center rounded-[14px] bg-notte text-[15px] font-semibold text-crema"
                      >
                        Vai al negozio{pick.gift.merchant ? ` · ${pick.gift.merchant}` : ''}
                      </a>
                    ) : (
                      <span className="flex min-h-11 flex-1 items-center justify-center rounded-[14px] bg-[#eceff3] text-sm font-semibold text-inchiostro">
                        Negozio in arrivo
                      </span>
                    )}
                  </div>
                  {asking === pick.gift.id && (
                    <div id={`perche-no-${pick.gift.id}`} className="flex flex-col gap-2.5 rounded-2xl bg-[#f6f1ea] p-3.5">
                      <p className="text-sm font-semibold">Perché no? Il Re impara anche dai no.</p>
                      <div className="flex flex-wrap gap-2">
                        {FEEDBACK_REASON_IDS.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => void replace(pick, r)}
                            className="min-h-11 rounded-full border-[1.5px] border-sabbia bg-white px-3.5 text-sm font-semibold hover:border-notte"
                          >
                            {FEEDBACK_REASONS[r]}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={() => void replace(pick)} className="min-h-11 self-start px-1 text-sm font-semibold text-inchiostro underline underline-offset-4">
                        Cambialo e basta
                      </button>
                    </div>
                  )}
                  <Link
                    href={`/biglietto?regalo=${encodeURIComponent(pick.gift.id)}`}
                    className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-fiocco-scuro underline-offset-4 hover:underline"
                  >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
                    </svg>
                    Biglietto con il perché
                  </Link>
                </motion.article>
              ))}
            </AnimatePresence>
            <div className="flex flex-col gap-2.5 pt-2">
              {state.data.picks.length > 0 && <ShareList giftIds={state.data.picks.map((p) => p.gift.id)} />}
              <button
                type="button"
                onClick={() => answers && void run(answers, [...new Set([...discarded, ...state.data.picks.map((p) => p.gift.id)])])}
                className="min-h-[52px] rounded-full bg-fiocco font-bold text-notte hover:brightness-110"
              >
                Nessuno mi convince: rimescola
              </button>
              <Link href="/gioco" className="flex min-h-[52px] items-center justify-center rounded-full border-[1.5px] border-notte font-semibold">
                Cambia le risposte
              </Link>
              <p className="pt-1 text-center text-xs leading-relaxed text-inchiostro">
                Alcuni link sono affiliati: non cambiano prezzo né ordine dei consigli. I prezzi sono indicativi.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  )
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3.5" aria-label="Caricamento">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-carta bg-white/70" />
      ))}
      <p className="text-center text-sm text-inchiostro">Il Re scarta il banale…</p>
    </div>
  )
}

function Message({ text, action }: { text: string; action: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-carta bg-white p-8 text-center">
      <p className="text-lg">{text}</p>
      <Link href={action.href} className="rounded-full bg-fiocco px-6 py-3 font-bold text-notte">
        {action.label}
      </Link>
    </div>
  )
}

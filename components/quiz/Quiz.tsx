'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { saveAnswers } from '@/lib/client/storage'
import {
  ARCHETYPE_IDS,
  ARCHETYPES,
  BUDGET_BANDS,
  DEADLINE_IDS,
  DEADLINES,
  DEFAULT_BUDGET_BY_RELATION,
  EXCLUSION_IDS,
  EXCLUSIONS,
  OCCASION_IDS,
  OCCASIONS,
  RELATION_IDS,
  RELATIONS,
  RISK_LABELS,
  type Archetype,
  type Deadline,
  type Exclusion,
  type Occasion,
  type Relation,
} from '@/lib/domain/vocabulary'
import { Choice, Pill } from './Choice'

const ICONS: Record<Archetype, string> = {
  esploratore: 'M12 3l3 7 7 2-7 2-3 7-3-7-7-2 7-2z',
  creativo: 'M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3',
  stratega: 'M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7zM4 13h7v7H4z',
  custode: 'M3 11l9-7 9 7v9H3zM9 20v-6h6v6',
  sognatore: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
}

const EXAMPLES = [
  'Ha visto tre volte un video sul kintsugi',
  'Corre ogni mattina, anche quando piove',
  'Parla sempre del suo viaggio in Giappone',
]

const TOTAL = 7
type BudgetId = (typeof BUDGET_BANDS)[number]['id']

function isOccasion(v: string | null): v is Occasion {
  return v !== null && (OCCASION_IDS as readonly string[]).includes(v)
}
function isDeadline(v: string | null): v is Deadline {
  return v !== null && (DEADLINE_IDS as readonly string[]).includes(v)
}

export function Quiz() {
  const router = useRouter()
  const params = useSearchParams()
  const reduceMotion = useReducedMotion()
  const headingRef = useRef<HTMLHeadingElement>(null)

  const [step, setStep] = useState(1)
  const [relation, setRelation] = useState<Relation>()
  const [occasion, setOccasion] = useState<Occasion | undefined>(() => {
    const o = params.get('occasione')
    return isOccasion(o) ? o : undefined
  })
  const [deadline, setDeadline] = useState<Deadline>(() => {
    const d = params.get('entro')
    return isDeadline(d) ? d : 'settimana'
  })
  const [budget, setBudget] = useState<BudgetId>()
  const [archetype, setArchetype] = useState<Archetype>()
  const [exclusions, setExclusions] = useState<Exclusion[]>([])
  const [risk, setRisk] = useState<number>()
  const [name, setName] = useState('')
  const [freeText, setFreeText] = useState('')

  // Sposta il focus sul titolo a ogni passo: chi usa lo screen reader sente la nuova domanda.
  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  const advance = (delay = 280) => window.setTimeout(() => setStep((s) => Math.min(TOTAL, s + 1)), delay)
  const back = () => setStep((s) => Math.max(1, s - 1))
  const who = name.trim() || 'questa persona'

  function submit() {
    const band = BUDGET_BANDS.find((b) => b.id === budget) ?? BUDGET_BANDS[1]
    if (!relation || !occasion || !archetype || !risk) return
    saveAnswers({
      relation,
      occasion,
      deadline,
      budget_min: band.min,
      budget_max: band.max,
      archetype,
      exclusions,
      risk,
      recipient_name: name.trim() || undefined,
      free_text: freeText.trim() || undefined,
    })
    router.push('/risultati')
  }

  const screens: Record<number, { title: string; hint?: string; body: React.ReactNode }> = {
    1: {
      title: 'Per chi è il regalo?',
      body: (
        <div role="radiogroup" aria-label="Relazione" className="grid grid-cols-2 gap-2.5">
          {RELATION_IDS.map((r) => (
            <Pill
              key={r}
              selected={relation === r}
              onClick={() => {
                setRelation(r)
                setBudget((b) => b ?? DEFAULT_BUDGET_BY_RELATION[r])
                advance()
              }}
            >
              {RELATIONS[r]}
            </Pill>
          ))}
        </div>
      ),
    },
    2: {
      title: 'Per quale occasione?',
      hint: 'E per quando ti serve: così escludiamo ciò che non arriva in tempo.',
      body: (
        <div className="flex flex-col gap-6">
          <div role="radiogroup" aria-label="Occasione" className="flex flex-wrap gap-2.5">
            {OCCASION_IDS.map((o) => (
              <Pill key={o} selected={occasion === o} onClick={() => setOccasion(o)}>
                {OCCASIONS[o]}
              </Pill>
            ))}
          </div>
          <div>
            <p id="entro" className="mb-2.5 text-sm font-semibold text-corona">Entro quando?</p>
            <div role="radiogroup" aria-labelledby="entro" className="flex flex-wrap gap-2.5">
              {DEADLINE_IDS.map((d) => (
                <Pill key={d} selected={deadline === d} onClick={() => setDeadline(d)}>
                  {DEADLINES[d]}
                </Pill>
              ))}
            </div>
          </div>
          <NextButton disabled={!occasion} onClick={() => setStep(3)} />
        </div>
      ),
    },
    3: {
      title: 'Quanto vuoi spendere?',
      hint: relation ? `Per ${RELATIONS[relation].toLowerCase()} di solito si sta qui: cambia pure.` : undefined,
      body: (
        <div role="radiogroup" aria-label="Budget" className="flex flex-col gap-2.5">
          {BUDGET_BANDS.map((b) => (
            <Choice
              key={b.id}
              title={b.label}
              selected={budget === b.id}
              onClick={() => {
                setBudget(b.id)
                advance()
              }}
            />
          ))}
        </div>
      ),
    },
    4: {
      title: `Un sabato libero: dove trovi ${who}?`,
      hint: 'Scegli la scena che le somiglia di più. Non esiste la risposta sbagliata.',
      body: (
        <div role="radiogroup" aria-label="Tipo di persona" className="flex flex-col gap-2.5">
          {ARCHETYPE_IDS.map((a) => (
            <Choice
              key={a}
              title={ARCHETYPES[a].label}
              hint={ARCHETYPES[a].scene}
              selected={archetype === a}
              icon={
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={ICONS[a]} />
                </svg>
              }
              onClick={() => {
                setArchetype(a)
                advance()
              }}
            />
          ))}
        </div>
      ),
    },
    5: {
      title: 'Cosa non le regaleresti mai?',
      hint: 'Tocca tutto quello che vuoi evitare. Il Re prende nota.',
      body: (
        <div className="flex flex-col gap-6">
          <div role="group" aria-label="Da evitare" className="flex flex-wrap gap-2.5">
            {EXCLUSION_IDS.map((e) => (
              <Pill
                key={e}
                role="checkbox"
                selected={exclusions.includes(e)}
                onClick={() => setExclusions((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : [...xs, e]))}
              >
                {EXCLUSIONS[e]}
              </Pill>
            ))}
          </div>
          <NextButton label={exclusions.length === 0 ? 'Niente da evitare' : 'Avanti'} onClick={() => setStep(6)} />
        </div>
      ),
    },
    6: {
      title: 'Vai sul sicuro o la vuoi stupire?',
      body: (
        <div role="radiogroup" aria-label="Rischio" className="flex flex-col gap-2.5">
          {([1, 2, 3, 4, 5] as const).map((r) => (
            <Choice
              key={r}
              title={RISK_LABELS[r]}
              selected={risk === r}
              onClick={() => {
                setRisk(r)
                advance()
              }}
            />
          ))}
        </div>
      ),
    },
    7: {
      title: 'Un dettaglio che solo tu conosci',
      hint: 'Facoltativo, ma è la cosa che aiuta di più: una fissazione, un aneddoto, una frase che ripete.',
      body: (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-lilla">
            Come si chiama? <span className="font-normal text-lilla-2">(facoltativo, solo per le spiegazioni)</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoComplete="off"
              className="min-h-11 rounded-2xl border-[1.5px] border-notte-3 bg-notte-2 px-4 text-base text-crema placeholder:text-lilla-2"
              placeholder="Giulia"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-lilla">
            Di cosa ha parlato con entusiasmo ultimamente?
            <textarea
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              maxLength={400}
              rows={4}
              className="rounded-2xl border-[1.5px] border-notte-3 bg-notte-2 p-4 text-base font-normal text-crema placeholder:text-lilla-2"
              placeholder="Anche una cosa stupida…"
            />
          </label>
          <div className="flex flex-wrap gap-2" aria-label="Esempi">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setFreeText(ex)}
                className="rounded-full bg-notte-2 px-3 py-2 text-left text-[13px] text-lilla hover:text-crema"
              >
                “{ex}”
              </button>
            ))}
          </div>
          <button type="submit" className="mt-2 min-h-[52px] rounded-full bg-fiocco text-lg font-bold text-notte hover:brightness-110">
            Trova i regali
          </button>
          <p className="text-center text-xs text-lilla-2">Non salviamo questo testo: serve solo a scegliere e spiegare i regali.</p>
        </form>
      ),
    },
  }

  const screen = screens[step]!

  return (
    <main className="min-h-dvh bg-notte text-crema">
      <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col gap-5 px-5 pb-8 pt-6">
        <div className="flex items-center justify-between">
          {step === 1 ? (
            <Link href="/" aria-label="Torna alla home" className="flex size-11 items-center justify-center rounded-full bg-[#3a2758]">
              <BackIcon />
            </Link>
          ) : (
            <button type="button" onClick={back} aria-label="Domanda precedente" className="flex size-11 items-center justify-center rounded-full bg-[#3a2758]">
              <BackIcon />
            </button>
          )}
          <span className="text-sm font-semibold text-lilla" aria-live="polite">
            Domanda {step} di {TOTAL}
          </span>
          <span className="size-11" />
        </div>

        <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i < step ? 'bg-corona' : 'bg-notte-3'}`} />
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={step}
            initial={reduceMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <h1 ref={headingRef} tabIndex={-1} className="text-[30px] font-extrabold leading-[1.08] outline-none">
                {screen.title}
              </h1>
              {screen.hint && <p className="text-[15px] text-lilla-2">{screen.hint}</p>}
            </div>
            {screen.body}
          </motion.section>
        </AnimatePresence>
      </div>
    </main>
  )
}

function NextButton({ onClick, disabled, label = 'Avanti' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-[52px] rounded-full bg-fiocco text-base font-bold text-notte transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  )
}

function BackIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M15 6l-6 6 6 6" />
    </svg>
  )
}

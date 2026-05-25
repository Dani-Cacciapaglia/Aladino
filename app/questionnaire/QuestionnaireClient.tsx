"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ProgressBar } from '@/components/questionnaire/ProgressBar'
import { StepArchetype } from '@/components/questionnaire/StepArchetype'
import { StepBudget } from '@/components/questionnaire/StepBudget'
import { StepAvoid } from '@/components/questionnaire/StepAvoid'
import { StepFreeText } from '@/components/questionnaire/StepFreeText'
import { StepRelation } from '@/components/questionnaire/StepRelation'
import { StepRisk } from '@/components/questionnaire/StepRisk'
import { StepSeason } from '@/components/questionnaire/StepSeason'
import { Button } from '@/components/ui/button'

export default function QuestionnaireClient() {
  const router = useRouter()
  // If you want to add StepSeason, set total = 7 and adjust the order below
  const total = 6
  const [step, setStep] = useState(1)

  const [archetype, setArchetype] = useState<string | undefined>(undefined)
  const [budget, setBudget] = useState<{ min: number; max: number } | undefined>(undefined)
  const [avoid, setAvoid] = useState<string[]>([])
  const [freeText, setFreeText] = useState<string | undefined>(undefined)
  const [relation, setRelation] = useState<string | undefined>(undefined)
  const [risk, setRisk] = useState<number | undefined>(undefined)

  function next() {
    setStep((s) => Math.min(total, s + 1))
  }
  function prev() {
    setStep((s) => Math.max(1, s - 1))
  }

  async function submit() {
    const result = {
      archetype,
      budget_min: budget?.min ?? 0,
      budget_max: budget?.max ?? 0,
      avoid_tags: avoid,
      free_text: freeText,
      relation,
      risk_score: risk,
    }
    // store locally for the prototype and navigate to results
    try {
      sessionStorage.setItem('prototype_answers', JSON.stringify(result))
    } catch (err) {
      // ignore
    }
    router.push('/results')
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-2xl w-full rounded-3xl border border-slate-200 bg-white p-0 shadow-lg flex flex-col items-stretch">
        <header className="px-8 pt-8 pb-2">
          <h1 className="text-3xl font-bold mb-2 text-center">Questionario rapido</h1>
          <ProgressBar currentStep={step} totalSteps={total} />
        </header>
        <section className="flex-1 px-8 py-6 flex flex-col justify-center">
          {step === 1 && <StepRelation value={relation} onSelect={setRelation} />}
          {step === 2 && <StepArchetype value={archetype} onSelect={setArchetype} />}
          {step === 3 && <StepBudget onSelect={(min, max) => setBudget({ min, max })} />}
          {step === 4 && <StepAvoid value={avoid} onSelect={setAvoid} />}
          {step === 5 && <StepRisk value={risk} onSelect={setRisk} />}
          {step === 6 && <StepFreeText value={freeText} onChange={setFreeText} />}
        </section>
        <nav className="px-8 pb-8 pt-2 flex items-center justify-between gap-4" aria-label="Navigazione questionario">
          <Button type="button" onClick={prev} aria-label="Torna indietro" disabled={step === 1}>
            Indietro
          </Button>
          {step < total ? (
            <Button type="button" onClick={next} aria-label="Passa alla domanda successiva" disabled={step === total}>
              Avanti
            </Button>
          ) : (
            <Button type="button" onClick={submit} aria-label="Invia risposte">
              Invia
            </Button>
          )}
        </nav>
      </div>
    </main>
  )
}

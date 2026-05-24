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

export default function QuestionnaireClient() {
  const router = useRouter()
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
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-4xl w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold mb-4">Questionario rapido</h1>
        <ProgressBar currentStep={step} totalSteps={total} />
        <div className="mt-6">
          {step === 1 && <StepRelation value={relation} onSelect={(v) => setRelation(v)} />}
          {step === 2 && <StepArchetype value={archetype} onSelect={(v) => setArchetype(v)} />}
          {step === 3 && <StepBudget onSelect={(min, max) => setBudget({ min, max })} />}
          {step === 4 && <StepAvoid value={avoid} onSelect={(arr) => setAvoid(arr)} />}
          {step === 5 && <StepRisk value={risk} onSelect={(r) => setRisk(r)} />}
          {step === 6 && <StepFreeText value={freeText} onChange={(t) => setFreeText(t)} />}
        </div>

        <div className="mt-8 flex items-center justify-between">
          <button type="button" onClick={prev} className="rounded-2xl border px-4 py-2">
            Indietro
          </button>
          {step < total ? (
            <button
              type="button"
              onClick={next}
              className="rounded-2xl bg-slate-900 text-white px-4 py-2 hover:bg-slate-700"
            >
              Avanti
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              className="rounded-2xl bg-emerald-600 text-white px-4 py-2 hover:bg-emerald-500"
            >
              Invia
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

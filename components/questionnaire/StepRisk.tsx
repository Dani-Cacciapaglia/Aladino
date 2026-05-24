type StepRiskProps = {
  value?: number
  onSelect: (risk_score: number) => void
}

export function StepRisk({ value, onSelect }: StepRiskProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Tolleranza al rischio</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            onClick={() => onSelect(score)}
            aria-pressed={value === score}
            className={`rounded-2xl border border-slate-300 px-5 py-3 hover:bg-slate-100 ${value === score ? 'bg-slate-100' : ''}`}
          >
            {score}
          </button>
        ))}
      </div>
    </section>
  )
}

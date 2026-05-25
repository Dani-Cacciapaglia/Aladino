type StepRiskProps = {
  value?: number
  onSelect: (risk_score: number) => void
}

export function StepRisk({ value, onSelect }: StepRiskProps) {
  return (
    <section aria-labelledby="risk-label">
      <h2 id="risk-label" className="text-2xl font-semibold mb-3 text-center">Tolleranza al rischio</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            onClick={() => onSelect(score)}
            aria-pressed={value === score}
            className={`rounded-2xl border-2 border-slate-300 px-5 py-3 text-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 hover:bg-emerald-50 transition ${value === score ? 'bg-emerald-100 border-emerald-400' : 'bg-white'}`}
            tabIndex={0}
          >
            {score}
          </button>
        ))}
      </div>
    </section>
  )
}

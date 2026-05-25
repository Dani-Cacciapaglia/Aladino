type StepBudgetProps = {
  onSelect: (budgetMin: number, budgetMax: number) => void
}

export function StepBudget({ onSelect }: StepBudgetProps) {
  return (
    <section aria-labelledby="budget-label">
      <h2 id="budget-label" className="text-2xl font-semibold mb-3 text-center">Budget</h2>
      <p className="text-slate-600 mb-6 text-center">Seleziona la fascia di prezzo migliore per il regalo.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { label: '€0-20', min: 0, max: 20 },
          { label: '€20-50', min: 20, max: 50 },
          { label: '€50-100', min: 50, max: 100 },
          { label: '€100-250', min: 100, max: 250 },
          { label: '€250+', min: 250, max: 10000 },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => onSelect(opt.min, opt.max)}
            className="rounded-2xl border-2 border-slate-300 p-4 text-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 hover:bg-emerald-50 transition bg-white"
            tabIndex={0}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </section>
  )
}

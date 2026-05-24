type StepBudgetProps = {
  onSelect: (budgetMin: number, budgetMax: number) => void
}

export function StepBudget({ onSelect }: StepBudgetProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Budget</h2>
      <p className="text-slate-600 mb-6">Seleziona la fascia di prezzo migliore per il regalo.</p>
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
            className="rounded-2xl border border-slate-300 p-4 text-left hover:bg-slate-100"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </section>
  )
}

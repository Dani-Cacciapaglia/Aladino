type StepBudgetProps = {
  onSelect: (budgetMin: number, budgetMax: number) => void
}

export function StepBudget({ onSelect }: StepBudgetProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Budget</h2>
      <p className="text-slate-600 mb-6">Seleziona la fascia di prezzo migliore per il regalo.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {['€0-20', '€20-50', '€50-100', '€100-250', '€250+'].map((label) => (
          <button key={label} className="rounded-2xl border border-slate-300 p-4 text-left hover:bg-slate-100">
            {label}
          </button>
        ))}
      </div>
    </section>
  )
}

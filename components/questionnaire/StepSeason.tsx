type StepSeasonProps = {
  value?: string
  onSelect: (season: string) => void
}

export function StepSeason({ value, onSelect }: StepSeasonProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Stagione</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {['spring', 'summer', 'autumn', 'winter'].map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            aria-pressed={value === option}
            className={`rounded-full border border-slate-300 px-5 py-3 text-left hover:bg-slate-100 ${value === option ? 'bg-slate-100' : ''}`}
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  )
}

type StepArchetypeProps = {
  value?: string
  onSelect: (archetype: string) => void
}

export function StepArchetype({ value, onSelect }: StepArchetypeProps) {
  return (
    <section aria-labelledby="archetype-label">
      <h2 id="archetype-label" className="text-2xl font-semibold mb-3 text-center">Archetipo</h2>
      <div role="list" className="grid gap-3 sm:grid-cols-2">
        {['explorer', 'creator', 'strategist', 'caretaker', 'dreamer'].map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSelect(option)}
            aria-pressed={value === option}
            className={`rounded-full border-2 border-slate-300 px-5 py-3 text-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 hover:bg-emerald-50 transition ${value === option ? 'bg-emerald-100 border-emerald-400' : 'bg-white'}`}
            tabIndex={0}
          >
            {option.charAt(0).toUpperCase() + option.slice(1)}
          </button>
        ))}
      </div>
    </section>
  )
}

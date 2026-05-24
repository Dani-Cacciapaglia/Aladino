type StepArchetypeProps = {
  value?: string
  onSelect: (archetype: string) => void
}

export function StepArchetype({ value, onSelect }: StepArchetypeProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Archetype</h2>
      <div role="list" className="grid gap-3 sm:grid-cols-2">
        {['explorer', 'creator', 'strategist', 'caretaker', 'dreamer'].map((option) => (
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

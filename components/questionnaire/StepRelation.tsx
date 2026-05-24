type StepRelationProps = {
  value?: string
  onSelect: (relation: string) => void
}

export function StepRelation({ value, onSelect }: StepRelationProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Relation</h2>
      <fieldset aria-label="Relation" className="grid gap-3 sm:grid-cols-2">
        {['partner', 'friend', 'parent', 'sibling', 'colleague', 'child', 'other'].map((option) => (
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
      </fieldset>
    </section>
  )
}

type StepAvoidProps = {
  value?: string[]
  onSelect: (avoid_tags: string[]) => void
}

export function StepAvoid({ value, onSelect }: StepAvoidProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Cosa evitare</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {['alcohol', 'tech', 'clothing', 'food', 'travel'].map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => {
              const current = value ?? []
              const next = current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]
              onSelect(next)
            }}
            aria-pressed={(value ?? []).includes(tag)}
            className={`rounded-full border border-slate-300 px-5 py-3 text-left hover:bg-slate-100 ${(value ?? []).includes(tag) ? 'bg-slate-100' : ''}`}
          >
            {tag}
          </button>
        ))}
      </div>
    </section>
  )
}

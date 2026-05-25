type StepAvoidProps = {
  value?: string[]
  onSelect: (avoid_tags: string[]) => void
}

export function StepAvoid({ value, onSelect }: StepAvoidProps) {
  return (
    <section aria-labelledby="avoid-label">
      <h2 id="avoid-label" className="text-2xl font-semibold mb-3 text-center">Cosa evitare</h2>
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
            className={`rounded-full border-2 border-slate-300 px-5 py-3 text-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 hover:bg-emerald-50 transition ${(value ?? []).includes(tag) ? 'bg-emerald-100 border-emerald-400' : 'bg-white'}`}
            tabIndex={0}
          >
            {tag.charAt(0).toUpperCase() + tag.slice(1)}
          </button>
        ))}
      </div>
    </section>
  )
}

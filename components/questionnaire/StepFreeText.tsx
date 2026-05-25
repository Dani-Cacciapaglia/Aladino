type StepFreeTextProps = {
  value?: string
  onChange: (value: string) => void
}

export function StepFreeText({ value, onChange }: StepFreeTextProps) {
  return (
    <section aria-labelledby="free-text-label">
      <h2 id="free-text-label" className="text-2xl font-semibold mb-3 text-center">Qualcosa da ricordare</h2>
      <label htmlFor="free-text" className="sr-only">
        Testo libero opzionale
      </label>
      <textarea
        id="free-text"
        aria-describedby="free-text-desc"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Una cosa di cui ha parlato con entusiasmo ultimamente, anche stupida..."
        className="w-full min-h-[160px] rounded-3xl border-2 border-slate-300 bg-slate-50 p-4 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
      />
      <p id="free-text-desc" className="mt-3 text-sm text-slate-500 text-center">
        Campo opzionale, peso visivo ridotto.
      </p>
    </section>
  )
}

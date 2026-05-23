type StepFreeTextProps = {
  value?: string
  onChange: (value: string) => void
}

export function StepFreeText({ value, onChange }: StepFreeTextProps) {
  return (
    <section>
      <h2 className="text-2xl font-semibold mb-3">Qualcosa da ricordare</h2>
      <textarea
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Una cosa di cui ha parlato con entusiasmo ultimamente, anche stupida..."
        className="w-full min-h-[160px] rounded-3xl border border-slate-300 bg-slate-50 p-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
      />
      <p className="mt-3 text-sm text-slate-500">Campo opzionale, peso visivo ridotto.</p>
    </section>
  )
}

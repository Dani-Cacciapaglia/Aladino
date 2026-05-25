export default function ResultsPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <section className="max-w-3xl w-full rounded-3xl border border-slate-200 bg-white p-10 shadow-lg flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-4 text-center">Risultati</h1>
        <p className="text-slate-600 mb-8 text-center">
          Qui verranno mostrati i gift card e il pitch personalizzato generato dall'LLM.
        </p>
        {/* TODO: Render GiftCard and GiftPitch components here when available */}
      </section>
    </main>
  )
}

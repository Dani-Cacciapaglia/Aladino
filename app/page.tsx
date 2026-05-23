import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-900 px-6 py-12">
      <div className="max-w-3xl w-full text-center">
        <h1 className="text-4xl font-bold mb-4">Il Re dei Regali</h1>
        <p className="text-lg text-slate-600 mb-8">
          Scopri idee regalo personalizzate da un catalogo selezionato, con matching basato su profili strutturati e ricerca vettoriale.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/questionnaire" className="rounded-xl bg-slate-900 text-white py-4 px-6 hover:bg-slate-700 transition">
            Inizia il questionario
          </Link>
          <Link href="/results" className="rounded-xl border border-slate-300 text-slate-900 py-4 px-6 hover:bg-slate-100 transition">
            Visualizza i risultati
          </Link>
        </div>
      </div>
    </main>
  )
}

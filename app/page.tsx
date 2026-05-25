
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-900 px-6 py-12">
      <div className="max-w-3xl w-full text-center">
        <h1 className="text-4xl font-bold mb-4">Il Re dei Regali</h1>
        <p className="text-lg text-slate-600 mb-8">
          Scopri idee regalo personalizzate da un catalogo selezionato, con matching basato su profili strutturati e ricerca vettoriale.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/questionnaire" className="w-full sm:w-auto">
            <Button as="span" className="w-full sm:w-auto text-lg px-8 py-4">
              Inizia il questionario
            </Button>
          </Link>
          <Link href="/results" className="w-full sm:w-auto">
            <Button as="span" variant="outline" className="w-full sm:w-auto text-lg px-8 py-4 bg-white text-emerald-700 border-emerald-600 hover:bg-emerald-50">
              Visualizza i risultati
            </Button>
          </Link>
        </div>
      </div>
    </main>
  )
}

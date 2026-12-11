import type { Metadata } from 'next'
import { Results } from '@/components/results/Results'

export const metadata: Metadata = {
  title: 'I tuoi regali — Il Re dei Regali',
  robots: { index: false },
}

export default function RisultatiPage() {
  return <Results />
}

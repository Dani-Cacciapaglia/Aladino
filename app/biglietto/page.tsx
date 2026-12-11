import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Card } from '@/components/card/Card'

export const metadata: Metadata = {
  title: 'Il biglietto — Il Re dei Regali',
  robots: { index: false },
}

export default function BigliettoPage() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-crema" />}>
      <Card />
    </Suspense>
  )
}

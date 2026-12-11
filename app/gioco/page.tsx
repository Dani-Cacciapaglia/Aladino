import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Quiz } from '@/components/quiz/Quiz'

export const metadata: Metadata = {
  title: 'Il gioco — Il Re dei Regali',
  robots: { index: false },
}

export default function GiocoPage() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-notte" />}>
      <Quiz />
    </Suspense>
  )
}

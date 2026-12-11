import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { siteUrl } from '@/lib/site/url'
import { display, sans } from './fonts'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'Il Re dei Regali — il regalo giusto, con il suo perché',
  description:
    'Sette domande, circa 90 secondi: cinque idee regalo scelte per quella persona, ognuna con il motivo per cui le piacerà. Gratis.',
  openGraph: {
    title: 'Il Re dei Regali',
    description: 'Il regalo che non verrà riciclato. Sette domande, cinque idee con il loro perché.',
    locale: 'it_IT',
    type: 'website',
  },
}

export const viewport: Viewport = { themeColor: '#24163a' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  )
}

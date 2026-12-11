import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'Il Re dei Regali — il regalo giusto, con il suo perché',
  description:
    'Sei domande, circa 90 secondi: cinque idee regalo scelte per quella persona, ognuna con il motivo per cui le piacerà. Gratis.',
  openGraph: {
    title: 'Il Re dei Regali',
    description: 'Il regalo che non verrà riciclato. Sei domande, cinque idee con il loro perché.',
    locale: 'it_IT',
    type: 'website',
  },
}

export const viewport: Viewport = { themeColor: '#24163a' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it">
      <head>
        {/* Font caricati dal browser: nessuna rete richiesta durante la build. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}

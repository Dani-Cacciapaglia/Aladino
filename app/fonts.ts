import localFont from 'next/font/local'

/**
 * Font serviti dal sito (next/font/local, file da @fontsource-variable):
 * nessuna richiesta a Google, nessuna rete durante la build.
 */
export const display = localFont({
  src: '../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2',
  variable: '--font-bricolage',
  weight: '200 800',
  display: 'swap',
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
})

export const sans = localFont({
  src: '../node_modules/@fontsource-variable/inter/files/inter-latin-standard-normal.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
})

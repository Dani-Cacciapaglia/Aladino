import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { getCatalog } from '@/lib/catalog/load'
import { CATEGORIES } from '@/lib/domain/vocabulary'
import { loadActiveGifts, db } from '@/lib/server/db'
import { parseShareIds } from '@/lib/share/ids'

export const runtime = 'nodejs'

const W = 1080
const H = 1350

let fonts: Promise<Array<{ name: string; data: Buffer; weight: 500 | 700 | 800; style: 'normal' }>> | undefined

function loadFonts() {
  const dir = join(process.cwd(), 'assets', 'fonts')
  fonts ??= Promise.all([
    readFile(join(dir, 'bricolage-grotesque-latin-800-normal.woff')).then((data) => ({ name: 'Bricolage', data, weight: 800 as const, style: 'normal' as const })),
    readFile(join(dir, 'inter-latin-500-normal.woff')).then((data) => ({ name: 'Inter', data, weight: 500 as const, style: 'normal' as const })),
    readFile(join(dir, 'inter-latin-700-normal.woff')).then((data) => ({ name: 'Inter', data, weight: 700 as const, style: 'normal' as const })),
  ])
  return fonts
}

function price(min: number, max: number): string {
  return min === max ? `€${min}` : `€${min}–${max}`
}

/**
 * Immagine 1080×1350 (formato verticale dei social) con i regali scelti.
 * Contiene solo dati del catalogo: niente nome, niente testo libero, niente
 * spiegazioni (che possono citare dettagli personali).
 */
export async function GET(request: Request) {
  const ids = parseShareIds(new URL(request.url).searchParams.get('regali'))
  const { gifts } = await getCatalog(db() ? loadActiveGifts : undefined)
  const byId = new Map(gifts.map((g) => [g.id, g]))
  const chosen = ids.map((id) => byId.get(id)).filter((g) => g !== undefined)
  if (chosen.length === 0) return new Response('Nessun regalo valido', { status: 400 })

  const title = chosen.length === 1 ? 'Il Re ha scelto un regalo' : `Il Re ha scelto ${chosen.length} regali`

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', flexDirection: 'column', background: '#24163a', color: '#fff8f0', padding: '80px 72px', fontFamily: 'Inter' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#ffd25e" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z" />
            <path d="M5 19h14" />
          </svg>
          <span style={{ fontFamily: 'Bricolage', fontSize: 40, fontWeight: 800 }}>Il Re dei Regali</span>
        </div>
        <div style={{ display: 'flex', fontFamily: 'Bricolage', fontWeight: 800, fontSize: 84, lineHeight: 1.02, letterSpacing: -2, marginTop: 56 }}>{title}</div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22, marginTop: 40, flexGrow: 1 }}>
          {chosen.map((g, i) => (
            <div
              key={g.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 28,
                background: '#fff8f0',
                color: '#24163a',
                borderRadius: 32,
                padding: chosen.length <= 3 ? '38px 40px' : '26px 34px',
                transform: `rotate(${i % 2 ? 0.8 : -0.8}deg)`,
              }}
            >
              <span style={{ display: 'flex', fontFamily: 'Bricolage', fontWeight: 800, fontSize: 52, color: '#b23a22', width: 44 }}>{i + 1}</span>
              <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, gap: 6 }}>
                <span style={{ fontSize: 22, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#4a3d5c' }}>
                  {CATEGORIES[g.category]} · {price(g.price_min, g.price_max)}
                </span>
                <span style={{ fontSize: chosen.length <= 3 ? 44 : 36, fontWeight: 700, lineHeight: 1.15 }}>{g.name}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 28, color: '#e9e1f5', marginTop: 40 }}>
          <span>Il regalo che non verrà riciclato.</span>
          <span style={{ background: '#ff5a3c', color: '#24163a', fontWeight: 700, borderRadius: 999, padding: '14px 28px' }}>Fai il gioco</span>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: await loadFonts(),
      headers: { 'Cache-Control': 'public, max-age=86400, immutable' },
    },
  )
}

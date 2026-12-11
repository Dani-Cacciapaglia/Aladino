'use client'

import { useState } from 'react'

/**
 * Condivide l'immagine 1080×1350 dei regali (solo nomi e prezzi del catalogo).
 * Web Share con file dove c'è (telefoni), altrimenti scarica il PNG.
 */
export function ShareList({ giftIds }: { giftIds: string[] }) {
  const [status, setStatus] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')

  async function share() {
    setStatus('busy')
    try {
      const res = await fetch(`/api/condividi?regali=${giftIds.map(encodeURIComponent).join(',')}`)
      if (!res.ok) throw new Error(String(res.status))
      const blob = await res.blob()
      const file = new File([blob], 'il-re-dei-regali.png', { type: 'image/png' })
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Il Re dei Regali', text: 'Le idee regalo che mi ha proposto il Re. Tu quale sceglieresti?' })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 5000)
      }
      setStatus('done')
    } catch (error) {
      // Chi chiude il pannello di condivisione non ha sbagliato nulla.
      setStatus(error instanceof DOMException && error.name === 'AbortError' ? 'idle' : 'error')
    }
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => void share()}
        disabled={status === 'busy' || giftIds.length === 0}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-notte font-semibold text-crema disabled:opacity-60"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5" />
        </svg>
        {status === 'busy' ? 'Preparo l’immagine…' : 'Chiedi un parere: condividi la lista'}
      </button>
      <p className="text-center text-xs text-inchiostro" aria-live="polite">
        {status === 'done' && 'Fatto. Nell’immagine ci sono solo i regali: niente nomi, niente dettagli.'}
        {status === 'error' && 'Non sono riuscito a preparare l’immagine: riprova tra poco.'}
        {status === 'idle' && 'Nell’immagine ci sono solo i regali: niente nomi, niente dettagli.'}
      </p>
    </div>
  )
}

'use client'

import type { ReactNode } from 'react'

type ChoiceProps = {
  selected: boolean
  onClick: () => void
  title: string
  hint?: string
  icon?: ReactNode
  /** `radio` per scelta singola, `checkbox` per scelta multipla. */
  role?: 'radio' | 'checkbox'
}

/** Carta selezionabile, almeno 72 px di altezza: comoda con il pollice. */
export function Choice({ selected, onClick, title, hint, icon, role = 'radio' }: ChoiceProps) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-[20px] border-[1.5px] px-3.5 py-3 text-left transition ${
        selected ? 'border-fiocco bg-fiocco text-notte' : 'border-notte-3 bg-notte-2 text-crema hover:border-lilla-2'
      }`}
    >
      {icon && (
        <span
          className={`flex size-11 flex-none items-center justify-center rounded-[14px] ${selected ? 'bg-corona' : 'bg-lilla'} text-notte`}
        >
          {icon}
        </span>
      )}
      <span className="flex flex-col gap-0.5">
        <span className="font-display text-[17px] font-bold">{title}</span>
        {hint && <span className="text-[13px] leading-snug opacity-85">{hint}</span>}
      </span>
    </button>
  )
}

/** Pill compatta per scelte rapide (occasione, tempi, esclusioni). */
export function Pill({ selected, onClick, children, role = 'radio' }: { selected: boolean; onClick: () => void; children: ReactNode; role?: 'radio' | 'checkbox' }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={`min-h-11 rounded-full border-[1.5px] px-4 py-2.5 text-[15px] font-semibold transition ${
        selected ? 'border-corona bg-corona text-notte' : 'border-notte-3 bg-transparent text-crema hover:border-lilla-2'
      }`}
    >
      {children}
    </button>
  )
}

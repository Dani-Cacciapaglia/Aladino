import type { ButtonHTMLAttributes } from 'react'

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { type = 'button', children, className, ...rest } = props
  return (
    <button
      type={type}
      {...rest}
      className={`inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-6 py-3 text-lg font-semibold shadow-md text-white transition border-2 border-transparent hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:border-emerald-700 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${className ?? ''}`}
      tabIndex={0}
    >
      {children}
    </button>
  )
}

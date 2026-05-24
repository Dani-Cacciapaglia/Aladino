import type { ButtonHTMLAttributes } from 'react'

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { type = 'button' } = props
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-3 text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-300 ${props.className ?? ''}`}
    />
  )
}

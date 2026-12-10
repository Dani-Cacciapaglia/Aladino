export function Crown({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z" />
      <path d="M5 19h14" />
    </svg>
  )
}

type ProgressBarProps = {
  currentStep: number
  totalSteps: number
}

export function ProgressBar({ currentStep, totalSteps }: ProgressBarProps) {
  const progress = Math.max(0, Math.min(100, (currentStep / totalSteps) * 100))
  return (
    <div className="w-full rounded-full bg-slate-200 h-3 overflow-hidden">
      <div className="h-full bg-slate-900 transition-all duration-300" style={{ width: `${progress}%` }} />
    </div>
  )
}

type GiftPitchProps = {
  giftId: number
  pitch: string
}

export function GiftPitch({ giftId, pitch }: GiftPitchProps) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">Gift ID: {giftId}</p>
      <p className="mt-3 text-slate-700">{pitch}</p>
    </section>
  )
}

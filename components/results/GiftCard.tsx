import type { Gift } from '@/types'

type GiftCardProps = {
  gift: Gift
}

export function GiftCard({ gift }: GiftCardProps) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <img src={gift.image_url ?? '/placeholder.png'} alt={gift.name} className="mb-4 h-52 w-full rounded-3xl object-cover" />
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">{gift.category}</p>
        <h3 className="text-xl font-semibold mt-2">{gift.name}</h3>
        <p className="mt-3 text-slate-600">{gift.description}</p>
      </div>
    </article>
  )
}

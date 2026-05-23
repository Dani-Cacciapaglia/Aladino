export async function embedText(text: string): Promise<number[]> {
  // TODO: implement embedding with OpenAI text-embedding-3-small or Vercel AI SDK
  return []
}

export type PitchRequest = {
  gifts: Array<{ id: number; name: string; description: string; category: string }>
  profile: string
}

export async function generateGiftPitch(request: PitchRequest): Promise<Array<{ gift_id: number; pitch: string }>> {
  // TODO: implement LLM pitch generation with gpt-4o
  return request.gifts.map((gift) => ({ gift_id: gift.id, pitch: `Placeholder pitch for ${gift.name}.` }))
}

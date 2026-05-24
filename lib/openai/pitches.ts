import { env } from '@/lib/env'
import type { GiftPitch, GiftRow, SessionProfile } from '@/types'
import { OPENAI_PITCH_MODEL, GROQ_PITCH_MODEL } from '@/lib/constants'
import { mockGeneratePitches } from './mock'

interface OpenAIChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface OpenAIChatResponse {
  choices: Array<{
    message: OpenAIChatMessage
  }>
}

interface GroqCompletionResponse {
  output: Array<{ content: string }>
}

function buildPitchPrompt(profile: SessionProfile, gifts: GiftRow[]): string {
  const giftDescriptions = gifts
    .map((gift) => `${gift.id}: ${gift.name}. ${gift.description}`)
    .join('\n')

  return `Profile: ${profile.profile_text}\n\nGifts:\n${giftDescriptions}\n\nRespond with a valid JSON array of objects {"gift_id": "<id>", "pitch": "<pitch>"}. Each pitch must be exactly two sentences, never generic, and must explain why the gift is perfect for this specific person.`
}

export async function generatePitches(gifts: GiftRow[], profile: SessionProfile): Promise<GiftPitch[]> {
  if (gifts.length === 0) {
    return []
  }

  // If credentials are missing, return deterministic mock pitches for the prototype
  const wantsGroq = env.AI_PROVIDER === 'groq'
  const missingGroq = wantsGroq && !env.GROQ_API_KEY
  const missingOpenAI = !wantsGroq && !env.OPENAI_API_KEY
  if (missingGroq || missingOpenAI) {
    return mockGeneratePitches(gifts, profile)
  }

  if (wantsGroq) return generateGroqPitches(gifts, profile)
  return generateOpenAIPitches(gifts, profile)
}

async function generateOpenAIPitches(gifts: GiftRow[], profile: SessionProfile): Promise<GiftPitch[]> {
  const messages = [
    {
      role: 'system',
      content:
        'You are a gift curator. For each gift, write 2 sentences explaining why THIS specific gift is perfect for THIS specific person. Never be generic. Never suggest the gift could suit anyone else. Return only valid JSON with no markdown and no preamble.',
    },
    {
      role: 'user',
      content: buildPitchPrompt(profile, gifts),
    },
  ]

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_PITCH_MODEL,
      messages,
      max_tokens: 400,
      temperature: 0.8,
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`OpenAI pitch request failed: ${response.status} ${body}`)
  }

  const payload = (await response.json()) as OpenAIChatResponse
  const assistant = payload.choices?.[0]?.message?.content ?? ''

  try {
    const parsed = JSON.parse(assistant) as GiftPitch[]
    return parsed
  } catch (err) {
    throw new Error('Failed to parse OpenAI pitch response as JSON')
  }
}

async function generateGroqPitches(gifts: GiftRow[], profile: SessionProfile): Promise<GiftPitch[]> {
  const payload = {
    model: GROQ_PITCH_MODEL,
    prompt: buildPitchPrompt(profile, gifts),
    max_output_tokens: 400,
    temperature: 0.8,
  }

  const response = await fetch('https://api.groq.ai/v1/complete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Groq pitch request failed: ${response.status} ${body}`)
  }

  const result = (await response.json()) as GroqCompletionResponse
  const content = result.output?.[0]?.content ?? ''

  try {
    const parsed = JSON.parse(content) as GiftPitch[]
    return parsed
  } catch (err) {
    throw new Error('Failed to parse Groq pitch response as JSON')
  }
}

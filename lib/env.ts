import { z } from 'zod'

const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  AI_PROVIDER: z.enum(['openai', 'groq']),
  OPENAI_API_KEY: z.string().min(1).optional(),
  GROQ_API_KEY: z.string().min(1).optional(),
  EMBEDDING_PROVIDER: z.enum(['openai', 'ollama']),
  OLLAMA_BASE_URL: z.string().url().optional(),
  SUPABASE_URL: z.string().url().optional(),
})

const EnvValidationSchema = EnvSchema.superRefine((data, ctx) => {
  if (data.AI_PROVIDER === 'openai' && !data.OPENAI_API_KEY) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'OPENAI_API_KEY is required when AI_PROVIDER=openai',
      path: ['OPENAI_API_KEY'],
    })
  }

  if (data.AI_PROVIDER === 'groq' && !data.GROQ_API_KEY) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'GROQ_API_KEY is required when AI_PROVIDER=groq',
      path: ['GROQ_API_KEY'],
    })
  }

  if (data.EMBEDDING_PROVIDER === 'ollama' && !data.OLLAMA_BASE_URL) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'OLLAMA_BASE_URL is required when EMBEDDING_PROVIDER=ollama',
      path: ['OLLAMA_BASE_URL'],
    })
  }
})

export const env = EnvValidationSchema.parse(process.env)

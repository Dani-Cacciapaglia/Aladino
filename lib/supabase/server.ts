import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'

let realServer: any | null = null
try {
  if (env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    realServer = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    })
  }
} catch (err) {
  realServer = null
}

let _supabaseServer: any
if (realServer) {
  _supabaseServer = realServer
} else {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createMockSupabase } = require('./mock')
  _supabaseServer = createMockSupabase()
}

export const supabaseServer = _supabaseServer

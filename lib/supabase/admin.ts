import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'

let realAdmin: any | null = null
try {
  if ((env.SUPABASE_SERVICE_ROLE_KEY && (env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL)) || (env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    realAdmin = createClient(env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    })
  }
} catch (err) {
  realAdmin = null
}

let _supabaseAdmin: any
if (realAdmin) {
  _supabaseAdmin = realAdmin
} else {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createMockSupabase } = require('./mock')
  _supabaseAdmin = createMockSupabase()
}

export const supabaseAdmin = _supabaseAdmin

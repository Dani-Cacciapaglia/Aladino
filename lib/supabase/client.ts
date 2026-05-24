import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'

let real: any | null = null
try {
	if (env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
		real = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
	}
} catch (err) {
	real = null
}

let _supabaseClient: any
if (real) {
	_supabaseClient = real
} else {
	// fallback to a lightweight mock to allow local prototype without credentials
	// eslint-disable-next-line @typescript-eslint/no-var-requires
	const { createMockSupabase } = require('./mock')
	_supabaseClient = createMockSupabase()
}

export const supabaseClient = _supabaseClient

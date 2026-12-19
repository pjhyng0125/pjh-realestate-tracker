import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getServerEnv } from './env.js'

let cachedClient: SupabaseClient | undefined

/**
 * service_role(secret) 키 클라이언트. RLS를 우회하므로 서버(api/)에서만 사용.
 * src/에서 import 금지.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient

  const env = getServerEnv()
  cachedClient = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return cachedClient
}

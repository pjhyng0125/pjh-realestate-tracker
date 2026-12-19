import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const clientEnvSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
})

let cachedClient: SupabaseClient | undefined

/** 읽기 전용(publishable 키) 클라이언트. 키 미설정 시 키 이름을 담아 throw → 화면에서 에러로 표시 */
export function getSupabase(): SupabaseClient {
  if (cachedClient) return cachedClient

  const result = clientEnvSchema.safeParse(import.meta.env)
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
    throw new Error(`환경변수가 설정되지 않았습니다: ${keys.join(', ')}`)
  }

  cachedClient = createClient(result.data.VITE_SUPABASE_URL, result.data.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  })
  return cachedClient
}

/** Supabase Data API는 요청당 최대 1000행이라, 그 이상은 range로 나눠 끝까지 받는다 */
export const PAGE_LIMIT = 1000

type RangeQuery = (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>

export async function fetchAllRows(query: RangeQuery): Promise<unknown[]> {
  const rows: unknown[] = []
  for (let from = 0; ; from += PAGE_LIMIT) {
    const { data, error } = await query(from, from + PAGE_LIMIT - 1)
    if (error) throw new Error(error.message)
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE_LIMIT) return rows
  }
}

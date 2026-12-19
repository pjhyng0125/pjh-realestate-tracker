import { z } from 'zod'

const serverEnvSchema = z.object({
  MOLIT_API_KEY: z.string().min(1),
  MOLIT_API_BASE: z.url(),
  KAKAO_REST_KEY: z.string().min(1),
  // 공개 값이라 클라이언트용 VITE_ 변수를 서버에서도 그대로 사용
  VITE_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  CRON_SECRET: z.string().min(16),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>

let cachedEnv: ServerEnv | undefined

/** 서버 환경변수를 검증해 반환. 누락·형식 오류 시 해당 키 이름을 담아 throw (값은 노출하지 않음) */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv

  const result = serverEnvSchema.safeParse(process.env)
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
    throw new Error(`서버 환경변수 누락 또는 형식 오류: ${keys.join(', ')}`)
  }

  cachedEnv = result.data
  return cachedEnv
}

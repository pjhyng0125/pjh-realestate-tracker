/**
 * 로컬에서 크론 핸들러를 그대로 실행한다 (vercel dev 없이 수집 검증용).
 * 실행: npm run collect:local
 */
import { GET } from '../api/cron/collect.js'

const request = new Request('http://localhost/api/cron/collect', {
  headers: { authorization: `Bearer ${process.env.CRON_SECRET ?? ''}` },
})

const response = await GET(request)
process.stdout.write(`HTTP ${response.status}\n${JSON.stringify(await response.json(), null, 2)}\n`)
process.exitCode = response.ok ? 0 : 1

import { timingSafeEqual } from 'node:crypto'
import {
  buildCollectTargets,
  collectTrades,
  geocodePendingComplexes,
  recentDealYearMonths,
  type GeocodeSummary,
} from '../_lib/collect.js'
import { getServerEnv } from '../_lib/env.js'

// 신고 기한(계약 후 30일)과 해제 신고를 반영하려고 최근 3개월을 매일 다시 수집
const COLLECT_MONTH_COUNT = 3
const COLLECT_CONCURRENCY = 5
// vercel.json maxDuration(300초) 전에 응답하도록 지오코딩 마감을 실행 시작 기준 240초로 둔다
const GEOCODE_DEADLINE_MS = 240_000

function authorized(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`)
  const received = Buffer.from(header ?? '')
  return received.length === expected.length && timingSafeEqual(received, expected)
}

/**
 * Vercel Cron 매일 03:00 KST ("0 18 * * *" UTC).
 * Vercel이 Authorization: Bearer ${CRON_SECRET} 헤더를 붙여 호출한다.
 */
export async function GET(request: Request): Promise<Response> {
  const startedAt = Date.now()

  let cronSecret: string
  try {
    cronSecret = getServerEnv().CRON_SECRET
  } catch (error) {
    console.error(error)
    return Response.json({ ok: false, error: error instanceof Error ? error.message : '환경변수 오류' }, { status: 500 })
  }

  if (!authorized(request.headers.get('authorization'), cronSecret)) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  const dealYearMonths = recentDealYearMonths(COLLECT_MONTH_COUNT)
  const results = await collectTrades(buildCollectTargets(dealYearMonths), COLLECT_CONCURRENCY)
  const failed = results.filter((result) => result.status === 'failed')
  for (const result of failed) console.error(`수집 실패 ${result.lawdCode}/${result.dealYearMonth}: ${result.error}`)

  let geocode: GeocodeSummary | { error: string }
  try {
    geocode = await geocodePendingComplexes(startedAt + GEOCODE_DEADLINE_MS)
  } catch (error) {
    geocode = { error: error instanceof Error ? error.message : String(error) }
    console.error(`지오코딩 실패: ${geocode.error}`)
  }

  const body = {
    ok: failed.length === 0 && !('error' in geocode),
    dealYearMonths,
    targets: results.length,
    failed: failed.map(({ lawdCode, dealYearMonth, error }) => ({ lawdCode, dealYearMonth, error })),
    fetched: results.reduce((sum, result) => sum + result.fetched, 0),
    upserted: results.reduce((sum, result) => sum + result.upserted, 0),
    geocode,
    elapsedMs: Date.now() - startedAt,
  }

  // 전부 실패한 경우만 5xx (일부 실패는 다음 날 재수집되므로 200 + failed 목록)
  return Response.json(body, { status: failed.length === results.length ? 502 : 200 })
}

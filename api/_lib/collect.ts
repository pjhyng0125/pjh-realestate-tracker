import { z } from 'zod'
import { DISTRICT_NAME_BY_CODE, SEOUL_DISTRICTS } from '../../src/constants/districts.js'
import { mapWithConcurrency } from './concurrency.js'
import { getServerEnv } from './env.js'
import { geocodeFirstMatch } from './kakao.js'
import { fetchMolitTrades, type MolitTrade } from './molit.js'
import { getSupabaseAdmin } from './supabaseAdmin.js'

const UPSERT_CHUNK_SIZE = 500
const GEOCODE_CONCURRENCY = 5
const GEOCODE_BATCH_SIZE = 1000 // Supabase Data API 기본 최대 반환 행 수
const GEOCODE_RETRY_DAYS = 7 // 지오코딩 실패 단지는 7일 후 재시도
const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const TRADE_CONFLICT_KEY = 'apt_seq,deal_date,exclusive_area,floor,deal_amount,apt_dong'

export type CollectTarget = {
  lawdCode: string
  dealYearMonth: string // YYYYMM
}

export type CollectTargetResult = CollectTarget & {
  status: 'success' | 'failed'
  fetched: number
  upserted: number
  error: string | null
}

export type GeocodeSummary = {
  pending: number // 이번 실행에서 대상이 된 단지 수
  geocoded: number
  notFound: number
  failed: number
  skipped: number // 시간 예산 초과로 다음 실행으로 넘긴 수
  firstError: string | null
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size))
  return chunks
}

/** KST 기준 이번 달부터 거슬러 count개월의 YYYYMM 목록 (최신순) */
export function recentDealYearMonths(count: number, now: Date = new Date()): string[] {
  const kst = new Date(now.getTime() + KST_OFFSET_MS)
  const months: string[] = []
  for (let offset = 0; offset < count; offset++) {
    const date = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - offset, 1))
    months.push(`${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}`)
  }
  return months
}

/** 서울 25개 구 × 계약월 조합 */
export function buildCollectTargets(dealYearMonths: readonly string[]): CollectTarget[] {
  return dealYearMonths.flatMap((dealYearMonth) =>
    SEOUL_DISTRICTS.map((district) => ({ lawdCode: district.code, dealYearMonth })),
  )
}

function toComplexRows(trades: readonly MolitTrade[]) {
  const byAptSeq = new Map<string, MolitTrade>()
  for (const trade of trades) byAptSeq.set(trade.aptSeq, trade)

  // 동시에 실행되는 다른 구·월 작업과 같은 단지를 upsert할 수 있어, 락 순서를 맞추려고 정렬
  return [...byAptSeq.values()]
    .sort((a, b) => a.aptSeq.localeCompare(b.aptSeq))
    .map((trade) => ({
      apt_seq: trade.aptSeq,
      name: trade.aptName,
      lawd_cd: trade.lawdCode,
      umd_name: trade.umdName,
      jibun: trade.jibun,
      road_name: trade.roadAddress,
      build_year: trade.buildYear,
      // lat/lng/geocoded_at은 넣지 않음 → upsert 시 기존 좌표 유지
    }))
}

function toTradeRows(trades: readonly MolitTrade[]) {
  // 한 번의 upsert 안에 같은 유니크 키가 두 번 있으면 Postgres가 에러를 내므로 미리 합친다.
  // 해제 후 같은 조건으로 재신고된 경우 두 건이 같은 키가 되는데, 거래는 유효하므로 정상 건을 우선한다.
  const byKey = new Map<string, MolitTrade>()
  for (const trade of trades) {
    const key = [trade.aptSeq, trade.dealDate, trade.exclusiveArea, trade.floor, trade.dealAmount, trade.aptDong].join('|')
    const existing = byKey.get(key)
    if (!existing || (existing.canceled && !trade.canceled)) byKey.set(key, trade)
  }

  return [...byKey.values()].map((trade) => ({
    apt_seq: trade.aptSeq,
    deal_date: trade.dealDate,
    exclusive_area: trade.exclusiveArea,
    floor: trade.floor,
    deal_amount: trade.dealAmount,
    apt_dong: trade.aptDong,
    dealing_type: trade.dealingType,
    canceled: trade.canceled,
    canceled_date: trade.canceledDate,
    registered_date: trade.registeredDate,
  }))
}

async function upsertInChunks(table: string, rows: readonly object[], onConflict: string): Promise<void> {
  const supabase = getSupabaseAdmin()
  for (const rowsChunk of chunk(rows, UPSERT_CHUNK_SIZE)) {
    const { error } = await supabase.from(table).upsert(rowsChunk, { onConflict })
    if (error) throw new Error(`${table} upsert 실패: ${error.message}`)
  }
}

/** 구·월 1건 수집: 국토부 조회 → 단지 upsert → 거래 upsert → collect_runs 기록. 실패해도 throw하지 않음 */
export async function collectTarget(target: CollectTarget): Promise<CollectTargetResult> {
  const env = getServerEnv()
  const startedAt = new Date().toISOString()
  let result: CollectTargetResult

  try {
    const { trades, invalidCount } = await fetchMolitTrades({
      apiBase: env.MOLIT_API_BASE,
      serviceKey: env.MOLIT_API_KEY,
      ...target,
    })

    // trades가 complexes를 FK로 참조하므로 단지를 먼저 저장
    await upsertInChunks('complexes', toComplexRows(trades), 'apt_seq')
    const tradeRows = toTradeRows(trades)
    await upsertInChunks('trades', tradeRows, TRADE_CONFLICT_KEY)

    result = {
      ...target,
      status: 'success',
      fetched: trades.length + invalidCount,
      upserted: tradeRows.length,
      error: invalidCount > 0 ? `검증 실패 ${invalidCount}건 제외` : null,
    }
  } catch (error) {
    result = { ...target, status: 'failed', fetched: 0, upserted: 0, error: errorMessage(error) }
  }

  const { error: logError } = await getSupabaseAdmin()
    .from('collect_runs')
    .insert({
      lawd_cd: result.lawdCode,
      deal_ymd: result.dealYearMonth,
      status: result.status,
      fetched: result.fetched,
      upserted: result.upserted,
      error: result.error,
      started_at: startedAt,
      finished_at: new Date().toISOString(),
    })
  // 로그 기록 실패는 수집 결과에 영향을 주지 않도록 서버 로그로만 남김
  if (logError) console.error(`collect_runs 기록 실패 (${result.lawdCode}/${result.dealYearMonth}): ${logError.message}`)

  return result
}

export async function collectTrades(targets: readonly CollectTarget[], concurrency: number): Promise<CollectTargetResult[]> {
  return mapWithConcurrency(targets, concurrency, (target) => collectTarget(target))
}

const pendingComplexSchema = z.object({
  apt_seq: z.string(),
  lawd_cd: z.string(),
  umd_name: z.string(),
  jibun: z.string().nullable(),
  road_name: z.string().nullable(),
})

type PendingComplex = z.infer<typeof pendingComplexSchema>

/** 도로명 주소 우선, 실패 시 지번 주소로 재시도 */
function geocodeQueries(complex: PendingComplex): string[] {
  const district = DISTRICT_NAME_BY_CODE.get(complex.lawd_cd)
  if (!district) return []

  const queries: string[] = []
  if (complex.road_name) queries.push(`서울특별시 ${district} ${complex.road_name}`)
  if (complex.jibun) queries.push(`서울특별시 ${district} ${complex.umd_name} ${complex.jibun}`)
  return queries
}

async function fetchPendingComplexes(): Promise<PendingComplex[]> {
  const retryCutoff = new Date(Date.now() - GEOCODE_RETRY_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await getSupabaseAdmin()
    .from('complexes')
    .select('apt_seq, lawd_cd, umd_name, jibun, road_name')
    .is('lat', null)
    .or(`geocoded_at.is.null,geocoded_at.lt.${retryCutoff}`)
    .order('apt_seq')
    .limit(GEOCODE_BATCH_SIZE)
  if (error) throw new Error(`지오코딩 대상 조회 실패: ${error.message}`)
  return z.array(pendingComplexSchema).parse(data)
}

/**
 * 좌표 없는 단지를 카카오로 지오코딩. 마감 시각까지 1000건 단위로 반복한다.
 * 결과 없음 → geocoded_at만 기록해 7일간 재시도 제외.
 * 카카오 HTTP 오류 → geocoded_at을 남기지 않아 다음 실행에서 바로 재시도.
 */
export async function geocodePendingComplexes(deadline: number): Promise<GeocodeSummary> {
  const env = getServerEnv()
  const supabase = getSupabaseAdmin()
  const summary: GeocodeSummary = { pending: 0, geocoded: 0, notFound: 0, failed: 0, skipped: 0, firstError: null }

  while (Date.now() < deadline) {
    const pending = await fetchPendingComplexes()
    if (pending.length === 0) break
    summary.pending += pending.length
    const processedBefore = summary.geocoded + summary.notFound

    await mapWithConcurrency(pending, GEOCODE_CONCURRENCY, async (complex) => {
      if (Date.now() > deadline) {
        summary.skipped++
        return
      }

      try {
        const coordinates = await geocodeFirstMatch(geocodeQueries(complex), env.KAKAO_REST_KEY)
        const { error: updateError } = await supabase
          .from('complexes')
          .update({ ...(coordinates ?? {}), geocoded_at: new Date().toISOString() })
          .eq('apt_seq', complex.apt_seq)
        if (updateError) throw new Error(`좌표 저장 실패: ${updateError.message}`)

        if (coordinates) summary.geocoded++
        else summary.notFound++
      } catch (geocodeError) {
        summary.failed++
        summary.firstError ??= `${complex.apt_seq}: ${errorMessage(geocodeError)}`
      }
    })

    // 실패한 단지는 다음 조회에 다시 잡히므로, 진전이 없으면(전부 실패) 무한 반복을 막고 중단
    // 한 배치가 가득 차지 않았으면 남은 대상이 없다는 뜻
    if (summary.geocoded + summary.notFound === processedBefore || pending.length < GEOCODE_BATCH_SIZE) break
  }

  return summary
}

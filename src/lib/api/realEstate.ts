import { z } from 'zod'
import { AREA_RANGES, type AreaRangeValue } from '../../constants/areaRanges'
import type { Complex, ComplexSummary, ComplexTrade, DistrictMonthlyStat, DistrictTrade } from '../../types/realEstate'
import { complexSchema, complexSummarySchema, complexTradeSchema, districtMonthlyStatSchema, districtTradeSchema } from './schemas'
import { fetchAllRows, getSupabase } from './supabase'

export const DISTRICT_TRADES_PAGE_SIZE = 30

/** 구 × 월 통계 전체 (lawdCode를 주면 해당 구만) */
export async function fetchDistrictMonthlyStats(lawdCode?: string): Promise<DistrictMonthlyStat[]> {
  const rows = await fetchAllRows((from, to) => {
    let query = getSupabase()
      .from('district_monthly_stats')
      .select('*')
      .order('deal_month')
      .order('lawd_cd')
      .range(from, to)
    if (lawdCode) query = query.eq('lawd_cd', lawdCode)
    return query
  })
  return z.array(districtMonthlyStatSchema).parse(rows)
}

/** 가장 최근 계약일 (데이터 기준일 표시용). 데이터가 없으면 null */
export async function fetchLatestDealDate(): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from('trades')
    .select('deal_date')
    .order('deal_date', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return z.object({ deal_date: z.string() }).nullable().parse(data)?.deal_date ?? null
}

type DistrictTradesParams = {
  lawdCode: string
  areaRange: AreaRangeValue
  page: number
}

/** 구의 최근 거래 (최신 계약일순, 페이지 단위) */
export async function fetchDistrictTrades({ lawdCode, areaRange, page }: DistrictTradesParams): Promise<DistrictTrade[]> {
  const from = page * DISTRICT_TRADES_PAGE_SIZE
  // complexes!inner: 단지와 조인해 구 코드로 필터 (inner라서 조건에 맞는 거래만 남음)
  let query = getSupabase()
    .from('trades')
    .select('id, apt_seq, deal_date, exclusive_area, floor, deal_amount, apt_dong, canceled, complexes!inner(name, umd_name)')
    .eq('complexes.lawd_cd', lawdCode)

  const range = AREA_RANGES.find((option) => option.value === areaRange)
  if (range?.min !== undefined) query = query.gt('exclusive_area', range.min)
  if (range?.max !== undefined) query = query.lte('exclusive_area', range.max)

  const { data, error } = await query
    .order('deal_date', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + DISTRICT_TRADES_PAGE_SIZE - 1)
  if (error) throw new Error(error.message)
  return z.array(districtTradeSchema).parse(data)
}

/** 단지 기본 정보. 없으면 null */
export async function fetchComplex(aptSeq: string): Promise<Complex | null> {
  const { data, error } = await getSupabase()
    .from('complexes')
    .select('apt_seq, name, lawd_cd, umd_name, jibun, road_name, build_year, lat, lng')
    .eq('apt_seq', aptSeq)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return complexSchema.nullable().parse(data)
}

/** 지도용 단지 요약 전체 (좌표 있는 단지만). 서울 수천 건 규모라 한 번에 받아 클라이언트에서 영역 필터링 */
export async function fetchComplexSummaries(): Promise<ComplexSummary[]> {
  const rows = await fetchAllRows((from, to) =>
    getSupabase()
      .from('complex_summaries')
      .select(
        'apt_seq, name, lawd_cd, umd_name, build_year, lat, lng, last_deal_date, last_deal_amount, last_exclusive_area, previous_deal_amount, previous_deal_date',
      )
      .not('lat', 'is', null)
      .order('apt_seq')
      .range(from, to),
  )
  return z.array(complexSummarySchema).parse(rows)
}

/** 단지의 전체 거래 (계약일 오름차순, 해제 포함) */
export async function fetchComplexTrades(aptSeq: string): Promise<ComplexTrade[]> {
  const rows = await fetchAllRows((from, to) =>
    getSupabase()
      .from('trades')
      .select('id, deal_date, exclusive_area, floor, deal_amount, apt_dong, dealing_type, canceled, canceled_date')
      .eq('apt_seq', aptSeq)
      .order('deal_date')
      .order('id')
      .range(from, to),
  )
  return z.array(complexTradeSchema).parse(rows)
}

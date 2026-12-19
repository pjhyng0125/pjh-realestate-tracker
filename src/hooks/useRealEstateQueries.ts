import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type { AreaRangeValue } from '../constants/areaRanges'
import {
  DISTRICT_TRADES_PAGE_SIZE,
  fetchComplex,
  fetchComplexSummaries,
  fetchComplexTrades,
  fetchDistrictMonthlyStats,
  fetchDistrictTrades,
  fetchLatestDealDate,
} from '../lib/api/realEstate'

// 데이터는 하루 한 번 수집되므로 화면 간 이동에서는 다시 받지 않는다
const STALE_TIME_MS = 10 * 60 * 1000

export function useDistrictMonthlyStats(lawdCode?: string) {
  return useQuery({
    queryKey: ['districtMonthlyStats', lawdCode ?? 'all'],
    queryFn: () => fetchDistrictMonthlyStats(lawdCode),
    staleTime: STALE_TIME_MS,
  })
}

export function useLatestDealDate() {
  return useQuery({
    queryKey: ['latestDealDate'],
    queryFn: fetchLatestDealDate,
    staleTime: STALE_TIME_MS,
  })
}

export function useDistrictTrades(lawdCode: string, areaRange: AreaRangeValue) {
  return useInfiniteQuery({
    queryKey: ['districtTrades', lawdCode, areaRange],
    queryFn: ({ pageParam }) => fetchDistrictTrades({ lawdCode, areaRange, page: pageParam }),
    initialPageParam: 0,
    // 한 페이지가 가득 차지 않았으면 마지막 페이지
    getNextPageParam: (lastPage, allPages) => (lastPage.length < DISTRICT_TRADES_PAGE_SIZE ? undefined : allPages.length),
    staleTime: STALE_TIME_MS,
  })
}

export function useComplex(aptSeq: string) {
  return useQuery({
    queryKey: ['complex', aptSeq],
    queryFn: () => fetchComplex(aptSeq),
    staleTime: STALE_TIME_MS,
  })
}

export function useComplexSummaries() {
  return useQuery({
    queryKey: ['complexSummaries'],
    queryFn: fetchComplexSummaries,
    staleTime: STALE_TIME_MS,
  })
}

export function useComplexTrades(aptSeq: string) {
  return useQuery({
    queryKey: ['complexTrades', aptSeq],
    queryFn: () => fetchComplexTrades(aptSeq),
    staleTime: STALE_TIME_MS,
  })
}

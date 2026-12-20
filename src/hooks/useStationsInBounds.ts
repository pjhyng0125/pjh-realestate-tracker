import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchStationsInBounds } from '../lib/api/kakaoPlaces'
import type { LatLngBounds } from '../lib/utils/geo'

const STATION_STALE_TIME_MS = 60 * 60 * 1000

// 지도를 조금만 움직여도 새 요청이 나가지 않도록 영역을 소수 셋째 자리(약 100m)로 맞춘다
function roundBounds(bounds: LatLngBounds): LatLngBounds {
  const round = (value: number) => Math.round(value * 1000) / 1000
  return { south: round(bounds.south), west: round(bounds.west), north: round(bounds.north), east: round(bounds.east) }
}

/** 지도 영역 안의 지하철역. enabled가 false면(축소 상태) 요청하지 않음 */
export function useStationsInBounds(bounds: LatLngBounds | null, enabled: boolean) {
  const rounded = bounds ? roundBounds(bounds) : null
  return useQuery({
    queryKey: ['stationsInBounds', rounded],
    queryFn: () => (rounded ? fetchStationsInBounds(rounded) : Promise.resolve([])),
    enabled: enabled && rounded !== null,
    staleTime: STATION_STALE_TIME_MS,
    placeholderData: keepPreviousData, // 이동 중 라벨이 깜빡이지 않도록 이전 결과 유지
  })
}

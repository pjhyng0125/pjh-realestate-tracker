import { useQuery } from '@tanstack/react-query'
import { searchStations } from '../lib/api/kakaoPlaces'

const STATION_STALE_TIME_MS = 60 * 60 * 1000 // 역 정보는 거의 바뀌지 않음

export function useStationSearch(keyword: string) {
  const trimmed = keyword.trim()
  return useQuery({
    queryKey: ['stationSearch', trimmed],
    queryFn: () => searchStations(trimmed),
    enabled: trimmed.length > 0,
    staleTime: STATION_STALE_TIME_MS,
  })
}

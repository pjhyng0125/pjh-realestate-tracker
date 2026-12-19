import { ComplexMapScreen } from '../components/features/map/ComplexMapScreen'
import { KakaoMapGate } from '../components/features/map/KakaoMapGate'
import { ErrorMessage, LoadingBlock } from '../components/ui/QueryState'
import { useComplexSummaries, useDistrictMonthlyStats } from '../hooks/useRealEstateQueries'
import { referenceMonth } from '../lib/utils/month'
import { districtSnapshots } from '../lib/utils/stats'

export function MapPage() {
  const summariesQuery = useComplexSummaries()
  // 구 라벨용. 실패해도 단지 지도는 보여준다
  const statsQuery = useDistrictMonthlyStats()

  return (
    <div className="h-full">
      <title>지도 · 서울 실거래가</title>
      <h1 className="sr-only">실거래가 지도</h1>
      <KakaoMapGate height="fill">
        {summariesQuery.isPending && <LoadingBlock height="fill" label="단지 정보를 불러오는 중" />}
        {summariesQuery.isError && (
          <div className="p-4">
            <ErrorMessage error={summariesQuery.error} onRetry={() => summariesQuery.refetch()} />
          </div>
        )}
        {summariesQuery.data && (
          <ComplexMapScreen
            summaries={summariesQuery.data}
            districtSnapshots={statsQuery.data ? districtSnapshots(statsQuery.data, referenceMonth()) : []}
          />
        )}
      </KakaoMapGate>
    </div>
  )
}

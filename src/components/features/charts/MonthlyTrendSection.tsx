import type { MonthlyPoint } from '../../../types/realEstate'
import { EmptyMessage } from '../../ui/QueryState'
import { MonthlyPyeongPriceChart } from './MonthlyPyeongPriceChart'
import { MonthlyTradeCountChart } from './MonthlyTradeCountChart'

type MonthlyTrendSectionProps = {
  points: MonthlyPoint[]
}

/** 거래량과 평당가는 단위가 달라 한 차트(이중 축)에 겹치지 않고 두 차트로 나눈다 */
export function MonthlyTrendSection({ points }: MonthlyTrendSectionProps) {
  if (points.length === 0) return <EmptyMessage>표시할 월별 데이터가 없습니다.</EmptyMessage>

  const hasInProgress = points.some((point) => point.inProgress)
  return (
    <div>
      <div className="grid gap-8 md:grid-cols-2">
        <figure>
          <figcaption className="mb-4 text-sm font-bold">월별 거래량</figcaption>
          <MonthlyTradeCountChart points={points} />
        </figure>
        <figure>
          <figcaption className="mb-4 text-sm font-bold">월별 평균 평당가</figcaption>
          <MonthlyPyeongPriceChart points={points} />
        </figure>
      </div>
      {hasInProgress && (
        <p className="mt-4 text-xs text-steel">
          <span aria-hidden="true" className="mr-1 inline-block size-2 bg-outline align-middle" />
          옅은 막대는 신고 기한(계약 후 30일)이 지나지 않은 달로, 거래가 더 늘어날 수 있습니다.
        </p>
      )}
      {points.length < 6 && (
        <p className="mt-1 text-xs text-steel">현재 최근 {points.length}개월 데이터만 수집되어 있습니다. 과거 데이터는 추후 추가됩니다.</p>
      )}
    </div>
  )
}

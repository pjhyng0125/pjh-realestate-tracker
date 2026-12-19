import { formatDate } from '../../../lib/utils/format'
import { reportingDeadline, reportingOpen } from '../../../lib/utils/month'
import { ChangeRate } from '../../ui/ChangeRate'

type TradeCountFooterProps = {
  month: string
  rate: number | null
}

/** 거래량 타일 하단. 신고 기한 전이면 전월 대비 감소가 일시적일 수 있음을 함께 알린다 */
export function TradeCountFooter({ month, rate }: TradeCountFooterProps) {
  return (
    <>
      전월 대비 <ChangeRate rate={rate} />
      {reportingOpen(month) && (
        <span className="mt-1 block text-xs">신고 기한({formatDate(reportingDeadline(month)).slice(5)}) 전이라 늘어날 수 있음</span>
      )}
    </>
  )
}

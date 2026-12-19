import { Link } from 'react-router'
import { formatArea, formatDate, formatPrice } from '../../../lib/utils/format'
import type { DistrictTrade } from '../../../types/realEstate'
import { Tag } from '../../ui/Tag'

type DistrictTradeListProps = {
  trades: readonly DistrictTrade[]
}

/** 구의 최근 거래 목록. 행을 누르면 단지 상세로 이동 */
export function DistrictTradeList({ trades }: DistrictTradeListProps) {
  return (
    <ul className="border-t border-midnight">
      {trades.map((trade) => (
        <li key={trade.id} className="border-b border-disabled">
          <Link to={`/complexes/${trade.aptSeq}`} className="flex items-start justify-between gap-4 py-4 transition-colors hover:bg-surface">
            <div className="min-w-0">
              <p className="truncate font-bold">{trade.complexName}</p>
              <p className="mt-1 text-sm text-steel">
                {trade.umdName} · {formatArea(trade.exclusiveArea)} · {trade.floor}층
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className={`tabular font-bold ${trade.canceled ? 'text-outline line-through' : ''}`}>{formatPrice(trade.dealAmount)}</p>
              <p className="mt-1 flex items-center justify-end gap-2 text-xs text-steel">
                {trade.canceled && <Tag variant="outline">해제</Tag>}
                <span className="tabular">{formatDate(trade.dealDate)}</span>
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}

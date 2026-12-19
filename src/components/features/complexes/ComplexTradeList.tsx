import { formatArea, formatDate, formatPrice } from '../../../lib/utils/format'
import type { ComplexTrade } from '../../../types/realEstate'
import { Tag } from '../../ui/Tag'

type ComplexTradeListProps = {
  trades: readonly ComplexTrade[] // 최신순으로 정렬해서 전달
}

export function ComplexTradeList({ trades }: ComplexTradeListProps) {
  return (
    <ul className="border-t border-midnight">
      {trades.map((trade) => (
        <li key={trade.id} className="flex items-start justify-between gap-4 border-b border-disabled py-4">
          <div className="min-w-0">
            <p className="tabular font-semibold">{formatDate(trade.dealDate)}</p>
            <p className="mt-1 text-sm text-steel">
              {formatArea(trade.exclusiveArea)} · {trade.floor}층{trade.aptDong && ` · ${trade.aptDong}동`}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className={`tabular font-bold ${trade.canceled ? 'text-outline line-through' : ''}`}>{formatPrice(trade.dealAmount)}</p>
            <p className="mt-1 flex items-center justify-end gap-2 text-xs text-steel">
              {trade.canceled && <Tag variant="outline">해제 {trade.canceledDate ? formatDate(trade.canceledDate) : ''}</Tag>}
              {trade.dealingType && <span>{trade.dealingType}</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

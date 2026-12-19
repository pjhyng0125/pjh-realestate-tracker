import { useState } from 'react'
import { Link } from 'react-router'
import { formatCount, formatPrice } from '../../../lib/utils/format'
import type { DistrictSnapshot } from '../../../types/realEstate'
import { ChangeRate } from '../../ui/ChangeRate'
import { Segment } from '../../ui/Segment'

type SortKey = 'name' | 'pyeongPrice' | 'tradeCount'

const SORT_OPTIONS = [
  { value: 'pyeongPrice', label: '평당가순' },
  { value: 'tradeCount', label: '거래량순' },
  { value: 'name', label: '가나다순' },
] as const satisfies readonly { value: SortKey; label: string }[]

function sortSnapshots(snapshots: readonly DistrictSnapshot[], sortKey: SortKey): DistrictSnapshot[] {
  return [...snapshots].sort((a, b) => {
    if (sortKey === 'name') return a.name.localeCompare(b.name, 'ko')
    if (sortKey === 'tradeCount') return b.tradeCount - a.tradeCount
    // 평당가가 없는 구(거래 없음)는 뒤로
    return (b.pyeongPrice ?? -1) - (a.pyeongPrice ?? -1)
  })
}

type DistrictCardGridProps = {
  snapshots: readonly DistrictSnapshot[]
}

export function DistrictCardGrid({ snapshots }: DistrictCardGridProps) {
  const [sortKey, setSortKey] = useState<SortKey>('pyeongPrice')

  return (
    <div>
      <div className="mb-6">
        <Segment label="구 정렬" options={SORT_OPTIONS} value={sortKey} onChange={setSortKey} />
      </div>
      <ul className="grid grid-cols-2 gap-px bg-disabled sm:grid-cols-3 lg:grid-cols-5">
        {sortSnapshots(snapshots, sortKey).map((snapshot) => (
          <li key={snapshot.lawdCode} className="bg-polar">
            <Link
              to={`/regions/${snapshot.lawdCode}`}
              className="flex h-full flex-col gap-2 p-4 transition-colors hover:bg-surface md:p-6"
            >
              <span className="text-lg font-bold">{snapshot.name}</span>
              <span className="tabular text-sm text-slate">
                {snapshot.pyeongPrice === null ? '거래 없음' : <>평당 {formatPrice(Math.round(snapshot.pyeongPrice))}</>}
              </span>
              <span className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-steel">
                <span className="tabular">{formatCount(snapshot.tradeCount)}</span>
                <ChangeRate rate={snapshot.changeRate} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

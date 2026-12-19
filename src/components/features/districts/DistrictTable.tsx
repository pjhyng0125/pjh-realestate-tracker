import { Link } from 'react-router'
import { formatCount, formatPrice } from '../../../lib/utils/format'
import type { DistrictSnapshot } from '../../../types/realEstate'
import { ChangeRate } from '../../ui/ChangeRate'
import { metricValue, type DistrictMetric } from './districtMetrics'

type DistrictTableProps = {
  snapshots: readonly DistrictSnapshot[]
  sortBy: DistrictMetric
}

/** 차트와 같은 데이터를 표로 제공 (정확한 수치 확인·접근성용) */
export function DistrictTable({ snapshots, sortBy }: DistrictTableProps) {
  const rows = [...snapshots].sort((a, b) => (metricValue(b, sortBy) ?? -Infinity) - (metricValue(a, sortBy) ?? -Infinity))

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-96 text-sm">
        <thead>
          <tr className="border-b-2 border-midnight text-left text-xs text-steel">
            <th scope="col" className="py-3 pr-4 font-semibold">
              구
            </th>
            <th scope="col" className="py-3 pr-4 text-right font-semibold">
              평균 평당가
            </th>
            <th scope="col" className="py-3 pr-4 text-right font-semibold">
              전월 대비
            </th>
            <th scope="col" className="py-3 text-right font-semibold">
              거래량
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((snapshot) => (
            <tr key={snapshot.lawdCode} className="border-b border-disabled">
              <th scope="row" className="py-3 pr-4 text-left font-bold">
                <Link to={`/regions/${snapshot.lawdCode}`} className="hover:underline">
                  {snapshot.name}
                </Link>
              </th>
              <td className="tabular py-3 pr-4 text-right">
                {snapshot.pyeongPrice === null ? '—' : formatPrice(Math.round(snapshot.pyeongPrice))}
              </td>
              <td className="py-3 pr-4 text-right">
                <ChangeRate rate={snapshot.changeRate} />
              </td>
              <td className="tabular py-3 text-right">{formatCount(snapshot.tradeCount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

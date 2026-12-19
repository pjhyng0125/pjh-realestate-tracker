import { formatCount, formatPrice, formatPriceShort } from '../../../lib/utils/format'
import type { DistrictSnapshot } from '../../../types/realEstate'

export type DistrictMetric = 'pyeongPrice' | 'tradeCount' | 'changeRate'

export const DISTRICT_METRIC_OPTIONS = [
  { value: 'pyeongPrice', label: '평균 평당가' },
  { value: 'tradeCount', label: '거래량' },
  { value: 'changeRate', label: '전월 대비' },
] as const satisfies readonly { value: DistrictMetric; label: string }[]

export function metricValue(snapshot: DistrictSnapshot, metric: DistrictMetric): number | null {
  return snapshot[metric]
}

/** 툴팁·표용 전체 표기 */
export function formatMetric(value: number, metric: DistrictMetric): string {
  if (metric === 'pyeongPrice') return formatPrice(Math.round(value))
  if (metric === 'tradeCount') return formatCount(value)
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
}

/** 축용 짧은 표기 */
export function formatMetricTick(value: number, metric: DistrictMetric): string {
  if (metric === 'pyeongPrice') return formatPriceShort(value)
  if (metric === 'tradeCount') return String(value)
  return `${value}%`
}

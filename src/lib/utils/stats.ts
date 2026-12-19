import { SEOUL_DISTRICTS } from '../../constants/districts'
import type { DistrictMonthlyStat, DistrictSnapshot, MonthlyPoint } from '../../types/realEstate'
import { unitPriceToPyeongPrice } from './format'
import { addMonths, reportingOpen } from './month'

/** 변동률(%). 비교 대상이 없거나 0이면 null */
export function changeRate(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null
  return ((current - previous) / previous) * 100
}

type Aggregate = { tradeCount: number; pyeongPrice: number | null }

/**
 * 여러 구의 월 통계를 합친다.
 * 구별 평균 ㎡당 가격을 거래량으로 가중 평균하면 전체 거래의 평균과 같다.
 */
function aggregate(stats: readonly DistrictMonthlyStat[]): Aggregate {
  let tradeCount = 0
  let weightedUnitPrice = 0
  let pricedCount = 0
  for (const stat of stats) {
    tradeCount += stat.tradeCount
    if (stat.averageUnitPrice !== null && stat.tradeCount > 0) {
      weightedUnitPrice += stat.averageUnitPrice * stat.tradeCount
      pricedCount += stat.tradeCount
    }
  }
  return {
    tradeCount,
    pyeongPrice: pricedCount > 0 ? unitPriceToPyeongPrice(weightedUnitPrice / pricedCount) : null,
  }
}

/** 월별 시계열 (stats에 포함된 구 전체를 합산). 오래된 달부터 */
export function monthlySeries(stats: readonly DistrictMonthlyStat[], now: Date = new Date()): MonthlyPoint[] {
  const byMonth = new Map<string, DistrictMonthlyStat[]>()
  for (const stat of stats) byMonth.set(stat.dealMonth, [...(byMonth.get(stat.dealMonth) ?? []), stat])

  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dealMonth, monthStats]) => ({
      dealMonth,
      ...aggregate(monthStats),
      inProgress: reportingOpen(dealMonth, now),
    }))
}

export type MonthSummary = Aggregate & {
  canceledCount: number
  previous: Aggregate
  pyeongPriceChangeRate: number | null
  tradeCountChangeRate: number | null
}

/** 기준 월 요약 + 전월 대비 */
export function summarizeMonth(stats: readonly DistrictMonthlyStat[], month: string): MonthSummary {
  const previousMonth = addMonths(month, -1)
  const current = aggregate(stats.filter((stat) => stat.dealMonth === month))
  const previous = aggregate(stats.filter((stat) => stat.dealMonth === previousMonth))
  return {
    ...current,
    canceledCount: stats.filter((stat) => stat.dealMonth === month).reduce((sum, stat) => sum + stat.canceledCount, 0),
    previous,
    pyeongPriceChangeRate: changeRate(current.pyeongPrice, previous.pyeongPrice),
    tradeCountChangeRate: changeRate(current.tradeCount, previous.tradeCount),
  }
}

/** 25개 구의 기준 월 요약 (거래가 없는 구도 포함) */
export function districtSnapshots(stats: readonly DistrictMonthlyStat[], month: string): DistrictSnapshot[] {
  return SEOUL_DISTRICTS.map((district) => {
    const summary = summarizeMonth(
      stats.filter((stat) => stat.lawdCode === district.code),
      month,
    )
    return {
      lawdCode: district.code,
      name: district.name,
      tradeCount: summary.tradeCount,
      pyeongPrice: summary.pyeongPrice,
      changeRate: summary.pyeongPriceChangeRate,
    }
  })
}

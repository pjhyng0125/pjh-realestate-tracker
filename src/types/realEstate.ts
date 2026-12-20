import type { z } from 'zod'
import type {
  complexSchema,
  complexSummarySchema,
  complexTradeSchema,
  districtMonthlyStatSchema,
  districtTradeSchema,
} from '../lib/api/schemas'

export type DistrictMonthlyStat = z.infer<typeof districtMonthlyStatSchema>
export type DistrictTrade = z.infer<typeof districtTradeSchema>
export type Complex = z.infer<typeof complexSchema>
export type ComplexTrade = z.infer<typeof complexTradeSchema>
/** 지도용 단지 요약 (좌표 있는 단지만) */
export type ComplexSummary = z.infer<typeof complexSummarySchema>

/** 홈·통계 화면의 구별 한 달 요약 */
export type DistrictSnapshot = {
  lawdCode: string
  name: string
  tradeCount: number
  pyeongPrice: number | null // 평균 평당가 (만원)
  changeRate: number | null // 전월 대비 평당가 변동률 (%)
}

/** 월별 시계열 한 점 */
export type MonthlyPoint = {
  dealMonth: string // YYYY-MM-01
  tradeCount: number
  pyeongPrice: number | null
  inProgress: boolean // 신고 기한(말일 + 30일) 전인 달 (집계 미완료)
}

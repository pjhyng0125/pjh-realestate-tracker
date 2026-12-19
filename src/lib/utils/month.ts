const KST_OFFSET_MS = 9 * 60 * 60 * 1000

/** KST 기준 이번 달 → "YYYY-MM-01" */
export function currentKstMonth(now: Date = new Date()): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS)
  return toMonthString(kst.getUTCFullYear(), kst.getUTCMonth())
}

/** "YYYY-MM-01"에 delta개월을 더한 달 */
export function addMonths(month: string, delta: number): string {
  const year = Number(month.slice(0, 4))
  const monthIndex = Number(month.slice(5, 7)) - 1 + delta
  const date = new Date(Date.UTC(year, monthIndex, 1))
  return toMonthString(date.getUTCFullYear(), date.getUTCMonth())
}

function toMonthString(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`
}

const REPORTING_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000

/** 해당 월 계약분의 신고 기한 = 말일 + 30일. "YYYY-MM-DD" (KST 날짜) */
export function reportingDeadline(month: string): string {
  const nextMonthStart = Date.parse(addMonths(month, 1)) // UTC 자정 = 다음 달 1일
  return new Date(nextMonthStart - DAY_MS + REPORTING_DAYS * DAY_MS).toISOString().slice(0, 10)
}

/**
 * 신고 기한이 아직 지나지 않은 달인지.
 * 이런 달은 거래가 계속 추가되므로 거래량을 전월과 비교하면 실제보다 줄어든 것처럼 보인다.
 */
export function reportingOpen(month: string, now: Date = new Date()): boolean {
  const todayKst = new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10)
  return todayKst <= reportingDeadline(month)
}

/**
 * 통계 기준 월 = 지난달.
 * 실거래는 계약 후 30일 내 신고라 이번 달은 아직 집계 중이므로 비교 기준에서 제외한다.
 */
export function referenceMonth(now: Date = new Date()): string {
  return addMonths(currentKstMonth(now), -1)
}

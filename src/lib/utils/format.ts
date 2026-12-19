const SQUARE_METERS_PER_PYEONG = 3.3058
const numberFormat = new Intl.NumberFormat('ko-KR')

/** 만원 단위 금액 → "43억 5,000" / "9,800만" */
export function formatPrice(amount: number): string {
  const eok = Math.floor(amount / 10000)
  const rest = Math.round(amount % 10000)
  if (eok === 0) return `${numberFormat.format(rest)}만`
  return rest === 0 ? `${eok}억` : `${eok}억 ${numberFormat.format(rest)}`
}

/** 차트 축용 짧은 금액 → "12.5억" / "9,800만" */
export function formatPriceShort(amount: number): string {
  if (Math.abs(amount) < 10000) return `${numberFormat.format(Math.round(amount))}만`
  return `${(amount / 10000).toFixed(1).replace(/\.0$/, '')}억`
}

export function toPyeong(squareMeters: number): number {
  return squareMeters / SQUARE_METERS_PER_PYEONG
}

/** 만원/㎡ → 만원/평 */
export function unitPriceToPyeongPrice(unitPricePerSquareMeter: number): number {
  return unitPricePerSquareMeter * SQUARE_METERS_PER_PYEONG
}

/** "84.97㎡ · 25.7평" */
export function formatArea(squareMeters: number): string {
  return `${squareMeters.toFixed(2)}㎡ · ${toPyeong(squareMeters).toFixed(1)}평`
}

export function formatCount(count: number): string {
  return `${numberFormat.format(count)}건`
}

/** 변동률 절댓값 → "3.2%" (부호는 ChangeRate 컴포넌트가 아이콘으로 표시) */
export function formatRate(rate: number): string {
  return `${Math.abs(rate).toFixed(1)}%`
}

/** "2026-11-05" → "2026.11.05" */
export function formatDate(date: string): string {
  return date.slice(0, 10).replaceAll('-', '.')
}

/** "2026-11-05" → "26.11.05" (차트 축) */
export function formatDateShort(date: string): string {
  return formatDate(date).slice(2)
}

/** "2026-11-01" → "2026.11" */
export function formatMonth(month: string): string {
  return month.slice(0, 7).replace('-', '.')
}

/** "2026-11-01" → "26.11" (차트 축) */
export function formatMonthShort(month: string): string {
  return month.slice(2, 7).replace('-', '.')
}

/** "2026-11-01" → "11월" */
export function formatMonthName(month: string): string {
  return `${Number(month.slice(5, 7))}월`
}

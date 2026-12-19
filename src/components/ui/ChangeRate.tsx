import { formatRate } from '../../lib/utils/format'

type ChangeRateProps = {
  rate: number | null
  size?: 'small' | 'large'
}

// 소수 첫째 자리에서 0.0%로 보이는 변동은 보합으로 처리
const FLAT_THRESHOLD = 0.05

/** 변동률 표시. 색만으로 구분하지 않도록 ▲▼ 기호와 스크린리더 문구를 함께 쓴다 */
export function ChangeRate({ rate, size = 'small' }: ChangeRateProps) {
  const sizeClass = size === 'large' ? 'text-lg font-bold' : 'text-sm font-semibold'

  if (rate === null) {
    return <span className={`tabular text-flat ${sizeClass}`}>—</span>
  }
  if (Math.abs(rate) < FLAT_THRESHOLD) {
    return (
      <span className={`tabular text-flat ${sizeClass}`}>
        <span aria-hidden="true">– </span>보합
      </span>
    )
  }

  const rising = rate > 0
  return (
    <span className={`tabular ${rising ? 'text-rise' : 'text-fall'} ${sizeClass}`}>
      <span aria-hidden="true">{rising ? '▲' : '▼'} </span>
      <span className="sr-only">{rising ? '상승' : '하락'} </span>
      {formatRate(rate)}
    </span>
  )
}

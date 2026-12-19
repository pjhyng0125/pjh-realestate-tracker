export type AreaRangeValue = 'all' | 'small' | 'medium' | 'large'

type AreaRange = {
  value: AreaRangeValue
  label: string
  min?: number // 초과 (㎡)
  max?: number // 이하 (㎡)
}

// 전용면적 구간: 국민주택규모(85㎡) 기준 관례
export const AREA_RANGES: readonly AreaRange[] = [
  { value: 'all', label: '전체' },
  { value: 'small', label: '60㎡ 이하', max: 60 },
  { value: 'medium', label: '60~85㎡', min: 60, max: 85 },
  { value: 'large', label: '85㎡ 초과', min: 85 },
]

export function parseAreaRange(value: string | null): AreaRangeValue {
  return AREA_RANGES.some((option) => option.value === value) ? (value as AreaRangeValue) : 'all'
}

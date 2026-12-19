// 차트(SVG) 색상. tokens.css 변수를 참조해 다크 모드 전환 시 함께 바뀌도록 한다.
export const CHART_COLORS = {
  primary: 'var(--token-midnight)', // 단일 시리즈
  muted: 'var(--token-outline)', // 집계 중인 달
  grid: 'var(--token-disabled)',
  axis: 'var(--token-steel)',
  label: 'var(--token-slate)',
  surface: 'var(--token-polar)',
  hover: 'var(--token-surface)',
  hollowStroke: 'var(--token-steel-light)', // 해제 거래(속 빈 점) 테두리
  rise: 'var(--token-rise)',
  fall: 'var(--token-fall)',
  flat: 'var(--token-flat)',
} as const

export const AXIS_TICK = { fill: CHART_COLORS.axis, fontSize: 12 } as const

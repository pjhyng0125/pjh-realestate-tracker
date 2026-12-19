import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CHART_COLORS } from '../../../constants/chartColors'
import { formatMonth, formatMonthShort, formatPrice, formatPriceShort } from '../../../lib/utils/format'
import type { MonthlyPoint } from '../../../types/realEstate'
import { ChartTooltip } from '../../ui/ChartTooltip'

type MonthlyPyeongPriceChartProps = {
  points: MonthlyPoint[]
}

/** 월별 평균 평당가 선 */
export function MonthlyPyeongPriceChart({ points }: MonthlyPyeongPriceChartProps) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="dealMonth"
          tickFormatter={formatMonthShort}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: CHART_COLORS.grid }}
          padding={{ left: 16, right: 16 }}
        />
        <YAxis
          domain={['auto', 'auto']}
          tickFormatter={formatPriceShort}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={56}
        />
        <Tooltip
          cursor={{ stroke: CHART_COLORS.grid }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as MonthlyPoint | undefined
            if (!active || !point || point.pyeongPrice === null) return null
            return (
              <ChartTooltip
                title={formatMonth(point.dealMonth)}
                rows={[{ label: '평균 평당가', value: formatPrice(point.pyeongPrice) }]}
                note={point.inProgress ? '신고 기간 중 · 집계 진행 중' : undefined}
              />
            )
          }}
        />
        <Line
          dataKey="pyeongPrice"
          stroke={CHART_COLORS.primary}
          strokeWidth={2}
          dot={{ r: 4, fill: CHART_COLORS.primary, stroke: CHART_COLORS.surface, strokeWidth: 2 }}
          activeDot={{ r: 6, fill: CHART_COLORS.primary, stroke: CHART_COLORS.surface, strokeWidth: 2 }}
          connectNulls
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

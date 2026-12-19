import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CHART_COLORS } from '../../../constants/chartColors'
import { formatCount, formatMonth, formatMonthShort } from '../../../lib/utils/format'
import type { MonthlyPoint } from '../../../types/realEstate'
import { ChartTooltip } from '../../ui/ChartTooltip'

type MonthlyTradeCountChartProps = {
  points: MonthlyPoint[]
}

const countFormat = new Intl.NumberFormat('ko-KR')

/** 월별 거래량 막대. 집계 중인 달은 옅은 색으로 구분 */
export function MonthlyTradeCountChart({ points }: MonthlyTradeCountChartProps) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="dealMonth"
          tickFormatter={formatMonthShort}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: CHART_COLORS.grid }}
        />
        <YAxis
          tickFormatter={(value: number) => countFormat.format(value)}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={48}
        />
        <Tooltip
          cursor={{ fill: CHART_COLORS.hover }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as MonthlyPoint | undefined
            if (!active || !point) return null
            return (
              <ChartTooltip
                title={formatMonth(point.dealMonth)}
                rows={[{ label: '거래량', value: formatCount(point.tradeCount) }]}
                note={point.inProgress ? '신고 기간 중 · 집계 진행 중' : undefined}
              />
            )
          }}
        />
        <Bar dataKey="tradeCount" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false}>
          {points.map((point) => (
            <Cell key={point.dealMonth} fill={point.inProgress ? CHART_COLORS.muted : CHART_COLORS.primary} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

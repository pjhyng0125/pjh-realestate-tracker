import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CHART_COLORS } from '../../../constants/chartColors'
import { formatArea, formatDate, formatDateShort, formatPrice, formatPriceShort } from '../../../lib/utils/format'
import type { ComplexTrade } from '../../../types/realEstate'
import { ChartTooltip } from '../../ui/ChartTooltip'

type ScatterPoint = ComplexTrade & { time: number }

type ComplexTradeChartProps = {
  trades: readonly ComplexTrade[]
}

const DAY_MS = 24 * 60 * 60 * 1000
const AXIS_PADDING_MS = 7 * DAY_MS // 점이 축 끝에 붙지 않도록 양쪽 여백

function toPoint(trade: ComplexTrade): ScatterPoint {
  return { ...trade, time: Date.parse(trade.dealDate) }
}

/** 거래 산점도. 해제 거래는 속 빈 점으로 구분 (색 + 모양 이중 부호화) */
export function ComplexTradeChart({ trades }: ComplexTradeChartProps) {
  const points = trades.map(toPoint)
  const normal = points.filter((point) => !point.canceled)
  const canceled = points.filter((point) => point.canceled)
  const times = points.map((point) => point.time)
  const domain: [number, number] = [Math.min(...times) - AXIS_PADDING_MS, Math.max(...times) + AXIS_PADDING_MS]

  return (
    <div>
      <ul className="mb-4 flex gap-4 text-xs text-slate" aria-label="범례">
        <li className="flex items-center gap-2">
          <svg aria-hidden="true" width="10" height="10">
            <circle cx="5" cy="5" r="4" fill={CHART_COLORS.primary} />
          </svg>
          정상 거래
        </li>
        {canceled.length > 0 && (
          <li className="flex items-center gap-2">
            <svg aria-hidden="true" width="10" height="10">
              <circle cx="5" cy="5" r="4" fill={CHART_COLORS.surface} stroke={CHART_COLORS.hollowStroke} strokeWidth="1.5" />
            </svg>
            해제 거래
          </li>
        )}
      </ul>
      <ResponsiveContainer width="100%" height={280}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis
            type="number"
            dataKey="time"
            domain={domain}
            scale="time"
            tickFormatter={(time: number) => formatDateShort(new Date(time).toISOString())}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.grid }}
            tickCount={5}
          />
          <YAxis
            type="number"
            dataKey="dealAmount"
            domain={['auto', 'auto']}
            tickFormatter={formatPriceShort}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip
            cursor={{ stroke: CHART_COLORS.grid, strokeDasharray: '4 4' }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as ScatterPoint | undefined
              if (!active || !point) return null
              return (
                <ChartTooltip
                  title={formatDate(point.dealDate)}
                  rows={[
                    { label: '거래가', value: formatPrice(point.dealAmount) },
                    { label: '전용', value: formatArea(point.exclusiveArea) },
                    { label: '층', value: `${point.floor}층` },
                  ]}
                  note={point.canceled ? '해제된 거래' : undefined}
                />
              )
            }}
          />
          <Scatter name="정상 거래" data={normal} fill={CHART_COLORS.primary} isAnimationActive={false} />
          <Scatter
            name="해제 거래"
            data={canceled}
            fill={CHART_COLORS.surface}
            stroke={CHART_COLORS.hollowStroke}
            strokeWidth={1.5}
            isAnimationActive={false}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

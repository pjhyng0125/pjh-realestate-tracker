import { useNavigate } from 'react-router'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CHART_COLORS } from '../../../constants/chartColors'
import type { DistrictSnapshot } from '../../../types/realEstate'
import { ChartTooltip } from '../../ui/ChartTooltip'
import { EmptyMessage } from '../../ui/QueryState'
import { DISTRICT_METRIC_OPTIONS, formatMetric, formatMetricTick, metricValue, type DistrictMetric } from './districtMetrics'

type RankingDatum = {
  lawdCode: string
  name: string
  value: number
}

type DistrictRankingChartProps = {
  snapshots: readonly DistrictSnapshot[]
  metric: DistrictMetric
}

const ROW_HEIGHT = 28

function barColor(value: number, metric: DistrictMetric): string {
  if (metric !== 'changeRate') return CHART_COLORS.primary
  // 변동률은 상승(빨강)·하락(파랑) 발산형. 0은 중립 회색
  if (value > 0) return CHART_COLORS.rise
  if (value < 0) return CHART_COLORS.fall
  return CHART_COLORS.flat
}

/** 25개 구 가로 막대 순위. 막대를 누르면 구 상세로 이동 */
export function DistrictRankingChart({ snapshots, metric }: DistrictRankingChartProps) {
  const navigate = useNavigate()
  const metricLabel = DISTRICT_METRIC_OPTIONS.find((option) => option.value === metric)?.label ?? ''

  const data: RankingDatum[] = snapshots
    .flatMap((snapshot) => {
      const value = metricValue(snapshot, metric)
      return value === null ? [] : [{ lawdCode: snapshot.lawdCode, name: snapshot.name, value }]
    })
    .sort((a, b) => b.value - a.value)

  if (data.length === 0) return <EmptyMessage>비교할 데이터가 없습니다.</EmptyMessage>

  return (
    <ResponsiveContainer width="100%" height={data.length * ROW_HEIGHT + 32}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} />
        <XAxis
          type="number"
          tickFormatter={(value: number) => formatMetricTick(value, metric)}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={64}
          interval={0}
          tick={{ ...AXIS_TICK, fill: CHART_COLORS.label }}
          tickLine={false}
          axisLine={false}
        />
        {metric === 'changeRate' && <ReferenceLine x={0} stroke={CHART_COLORS.axis} />}
        <Tooltip
          cursor={{ fill: CHART_COLORS.hover }}
          content={({ active, payload }) => {
            const datum = payload?.[0]?.payload as RankingDatum | undefined
            if (!active || !datum) return null
            return <ChartTooltip title={datum.name} rows={[{ label: metricLabel, value: formatMetric(datum.value, metric) }]} note="눌러서 상세 보기" />
          }}
        />
        <Bar
          dataKey="value"
          barSize={16}
          radius={metric === 'changeRate' ? 2 : [0, 4, 4, 0]}
          isAnimationActive={false}
          cursor="pointer"
          onClick={(item) => {
            const datum = item.payload as RankingDatum | undefined
            if (datum) navigate(`/regions/${datum.lawdCode}`)
          }}
        >
          {data.map((datum) => (
            <Cell key={datum.lawdCode} fill={barColor(datum.value, metric)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

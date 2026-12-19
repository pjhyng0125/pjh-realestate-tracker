import { useSearchParams } from 'react-router'
import { MonthlyTrendSection } from '../components/features/charts/MonthlyTrendSection'
import { DistrictRankingChart } from '../components/features/districts/DistrictRankingChart'
import { DistrictTable } from '../components/features/districts/DistrictTable'
import { DISTRICT_METRIC_OPTIONS, type DistrictMetric } from '../components/features/districts/districtMetrics'
import { EmptyMessage, ErrorMessage, LoadingBlock } from '../components/ui/QueryState'
import { Segment } from '../components/ui/Segment'
import { SectionHeader } from '../components/ui/SectionHeader'
import { useDistrictMonthlyStats } from '../hooks/useRealEstateQueries'
import { formatMonth } from '../lib/utils/format'
import { referenceMonth } from '../lib/utils/month'
import { districtSnapshots, monthlySeries } from '../lib/utils/stats'
import type { DistrictMonthlyStat } from '../types/realEstate'

function parseMetric(value: string | null): DistrictMetric {
  return DISTRICT_METRIC_OPTIONS.find((option) => option.value === value)?.value ?? 'pyeongPrice'
}

export function StatsPage() {
  const statsQuery = useDistrictMonthlyStats()

  return (
    <>
      <title>구별 통계 · 서울 실거래가</title>

      <section className="mb-12">
        <h1 className="text-title font-extrabold tracking-tight md:text-display">구별 통계</h1>
        <p className="mt-2 text-steel">서울 전체 추이와 25개 구의 평당가·거래량을 비교합니다.</p>
      </section>

      {statsQuery.isPending && <LoadingBlock height="large" />}
      {statsQuery.isError && <ErrorMessage error={statsQuery.error} onRetry={() => statsQuery.refetch()} />}
      {statsQuery.data &&
        (statsQuery.data.length === 0 ? <EmptyMessage>아직 수집된 거래 데이터가 없습니다.</EmptyMessage> : <StatsContent stats={statsQuery.data} />)}
    </>
  )
}

type StatsContentProps = {
  stats: DistrictMonthlyStat[]
}

function StatsContent({ stats }: StatsContentProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const metric = parseMetric(searchParams.get('metric'))
  const month = referenceMonth()
  const snapshots = districtSnapshots(stats, month)

  function changeMetric(value: DistrictMetric) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.set('metric', value)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return (
    <>
      <section className="mb-16">
        <SectionHeader title="서울 월별 추이" description="25개 구 합산 · 계약일 기준" />
        <MonthlyTrendSection points={monthlySeries(stats)} />
      </section>

      <section className="mb-12">
        <SectionHeader
          title="구별 비교"
          description={`${formatMonth(month)} 계약 기준${metric === 'changeRate' ? ' · 평균 평당가의 전월 대비 변동률' : ''}`}
          action={<Segment label="비교 지표" options={DISTRICT_METRIC_OPTIONS} value={metric} onChange={changeMetric} />}
        />
        <DistrictRankingChart snapshots={snapshots} metric={metric} />
      </section>

      <section>
        <h3 className="mb-4 text-sm font-bold">표로 보기</h3>
        <DistrictTable snapshots={snapshots} sortBy={metric} />
      </section>
    </>
  )
}

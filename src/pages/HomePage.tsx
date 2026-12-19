import { Link } from 'react-router'
import { DistrictCardGrid } from '../components/features/districts/DistrictCardGrid'
import { TradeCountFooter } from '../components/features/stats/TradeCountFooter'
import { ChangeRate } from '../components/ui/ChangeRate'
import { EmptyMessage, ErrorMessage, LoadingBlock } from '../components/ui/QueryState'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatTile } from '../components/ui/StatTile'
import { useDistrictMonthlyStats, useLatestDealDate } from '../hooks/useRealEstateQueries'
import { formatCount, formatDate, formatMonth, formatMonthName, formatPrice } from '../lib/utils/format'
import { referenceMonth } from '../lib/utils/month'
import { districtSnapshots, summarizeMonth } from '../lib/utils/stats'
import type { DistrictMonthlyStat } from '../types/realEstate'

export function HomePage() {
  const statsQuery = useDistrictMonthlyStats()
  const latestDealDateQuery = useLatestDealDate()

  return (
    <>
      <title>서울 실거래가 · 지역별 아파트 매매 실거래가</title>

      <section className="mb-12 md:mb-16">
        <p className="text-sm font-bold text-accent">서울 아파트 매매</p>
        <h1 className="mt-2 text-title font-extrabold tracking-tight md:text-hero">지역별 실거래가</h1>
        <p className="mt-4 max-w-xl text-steel">25개 구의 아파트 매매 실거래가와 가격 흐름을 확인하세요.</p>
        {latestDealDateQuery.data && (
          <p className="tabular mt-4 text-xs text-steel">최근 계약일 {formatDate(latestDealDateQuery.data)} · 매일 새벽 갱신</p>
        )}
      </section>

      {statsQuery.isPending && <LoadingBlock height="large" />}
      {statsQuery.isError && <ErrorMessage error={statsQuery.error} onRetry={() => statsQuery.refetch()} />}
      {statsQuery.data &&
        (statsQuery.data.length === 0 ? (
          <EmptyMessage>아직 수집된 거래 데이터가 없습니다.</EmptyMessage>
        ) : (
          <HomeContent stats={statsQuery.data} />
        ))}
    </>
  )
}

type HomeContentProps = {
  stats: DistrictMonthlyStat[]
}

function HomeContent({ stats }: HomeContentProps) {
  const month = referenceMonth()
  const summary = summarizeMonth(stats, month)
  const totalReported = summary.tradeCount + summary.canceledCount

  return (
    <>
      <section className="mb-16">
        <SectionHeader title={`${formatMonthName(month)} 서울 요약`} description={`${formatMonth(month)} 계약 기준 · 평당가는 전용면적 기준`} />
        <div className="grid gap-8 sm:grid-cols-3">
          <StatTile
            label="거래량"
            value={formatCount(summary.tradeCount).replace('건', '')}
            unit="건"
            footer={<TradeCountFooter month={month} rate={summary.tradeCountChangeRate} />}
          />
          <StatTile
            label="평균 평당가"
            value={summary.pyeongPrice === null ? '—' : formatPrice(Math.round(summary.pyeongPrice))}
            footer={
              <>
                전월 대비 <ChangeRate rate={summary.pyeongPriceChangeRate} />
              </>
            }
          />
          <StatTile
            label="해제 거래"
            value={formatCount(summary.canceledCount).replace('건', '')}
            unit="건"
            footer={totalReported > 0 ? `신고 ${formatCount(totalReported)} 중 ${((summary.canceledCount / totalReported) * 100).toFixed(1)}%` : undefined}
          />
        </div>
      </section>

      <section>
        <SectionHeader
          title="구별 실거래가"
          description={`${formatMonth(month)} 계약 기준 · 구를 누르면 상세 거래를 볼 수 있습니다`}
          action={
            <Link to="/stats" className="text-button font-bold underline-offset-4 hover:underline">
              구별 통계 비교 →
            </Link>
          }
        />
        <DistrictCardGrid snapshots={districtSnapshots(stats, month)} />
      </section>
    </>
  )
}

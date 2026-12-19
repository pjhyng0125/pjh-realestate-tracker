import { Link, useParams, useSearchParams } from 'react-router'
import { MonthlyTrendSection } from '../components/features/charts/MonthlyTrendSection'
import { TradeCountFooter } from '../components/features/stats/TradeCountFooter'
import { DistrictTradeList } from '../components/features/trades/DistrictTradeList'
import { ChangeRate } from '../components/ui/ChangeRate'
import { EmptyMessage, ErrorMessage, LoadingBlock } from '../components/ui/QueryState'
import { Segment } from '../components/ui/Segment'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatTile } from '../components/ui/StatTile'
import { AREA_RANGES, parseAreaRange, type AreaRangeValue } from '../constants/areaRanges'
import { DISTRICT_NAME_BY_CODE } from '../constants/districts'
import { useDistrictMonthlyStats, useDistrictTrades } from '../hooks/useRealEstateQueries'
import { formatCount, formatMonth, formatMonthName, formatPrice } from '../lib/utils/format'
import { referenceMonth } from '../lib/utils/month'
import { monthlySeries, summarizeMonth } from '../lib/utils/stats'
import type { DistrictMonthlyStat } from '../types/realEstate'
import { NotFoundPage } from './NotFoundPage'

export function RegionPage() {
  const { lawdCode = '' } = useParams()
  const districtName = DISTRICT_NAME_BY_CODE.get(lawdCode)
  if (!districtName) return <NotFoundPage />

  // key: 구가 바뀌면 하위 상태(더 보기 페이지 등)를 초기화
  return <RegionContent key={lawdCode} lawdCode={lawdCode} districtName={districtName} />
}

type RegionContentProps = {
  lawdCode: string
  districtName: string
}

function RegionContent({ lawdCode, districtName }: RegionContentProps) {
  const statsQuery = useDistrictMonthlyStats(lawdCode)

  return (
    <>
      <title>{`${districtName} 아파트 실거래가 · 서울 실거래가`}</title>

      <section className="mb-12">
        <Link to="/" className="text-sm font-semibold text-steel hover:text-midnight">
          ← 전체 지역
        </Link>
        <h1 className="mt-4 text-title font-extrabold tracking-tight md:text-display">{districtName}</h1>
        <p className="mt-2 text-steel">아파트 매매 실거래가</p>
        <Link
          to={`/map?lawd=${lawdCode}`}
          className="mt-6 inline-block border border-midnight px-4 py-3 text-button font-bold transition-colors hover:bg-midnight hover:text-polar"
        >
          지도에서 단지별 가격 보기 →
        </Link>
      </section>

      {statsQuery.isPending && <LoadingBlock height="large" />}
      {statsQuery.isError && <ErrorMessage error={statsQuery.error} onRetry={() => statsQuery.refetch()} />}
      {statsQuery.data && <RegionStats stats={statsQuery.data} />}

      <RegionTrades lawdCode={lawdCode} />
    </>
  )
}

type RegionStatsProps = {
  stats: DistrictMonthlyStat[]
}

function RegionStats({ stats }: RegionStatsProps) {
  if (stats.length === 0) {
    return (
      <div className="mb-16">
        <EmptyMessage>수집된 거래가 없습니다.</EmptyMessage>
      </div>
    )
  }

  const month = referenceMonth()
  const summary = summarizeMonth(stats, month)
  const medianAmount = stats.find((stat) => stat.dealMonth === month)?.medianAmount ?? null

  return (
    <>
      <section className="mb-16">
        <SectionHeader title={`${formatMonthName(month)} 요약`} description={`${formatMonth(month)} 계약 기준`} />
        <div className="grid gap-8 sm:grid-cols-3">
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
            label="거래량"
            value={formatCount(summary.tradeCount).replace('건', '')}
            unit="건"
            footer={<TradeCountFooter month={month} rate={summary.tradeCountChangeRate} />}
          />
          <StatTile label="중위 거래가" value={medianAmount === null ? '—' : formatPrice(medianAmount)} footer="거래가를 한 줄로 세웠을 때 가운데 값" />
        </div>
      </section>

      <section className="mb-16">
        <SectionHeader title="월별 추이" />
        <MonthlyTrendSection points={monthlySeries(stats)} />
      </section>
    </>
  )
}

type RegionTradesProps = {
  lawdCode: string
}

function RegionTrades({ lawdCode }: RegionTradesProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const areaRange = parseAreaRange(searchParams.get('area'))
  const tradesQuery = useDistrictTrades(lawdCode, areaRange)
  const trades = tradesQuery.data?.pages.flat() ?? []

  function changeAreaRange(value: AreaRangeValue) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value === 'all') next.delete('area')
        else next.set('area', value)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return (
    <section>
      <SectionHeader
        title="최근 거래"
        description="계약일 최신순 · 해제된 거래는 취소선으로 표시"
        action={<Segment label="전용면적" options={AREA_RANGES} value={areaRange} onChange={changeAreaRange} />}
      />

      {tradesQuery.isPending && <LoadingBlock />}
      {tradesQuery.isError && <ErrorMessage error={tradesQuery.error} onRetry={() => tradesQuery.refetch()} />}
      {tradesQuery.data &&
        (trades.length === 0 ? <EmptyMessage>조건에 맞는 거래가 없습니다.</EmptyMessage> : <DistrictTradeList trades={trades} />)}

      {tradesQuery.hasNextPage && (
        <button
          type="button"
          onClick={() => tradesQuery.fetchNextPage()}
          disabled={tradesQuery.isFetchingNextPage}
          className="mt-6 w-full border border-midnight py-4 text-button font-bold transition-colors hover:bg-midnight hover:text-polar disabled:border-disabled disabled:text-outline"
        >
          {tradesQuery.isFetchingNextPage ? '불러오는 중…' : '더 보기'}
        </button>
      )}
    </section>
  )
}

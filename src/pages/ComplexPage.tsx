import { Link, useParams, useSearchParams } from 'react-router'
import { ComplexTradeChart } from '../components/features/complexes/ComplexTradeChart'
import { ComplexTradeList } from '../components/features/complexes/ComplexTradeList'
import { ComplexLocationMap } from '../components/features/map/ComplexLocationMap'
import { EmptyMessage, ErrorMessage, LoadingBlock } from '../components/ui/QueryState'
import { Segment } from '../components/ui/Segment'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatTile } from '../components/ui/StatTile'
import { DISTRICT_NAME_BY_CODE } from '../constants/districts'
import { useComplex, useComplexTrades } from '../hooks/useRealEstateQueries'
import { formatCount, formatDate, formatPrice } from '../lib/utils/format'
import type { Complex, ComplexTrade } from '../types/realEstate'

const ALL_AREAS = 'all'

/** 전용면적을 정수 ㎡로 묶은 필터 옵션 (같은 평형의 소수점 차이를 하나로) */
function areaOptions(trades: readonly ComplexTrade[]) {
  const areas = [...new Set(trades.map((trade) => Math.round(trade.exclusiveArea)))].sort((a, b) => a - b)
  return [{ value: ALL_AREAS, label: '전체' }, ...areas.map((area) => ({ value: String(area), label: `${area}㎡` }))]
}

/** 네이버 부동산 검색 링크 (호가 확인용. 크롤링하지 않고 링크만 제공) */
function naverLandUrl(complex: Complex): string {
  const district = DISTRICT_NAME_BY_CODE.get(complex.lawdCode) ?? ''
  return `https://m.land.naver.com/search/result/${encodeURIComponent(`${district} ${complex.name}`)}`
}

export function ComplexPage() {
  const { aptSeq = '' } = useParams()
  const complexQuery = useComplex(aptSeq)

  if (complexQuery.isPending) return <LoadingBlock height="large" />
  if (complexQuery.isError) return <ErrorMessage error={complexQuery.error} onRetry={() => complexQuery.refetch()} />
  if (!complexQuery.data) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold">단지를 찾을 수 없습니다</h1>
        <Link to="/" className="mt-6 inline-block text-button font-bold underline underline-offset-4">
          전체 지역으로
        </Link>
      </div>
    )
  }

  return <ComplexContent complex={complexQuery.data} />
}

type ComplexContentProps = {
  complex: Complex
}

function ComplexContent({ complex }: ComplexContentProps) {
  const districtName = DISTRICT_NAME_BY_CODE.get(complex.lawdCode) ?? ''
  const tradesQuery = useComplexTrades(complex.aptSeq)
  const address = [districtName, complex.umdName, complex.jibun].filter(Boolean).join(' ')

  return (
    <>
      <title>{`${complex.name} 실거래가 · 서울 실거래가`}</title>

      <section className="mb-12">
        <Link to={`/regions/${complex.lawdCode}`} className="text-sm font-semibold text-steel hover:text-midnight">
          ← {districtName}
        </Link>
        <h1 className="mt-4 text-title font-extrabold tracking-tight break-keep md:text-display">{complex.name}</h1>
        <p className="mt-2 text-steel">
          {address}
          {complex.buildYear && ` · ${complex.buildYear}년 준공`}
        </p>
        {complex.roadName && <p className="mt-1 text-sm text-steel">{`${districtName} ${complex.roadName}`}</p>}
        <a
          href={naverLandUrl(complex)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block border border-midnight px-4 py-3 text-button font-bold transition-colors hover:bg-midnight hover:text-polar"
        >
          네이버 부동산에서 호가 보기 ↗
        </a>
      </section>

      {complex.lat !== null && complex.lng !== null && (
        <section className="mb-16">
          <ComplexLocationMap aptSeq={complex.aptSeq} name={complex.name} lat={complex.lat} lng={complex.lng} />
        </section>
      )}

      {tradesQuery.isPending && <LoadingBlock height="large" />}
      {tradesQuery.isError && <ErrorMessage error={tradesQuery.error} onRetry={() => tradesQuery.refetch()} />}
      {tradesQuery.data &&
        (tradesQuery.data.length === 0 ? <EmptyMessage>수집된 거래가 없습니다.</EmptyMessage> : <ComplexTrades trades={tradesQuery.data} />)}
    </>
  )
}

type ComplexTradesProps = {
  trades: ComplexTrade[] // 계약일 오름차순
}

function ComplexTrades({ trades }: ComplexTradesProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const options = areaOptions(trades)
  const requestedArea = searchParams.get('area') ?? ALL_AREAS
  const selectedArea = options.some((option) => option.value === requestedArea) ? requestedArea : ALL_AREAS

  const filtered = selectedArea === ALL_AREAS ? trades : trades.filter((trade) => String(Math.round(trade.exclusiveArea)) === selectedArea)
  const valid = filtered.filter((trade) => !trade.canceled)
  const latest = valid.at(-1)
  const highest = valid.reduce<ComplexTrade | undefined>((max, trade) => (!max || trade.dealAmount > max.dealAmount ? trade : max), undefined)

  function changeArea(value: string) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value === ALL_AREAS) next.delete('area')
        else next.set('area', value)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return (
    <>
      {options.length > 2 && (
        <div className="mb-8">
          <Segment label="전용면적" options={options} value={selectedArea} onChange={changeArea} />
        </div>
      )}

      <section className="mb-16 grid gap-8 sm:grid-cols-3">
        <StatTile label="최근 거래가" value={latest ? formatPrice(latest.dealAmount) : '—'} footer={latest && `${formatDate(latest.dealDate)} · ${latest.floor}층`} />
        <StatTile label="최고 거래가" value={highest ? formatPrice(highest.dealAmount) : '—'} footer={highest && `${formatDate(highest.dealDate)} · ${highest.floor}층`} />
        <StatTile
          label="거래 건수"
          value={formatCount(valid.length).replace('건', '')}
          unit="건"
          footer={filtered.length > valid.length ? `해제 ${formatCount(filtered.length - valid.length)} 별도` : '수집 기간 전체'}
        />
      </section>

      <section className="mb-16">
        <SectionHeader title="거래가 분포" description="점 하나가 거래 한 건 · 점에 올리면 상세 정보" />
        <ComplexTradeChart trades={filtered} />
      </section>

      <section>
        <SectionHeader title="거래 내역" description="계약일 최신순" />
        <ComplexTradeList trades={[...filtered].reverse()} />
      </section>
    </>
  )
}

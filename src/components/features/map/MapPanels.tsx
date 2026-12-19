import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { DISTRICT_NAME_BY_CODE } from '../../../constants/districts'
import type { Station } from '../../../lib/api/kakaoPlaces'
import { formatArea, formatDate, formatPrice, formatPriceShort } from '../../../lib/utils/format'
import { distanceMeters, formatDistance } from '../../../lib/utils/geo'
import { changeRate } from '../../../lib/utils/stats'
import type { ComplexSummary } from '../../../types/realEstate'
import { ChangeRate } from '../../ui/ChangeRate'

type MapPanelProps = {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}

/** 지도 위 정보 패널: 모바일은 하단 시트, 데스크톱은 좌측 카드 */
function MapPanel({ title, description, onClose, children }: MapPanelProps) {
  return (
    <section className="absolute inset-x-0 bottom-0 z-10 flex max-h-[55%] flex-col border-t-2 border-midnight bg-polar shadow-lg md:inset-x-auto md:top-24 md:bottom-auto md:left-4 md:max-h-[calc(100%-8rem)] md:w-96 md:border-2">
      <header className="flex items-start justify-between gap-4 border-b border-disabled p-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold">{title}</h2>
          {description && <p className="mt-1 text-sm text-steel">{description}</p>}
        </div>
        <button type="button" onClick={onClose} className="shrink-0 text-button font-semibold text-steel hover:text-midnight">
          닫기
        </button>
      </header>
      <div className="overflow-y-auto">{children}</div>
    </section>
  )
}

type ComplexSummaryPanelProps = {
  summary: ComplexSummary
  onClose: () => void
}

export function ComplexSummaryPanel({ summary, onClose }: ComplexSummaryPanelProps) {
  const rate = changeRate(summary.lastDealAmount, summary.previousDealAmount)
  const districtName = DISTRICT_NAME_BY_CODE.get(summary.lawdCode) ?? ''
  const description = [`${districtName} ${summary.umdName}`, summary.buildYear && `${summary.buildYear}년 준공`].filter(Boolean).join(' · ')

  return (
    <MapPanel title={summary.name} description={description} onClose={onClose}>
      <div className="p-4">
        {summary.lastDealAmount === null || summary.lastDealDate === null ? (
          <p className="text-sm text-steel">최근 거래가 없습니다.</p>
        ) : (
          <>
            <p className="text-xs font-semibold text-steel">최근 거래가</p>
            <p className="tabular mt-1 text-3xl font-bold tracking-tight">{formatPrice(summary.lastDealAmount)}</p>
            <p className="tabular mt-1 text-sm text-steel">
              {formatDate(summary.lastDealDate)}
              {summary.lastExclusiveArea !== null && ` · ${formatArea(summary.lastExclusiveArea)}`}
            </p>
            <p className="mt-4 text-sm">
              {summary.previousDealAmount !== null && summary.previousDealDate !== null ? (
                <>
                  같은 면적 직전 거래 <span className="tabular font-semibold">{formatPrice(summary.previousDealAmount)}</span>
                  <span className="tabular text-steel"> ({formatDate(summary.previousDealDate)})</span> 대비 <ChangeRate rate={rate} />
                </>
              ) : (
                <span className="text-steel">같은 면적의 직전 거래가 없어 변동을 비교할 수 없습니다.</span>
              )}
            </p>
          </>
        )}
        <Link
          to={`/complexes/${summary.aptSeq}`}
          className="mt-6 block bg-midnight py-4 text-center text-button font-bold text-polar hover:bg-slate"
        >
          거래 내역 전체 보기
        </Link>
      </div>
    </MapPanel>
  )
}

type NearbyComplex = { summary: ComplexSummary; distance: number }

type StationPanelProps = {
  station: Station
  summaries: readonly ComplexSummary[]
  radiusMeters: number
  onSelectComplex: (summary: ComplexSummary) => void
  onClose: () => void
}

const MAX_NEARBY = 30

/** 역 반경 내 단지 목록 (가까운 순) */
export function StationPanel({ station, summaries, radiusMeters, onSelectComplex, onClose }: StationPanelProps) {
  const nearby: NearbyComplex[] = summaries
    .map((summary) => ({ summary, distance: distanceMeters(station, summary) }))
    .filter((item) => item.distance <= radiusMeters)
    .sort((a, b) => a.distance - b.distance)

  return (
    <MapPanel
      title={station.name}
      description={`반경 ${formatDistance(radiusMeters)} 단지 ${nearby.length}곳${nearby.length > MAX_NEARBY ? ` 중 가까운 ${MAX_NEARBY}곳` : ''}`}
      onClose={onClose}
    >
      {nearby.length === 0 ? (
        <p className="p-4 text-sm text-steel">반경 안에 최근 거래가 있는 단지가 없습니다.</p>
      ) : (
        <ul>
          {nearby.slice(0, MAX_NEARBY).map(({ summary, distance }) => (
            <li key={summary.aptSeq} className="border-b border-disabled">
              <button
                type="button"
                onClick={() => onSelectComplex(summary)}
                className="flex w-full items-start justify-between gap-4 p-4 text-left hover:bg-surface"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{summary.name}</span>
                  <span className="tabular mt-1 block text-xs text-steel">
                    {formatDistance(distance)} · {summary.umdName}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="tabular block font-bold">{summary.lastDealAmount === null ? '—' : formatPriceShort(summary.lastDealAmount)}</span>
                  <ChangeRate rate={changeRate(summary.lastDealAmount, summary.previousDealAmount)} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </MapPanel>
  )
}

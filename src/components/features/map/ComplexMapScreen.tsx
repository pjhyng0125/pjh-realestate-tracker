import { useMemo, useState } from 'react'
import { Circle, CustomOverlayMap, Map, ZoomControl } from 'react-kakao-maps-sdk'
import { useSearchParams } from 'react-router'
import { SEOUL_DISTRICTS } from '../../../constants/districts'
import type { Station } from '../../../lib/api/kakaoPlaces'
import { boundsContain, centroid, type LatLng, type LatLngBounds } from '../../../lib/utils/geo'
import { readToken } from '../../../lib/utils/token'
import type { ComplexSummary, DistrictSnapshot } from '../../../types/realEstate'
import { useStationsInBounds } from '../../../hooks/useStationsInBounds'
import { ComplexPriceLabel, DistrictMapLabel, StationMapLabel, StationMarkerLabel } from './MapLabels'
import { ComplexSummaryPanel, StationPanel } from './MapPanels'
import { MapSearchBox, type MapSearchSelection } from './MapSearchBox'

// 카카오맵 레벨: 1(가장 확대) ~ 14. 서울 전체는 8 정도
const SEOUL_CENTER: LatLng = { lat: 37.5665, lng: 126.978 }
const SEOUL_LEVEL = 8
const DISTRICT_LABEL_MIN_LEVEL = 7 // 이 레벨 이상(축소)이면 구 라벨, 미만이면 단지 가격 라벨
const DISTRICT_FOCUS_LEVEL = 6
const COMPLEX_FOCUS_LEVEL = 4
const STATION_FOCUS_LEVEL = 5
const STATION_RADIUS_METERS = 1000
// 단지 라벨은 DOM 요소라 한 화면에 너무 많으면 느려지고 겹친다. 최근 거래순으로 상한까지만 표시
const MAX_COMPLEX_LABELS = 150

type Viewport = { level: number; bounds: LatLngBounds }

type MapFocus = { kind: 'complex'; aptSeq: string } | { kind: 'station'; station: Station } | null

type InitialView = { center: LatLng; level: number; focus: MapFocus }

type ComplexMapScreenProps = {
  summaries: ComplexSummary[]
  districtSnapshots: DistrictSnapshot[]
}

/** URL의 ?apt=단지ID / ?lawd=구코드로 첫 화면 위치를 정한다 */
function resolveInitialView(searchParams: URLSearchParams, summaries: readonly ComplexSummary[], districtCenters: ReadonlyMap<string, LatLng>): InitialView {
  const aptSeq = searchParams.get('apt')
  const complex = aptSeq ? summaries.find((summary) => summary.aptSeq === aptSeq) : undefined
  if (complex) return { center: complex, level: COMPLEX_FOCUS_LEVEL, focus: { kind: 'complex', aptSeq: complex.aptSeq } }

  const districtCenter = districtCenters.get(searchParams.get('lawd') ?? '')
  if (districtCenter) return { center: districtCenter, level: DISTRICT_FOCUS_LEVEL, focus: null }

  return { center: SEOUL_CENTER, level: SEOUL_LEVEL, focus: null }
}

function readViewport(map: kakao.maps.Map): Viewport {
  const bounds = map.getBounds()
  const southWest = bounds.getSouthWest()
  const northEast = bounds.getNorthEast()
  return {
    level: map.getLevel(),
    bounds: { south: southWest.getLat(), west: southWest.getLng(), north: northEast.getLat(), east: northEast.getLng() },
  }
}

export function ComplexMapScreen({ summaries, districtSnapshots }: ComplexMapScreenProps) {
  const [searchParams] = useSearchParams()

  // 구 라벨 위치 = 구 안 단지 좌표의 중심
  const districtCenters = useMemo(() => {
    const centers = new globalThis.Map<string, LatLng>()
    for (const district of SEOUL_DISTRICTS) {
      const center = centroid(summaries.filter((summary) => summary.lawdCode === district.code))
      if (center) centers.set(district.code, center)
    }
    return centers
  }, [summaries])

  // 첫 렌더 때 한 번만 계산 (이후 이동은 map 인스턴스로 직접 제어)
  const [initialView] = useState(() => resolveInitialView(searchParams, summaries, districtCenters))
  const [map, setMap] = useState<kakao.maps.Map | null>(null)
  const [viewport, setViewport] = useState<Viewport | null>(null)
  const [focus, setFocus] = useState<MapFocus>(initialView.focus)

  const level = viewport?.level ?? initialView.level
  const showDistricts = level >= DISTRICT_LABEL_MIN_LEVEL
  // 확대 상태에서만 화면 안 지하철역을 불러와 표시
  const stationsQuery = useStationsInBounds(viewport?.bounds ?? null, !showDistricts)
  const focusedAptSeq = focus?.kind === 'complex' ? focus.aptSeq : null
  const focusedComplex = focusedAptSeq ? summaries.find((summary) => summary.aptSeq === focusedAptSeq) : undefined

  const { visibleComplexes, hiddenCount } = useMemo(() => {
    if (!viewport || showDistricts) return { visibleComplexes: [], hiddenCount: 0 }
    const inBounds = summaries
      .filter((summary) => boundsContain(viewport.bounds, summary))
      .sort((a, b) => (b.lastDealDate ?? '').localeCompare(a.lastDealDate ?? ''))
    const visible = inBounds.slice(0, MAX_COMPLEX_LABELS)
    // 선택한 단지는 상한에 밀려도 항상 표시
    const selected = inBounds.find((summary) => summary.aptSeq === focusedAptSeq)
    if (selected && !visible.includes(selected)) visible.push(selected)
    return { visibleComplexes: visible, hiddenCount: Math.max(0, inBounds.length - MAX_COMPLEX_LABELS) }
  }, [summaries, viewport, showDistricts, focusedAptSeq])

  function moveTo(center: LatLng, nextLevel: number) {
    if (!map) return
    map.setLevel(nextLevel)
    map.setCenter(new kakao.maps.LatLng(center.lat, center.lng))
  }

  function focusComplex(summary: ComplexSummary) {
    setFocus({ kind: 'complex', aptSeq: summary.aptSeq })
    moveTo(summary, Math.min(level, COMPLEX_FOCUS_LEVEL))
  }

  function focusStation(station: Station) {
    setFocus({ kind: 'station', station })
    moveTo(station, STATION_FOCUS_LEVEL)
  }

  function handleSearchSelect(selection: MapSearchSelection) {
    if (selection.kind === 'station') {
      focusStation(selection.station)
    } else if (selection.kind === 'area') {
      setFocus(null)
      moveTo(selection.area.center, selection.level)
    } else {
      focusComplex(selection.summary)
    }
  }

  return (
    <div className="relative h-full w-full">
      <Map
        center={initialView.center}
        level={initialView.level}
        className="h-full w-full"
        onCreate={setMap}
        onIdle={(target) => setViewport(readViewport(target))}
      >
        <ZoomControl position="RIGHT" />

        {showDistricts &&
          districtSnapshots.map((snapshot) => {
            const center = districtCenters.get(snapshot.lawdCode)
            if (!center) return null
            return (
              <CustomOverlayMap key={snapshot.lawdCode} position={center} clickable>
                <DistrictMapLabel snapshot={snapshot} onSelect={(lawdCode) => moveTo(districtCenters.get(lawdCode) ?? center, DISTRICT_FOCUS_LEVEL)} />
              </CustomOverlayMap>
            )
          })}

        {visibleComplexes.map((summary) => (
          <CustomOverlayMap
            key={summary.aptSeq}
            position={summary}
            yAnchor={1.1}
            clickable
            zIndex={summary.aptSeq === focusedAptSeq ? 3 : 1}
          >
            <ComplexPriceLabel summary={summary} selected={summary.aptSeq === focusedAptSeq} onSelect={() => focusComplex(summary)} />
          </CustomOverlayMap>
        ))}

        {/* 선택한 역은 아래 강조 라벨로 대신 표시 */}
        {!showDistricts &&
          (stationsQuery.data ?? [])
            .filter((group) => !(focus?.kind === 'station' && focus.station.name.startsWith(group.name)))
            .map((group) => (
              <CustomOverlayMap key={group.key} position={group} yAnchor={0.5} clickable zIndex={2}>
                <StationMarkerLabel
                  group={group}
                  onSelect={(selected) =>
                    focusStation({
                      id: `group-${selected.key}`,
                      name: [selected.name, selected.lines.join('·')].filter(Boolean).join(' '),
                      lat: selected.lat,
                      lng: selected.lng,
                    })
                  }
                />
              </CustomOverlayMap>
            ))}

        {focus?.kind === 'station' && (
          <>
            <Circle
              center={focus.station}
              radius={STATION_RADIUS_METERS}
              strokeWeight={2}
              strokeColor={readToken('--token-accent')}
              strokeOpacity={0.8}
              fillColor={readToken('--token-accent')}
              fillOpacity={0.06}
            />
            <CustomOverlayMap position={focus.station} yAnchor={1.4} zIndex={4}>
              <StationMapLabel name={focus.station.name} />
            </CustomOverlayMap>
          </>
        )}
      </Map>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-4">
        <div className="pointer-events-auto">
          <MapSearchBox summaries={summaries} onSelect={handleSearchSelect} />
        </div>
        {hiddenCount > 0 && (
          <p className="mx-auto mt-2 w-fit bg-midnight px-4 py-2 text-xs font-semibold text-polar shadow-md">
            단지가 많아 최근 거래 {MAX_COMPLEX_LABELS}곳만 표시 중 · 확대하면 더 보입니다
          </p>
        )}
        {showDistricts && (
          <p className="mx-auto mt-2 w-fit bg-polar px-4 py-2 text-xs font-semibold text-slate shadow-md">구를 누르거나 확대하면 단지별 가격이 보입니다</p>
        )}
      </div>

      {focusedComplex && <ComplexSummaryPanel summary={focusedComplex} onClose={() => setFocus(null)} />}
      {focus?.kind === 'station' && (
        <StationPanel
          station={focus.station}
          summaries={summaries}
          radiusMeters={STATION_RADIUS_METERS}
          onSelectComplex={focusComplex}
          onClose={() => setFocus(null)}
        />
      )}
    </div>
  )
}

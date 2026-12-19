import { useState, type KeyboardEvent } from 'react'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { useStationSearch } from '../../../hooks/useStationSearch'
import type { Station } from '../../../lib/api/kakaoPlaces'
import { formatPriceShort } from '../../../lib/utils/format'
import { searchLocal, type AreaSearchResult } from '../../../lib/utils/mapSearch'
import type { ComplexSummary } from '../../../types/realEstate'

export type MapSearchSelection =
  | { kind: 'station'; station: Station }
  | { kind: 'area'; area: AreaSearchResult; level: number }
  | { kind: 'complex'; summary: ComplexSummary }

type MapSearchBoxProps = {
  summaries: readonly ComplexSummary[]
  onSelect: (selection: MapSearchSelection) => void
}

const SEARCH_DEBOUNCE_MS = 250
const DISTRICT_ZOOM_LEVEL = 6
const DONG_ZOOM_LEVEL = 5

/** 지하철역(카카오 검색) + 구·동·단지(로컬 검색) 통합 검색 */
export function MapSearchBox({ summaries, onSelect }: MapSearchBoxProps) {
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)
  const debouncedKeyword = useDebouncedValue(keyword, SEARCH_DEBOUNCE_MS)
  const stationQuery = useStationSearch(debouncedKeyword)
  const local = searchLocal(summaries, debouncedKeyword)

  const selections: MapSearchSelection[] = [
    ...(stationQuery.data ?? []).map((station) => ({ kind: 'station' as const, station })),
    ...local.districts.map((area) => ({ kind: 'area' as const, area, level: DISTRICT_ZOOM_LEVEL })),
    ...local.dongs.map((area) => ({ kind: 'area' as const, area, level: DONG_ZOOM_LEVEL })),
    ...local.complexes.map((summary) => ({ kind: 'complex' as const, summary })),
  ]
  const hasKeyword = debouncedKeyword.trim() !== ''

  function choose(selection: MapSearchSelection) {
    onSelect(selection)
    setOpen(false)
    setKeyword(selectionLabel(selection))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && selections[0]) choose(selections[0])
    if (event.key === 'Escape') setOpen(false)
  }

  return (
    <div className="relative mx-auto w-full max-w-xl">
      <label htmlFor="map-search" className="sr-only">
        지하철역, 지역, 단지 검색
      </label>
      <div className="flex border-2 border-midnight bg-polar shadow-md">
        <input
          id="map-search"
          type="search"
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="지하철역, 구·동, 단지명 검색"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-body outline-none placeholder:text-outline"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => {
              setKeyword('')
              setOpen(false)
            }}
            className="px-4 text-button font-semibold text-steel hover:text-midnight"
          >
            지우기
          </button>
        )}
      </div>

      {open && hasKeyword && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto border border-midnight bg-polar shadow-lg">
          {stationQuery.isError && <p className="px-4 py-3 text-sm text-steel">지하철역 검색에 실패했습니다. 지역·단지 결과만 표시합니다.</p>}
          {selections.length === 0 && !stationQuery.isFetching && <p className="px-4 py-3 text-sm text-steel">검색 결과가 없습니다.</p>}
          <SearchGroup title="지하철역" items={selections.filter((item) => item.kind === 'station')} onChoose={choose} />
          <SearchGroup title="지역" items={selections.filter((item) => item.kind === 'area')} onChoose={choose} />
          <SearchGroup title="단지" items={selections.filter((item) => item.kind === 'complex')} onChoose={choose} />
        </div>
      )}
    </div>
  )
}

function selectionLabel(selection: MapSearchSelection): string {
  if (selection.kind === 'station') return selection.station.name
  if (selection.kind === 'area') return selection.area.label
  return selection.summary.name
}

function selectionDescription(selection: MapSearchSelection): string {
  if (selection.kind === 'station') return '반경 1km 단지 보기'
  if (selection.kind === 'area') return selection.area.description
  const price = selection.summary.lastDealAmount
  return `${selection.summary.umdName}${price === null ? '' : ` · 최근 ${formatPriceShort(price)}`}`
}

function selectionKey(selection: MapSearchSelection): string {
  if (selection.kind === 'station') return `station-${selection.station.id}`
  if (selection.kind === 'area') return `area-${selection.area.key}`
  return `complex-${selection.summary.aptSeq}`
}

type SearchGroupProps = {
  title: string
  items: MapSearchSelection[]
  onChoose: (selection: MapSearchSelection) => void
}

function SearchGroup({ title, items, onChoose }: SearchGroupProps) {
  if (items.length === 0) return null
  return (
    <section>
      <h3 className="bg-surface px-4 py-2 text-xs font-bold text-steel">{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={selectionKey(item)}>
            <button
              type="button"
              onClick={() => onChoose(item)}
              className="flex w-full items-baseline justify-between gap-4 px-4 py-3 text-left hover:bg-surface"
            >
              <span className="truncate font-semibold">{selectionLabel(item)}</span>
              <span className="tabular shrink-0 text-xs text-steel">{selectionDescription(item)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

import type { StationGroup } from '../../../lib/api/kakaoPlaces'
import { formatPrice, formatPriceShort } from '../../../lib/utils/format'
import { changeRate } from '../../../lib/utils/stats'
import type { ComplexSummary, DistrictSnapshot } from '../../../types/realEstate'
import { ChangeRate } from '../../ui/ChangeRate'

// 카카오맵 CustomOverlay 안에 들어가는 라벨들. 지도 위에서 읽히도록 테두리·그림자로 배경과 분리

type ComplexPriceLabelProps = {
  summary: ComplexSummary
  selected: boolean
  onSelect: (aptSeq: string) => void
}

/** 단지 가격 라벨: 최근 거래가 + 같은 면적 직전 거래 대비 변동 */
export function ComplexPriceLabel({ summary, selected, onSelect }: ComplexPriceLabelProps) {
  const rate = changeRate(summary.lastDealAmount, summary.previousDealAmount)
  return (
    <button
      type="button"
      onClick={() => onSelect(summary.aptSeq)}
      aria-label={`${summary.name} 최근 거래가 ${summary.lastDealAmount === null ? '없음' : formatPrice(summary.lastDealAmount)}`}
      className={`flex flex-col items-center border px-2 py-1 shadow-md transition-colors ${
        selected ? 'relative z-10 border-midnight bg-midnight text-polar' : 'border-outline bg-polar text-midnight hover:border-midnight'
      }`}
    >
      <span className="tabular text-xs leading-tight font-bold whitespace-nowrap">
        {summary.lastDealAmount === null ? '—' : formatPriceShort(summary.lastDealAmount)}
      </span>
      {rate !== null && (
        <span className={selected ? '[&>span]:text-polar' : ''}>
          <ChangeRate rate={rate} />
        </span>
      )}
    </button>
  )
}

type DistrictMapLabelProps = {
  snapshot: DistrictSnapshot
  onSelect: (lawdCode: string) => void
}

/** 구 라벨 (축소 시): 구 이름 + 평균 평당가 + 전월 대비 */
export function DistrictMapLabel({ snapshot, onSelect }: DistrictMapLabelProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(snapshot.lawdCode)}
      className="flex flex-col items-center gap-1 bg-midnight px-3 py-2 text-polar shadow-md hover:bg-slate"
    >
      <span className="text-sm leading-none font-bold whitespace-nowrap">{snapshot.name}</span>
      <span className="tabular text-xs leading-none whitespace-nowrap text-disabled">
        {snapshot.pyeongPrice === null ? '거래 없음' : `평당 ${formatPriceShort(snapshot.pyeongPrice)}`}
      </span>
    </button>
  )
}

type StationMarkerLabelProps = {
  group: StationGroup
  onSelect: (group: StationGroup) => void
}

/** 지도 영역 안 지하철역 라벨. 단지(각진 흰 상자)와 구분되도록 둥근 라벨 */
export function StationMarkerLabel({ group, onSelect }: StationMarkerLabelProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(group)}
      aria-label={`${group.name} ${group.lines.join(', ')} 주변 단지 보기`}
      className="flex items-center gap-1 rounded-label bg-slate px-2 py-1 text-xs leading-none whitespace-nowrap text-polar shadow-md hover:bg-midnight"
    >
      <span className="font-bold">{group.name}</span>
      {group.lines.length > 0 && <span className="text-disabled">{group.lines.join('·')}</span>}
    </button>
  )
}

type StationMapLabelProps = {
  name: string
}

export function StationMapLabel({ name }: StationMapLabelProps) {
  return <span className="block bg-accent px-3 py-2 text-xs leading-none font-bold whitespace-nowrap text-polar shadow-md">{name}</span>
}

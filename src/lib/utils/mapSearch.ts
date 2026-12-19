import { SEOUL_DISTRICTS } from '../../constants/districts'
import type { ComplexSummary } from '../../types/realEstate'
import { centroid, type LatLng } from './geo'

export type AreaSearchResult = {
  key: string
  label: string // "강남구" / "역삼동"
  description: string // 상위 지역·단지 수
  center: LatLng
}

export type LocalSearchResults = {
  districts: AreaSearchResult[]
  dongs: AreaSearchResult[]
  complexes: ComplexSummary[]
}

const MAX_DONGS = 5
const MAX_COMPLEXES = 8

function normalize(text: string): string {
  return text.replaceAll(/\s+/g, '').toLowerCase()
}

/**
 * 이미 받아 둔 단지 데이터 안에서 구·동·단지명을 찾는다 (지하철역은 카카오 검색으로 별도 처리).
 * 구·동의 위치는 해당 지역 단지 좌표의 중심으로 잡는다.
 */
export function searchLocal(summaries: readonly ComplexSummary[], keyword: string): LocalSearchResults {
  const query = normalize(keyword)
  if (query === '') return { districts: [], dongs: [], complexes: [] }

  const districts = SEOUL_DISTRICTS.filter((district) => normalize(district.name).includes(query)).flatMap((district) => {
    const members = summaries.filter((summary) => summary.lawdCode === district.code)
    const center = centroid(members)
    return center ? [{ key: district.code, label: district.name, description: `단지 ${members.length}곳`, center }] : []
  })

  const dongGroups = new Map<string, ComplexSummary[]>()
  for (const summary of summaries) {
    if (!normalize(summary.umdName).includes(query)) continue
    const key = `${summary.lawdCode}-${summary.umdName}`
    dongGroups.set(key, [...(dongGroups.get(key) ?? []), summary])
  }
  const dongs = [...dongGroups.entries()].slice(0, MAX_DONGS).flatMap(([key, members]) => {
    const center = centroid(members)
    const districtName = SEOUL_DISTRICTS.find((district) => district.code === members[0].lawdCode)?.name ?? ''
    return center ? [{ key, label: members[0].umdName, description: `${districtName} · 단지 ${members.length}곳`, center }] : []
  })

  // 최근 거래가 있는 단지를 먼저
  const complexes = summaries
    .filter((summary) => normalize(summary.name).includes(query))
    .sort((a, b) => (b.lastDealDate ?? '').localeCompare(a.lastDealDate ?? ''))
    .slice(0, MAX_COMPLEXES)

  return { districts, dongs, complexes }
}

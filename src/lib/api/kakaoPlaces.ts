import { z } from 'zod'
import type { LatLngBounds } from '../utils/geo'

export type Station = {
  id: string
  name: string // "강남역 2호선"
  lat: number
  lng: number
}

const stationSchema = z
  .object({
    id: z.string(),
    place_name: z.string(),
    address_name: z.string(),
    x: z.coerce.number(), // 경도
    y: z.coerce.number(), // 위도
  })
  .transform((place) => ({
    id: place.id,
    name: place.place_name,
    address: place.address_name,
    lat: place.y,
    lng: place.x,
  }))

const MAX_STATIONS = 8

/** 지하철역 카테고리(SW8) 키워드 검색 1회 */
function keywordSearch(keyword: string): Promise<z.infer<typeof stationSchema>[]> {
  return new Promise((resolve, reject) => {
    new kakao.maps.services.Places().keywordSearch(
      keyword,
      (result, status) => {
        if (status === kakao.maps.services.Status.ZERO_RESULT) return resolve([])
        if (status !== kakao.maps.services.Status.OK) return reject(new Error('지하철역 검색에 실패했습니다.'))

        const parsed = z.array(stationSchema).safeParse(result)
        if (parsed.success) resolve(parsed.data)
        else reject(new Error('지하철역 검색 결과 형식이 올바르지 않습니다.'))
      },
      { category_group_code: 'SW8', size: 15 },
    )
  })
}

/** 지하철역 묶음: 같은 역의 여러 노선(강남역 2호선·신분당선)을 하나로 */
export type StationGroup = {
  key: string
  name: string // "강남역"
  lines: string[] // ["2호선", "신분당선"]
  lat: number
  lng: number
}

const CATEGORY_PAGE_SIZE = 15 // 카카오 카테고리 검색의 페이지당 최대 건수
const CATEGORY_MAX_PAGES = 3 // 카카오는 최대 45건(3페이지)까지만 제공

function categorySearchPage(bounds: kakao.maps.LatLngBounds, page: number): Promise<z.infer<typeof stationSchema>[]> {
  return new Promise((resolve, reject) => {
    new kakao.maps.services.Places().categorySearch(
      'SW8',
      (result, status) => {
        if (status === kakao.maps.services.Status.ZERO_RESULT) return resolve([])
        if (status !== kakao.maps.services.Status.OK) return reject(new Error('지하철역 정보를 불러오지 못했습니다.'))

        const parsed = z.array(stationSchema).safeParse(result)
        if (parsed.success) resolve(parsed.data)
        else reject(new Error('지하철역 정보 형식이 올바르지 않습니다.'))
      },
      { bounds, page, size: CATEGORY_PAGE_SIZE },
    )
  })
}

/** "강남역 2호선" → ["강남역", "2호선"]. 노선 표기가 없으면 노선은 빈 문자열 */
function splitStationName(placeName: string): [string, string] {
  const spaceIndex = placeName.indexOf(' ')
  return spaceIndex === -1 ? [placeName, ''] : [placeName.slice(0, spaceIndex), placeName.slice(spaceIndex + 1)]
}

async function categorySearchAll(bounds: LatLngBounds): Promise<z.infer<typeof stationSchema>[]> {
  const kakaoBounds = new kakao.maps.LatLngBounds(
    new kakao.maps.LatLng(bounds.south, bounds.west),
    new kakao.maps.LatLng(bounds.north, bounds.east),
  )
  const places: z.infer<typeof stationSchema>[] = []
  for (let page = 1; page <= CATEGORY_MAX_PAGES; page++) {
    const pagePlaces = await categorySearchPage(kakaoBounds, page)
    places.push(...pagePlaces)
    if (pagePlaces.length < CATEGORY_PAGE_SIZE) break
  }
  return places
}

function quarterBounds(bounds: LatLngBounds): LatLngBounds[] {
  const midLat = (bounds.south + bounds.north) / 2
  const midLng = (bounds.west + bounds.east) / 2
  return [
    { south: bounds.south, west: bounds.west, north: midLat, east: midLng },
    { south: bounds.south, west: midLng, north: midLat, east: bounds.east },
    { south: midLat, west: bounds.west, north: bounds.north, east: midLng },
    { south: midLat, west: midLng, north: bounds.north, east: bounds.east },
  ]
}

/**
 * 지도 영역 안의 지하철역을 역 이름으로 묶어 반환.
 * 카카오는 한 검색에 노선 단위 45건까지만 주므로, 상한에 닿으면 영역을 4등분해 다시 검색한다(1단계만).
 */
export async function fetchStationsInBounds(bounds: LatLngBounds): Promise<StationGroup[]> {
  let places = await categorySearchAll(bounds)
  if (places.length >= CATEGORY_PAGE_SIZE * CATEGORY_MAX_PAGES) {
    places = (await Promise.all(quarterBounds(bounds).map(categorySearchAll))).flat()
  }

  const groups = new Map<string, { name: string; lines: string[]; points: { lat: number; lng: number }[] }>()
  for (const place of places) {
    const [name, line] = splitStationName(place.name)
    const group = groups.get(name) ?? { name, lines: [], points: [] }
    if (line && !group.lines.includes(line)) group.lines.push(line)
    group.points.push({ lat: place.lat, lng: place.lng })
    groups.set(name, group)
  }

  return [...groups.values()].map((group) => ({
    key: group.name,
    name: group.name,
    lines: group.lines,
    // 환승역은 노선별 좌표가 조금씩 달라 평균 위치에 표시
    lat: group.points.reduce((sum, point) => sum + point.lat, 0) / group.points.length,
    lng: group.points.reduce((sum, point) => sum + point.lng, 0) / group.points.length,
  }))
}

/**
 * 서울 지하철역 검색. SDK의 services 라이브러리가 로드된 뒤에만 호출할 것.
 *
 * 카카오는 "잠실"을 동네(잠실동)로 해석해 잠실역 자체를 빼고 주변 역만 돌려주는 경우가 있다.
 * 그래서 "역"을 붙인 검색을 우선하고, 원래 검색어 결과를 뒤에 합친다.
 * 주소가 서울이 아닌 결과(부천시청역 등)는 제외한다.
 */
export async function searchStations(keyword: string): Promise<Station[]> {
  const queries = keyword.endsWith('역') ? [keyword] : [`${keyword}역`, keyword]
  const results = (await Promise.all(queries.map(keywordSearch))).flat()

  const seen = new Set<string>()
  const stations: Station[] = []
  for (const place of results) {
    if (seen.has(place.id) || !place.address.startsWith('서울')) continue
    seen.add(place.id)
    stations.push({ id: place.id, name: place.name, lat: place.lat, lng: place.lng })
  }
  return stations.slice(0, MAX_STATIONS)
}

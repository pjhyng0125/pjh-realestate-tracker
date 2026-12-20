import { z } from 'zod'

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

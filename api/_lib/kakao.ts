import { z } from 'zod'

const KAKAO_ADDRESS_URL = 'https://dapi.kakao.com/v2/local/search/address.json'
const KAKAO_TIMEOUT_MS = 10_000

export type Coordinates = { lat: number; lng: number }

const kakaoAddressResponseSchema = z.object({
  documents: z.array(z.object({ x: z.string(), y: z.string() })),
})

/** 주소 1건 검색. 결과 없으면 null, HTTP 오류(키 오류·한도 초과 등)는 throw */
async function searchAddress(query: string, restKey: string): Promise<Coordinates | null> {
  const url = new URL(KAKAO_ADDRESS_URL)
  url.search = new URLSearchParams({ query, size: '1' }).toString()

  const response = await fetch(url, {
    headers: { Authorization: `KakaoAK ${restKey}` },
    signal: AbortSignal.timeout(KAKAO_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(`카카오 주소 검색 실패 (HTTP ${response.status}): ${(await response.text()).slice(0, 200)}`)
  }

  const parsed = kakaoAddressResponseSchema.safeParse(await response.json())
  if (!parsed.success) throw new Error(`카카오 응답 형식 불일치: ${parsed.error.message}`)

  const document = parsed.data.documents[0]
  if (!document) return null

  const lat = Number(document.y)
  const lng = Number(document.x)
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

/** 후보 주소를 순서대로 시도해 첫 번째로 찾은 좌표를 반환. 모두 실패하면 null */
export async function geocodeFirstMatch(queries: readonly string[], restKey: string): Promise<Coordinates | null> {
  for (const query of queries) {
    const coordinates = await searchAddress(query, restKey)
    if (coordinates) return coordinates
  }
  return null
}

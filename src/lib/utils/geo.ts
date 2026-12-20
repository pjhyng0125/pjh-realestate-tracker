export type LatLng = { lat: number; lng: number }

export type LatLngBounds = { south: number; west: number; north: number; east: number }

const EARTH_RADIUS_METERS = 6_371_000

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** 두 좌표 사이 거리(m). 하버사인 공식 — 서울 범위에서는 오차가 무시할 수준 */
export function distanceMeters(from: LatLng, to: LatLng): number {
  const latDelta = toRadians(to.lat - from.lat)
  const lngDelta = toRadians(to.lng - from.lng)
  const haversine =
    Math.sin(latDelta / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(lngDelta / 2) ** 2
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(haversine))
}

/** "350m" / "1.2km" */
export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10}m` : `${(meters / 1000).toFixed(1)}km`
}

export function boundsContain(bounds: LatLngBounds, point: LatLng): boolean {
  return point.lat >= bounds.south && point.lat <= bounds.north && point.lng >= bounds.west && point.lng <= bounds.east
}

/** 좌표 목록의 중심 (평균). 비어 있으면 null */
export function centroid(points: readonly LatLng[]): LatLng | null {
  if (points.length === 0) return null
  const sum = points.reduce((total, point) => ({ lat: total.lat + point.lat, lng: total.lng + point.lng }), { lat: 0, lng: 0 })
  return { lat: sum.lat / points.length, lng: sum.lng / points.length }
}

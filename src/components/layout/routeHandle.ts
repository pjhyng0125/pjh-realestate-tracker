/** 라우트 handle로 레이아웃 동작을 지정 */
export type RouteHandle = {
  fullBleed?: boolean // 여백·푸터 없이 화면을 꽉 채움 (지도)
}

export function fullBleedRoute(handle: unknown): boolean {
  return typeof handle === 'object' && handle !== null && 'fullBleed' in handle && handle.fullBleed === true
}

/**
 * tokens.css 변수의 실제 값을 읽는다.
 * 카카오맵 도형(Circle 등)은 CSS var()를 해석하지 못해 HEX 값을 직접 넘겨야 하기 때문.
 */
export function readToken(name: `--token-${string}`): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

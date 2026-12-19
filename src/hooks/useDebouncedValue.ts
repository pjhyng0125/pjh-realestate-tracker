import { useEffect, useState } from 'react'

/** value가 delayMs 동안 바뀌지 않으면 반영 (검색 입력 중 매 글자마다 요청하지 않도록) */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}

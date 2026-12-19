/**
 * items를 최대 limit개씩 동시에 처리한다. 결과 순서는 입력 순서와 같다.
 * worker가 throw하면 전체가 reject되므로, 개별 실패를 허용하려면 worker 안에서 처리할 것.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let nextIndex = 0

  async function runWorker() {
    while (nextIndex < items.length) {
      const index = nextIndex++
      results[index] = await worker(items[index], index)
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runWorker))
  return results
}

import { useRouteError } from 'react-router'
import { ErrorMessage } from '../ui/QueryState'

/** 라우트 렌더링 중 예외 (청크 로드 실패 등) */
export function RouteError() {
  const error = useRouteError()
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 md:px-8">
      <ErrorMessage error={error} onRetry={() => window.location.reload()} />
    </div>
  )
}

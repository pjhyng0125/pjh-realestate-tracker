import type { ReactNode } from 'react'

type LoadingBlockProps = {
  height?: 'small' | 'medium' | 'large' | 'fill'
  label?: string
}

const HEIGHT_CLASS: Record<NonNullable<LoadingBlockProps['height']>, string> = {
  small: 'h-24',
  medium: 'h-48',
  large: 'h-72',
  fill: 'h-full', // 부모 높이를 채움 (지도 영역)
}

export function LoadingBlock({ height = 'medium', label = '불러오는 중' }: LoadingBlockProps) {
  return (
    <div role="status" className={`animate-pulse bg-surface ${HEIGHT_CLASS[height]}`}>
      <span className="sr-only">{label}</span>
    </div>
  )
}

type ErrorMessageProps = {
  error: unknown
  onRetry?: () => void
}

export function ErrorMessage({ error, onRetry }: ErrorMessageProps) {
  const detail = error instanceof Error ? error.message : String(error)
  return (
    <div role="alert" className="border border-disabled p-6">
      <p className="font-bold">데이터를 불러오지 못했습니다.</p>
      <p className="mt-2 text-sm break-all text-steel">{detail}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 bg-midnight px-4 py-3 text-button font-semibold text-polar hover:bg-slate"
        >
          다시 시도
        </button>
      )}
    </div>
  )
}

type EmptyMessageProps = {
  children: ReactNode
}

export function EmptyMessage({ children }: EmptyMessageProps) {
  return <p className="bg-surface p-6 text-center text-sm text-steel">{children}</p>
}

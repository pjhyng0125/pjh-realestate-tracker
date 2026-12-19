import type { ReactNode } from 'react'

type TagProps = {
  variant?: 'neutral' | 'accent' | 'outline'
  children: ReactNode
}

const VARIANT_CLASS: Record<NonNullable<TagProps['variant']>, string> = {
  neutral: 'bg-surface text-slate',
  accent: 'bg-accent text-polar',
  outline: 'border border-outline text-steel',
}

/** 라벨 (radius 15px) */
export function Tag({ variant = 'neutral', children }: TagProps) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-label px-2 py-1 text-xs leading-none font-semibold ${VARIANT_CLASS[variant]}`}>
      {children}
    </span>
  )
}

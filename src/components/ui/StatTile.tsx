import type { ReactNode } from 'react'

type StatTileProps = {
  label: string
  value: string
  unit?: string
  footer?: ReactNode
}

/** 핵심 수치 하나를 크게 보여주는 타일 (차트 없이 숫자가 답인 경우) */
export function StatTile({ label, value, unit, footer }: StatTileProps) {
  return (
    <div className="border-t-2 border-midnight pt-4">
      <p className="text-sm font-semibold text-steel">{label}</p>
      <p className="tabular mt-2 text-3xl font-bold tracking-tight md:text-4xl">
        {value}
        {unit && <span className="ml-1 text-lg font-semibold text-slate">{unit}</span>}
      </p>
      {footer && <div className="mt-2 text-sm text-steel">{footer}</div>}
    </div>
  )
}

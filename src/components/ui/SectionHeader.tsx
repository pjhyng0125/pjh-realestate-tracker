import type { ReactNode } from 'react'

type SectionHeaderProps = {
  title: string
  description?: ReactNode
  action?: ReactNode
}

export function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-steel">{description}</p>}
      </div>
      {action}
    </div>
  )
}

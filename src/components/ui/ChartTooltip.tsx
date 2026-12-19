type ChartTooltipRow = {
  label: string
  value: string
}

type ChartTooltipProps = {
  title: string
  rows: readonly ChartTooltipRow[]
  note?: string
}

/** Recharts Tooltip content로 쓰는 공용 툴팁 박스 */
export function ChartTooltip({ title, rows, note }: ChartTooltipProps) {
  return (
    <div className="min-w-36 bg-midnight px-4 py-3 text-sm text-polar">
      <p className="font-bold">{title}</p>
      <dl className="mt-2 space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-disabled">{row.label}</dt>
            <dd className="tabular font-semibold">{row.value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-2 text-xs text-outline">{note}</p>}
    </div>
  )
}

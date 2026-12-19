type SegmentOption<T extends string> = {
  value: T
  label: string
}

type SegmentProps<T extends string> = {
  label: string // 스크린리더용 그룹 이름
  options: readonly SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
}

/** 세그먼트 스위치 (radius 32px). 옵션이 많으면 가로 스크롤 */
export function Segment<T extends string>({ label, options, value, onChange }: SegmentProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-segment bg-surface p-1">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`shrink-0 whitespace-nowrap rounded-segment px-4 py-2 text-button font-semibold transition-colors ${
              selected ? 'bg-midnight text-polar' : 'text-steel hover:text-midnight'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

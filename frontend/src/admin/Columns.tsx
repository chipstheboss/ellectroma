import { useState } from 'react'
import { useAdmin } from './text'

export interface Column {
  key: string
  /** Under the chart. */
  label: string
  value: number
  /** What is written above the chart when this column is chosen. */
  title: string
  details: string
}

/** Round steps such as 0, 500, 1 000, always including zero. */
function scale(values: number[], whole: boolean) {
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  const rough = (high - low || 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max([1, 2, 5, 10].find((n) => n * power >= rough)! * power, whole ? 1 : 0)
  const first = Math.floor(low / step)
  const last = Math.max(Math.ceil(high / step), first + 1)
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step)
}

/**
 * Columns for one measure, so one colour and no legend. The detail is written
 * in a fixed place above, where a finger never hides it.
 */
export function Columns({ name, columns, whole = false }: { name: string; columns: Column[]; whole?: boolean }) {
  const { a, number, locale } = useAdmin()
  const [chosen, setChosen] = useState<string>()
  const ticks = scale(columns.map((column) => column.value), whole)
  const bottom = ticks[0]
  const range = ticks[ticks.length - 1] - bottom
  const at = (value: number) => ((value - bottom) / range) * 100
  const active = columns.findIndex((column) => column.key === chosen)
  // Phones have room for half of the labels.
  const every = Math.ceil(columns.length / 7)

  const move = (step: number) => {
    const next = active < 0 ? (step > 0 ? 0 : columns.length - 1) : active + step
    setChosen(columns[Math.min(columns.length - 1, Math.max(0, next))].key)
  }

  return (
    <div>
      <p aria-live="polite" className="mb-3 min-h-12 text-sm">
        {active < 0 ? (
          a.chartHint
        ) : (
          <>
            <span className="block text-base font-semibold text-navy">{columns[active].title}</span>
            {columns[active].details}
          </>
        )}
      </p>
      <div
        role="group"
        aria-label={name}
        tabIndex={0}
        className="flex gap-2 rounded"
        onPointerLeave={(event) => event.pointerType === 'mouse' && setChosen(undefined)}
        onKeyDown={(event) => {
          const forward = locale === 'ar' ? 'ArrowLeft' : 'ArrowRight'
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          move(event.key === forward ? 1 : -1)
        }}
      >
        <div aria-hidden="true" className="relative h-52 w-12 shrink-0 text-end text-xs tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="absolute end-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${at(tick)}%` }}>
              {number(tick)}
            </span>
          ))}
        </div>
        <div aria-hidden="true" className="relative mb-7 h-52 min-w-0 grow">
          {ticks.map((tick) => (
            <div key={tick} className={`absolute inset-x-0 h-px ${tick === 0 ? 'bg-field' : 'bg-line'}`} style={{ bottom: `${at(tick)}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {columns.map((column, index) => (
              <div
                key={column.key}
                className={`relative min-w-0 flex-1 ${index === active ? 'bg-mint-soft' : ''}`}
                onPointerEnter={() => setChosen(column.key)}
                onPointerDown={() => setChosen(column.key)}
              >
                <div
                  className={`absolute inset-x-px mx-auto max-w-6 bg-navy ${column.value < 0 ? 'rounded-b' : 'rounded-t'}`}
                  style={{
                    bottom: `${at(Math.min(0, column.value))}%`,
                    height: `${(Math.abs(column.value) / range) * 100}%`,
                  }}
                />
                {index % every === 0 && (
                  <span className={`absolute inset-x-0 top-full mt-2 justify-center text-xs whitespace-nowrap ${index % (every * 2) === 0 ? 'flex' : 'hidden sm:flex'}`}>
                    {column.label}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

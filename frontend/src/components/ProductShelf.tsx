import { Children, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { fill, useLocale } from '../i18n'
import { CardSkeleton } from './Cards'
import { Skeleton } from './ui'

/** Card widths leave part of the next card visible, so people know there is more. */
const widths = {
  category: 'w-2/5 sm:w-auto sm:min-w-32 sm:flex-1',
  product: 'w-3/5 sm:w-72',
}

/**
 * A titled row of cards that scrolls sideways: by swiping, or with the buttons
 * on large screens. Only the row scrolls, never the page.
 */
export function ProductShelf({
  title,
  text,
  action,
  size = 'product',
  loading,
  children,
}: {
  title: string
  text?: string
  action?: ReactNode
  size?: keyof typeof widths
  loading?: boolean
  children?: ReactNode
}) {
  const { t, locale } = useLocale()
  const id = useId()
  const list = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })
  const count = Children.count(children)

  useEffect(() => {
    const element = list.current
    if (!element) return
    const measure = () => {
      // Negative in Arabic, where the row starts on the right.
      const position = Math.abs(element.scrollLeft)
      const start = position < 2
      const end = position + element.clientWidth > element.scrollWidth - 2
      setEdges((old) => (old.start === start && old.end === end ? old : { start, end }))
    }
    measure()
    element.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      element.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [count, loading, locale])

  const move = (step: 1 | -1) => {
    const element = list.current
    if (!element) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollBy({
      left: element.clientWidth * 0.75 * step * (locale === 'ar' ? -1 : 1),
      behavior: calm ? 'instant' : 'smooth',
    })
  }

  const arrow = (step: 1 | -1, disabled: boolean) => (
    <button
      type="button"
      // Not "disabled", which would drop the keyboard focus at each end.
      aria-disabled={disabled}
      aria-label={fill(step === 1 ? t.shelfNext : t.shelfPrevious, { title })}
      onClick={() => !disabled && move(step)}
      className="btn-icon bg-white shadow-card aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-ink/50 aria-disabled:shadow-none"
    >
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="size-5 fill-none stroke-current rtl:-scale-x-100"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={step === 1 ? 'm8 5 5 5-5 5' : 'm12 5-5 5 5 5'} />
      </svg>
    </button>
  )

  return (
    <section aria-labelledby={id} className="reveal mt-section lg:mt-section-lg">
      <div className="shell mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 id={id} className="text-section lg:text-section-lg">
            {title}
          </h2>
          {text && <p className="mt-1">{text}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {action}
          {!(edges.start && edges.end) && (
            <div className="hidden gap-2 lg:flex">
              {arrow(-1, edges.start)}
              {arrow(1, edges.end)}
            </div>
          )}
        </div>
      </div>
      {loading ? (
        <div className="shell flex gap-shelf overflow-hidden">
          {size === 'category' ? (
            <Skeleton count={4} className={`aspect-4/5 shrink-0 lg:aspect-auto lg:h-28 ${widths[size]}`} />
          ) : (
            <>
              <Skeleton count={0} />
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className={`shrink-0 ${widths[size]}`}>
                  <CardSkeleton index={index} />
                </div>
              ))}
            </>
          )}
        </div>
      ) : (
        <ul ref={list} className="shelf">
          {Children.map(children, (child) => (
            <li
              className={`shrink-0 snap-start ${widths[size]}`}
            >
              {child}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

import { useId, useLayoutEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { clampQuantity, MAX_QUANTITY } from '../cart/cart'
import { TO_FILL } from '../config/business'
import { fill, useLocale } from '../i18n'
import { isServedPage, removeServedTags } from '../pageData'

/** Text in which every [TO FILL] stands out. */
export function Text({ children }: { children: string }) {
  const parts = children.split(TO_FILL)
  return parts.map((part, index) => (
    <span key={index}>
      {index > 0 && (
        <mark
          dir="ltr"
          lang="en"
          className="rounded bg-amber-100 px-1.5 text-amber-950"
        >
          {TO_FILL}
        </mark>
      )}
      {part}
    </span>
  ))
}

export function PageMeta({
  title,
  description,
  noindex,
}: {
  title?: string
  description?: string
  noindex?: boolean
}) {
  const { t } = useLocale()
  const served = isServedPage(useLocation().pathname)
  useLayoutEffect(() => {
    if (!served) removeServedTags()
  }, [served])
  if (served) return null

  return (
    <>
      <title>{title ? `${title} | ${t.siteName}` : t.siteName}</title>
      <meta name="description" content={description ?? t.tagline} />
      {noindex && <meta name="robots" content="noindex" />}
    </>
  )
}

export function Price({
  amount,
  old,
  className = '',
}: {
  amount: string
  old?: string | null
  className?: string
}) {
  const { t, price } = useLocale()
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className="font-bold text-navy in-[.on-navy]:text-white">{price(amount)}</span>
      {old && (
        <span className="text-sm in-[.on-navy]:text-white/85">
          <span className="sr-only">{t.oldPrice}: </span>
          <s>{price(old)}</s>
        </span>
      )}
    </p>
  )
}

export function Stars({ rating }: { rating: number }) {
  const { t } = useLocale()
  return (
    <span
      role="img"
      aria-label={fill(t.rating, { n: rating })}
      className="inline-flex gap-0.5"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 20 20" className="size-4" aria-hidden="true">
          <path
            d="M10.0 2.0L12.1 7.5L18.0 7.8L13.4 11.5L14.9 17.2L10.0 14.0L5.1 17.2L6.6 11.5L2.0 7.8L7.9 7.5z"
            className={
              n <= Math.round(rating)
                ? 'fill-navy stroke-navy'
                : 'fill-white stroke-field'
            }
          />
        </svg>
      ))}
    </span>
  )
}

export function Quantity({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (value: number) => void
  label?: string
}) {
  const { t } = useLocale()
  const id = useId()
  const button =
    'grid size-12 place-items-center text-xl text-navy hover:bg-mint-soft disabled:text-field/60'
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <span id={id} className={label ? 'sr-only' : 'font-medium text-navy'}>
        {t.quantity}
        {label && `: ${label}`}
      </span>
      <div className="flex items-center overflow-hidden rounded-control border border-field">
        <button
          type="button"
          className={button}
          aria-label={t.decrease}
          disabled={value <= 1}
          onClick={() => onChange(clampQuantity(value - 1))}
        >
          <span aria-hidden="true">−</span>
        </button>
        <output
          aria-live="polite"
          className="w-10 text-center font-medium text-navy"
        >
          {value}
        </output>
        <button
          type="button"
          className={button}
          aria-label={t.increase}
          disabled={value >= MAX_QUANTITY}
          onClick={() => onChange(clampQuantity(value + 1))}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  )
}

/** Grey blocks while content loads. */
export function Skeleton({
  count = 1,
  className = 'h-72',
}: {
  count?: number
  className?: string
}) {
  const { t } = useLocale()
  return (
    <>
      <span role="status" className="sr-only">
        {t.loading}
      </span>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={`animate-pulse rounded-card bg-image ${className}`}
        />
      ))}
    </>
  )
}

export function Notice({
  title,
  text,
  children,
  level: Heading = 'h2',
}: {
  title: string
  text?: string
  children?: ReactNode
  level?: 'h1' | 'h2'
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center">
      <Heading className="text-xl">{title}</Heading>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLocale()
  return (
    <div role="alert">
      <Notice title={t.errorTitle} text={t.errorText}>
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          {t.retry}
        </button>
      </Notice>
    </div>
  )
}

export function NotFound() {
  const { t, to } = useLocale()
  return (
    <div className="shell">
      <PageMeta title={t.notFoundTitle} noindex />
      <Notice level="h1" title={t.notFoundTitle} text={t.notFoundText}>
        <Link className="btn btn-primary" to={to()}>
          {t.backHome}
        </Link>
      </Notice>
    </div>
  )
}

export function Section({
  title,
  action,
  children,
  className = '',
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={`mt-section lg:mt-section-lg ${className}`}>
      <div className="shell">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id={id} className="text-section lg:text-section-lg">
            {title}
          </h2>
          {action}
        </div>
        {children}
      </div>
    </section>
  )
}

import type { UseQueryResult } from '@tanstack/react-query'
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { LoadError, Notice, Skeleton } from '../components/ui'
import { useSend, type OrderStatus, type Send } from './api'
import { useFilters, usePeriod } from './helpers'
import { fill, useAdmin } from './text'

export function Page({
  title,
  back,
  action,
  children,
}: {
  title: string
  back?: string
  action?: ReactNode
  children: ReactNode
}) {
  const { a } = useAdmin()
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6">
      <title>{`${title} | ${a.admin}`}</title>
      {back && (
        <Link to={back} className="link mb-2 inline-flex min-h-11 items-center">
          {a.back}
        </Link>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">{title}</h1>
        {action}
      </div>
      {children}
    </div>
  )
}

/** Loading, error and content of one request. */
export function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
}) {
  if (query.data !== undefined) return children(query.data)
  if (query.isError) return <LoadError onRetry={() => void query.refetch()} />
  return (
    <div className="flex flex-col gap-3">
      <Skeleton count={3} className="h-28" />
    </div>
  )
}

export function Empty() {
  const { a } = useAdmin()
  return <Notice title={a.empty} />
}

export function Pager({ meta }: { meta: { current_page: number; last_page: number } }) {
  const { a } = useAdmin()
  const { set } = useFilters()
  const { current_page: page, last_page: last } = meta
  if (last <= 1) return null
  const go = (to: number) => {
    set({ page: String(to) })
    window.scrollTo({ top: 0 })
  }
  return (
    <nav className="mt-6 flex items-center justify-between gap-3">
      <button type="button" className="btn btn-secondary px-4" disabled={page <= 1} onClick={() => go(page - 1)}>
        {a.previous}
      </button>
      <span className="text-sm">{fill(a.pageOf, { n: page, total: last })}</span>
      <button type="button" className="btn btn-secondary px-4" disabled={page >= last} onClick={() => go(page + 1)}>
        {a.next}
      </button>
    </nav>
  )
}

export function SearchBox({ label }: { label: string }) {
  const { a } = useAdmin()
  const { get, set } = useFilters()
  const id = useId()
  const current = get('q')
  return (
    <form
      key={current}
      role="search"
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        set({ q: String(new FormData(event.currentTarget).get('q')).trim() })
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input id={id} name="q" type="search" maxLength={100} defaultValue={current} placeholder={label} className="field min-w-0 grow" />
      <button className="btn btn-secondary shrink-0 px-4">{a.search}</button>
    </form>
  )
}

/** One choice out of a few, shown as buttons. */
export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T | undefined
  options: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className="min-h-11 shrink-0 rounded-full border border-field bg-white px-4 text-navy aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white"
        >
          {text}
        </button>
      ))}
    </div>
  )
}

const statusStyle: Record<OrderStatus, string> = {
  new: 'bg-navy text-white',
  confirmed: 'bg-mint text-navy',
  shipped: 'bg-mint-soft text-navy',
  out_for_delivery: 'bg-mint-soft text-navy',
  delivered: 'border border-navy text-navy',
  refused: 'bg-red-50 text-danger',
  returned: 'bg-red-50 text-danger',
}
export function StatusBadge({ status }: { status: OrderStatus }) {
  const { a } = useAdmin()
  return (
    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${statusStyle[status]}`}>
      {a.statuses[status]}
    </span>
  )
}

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const { a } = useAdmin()
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-5 text-ink backdrop:bg-navy/60"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id={id} className="text-xl">
          {title}
        </h2>
        <button type="button" className="link min-h-11 shrink-0" onClick={onClose}>
          {a.close}
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Errors({ error }: { error: unknown }) {
  const { errors } = useAdmin()
  const list = errors(error)
  return (
    <div role="alert" className="font-medium text-danger">
      {list.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </div>
  )
}

const FieldErrors = createContext<Record<string, string[]>>({})

export function Form({
  state,
  submit,
  onSubmit,
  children,
}: {
  state: Send
  submit: string
  onSubmit: (data: FormData) => void
  children: ReactNode
}) {
  const { a } = useAdmin()
  const handle = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!state.isPending) onSubmit(new FormData(event.currentTarget))
  }
  return (
    <FieldErrors value={state.error instanceof ApiError ? state.error.errors : {}}>
      <form onSubmit={handle} className="flex flex-col gap-4">
        {children}
        <Errors error={state.error} />
        <button className="btn btn-primary w-full sm:w-auto sm:self-start" disabled={state.isPending}>
          {state.isPending ? a.saving : submit}
        </button>
      </form>
    </FieldErrors>
  )
}

interface FieldProps {
  label: string
  name: string
  hint?: string
}

function Labelled({
  label,
  name,
  hint,
  children,
}: FieldProps & {
  children: (props: {
    id: string
    name: string
    className: string
    'aria-invalid': boolean
    'aria-describedby'?: string
  }) => ReactNode
}) {
  const id = useId()
  const error = useContext(FieldErrors)[name]?.[0]
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block font-medium text-navy">
        {label}
      </label>
      {children({
        id,
        name,
        className: 'field',
        'aria-invalid': Boolean(error),
        'aria-describedby': error || hint ? `${id}-help` : undefined,
      })}
      {(error || hint) && (
        <p id={`${id}-help`} className={`mt-1 text-sm ${error ? 'font-medium text-danger' : ''}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

export const Field = ({ label, name, hint, ...input }: FieldProps & ComponentProps<'input'>) => (
  <Labelled {...{ label, name, hint }}>{(props) => <input {...input} {...props} />}</Labelled>
)

export const MoneyField = (props: FieldProps & ComponentProps<'input'>) => (
  <Field type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" {...props} />
)

export const Area = ({ label, name, hint, ...input }: FieldProps & ComponentProps<'textarea'>) => (
  <Labelled {...{ label, name, hint }}>{(props) => <textarea rows={3} {...input} {...props} />}</Labelled>
)

export const Select = ({ label, name, hint, ...input }: FieldProps & ComponentProps<'select'>) => (
  <Labelled {...{ label, name, hint }}>{(props) => <select {...input} {...props} />}</Labelled>
)

export function Check({ label, name, defaultChecked }: FieldProps & { defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-12 items-center gap-3 font-medium text-navy">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-6 accent-navy" />
      {label}
    </label>
  )
}

export function RemoveButton({
  path,
  name,
  label,
  text,
  onDone,
}: {
  path: `/${string}`
  name: string
  label?: string
  text?: string
  onDone?: () => void
}) {
  const { a } = useAdmin()
  const [open, setOpen] = useState(false)
  const remove = useSend(() => {
    setOpen(false)
    onDone?.()
  })
  return (
    <>
      <button type="button" className="min-h-11 px-2 font-medium text-danger underline underline-offset-4" aria-label={label ?? `${a.remove}: ${name}`} onClick={() => setOpen(true)}>
        {label ?? a.remove}
      </button>
      {open && (
        <Dialog title={fill(a.removeTitle, { name })} onClose={() => setOpen(false)}>
          <p className="mb-4">{text ?? a.removeText}</p>
          <Errors error={remove.error} />
          <button
            type="button"
            className="btn mt-3 w-full bg-danger text-white"
            disabled={remove.isPending}
            onClick={() => remove.mutate({ method: 'DELETE', path })}
          >
            {a.remove}
          </button>
        </Dialog>
      )}
    </>
  )
}

/** Explains a figure. Works on tap, click, hover and keyboard focus. */
export function Tip({ name, text }: { name: string; text: string }) {
  const { a, locale } = useAdmin()
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span
      onPointerEnter={(event) => event.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setOpen(false)}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
    >
      <button
        type="button"
        aria-label={fill(a.formula, { name })}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        // A mouse already opened it by hovering. Touch and keyboard switch it.
        onClick={(event) =>
          setOpen((event.nativeEvent as PointerEvent).pointerType === 'mouse' || !open)
        }
        onBlur={() => setOpen(false)}
        className="-m-2 grid size-11 place-items-center"
      >
        <span aria-hidden="true" className="grid size-6 place-items-center rounded-full border border-field text-sm font-semibold text-navy">
          {locale === 'ar' ? '؟' : '?'}
        </span>
      </button>
      {/* Above the bottom bar on phones, inside its card on larger screens. */}
      <span
        id={id}
        role="tooltip"
        hidden={!open}
        className="fixed inset-x-3 bottom-24 z-40 rounded-2xl bg-navy p-4 text-sm font-normal text-white shadow-xl lg:absolute lg:inset-x-2 lg:top-14 lg:bottom-auto"
      >
        {text}
      </span>
    </span>
  )
}

/** The period buttons and dates. Everything below them on the page follows. */
export function PeriodFilter() {
  const { a, day } = useAdmin()
  const { set } = useFilters()
  const { from, to, now, presets, preset } = usePeriod()
  return (
    <>
      <Tabs
        label={a.period}
        value={preset}
        options={(Object.keys(presets) as (keyof typeof presets)[]).map((key) => [key, a[key]])}
        onChange={(key) => set({ from: presets[key], to: now })}
      />
      <div className="my-3 grid grid-cols-2 gap-3 sm:max-w-md">
        <label className="text-sm font-medium text-navy">
          {a.from}
          <input type="date" className="field mt-1 px-3" value={from} max={to} onChange={(event) => event.target.value && set({ from: event.target.value, to: event.target.value > to ? event.target.value : to })} />
        </label>
        <label className="text-sm font-medium text-navy">
          {a.to}
          <input type="date" className="field mt-1 px-3" value={to} min={from} onChange={(event) => event.target.value && set({ from: event.target.value < from ? event.target.value : from, to: event.target.value })} />
        </label>
      </div>
      <p className="mb-4 text-sm">{fill(a.periodNote, { from: day(from), to: day(to) })}</p>
    </>
  )
}

export function Tile({
  name,
  tip,
  value,
  className = '',
  children,
}: {
  name: string
  tip: string
  value?: string
  className?: string
  children?: ReactNode
}) {
  return (
    <section className={`card relative p-4 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-medium">{name}</h2>
        <Tip name={name} text={tip} />
      </div>
      {children ?? <p className="mt-1 text-xl font-semibold text-navy sm:text-2xl">{value}</p>}
    </section>
  )
}

/** One measure, so one colour. Every bar shows its value in writing. */
export function Ranking({
  name,
  tip,
  rows,
  empty,
}: {
  name: string
  tip: string
  rows: { id: number | string; label: string; size: number; value: string; detail?: string }[]
  empty?: string
}) {
  const { a } = useAdmin()
  const largest = Math.max(...rows.map((row) => row.size), 1)
  return (
    <section className="card relative p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h2 className="text-lg">{name}</h2>
        <Tip name={name} text={tip} />
      </div>
      {rows.length === 0 && <p>{empty ?? a.nothingDelivered}</p>}
      <ol className="flex flex-col gap-4">
        {rows.map((row) => (
          <li key={row.id}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 break-words">{row.label}</span>
              <span className="shrink-0 font-semibold text-navy">{row.value}</span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2 rounded-e bg-navy" style={{ width: `${Math.max(1, (row.size / largest) * 100)}%` }} />
            {row.detail && <p className="mt-1 text-sm">{row.detail}</p>}
          </li>
        ))}
      </ol>
    </section>
  )
}

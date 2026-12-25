import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError, isNotFound } from '../api/client'
import { trackOrder, type TrackedOrder } from '../api/queries'
import { readLastOrder } from '../cart/lastOrder'
import { Equalizer } from '../components/Motion'
import { PageMeta } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsApp'
import { dateLocales, fill, useLocale } from '../i18n'
import { isPhone } from '../phone'

type Status = TrackedOrder['status']
type Field = 'number' | 'phone'

/** The usual way of an order. Some skip "out for delivery"; refused and returned end it. */
const usual: Status[] = ['new', 'confirmed', 'shipped', 'out_for_delivery', 'delivered']

/** The number and phone are never written in the address or kept on the device. */
export function TrackPage() {
  const { t, locale } = useLocale()
  const [number, setNumber] = useState(() => readLastOrder()?.number ?? '')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const inputs = { number: useRef<HTMLInputElement>(null), phone: useRef<HTMLInputElement>(null) }
  const search = useMutation({
    mutationFn: (body: Record<Field, string>) => trackOrder(body, locale),
    retry: false,
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (search.isPending) return
    const next: typeof errors = {}
    if (!number.trim()) next.number = t.errNumber
    if (!isPhone(phone)) next.phone = t.errPhone
    setErrors(next)
    const first = (['number', 'phone'] as const).find((name) => next[name])
    if (first) return inputs[first].current?.focus()
    search.mutate({ number: number.trim(), phone: phone.trim() })
  }

  const failure = () => {
    if (!search.error) return ''
    if (isNotFound(search.error)) return t.trackNone
    if (search.error instanceof ApiError && search.error.status === 429) return t.errTooMany
    if (search.error instanceof ApiError && search.error.status === 422) return t.errForm
    return t.errorText
  }

  const field = (name: Field, value: string, change: (value: string) => void) => ({
    id: name,
    ref: inputs[name],
    value,
    dir: 'ltr' as const,
    className: 'field rtl:text-right',
    'aria-required': true,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `${name}-hint`,
    onChange: (event: { target: { value: string } }) => {
      change(event.target.value)
      setErrors((current) => ({ ...current, [name]: undefined }))
    },
  })
  const hint = (name: Field, text: string) => (
    <p id={`${name}-hint`} className={`mt-1 text-sm ${errors[name] ? 'font-medium text-danger' : ''}`}>
      {errors[name] ?? text}
    </p>
  )

  return (
    <div className="shell max-w-2xl py-8">
      <PageMeta title={t.trackTitle} description={t.trackText} />
      <h1 className="text-section sm:text-section-lg">{t.trackTitle}</h1>
      {search.data ? (
        <Result order={search.data} onReset={() => search.reset()} />
      ) : (
        <>
          <p className="mt-2 mb-6">{t.trackText}</p>
          <form noValidate onSubmit={submit} className="card flex flex-col gap-4 p-5 sm:p-8">
            <div>
              <label htmlFor="number" className="mb-1.5 block font-medium text-navy">
                {t.orderNumber}
              </label>
              <input {...field('number', number, setNumber)} maxLength={32} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              {hint('number', t.trackNumberHint)}
            </div>
            <div>
              <label htmlFor="phone" className="mb-1.5 block font-medium text-navy">
                {t.phone}
              </label>
              <input {...field('phone', phone, setPhone)} type="tel" inputMode="tel" autoComplete="tel" maxLength={25} />
              {hint('phone', t.phoneHint)}
            </div>
            <div role="alert">
              {search.error && (
                <p className="rounded-control border border-danger p-3 font-medium text-danger">{failure()}</p>
              )}
            </div>
            <button type="submit" aria-disabled={search.isPending} className="btn btn-primary min-h-14">
              {search.isPending && <Equalizer />}
              {search.isPending ? t.loading : t.trackSubmit}
            </button>
          </form>
          <WhatsAppLink className="link mt-4 inline-flex min-h-11 items-center gap-2" label={t.whatsappHelp} />
        </>
      )}
    </div>
  )
}

function Result({ order, onReset }: { order: TrackedOrder; onReset: () => void }) {
  const { t, locale, price } = useLocale()
  const heading = useRef<HTMLHeadingElement>(null)
  // The form has gone: tell keyboard and screen reader users what took its place.
  useEffect(() => heading.current?.focus(), [])

  const date = new Intl.DateTimeFormat(dateLocales[locale], {
    timeZone: 'Africa/Casablanca',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const position = usual.indexOf(order.status)
  const upcoming = position < 0 ? [] : usual.slice(position + 1)
  const ended = position < 0

  return (
    <>
      <p className="mt-2">
        {t.orderNumber}: <bdi dir="ltr" className="font-medium text-navy select-all">{order.number}</bdi>
      </p>
      <div className="mt-6 rounded-card bg-mint p-6 text-navy">
        <h2 ref={heading} tabIndex={-1} className="text-xl outline-none">
          {t.trackStatus[order.status]}
        </h2>
        <p className="mt-1">{fill(t.trackNext[order.status], { amount: price(order.total) })}</p>
      </div>

      <section aria-label={t.trackSteps} className="card mt-4 p-6">
        <ol>
          {order.history.map((step, index) => (
            <Step key={index} done last={index === order.history.length - 1 && upcoming.length === 0} title={t.trackStatus[step.status]}>
              <time dateTime={step.at}>{date.format(new Date(step.at))}</time>
            </Step>
          ))}
          {upcoming.map((status, index) => (
            <Step key={status} last={index === upcoming.length - 1} title={t.trackStatus[status]}>
              {t.trackUpcoming}
            </Step>
          ))}
        </ol>
      </section>

      <section aria-label={t.yourOrder} className="card mt-4 p-6">
        <h2 className="mb-3 text-lg">{t.yourOrder}</h2>
        <ul className="flex flex-col gap-2 border-b border-line pb-4">
          {order.items.map((item, index) => (
            <li key={index} className="flex justify-between gap-4">
              <span>
                {item.name} <bdi dir="ltr">×{item.quantity}</bdi>
              </span>
              <span className="shrink-0 text-navy">{price(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-2">
          <dt>{t.deliveryFee}</dt>
          <dd className="text-end text-navy">{price(order.delivery_fee)}</dd>
          <dt className="text-lg font-bold text-navy">{ended || order.status === 'delivered' ? t.total : t.payOnDelivery}</dt>
          <dd className="text-end text-lg font-bold text-navy">{price(order.total)}</dd>
        </dl>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <WhatsAppLink className="btn btn-primary" message={`${t.orderNumber}: ${order.number}`} />
        <button type="button" className="btn btn-secondary" onClick={onReset}>
          {t.trackAnother}
        </button>
      </div>
    </>
  )
}

function Step({ title, done, last, children }: { title: string; done?: boolean; last: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <div aria-hidden="true" className="flex flex-col items-center">
        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? 'bg-mint' : 'border-2 border-line bg-white'}`}>
          {done && (
            <svg viewBox="0 0 20 20" className="size-4 fill-none stroke-navy" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m4 10.500 4 4 8-9" />
            </svg>
          )}
        </span>
        {!last && <span className={`w-0.5 grow ${done ? 'bg-mint-strong' : 'bg-line'}`} />}
      </div>
      <div className={last ? '' : 'pb-6'}>
        <p className={done ? 'font-medium text-navy' : ''}>{title}</p>
        <p className="text-sm">{children}</p>
      </div>
    </li>
  )
}

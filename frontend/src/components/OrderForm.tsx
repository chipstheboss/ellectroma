import { useMutation } from '@tanstack/react-query'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { createOrder, type City, type OrderInput } from '../api/queries'
import { saveLastOrder } from '../cart/lastOrder'
import type { Line } from '../cart/useCartLines'
import { cents, useLocale } from '../i18n'
import { contentId, useStoreEvent } from '../pixels'
import { CityField } from './CityField'
import { Equalizer } from './Motion'
import { Quantity } from './ui'

type Field = 'name' | 'phone' | 'city_id' | 'address'
const fields: Field[] = ['name', 'phone', 'city_id', 'address']

/** Same rule as the API: 05, 06, 07 or +212. */
const isPhone = (phone: string) =>
  /^(0|\+212)[567]\d{8}$/.test(phone.replace(/[\s.\-()]+/g, ''))

const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')

export function OrderForm({
  lines,
  onQuantity,
  onOrdered,
}: {
  lines: Line[]
  /** Shows a quantity control, for ordering a single item directly. */
  onQuantity?: (quantity: number) => void
  onOrdered?: () => void
}) {
  const { t, locale, price, to } = useLocale()
  const navigate = useNavigate()
  const id = useId()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState<City | null>(null)
  const [address, setAddress] = useState('')
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formError, setFormError] = useState('')
  const inputs = useRef<Partial<Record<Field, HTMLElement | null>>>({})
  // Repeating the same order keeps its key, so the API cannot save it twice.
  const attempt = useRef({ content: '', key: '' })
  const busy = useRef(false)

  const subtotal = lines.reduce(
    (sum, line) => sum + cents(line.price) * line.quantity,
    0,
  )
  const contents = lines.map((line) => ({
    id: contentId(line),
    quantity: line.quantity,
    price: Number(line.price),
  }))
  // A product page shows the form to everyone, so there it counts once they start it.
  const [started, setStarted] = useState(!onQuantity)
  useStoreEvent(
    'checkout',
    started ? { name: 'InitiateCheckout', contents, value: subtotal / 100 } : null,
  )
  const total = subtotal + (city ? cents(city.delivery_fee) : 0)

  const showErrors = (next: Partial<Record<Field, string>>, message: string) => {
    setErrors(next)
    setFormError(message)
    const first = fields.find((field) => next[field])
    if (first) inputs.current[first]?.focus()
  }

  /** A corrected field should stop looking wrong straight away. */
  const edit = (field: Field) => {
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError('')
  }

  const order = useMutation({
    mutationFn: (input: OrderInput) => {
      const content = JSON.stringify(input)
      if (attempt.current.content !== content) {
        attempt.current = { content, key: newKey() }
      }
      return createOrder(input, attempt.current.key, locale)
    },
    retry: false,
    onSuccess: (created) => {
      saveLastOrder({ ...created, contents })
      onOrdered?.()
      void navigate(to('/thank-you'), { replace: true })
    },
    onError: (error) => {
      if (!(error instanceof ApiError) || error.status >= 500) {
        return setFormError(t.errNetwork)
      }
      if (error.status === 429) return setFormError(t.errTooMany)

      const next: Partial<Record<Field, string>> = {}
      for (const field of fields) next[field] = error.errors[field]?.[0]
      const other = Object.entries(error.errors).find(
        ([key]) => !fields.includes(key as Field),
      )
      showErrors(next, other?.[1][0] ?? (error.status === 422 ? t.errForm : error.message))
    },
    onSettled: () => {
      busy.current = false
    },
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (busy.current) return

    const next: Partial<Record<Field, string>> = {}
    if (name.trim().length < 2) next.name = t.errName
    if (!isPhone(phone)) next.phone = t.errPhone
    if (!city) next.city_id = t.errCity
    if (address.trim().length < 5) next.address = t.errAddress
    if (!city || Object.keys(next).length > 0) {
      return showErrors(next, t.errForm)
    }

    showErrors({}, '')
    busy.current = true
    order.mutate({
      name: name.trim(),
      phone: phone.trim(),
      city_id: city.id,
      address: address.trim(),
      items: lines.map(({ kind, id: itemId, quantity }) =>
        kind === 'pack'
          ? { pack_id: itemId, quantity }
          : { product_id: itemId, quantity },
      ),
      ...(website && { company_website: website }),
    })
  }

  const field = (key: Field) => ({
    id: `${id}-${key}`,
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': `${id}-${key}-hint`,
    'aria-required': true,
    className: 'field',
    ref: (element: HTMLElement | null) => {
      inputs.current[key] = element
    },
  })
  const label = (key: Field, text: string) => (
    <label htmlFor={`${id}-${key}`} className="mb-1.5 block font-medium text-navy">
      {text}
    </label>
  )
  const hint = (key: Field, text?: string) => (
    <p
      id={`${id}-${key}-hint`}
      className={`mt-1 text-sm ${errors[key] ? 'font-medium text-danger' : ''}`}
    >
      {errors[key] ?? text}
    </p>
  )

  return (
    <form
      noValidate
      onSubmit={submit}
      onFocus={() => setStarted(true)}
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          {label('name', t.name)}
          <input
            {...field('name')}
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              edit('name')
            }}
          />
          {hint('name')}
        </div>
        <div>
          {label('phone', t.phone)}
          <input
            {...field('phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            maxLength={25}
            className="field rtl:text-right"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              edit('phone')
            }}
          />
          {hint('phone', t.phoneHint)}
        </div>
      </div>
      <CityField
        value={city}
        onChange={(next) => {
          setCity(next)
          edit('city_id')
        }}
        error={errors.city_id}
        inputRef={(element) => {
          inputs.current.city_id = element
        }}
      />
      <div>
        {label('address', t.address)}
        <textarea
          {...field('address')}
          autoComplete="street-address"
          rows={2}
          maxLength={500}
          value={address}
          onChange={(event) => {
            setAddress(event.target.value)
            edit('address')
          }}
        />
        {hint('address', t.addressHint)}
      </div>
      {/* For bots only: people never see or reach this field. */}
      <div aria-hidden="true" className="sr-only">
        <label>
          {t.honeypot}
          <input
            tabIndex={-1}
            autoComplete="off"
            name="company_website"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>
      {onQuantity && (
        <Quantity value={lines[0].quantity} onChange={onQuantity} />
      )}
      <dl
        aria-live="polite"
        className="grid grid-cols-[1fr_auto] gap-y-2 rounded-control bg-mint-soft p-4"
      >
        <dt>{t.subtotal}</dt>
        <dd className="text-end text-navy">{price({ cents: subtotal })}</dd>
        <dt>{t.deliveryFee}</dt>
        <dd className="text-end text-navy">
          {city ? price(city.delivery_fee) : t.deliveryPick}
        </dd>
        <dt className="text-lg font-bold text-navy">{t.total}</dt>
        <dd className="text-end text-lg font-bold text-navy">
          {price({ cents: total })}
          {!city && <span className="text-sm font-normal"> {t.plusDelivery}</span>}
        </dd>
      </dl>
      <div role="alert">
        {formError && (
          <p className="rounded-control border border-danger p-3 font-medium text-danger">
            {formError}
          </p>
        )}
      </div>
      <button
        type="submit"
        aria-disabled={order.isPending}
        className="btn btn-primary min-h-14 w-full px-2 sm:text-lg"
      >
        {order.isPending ? (
          <>
            <Equalizer />
            {t.sending}
          </>
        ) : (
          <>
            <span>{t.confirmOrder}</span>
            <span aria-hidden="true">·</span>
            <span>
              {price({ cents: total })}
              {!city && ` ${t.plusDelivery}`}
            </span>
          </>
        )}
      </button>
      <p className="text-center font-medium text-navy">{t.payNothingNow}</p>
      <p className="-mt-2 text-center text-sm">{t.privacyNote}</p>
    </form>
  )
}

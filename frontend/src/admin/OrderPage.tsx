import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { cents, useLocale, type Locale } from '../i18n'
import { useOne, useSend, type AdminCity, type AdminOrder, type OrderStatus } from './api'
import { ContactButtons } from './contact'
import { localPhone, text, whatsappUrl } from './helpers'
import { RecordReviewForm } from './RecordReview'
import { fill, useAdmin } from './text'
import { Area, Dialog, Errors, Field, Form, Loaded, Page, RemoveButton, Select, StatusBadge } from './ui'

export function OrderPage() {
  const { a } = useAdmin()
  const { id } = useParams()
  const order = useOne<AdminOrder>(`/admin/orders/${id}`)
  return (
    <Page title={a.order} back="/admin/orders">
      <Loaded query={order}>{(data) => <Order order={data} />}</Loaded>
    </Page>
  )
}

function Order({ order }: { order: AdminOrder }) {
  const { a, name, money, dateTime } = useAdmin()
  const { price } = useLocale()
  const navigate = useNavigate()
  const [next, setNext] = useState<OrderStatus>()
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const path = `/admin/orders/${order.id}` as const
  const status = useSend(() => setNext(undefined))
  const edit = useSend(() => setEditing(false))
  const notes = useSend(() => setSaved(true))
  const cities = useOne<AdminCity[]>('/admin/cities', editing)
  const box = 'card p-4 sm:p-5'
  const backToStock = (next === 'refused' || next === 'returned') && !order.stock_restored

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p dir="ltr" className="text-lg font-semibold text-navy">
            {order.number}
          </p>
          <StatusBadge status={order.status} />
        </div>
        <p className="mb-4 text-sm">{dateTime(order.created_at)}</p>
        <ContactButtons order={order} />
        <h2 className="mt-5 mb-2 text-lg">{a.changeStatus}</h2>
        {order.next_statuses.length === 0 && <p>{a.finalStatus}</p>}
        <div className="grid grid-cols-2 gap-2">
          {order.next_statuses.map((value) => (
            <button
              key={value}
              type="button"
              className={`btn px-3 ${value === 'refused' || value === 'returned' ? 'border-2 border-danger text-danger hover:bg-red-50' : 'btn-secondary'}`}
              onClick={() => {
                status.reset()
                setNext(value)
              }}
            >
              {a.statuses[value]}
            </button>
          ))}
        </div>
      </section>

      <section className={box}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg">{a.customer}</h2>
          <button
            type="button"
            className="link min-h-11"
            onClick={() => {
              edit.reset()
              setEditing(true)
            }}
          >
            {a.edit}
          </button>
        </div>
        <p className="font-medium text-navy">{order.customer_name}</p>
        <p>
          <bdi>{localPhone(order.phone)}</bdi>
        </p>
        <p>{name(order.city)}</p>
        <p className="break-words whitespace-pre-line">{order.address}</p>
      </section>

      <section className={box}>
        <h2 className="mb-2 text-lg">{a.items}</h2>
        <ul className="flex flex-col gap-2 border-b border-line pb-3">
          {order.items.map((item, index) => (
            <li key={index} className="flex justify-between gap-3">
              <span>
                {item.name} <bdi dir="ltr">×{item.quantity}</bdi>
              </span>
              <span className="shrink-0 text-navy">{price({ cents: cents(item.unit_price) * item.quantity })}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1">
          <dt>{a.subtotal}</dt>
          <dd className="text-end">{money(order.subtotal)}</dd>
          <dt>{a.deliveryFee}</dt>
          <dd className="text-end">{money(order.delivery_fee)}</dd>
          <dt className="text-lg font-semibold text-navy">{a.total}</dt>
          <dd className="text-end text-lg font-semibold text-navy">{money(order.total)}</dd>
          <dt className="text-sm">{a.deliveryCost}</dt>
          <dd className="text-end text-sm">{money(order.delivery_cost)}</dd>
        </dl>
      </section>

      <section className={box}>
        <Form
          state={notes}
          submit={a.save}
          onSubmit={(data) => {
            setSaved(false)
            notes.mutate({ method: 'PATCH', path, body: { notes: text(data, 'notes') } })
          }}
        >
          <Area label={a.notes} name="notes" maxLength={2000} defaultValue={order.notes ?? ''} onChange={() => setSaved(false)} />
        </Form>
        <p role="status" className="mt-2">
          {saved && a.saved}
        </p>
      </section>

      <section className={box}>
        <h2 className="mb-3 text-lg">{a.history}</h2>
        <ol className="flex flex-col gap-3 border-s-2 border-mint ps-4">
          {order.status_history.map((entry, index) => (
            <li key={index}>
              <p className="font-medium text-navy">{a.statuses[entry.status]}</p>
              <p className="text-sm">
                {dateTime(entry.created_at)} · {entry.user ?? a.byStore}
              </p>
              {entry.note && <p className="break-words whitespace-pre-line">{entry.note}</p>}
            </li>
          ))}
        </ol>
      </section>

      {order.status === 'delivered' && <ReviewLink order={order} />}
      {order.status === 'delivered' && (
        <section className={box}>
          <h2 className="mb-2 text-lg">{a.recordReview}</h2>
          <p className="mb-4">{a.recordText}</p>
          {/* The key empties the form once a review is saved. */}
          <RecordReviewForm key={order.reviewable_products.length} order={order} onDone={() => {}} />
        </section>
      )}

      <div className="lg:col-span-2">
        <RemoveButton
          path={path}
          name={order.number}
          label={a.deleteOrder}
          text={order.city_editable && !order.stock_restored ? a.deleteOrderStock : a.deleteOrderText}
          onDone={() => void navigate('/admin/orders', { replace: true })}
        />
      </div>

      {next && (
        <Dialog title={fill(a.statusConfirm, { status: a.statuses[next] })} onClose={() => setNext(undefined)}>
          <p className="mb-4">{backToStock ? a.stockReturns : a.noUndo}</p>
          <Form
            state={status}
            submit={a.confirm}
            onSubmit={(data) =>
              status.mutate({
                method: 'POST',
                path: `${path}/status`,
                body: { status: next, note: text(data, 'note') },
              })
            }
          >
            <Area label={a.statusNote} name="note" maxLength={1000} rows={2} />
          </Form>
        </Dialog>
      )}

      {editing && (
        <Dialog title={a.customer} onClose={() => setEditing(false)}>
          <Loaded query={cities}>
            {(list) => (
              <Form
                state={edit}
                submit={a.save}
                onSubmit={(data) => edit.mutate({ method: 'PATCH', path, body: Object.fromEntries(data) })}
              >
                <Field label={a.customerName} name="customer_name" required maxLength={100} defaultValue={order.customer_name} />
                <Field label={a.phone} name="phone" type="tel" dir="ltr" required defaultValue={localPhone(order.phone)} />
                <Select
                  label={a.city}
                  name="city_id"
                  hint={order.city_editable ? a.cityFee : a.cityLocked}
                  defaultValue={order.city.id}
                  disabled={!order.city_editable}
                >
                  {list
                    .filter((city) => city.active || city.id === order.city.id)
                    .map((city) => (
                      <option key={city.id} value={city.id}>
                        {`${name(city)} (${money(city.delivery_fee)})`}
                      </option>
                    ))}
                </Select>
                <Area label={a.address} name="address" required maxLength={500} defaultValue={order.address} />
              </Form>
            )}
          </Loaded>
        </Dialog>
      )}
    </div>
  )
}

function ReviewLink({ order }: { order: AdminOrder }) {
  const { a } = useAdmin()
  const [link, setLink] = useState<{ url: string; locale: Locale }>()
  const [copied, setCopied] = useState(false)
  const create = useSend<{ url: string }>()
  const make = (locale: Locale) => {
    setCopied(false)
    create.mutate(
      { method: 'POST', path: `/admin/orders/${order.id}/review-link`, body: { locale } },
      { onSuccess: ({ url }) => setLink({ url, locale }) },
    )
  }
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="mb-2 text-lg">{a.reviewLink}</h2>
      <p className="mb-3">{a.reviewLinkText}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <button type="button" className="btn btn-secondary px-3" disabled={create.isPending} onClick={() => make('ar')}>
          {a.linkArabic}
        </button>
        <button type="button" className="btn btn-secondary px-3" disabled={create.isPending} onClick={() => make('fr')}>
          {a.linkFrench}
        </button>
        <button type="button" className="btn btn-secondary px-3" disabled={create.isPending} onClick={() => make('en')}>
          {a.linkEnglish}
        </button>
      </div>
      <Errors error={create.error} />
      {link && (
        <div className="mt-3 flex flex-col gap-2">
          <input readOnly dir="ltr" aria-label={a.reviewLink} value={link.url} className="field" onFocus={(event) => event.target.select()} />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void navigator.clipboard.writeText(link.url).then(() => setCopied(true), () => {})}
          >
            {copied ? a.copied : a.copy}
          </button>
          <a
            className="btn border-2 border-navy bg-mint text-navy"
            target="_blank"
            rel="noopener noreferrer"
            href={whatsappUrl(order.phone, fill({ ar: a.reviewMessageAr, fr: a.reviewMessageFr, en: a.reviewMessageEn }[link.locale], { url: link.url }))}
          >
            {a.sendWhatsapp}
          </a>
        </div>
      )}
    </section>
  )
}

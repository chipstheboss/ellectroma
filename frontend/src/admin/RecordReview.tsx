import { useState } from 'react'
import { useOne, usePage, useSend, type AdminOrder } from './api'
import { localPhone, text } from './helpers'
import { fill, useAdmin } from './text'
import { Area, Dialog, Empty, Field, Form, Loaded, Select } from './ui'

/** Types in what a customer said by phone or message. Always about a product of their delivered order. */
export function RecordReviewForm({ order, onDone }: { order: AdminOrder; onDone: () => void }) {
  const { a, name } = useAdmin()
  const record = useSend(onDone)
  if (order.reviewable_products.length === 0) return <p>{a.recordNone}</p>
  return (
    <Form
      state={record}
      submit={a.recordSave}
      onSubmit={(data) =>
        record.mutate({
          method: 'POST',
          path: `/admin/orders/${order.id}/reviews`,
          body: {
            product_id: Number(data.get('product_id')),
            customer_name: text(data, 'customer_name'),
            rating: Number(data.get('rating')) || null,
            comment: text(data, 'comment'),
          },
        })
      }
    >
      <Select label={a.recordProduct} name="product_id">
        {order.reviewable_products.map((product) => (
          <option key={product.id} value={product.id}>
            {name(product)}
          </option>
        ))}
      </Select>
      <fieldset>
        <legend className="mb-1.5 font-medium text-navy">{a.recordRating}</legend>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="flex h-12 grow cursor-pointer items-center justify-center gap-1 rounded-control border border-field text-navy has-checked:border-navy has-checked:bg-navy has-checked:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy"
            >
              <input type="radio" name="rating" value={n} required className="sr-only" />
              {n}
              <span aria-hidden="true">★</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={a.recordName} name="customer_name" required minLength={2} maxLength={60} hint={a.recordNameHint} defaultValue={order.customer_name.split(' ')[0]} />
      <Area label={a.recordComment} name="comment" maxLength={1000} hint={a.recordCommentHint} />
    </Form>
  )
}

/** From the reviews page: first find the delivered order, then fill in the review. */
export function RecordReviewDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { a } = useAdmin()
  const [id, setId] = useState<number>()
  return (
    <Dialog title={a.recordReview} onClose={onClose}>
      <p className="mb-4">{a.recordText}</p>
      {id === undefined ? <OrderPicker onPick={setId} /> : <PickedOrder id={id} onDone={onDone} />}
    </Dialog>
  )
}

function OrderPicker({ onPick }: { onPick: (id: number) => void }) {
  const { a, name } = useAdmin()
  const [term, setTerm] = useState('')
  const orders = usePage<AdminOrder>('/admin/orders', { status: 'delivered', q: term.trim(), per_page: 8 })
  return (
    <>
      <label className="font-medium text-navy">
        {a.recordFind}
        <input type="search" className="field mt-1.5 font-normal" maxLength={100} placeholder={a.searchOrders} value={term} onChange={(event) => setTerm(event.target.value)} />
      </label>
      <div className="mt-3">
        <Loaded query={orders}>
          {({ data }) =>
            data.length === 0 ? (
              <Empty />
            ) : (
              <ul className="flex flex-col gap-2">
                {data.map((order) => (
                  <li key={order.id}>
                    <button type="button" className="card w-full px-4 py-3 text-start hover:bg-mint-soft" onClick={() => onPick(order.id)}>
                      <span className="block font-semibold text-navy">{order.customer_name}</span>
                      <span className="text-sm">
                        <bdi>{order.number}</bdi> · {name(order.city)} · <bdi>{localPhone(order.phone)}</bdi>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          }
        </Loaded>
      </div>
    </>
  )
}

function PickedOrder({ id, onDone }: { id: number; onDone: () => void }) {
  const order = useOne<AdminOrder>(`/admin/orders/${id}`)
  const { a } = useAdmin()
  return (
    <Loaded query={order}>
      {(data) => (
        <>
          <p className="mb-4 text-sm">{fill(a.recordOrder, { number: data.number })}</p>
          <RecordReviewForm order={data} onDone={onDone} />
        </>
      )}
    </Loaded>
  )
}

import { useState } from 'react'
import { Link } from 'react-router'
import { download, queryString, useOne, usePage, type AdminCity, type AdminOrder, type OrderStatus } from './api'
import { ContactButtons } from './contact'
import { localPhone, useFilters } from './helpers'
import { fill, today, useAdmin } from './text'
import { Empty, Errors, Loaded, Page, Pager, SearchBox, StatusBadge, Tabs } from './ui'

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function OrdersPage() {
  const { a, name, money, dateTime } = useAdmin()
  const { get, set, clear } = useFilters()
  const cities = useOne<AdminCity[]>('/admin/cities')
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<unknown>()

  // Ignore anything in the address that the API would refuse.
  const date = (field: string) => (DATE.test(get(field)) ? get(field) : '')
  const status = get('status') in a.statuses ? (get('status') as OrderStatus) : undefined
  const filters = {
    q: get('q').slice(0, 100),
    status,
    city_id: /^\d+$/.test(get('city_id')) ? get('city_id') : '',
    from: date('from'),
    to: date('to'),
  }
  const more = [filters.city_id, filters.from, filters.to].filter(Boolean).length
  // New orders appear without reloading the page.
  const orders = usePage<AdminOrder>('/admin/orders', { ...filters, page: get('page') }, 60_000)

  const exportCsv = async () => {
    setExporting(true)
    setError(undefined)
    try {
      await download(`/admin/orders/export${queryString(filters)}`, `orders-${today()}.csv`)
    } catch (failure) {
      setError(failure)
    }
    setExporting(false)
  }

  return (
    <Page
      title={a.orders}
      action={
        <button type="button" className="btn btn-secondary px-4" disabled={exporting} onClick={() => void exportCsv()}>
          {exporting ? a.exporting : a.exportCsv}
        </button>
      }
    >
      <Errors error={error} />
      <SearchBox label={a.searchOrders} />
      <div className="mt-3">
        <Tabs
          label={a.status}
          value={status ?? 'all'}
          options={[['all', a.all], ...(Object.entries(a.statuses) as [OrderStatus, string][])]}
          onChange={(value) => set({ status: value === 'all' ? '' : value })}
        />
      </div>
      <details className="card my-3 px-4 py-2" open={more > 0}>
        <summary className="flex min-h-11 items-center font-medium text-navy">
          {a.filters}
          {more > 0 && <span className="ms-2 rounded-full bg-mint px-2 text-sm">{more}</span>}
        </summary>
        <div className="grid gap-3 pb-3 sm:grid-cols-3">
          <label className="text-sm font-medium text-navy">
            {a.city}
            <select className="field mt-1" value={filters.city_id} onChange={(event) => set({ city_id: event.target.value })}>
              <option value="">{a.all}</option>
              {cities.data?.map((city) => (
                <option key={city.id} value={city.id}>
                  {name(city)}
                </option>
              ))}
            </select>
          </label>
          {(['from', 'to'] as const).map((field) => (
            <label key={field} className="text-sm font-medium text-navy">
              {a[field]}
              <input
                type="date"
                className="field mt-1"
                value={filters[field]}
                min={field === 'to' ? filters.from : undefined}
                max={field === 'from' ? filters.to : undefined}
                onChange={(event) => set({ [field]: event.target.value })}
              />
            </label>
          ))}
        </div>
        {more > 0 && (
          <button type="button" className="link min-h-11" onClick={clear}>
            {a.clear}
          </button>
        )}
      </details>

      <Loaded query={orders}>
        {({ data, meta }) => (
          <>
            <p role="status" className="mb-3 text-sm">
              {fill(a.count, { n: meta.total })}
            </p>
            {data.length === 0 && <Empty />}
            <ul className="grid gap-3 md:grid-cols-2">
              {data.map((order) => (
                <li key={order.id} className="card relative p-4">
                  <div className="flex items-start justify-between gap-2">
                    {/* The whole card opens the order. */}
                    <Link to={`/admin/orders/${order.id}`} className="text-lg font-semibold text-navy after:absolute after:inset-0 after:rounded-3xl">
                      {order.customer_name}
                    </Link>
                    <StatusBadge status={order.status} />
                  </div>
                  <p>
                    {name(order.city)} · <bdi>{localPhone(order.phone)}</bdi>
                  </p>
                  <p className="mt-1 flex justify-between gap-2">
                    <span className="text-sm">
                      <bdi>{order.number}</bdi>
                      <br />
                      {dateTime(order.created_at)}
                    </span>
                    <span className="text-lg font-semibold text-navy">{money(order.total)}</span>
                  </p>
                  <div className="relative z-10 mt-3">
                    <ContactButtons order={order} />
                  </div>
                </li>
              ))}
            </ul>
            <Pager meta={meta} />
          </>
        )}
      </Loaded>
    </Page>
  )
}

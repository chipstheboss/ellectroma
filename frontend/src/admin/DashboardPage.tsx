import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { queryString, useStatistics, type OrderStatus } from './api'
import { useFilters } from './helpers'
import { addDays, fill, today, useAdmin } from './text'
import { Loaded, Page, Tabs, Tip } from './ui'

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function DashboardPage() {
  const { a, name, money, day } = useAdmin()
  const { get, set } = useFilters()
  const now = today()
  const presets = {
    today: now,
    days7: addDays(now, -6),
    days30: addDays(now, -29),
    thisMonth: `${now.slice(0, 8)}01`,
  }
  const from = DATE.test(get('from')) ? get('from') : presets.days30
  const to = DATE.test(get('to')) && get('to') >= from ? get('to') : now < from ? from : now
  const preset = to === now ? (Object.keys(presets) as (keyof typeof presets)[]).find((key) => presets[key] === from) : undefined
  const statistics = useStatistics(from, to)
  const percent = (value: number | null) => (value === null ? '–' : `${String(value).replace('.', ',')}\u00a0%`)

  return (
    <Page title={a.dashboard}>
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

      <Loaded query={statistics}>
        {(data) => (
          <div className={`flex flex-col gap-4 ${statistics.isPlaceholderData ? 'opacity-60' : ''}`} aria-busy={statistics.isPlaceholderData}>
            <Tile name={a.profit} tip={a.fProfit} className="border-mint bg-mint">
              <p className={`text-4xl font-semibold ${data.profit.startsWith('-') ? 'text-danger' : 'text-navy'}`}>{money(data.profit)}</p>
            </Tile>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <Tile name={a.orders} tip={a.fOrders} value={String(data.orders_total)} />
              <Tile name={a.confirmationRate} tip={a.fConfirmation} value={percent(data.confirmation_rate)} />
              <Tile name={a.deliveryRate} tip={a.fDelivery} value={percent(data.delivery_rate)} />
              <Tile name={a.revenue} tip={a.fRevenue} value={money(data.revenue)} />
              <Tile name={a.productCost} tip={a.fProductCost} value={money(data.product_cost)} />
              <Tile name={a.deliveryCost} tip={a.fDeliveryCost} value={money(data.delivery_cost)} />
              <Tile name={a.adSpend} tip={a.fAdSpend} value={money(data.ad_spend)} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Ranking
                name={a.bestProducts}
                tip={a.fBestProducts}
                rows={data.best_products.map((product) => ({
                  id: product.id,
                  label: name(product),
                  size: product.units,
                  value: fill(a.unitsShort, { n: product.units }),
                }))}
              />
              <Ranking
                name={a.bestCities}
                tip={a.fBestCities}
                rows={data.best_cities.map((city) => ({
                  id: city.id,
                  label: name(city),
                  size: Number(city.revenue),
                  value: money(city.revenue),
                  detail: fill(a.ordersShort, { n: city.orders }),
                }))}
              />
            </div>
            <section className="card p-4">
              <h2 className="mb-2 text-lg">{a.byStatus}</h2>
              <ul>
                {(Object.keys(a.statuses) as OrderStatus[]).map((status) => (
                  <li key={status} className="border-b border-line last:border-0">
                    <Link className="flex min-h-11 items-center justify-between gap-3 hover:text-navy" to={`/admin/orders${queryString({ status, from, to })}`}>
                      <span className="link">{a.statuses[status]}</span>
                      <span className="font-semibold text-navy">{data.orders_by_status[status]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </Loaded>
    </Page>
  )
}

function Tile({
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
function Ranking({
  name,
  tip,
  rows,
}: {
  name: string
  tip: string
  rows: { id: number; label: string; size: number; value: string; detail?: string }[]
}) {
  const { a } = useAdmin()
  const largest = Math.max(...rows.map((row) => row.size), 1)
  return (
    <section className="card relative p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h2 className="text-lg">{name}</h2>
        <Tip name={name} text={tip} />
      </div>
      {rows.length === 0 && <p>{a.nothingDelivered}</p>}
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

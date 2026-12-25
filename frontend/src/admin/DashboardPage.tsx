import { Link } from 'react-router'
import { queryString, useStatistics, type OrderStatus } from './api'
import { usePeriod } from './helpers'
import { fill, useAdmin } from './text'
import { Loaded, Page, PeriodFilter, Ranking, Tile } from './ui'

export function DashboardPage() {
  const { a, name, money, percent } = useAdmin()
  const { from, to } = usePeriod()
  const statistics = useStatistics(from, to)

  return (
    <Page
      title={a.dashboard}
      action={
        <Link to={`/admin/reports${queryString({ from, to })}`} className="btn btn-secondary px-4">
          {a.reports}
        </Link>
      }
    >
      <PeriodFilter />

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

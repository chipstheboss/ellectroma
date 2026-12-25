import { useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { download, queryString, useReport, type Report } from './api'
import { Columns } from './Columns'
import { usePeriod } from './helpers'
import { fill, useAdmin } from './text'
import { Errors, Loaded, Page, PeriodFilter, Ranking, Tabs, Tile, Tip } from './ui'

type Table = 'timeline' | 'items' | 'cities'

export function ReportsPage() {
  const { a } = useAdmin()
  const { from, to } = usePeriod()
  const report = useReport(from, to)
  // Trying again would not help, the dates have to change.
  const refused = report.error instanceof ApiError && report.error.status === 422

  return (
    <Page title={a.reports}>
      <PeriodFilter />
      {refused ? (
        <Errors error={report.error} />
      ) : (
        <Loaded query={report}>
          {(data) => (
            <div className={`flex flex-col gap-4 ${report.isPlaceholderData ? 'opacity-60' : ''}`} aria-busy={report.isPlaceholderData}>
              <Summary data={data} />
              <Trend data={data} />
              <div className="grid gap-4 md:grid-cols-2">
                <Steps data={data} />
                <Weekdays data={data} />
              </div>
              <Items data={data} />
              <Categories data={data} />
              <Cities data={data} />
            </div>
          )}
        </Loaded>
      )}
    </Page>
  )
}

function Summary({ data }: { data: Report }) {
  const { a, money, percent, number, day } = useAdmin()
  const { summary } = data
  const amount = (value: string | null) => (value === null ? '–' : money(value))
  const tiles = [
    { name: a.revenue, tip: a.fRevenue, figure: summary.revenue, show: amount },
    { name: a.profit, tip: a.fProfit, figure: summary.profit, show: amount },
    { name: a.orders, tip: a.fOrders, figure: summary.orders, show: number },
    { name: a.delivered, tip: a.fDelivered, figure: summary.delivered, show: number },
    { name: a.averageOrder, tip: a.fAverageOrder, figure: summary.average_order, show: amount },
    { name: a.profitMargin, tip: a.fProfitMargin, figure: summary.profit_margin, show: percent, points: true },
    { name: a.confirmationRate, tip: a.fConfirmation, figure: summary.confirmation_rate, show: percent, points: true },
    { name: a.deliveryRate, tip: a.fDelivery, figure: summary.delivery_rate, show: percent, points: true },
    { name: a.adSpend, tip: a.fAdSpend, figure: summary.ad_spend, show: amount },
    { name: a.adCost, tip: a.fAdCost, figure: summary.ad_cost_per_delivery, show: amount },
  ]
  return (
    <>
      <div className="text-sm">
        <p>{fill(a.compared, { from: day(data.previous_from), to: day(data.previous_to) })}</p>
        {data.orders_open > 0 && <p className="mt-1 font-medium text-navy">{fill(a.ordersOpen, { n: data.orders_open })}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map(({ name, tip, figure, show, points }) => {
          // Each figure comes with the function that writes its own type.
          const write = show as (value: string | number | null) => string
          return (
            <Tile key={name} name={name} tip={tip}>
              <p className="mt-1 text-xl font-semibold text-navy sm:text-2xl">{write(figure.value)}</p>
              <p className="mt-1 text-sm">
                {figure.change !== null && <Change value={figure.change} points={points} />}
                <span className="block">{fill(a.before, { value: write(figure.previous) })}</span>
              </p>
            </Tile>
          )
        })}
      </div>
    </>
  )
}

/** An arrow and a number. No green or red: spending more on ads is neither good nor bad. */
function Change({ value, points = false }: { value: number; points?: boolean }) {
  const { a, number, percent } = useAdmin()
  const size = Math.abs(value)
  return (
    <span className="block font-medium text-navy">
      <span aria-hidden="true">{value > 0 ? '▲' : value < 0 ? '▼' : '='} </span>
      <span className="sr-only">{value > 0 ? a.up : value < 0 ? a.down : a.same} </span>
      {points ? fill(a.points, { n: number(size) }) : percent(size)}
    </span>
  )
}

function Trend({ data }: { data: Report }) {
  const { a, money, number, day, shortDay, month } = useAdmin()
  const [measure, setMeasure] = useState<'revenue' | 'profit' | 'orders' | 'delivered'>('revenue')
  const names = { revenue: a.revenue, profit: a.profit, orders: a.orders, delivered: a.delivered }
  const dates = (row: { from: string; to: string }) =>
    row.from === row.to ? day(row.from) : `${day(row.from)} – ${day(row.to)}`

  return (
    <Section name={a.trend} tip={a.fTrend} table="timeline" data={data}>
      <Tabs
        label={a.measure}
        value={measure}
        options={(Object.keys(names) as (keyof typeof names)[]).map((key) => [key, names[key]])}
        onChange={setMeasure}
      />
      <div className="mt-3">
        <Columns
          name={fill(a.labelled, { name: a.trend, value: names[measure] })}
          whole={measure === 'orders' || measure === 'delivered'}
          columns={data.timeline.map((row) => ({
            key: row.from,
            label: data.unit === 'month' ? month(row.from) : shortDay(row.from),
            value: Number(row[measure]),
            title: fill(a.labelled, {
              name: names[measure],
              value: measure === 'revenue' || measure === 'profit' ? money(row[measure]) : number(row[measure]),
            }),
            details: dates(row),
          }))}
        />
      </div>
      <details className="mt-2">
        <summary className="link flex min-h-11 cursor-pointer items-center">{a.showTable}</summary>
        <DataTable
          head={[a.dates, a.orders, a.delivered, a.revenue, a.profit]}
          rows={data.timeline.map((row) => ({
            key: row.from,
            cells: [dates(row), number(row.orders), number(row.delivered), money(row.revenue), money(row.profit)],
          }))}
        />
      </details>
    </Section>
  )
}

function Steps({ data }: { data: Report }) {
  const { a, percent } = useAdmin()
  return (
    <Ranking
      name={a.steps}
      tip={a.fSteps}
      empty={a.noOrders}
      rows={
        data.summary.orders.value === 0
          ? []
          : data.steps.map(({ step, orders, rate }) => ({
              id: step,
              label: a.stepNames[step],
              size: orders,
              value: String(orders),
              detail: percent(rate),
            }))
      }
    />
  )
}

function Weekdays({ data }: { data: Report }) {
  const { a, weekday } = useAdmin()
  return (
    <Ranking
      name={a.weekdays}
      tip={a.fWeekdays}
      empty={a.noOrders}
      rows={
        data.summary.orders.value === 0
          ? []
          : data.weekdays.map(({ day, orders }) => ({ id: day, label: weekday(day), size: orders, value: String(orders) }))
      }
    />
  )
}

function Items({ data }: { data: Report }) {
  const { a, name, money, percent, number } = useAdmin()
  return (
    <Section name={a.byItem} tip={a.fByItem} table="items" data={data}>
      <DataTable
        empty={a.nothingDelivered}
        head={[a.recordProduct, a.unitsSold, a.sales, a.productCost, a.margin, a.marginRate]}
        rows={data.items.map((item) => ({
          key: `${item.type}-${item.id}`,
          cells: [
            item.type === 'pack' ? `${name(item)} (${a.pack})` : name(item),
            number(item.units),
            money(item.sales),
            money(item.cost),
            money(item.margin),
            percent(item.margin_rate),
          ],
        }))}
      />
    </Section>
  )
}

function Categories({ data }: { data: Report }) {
  const { a, money, percent, number } = useAdmin()
  return (
    <Section name={a.byCategory} tip={a.fByCategory} data={data}>
      <DataTable
        empty={a.nothingDelivered}
        head={[a.category, a.unitsSold, a.sales, a.productCost, a.margin, a.marginRate]}
        rows={data.categories.map((row) => ({
          key: String(row.id),
          cells: [
            row.name_fr ?? a.packs,
            number(row.units),
            money(row.sales),
            money(row.cost),
            money(row.margin),
            percent(row.margin_rate),
          ],
        }))}
      />
    </Section>
  )
}

function Cities({ data }: { data: Report }) {
  const { a, name, money, percent, number } = useAdmin()
  return (
    <Section name={a.byCity} tip={a.fByCity} table="cities" data={data}>
      <DataTable
        empty={a.noOrders}
        head={[a.city, a.orders, a.delivered, a.deliveryRate, a.revenue]}
        rows={data.cities.map((city) => ({
          key: String(city.id),
          cells: [name(city), number(city.orders), number(city.delivered), percent(city.delivery_rate), money(city.revenue)],
        }))}
      />
    </Section>
  )
}

function Section({
  name,
  tip,
  table,
  data,
  children,
}: {
  name: string
  tip: string
  /** Offers this table as a file. */
  table?: Table
  data: Report
  children: ReactNode
}) {
  return (
    <section className="card relative min-w-0 p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h2 className="text-lg">{name}</h2>
        <Tip name={name} text={tip} />
      </div>
      {children}
      {table && data[table].length > 0 && <ExportButton table={table} from={data.from} to={data.to} name={name} />}
    </section>
  )
}

function ExportButton({ table, from, to, name }: { table: Table; from: string; to: string; name: string }) {
  const { a } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>()
  const save = async () => {
    setBusy(true)
    setError(undefined)
    try {
      await download(`/admin/reports/export${queryString({ from, to, table })}`, `${table}-${from}-${to}.csv`)
    } catch (failure) {
      setError(failure)
    }
    setBusy(false)
  }
  return (
    <div className="mt-3">
      <button type="button" className="btn btn-secondary px-4" aria-label={fill(a.labelled, { name: a.exportCsv, value: name })} disabled={busy} onClick={() => void save()}>
        {busy ? a.exporting : a.exportCsv}
      </button>
      <Errors error={error} />
    </div>
  )
}

const SHORT = 10

/** Scrolls sideways inside its card on phones. The first column names the row. */
function DataTable({
  head,
  rows,
  empty,
}: {
  head: string[]
  rows: { key: string; cells: string[] }[]
  empty?: string
}) {
  const { a } = useAdmin()
  const [all, setAll] = useState(false)
  if (rows.length === 0) return <p>{empty}</p>
  return (
    <>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={head[0]}>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-field">
              {head.map((title, index) => (
                <th key={title} scope="col" className={`px-2 py-2 font-medium first:ps-0 last:pe-0 ${index === 0 ? 'text-start' : 'text-end'}`}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(all ? rows : rows.slice(0, SHORT)).map((row) => (
              <tr key={row.key} className="border-b border-line last:border-0">
                {row.cells.map((cell, index) =>
                  index === 0 ? (
                    <th key={head[index]} scope="row" className="min-w-36 py-3 pe-2 text-start font-medium text-navy">
                      {cell}
                    </th>
                  ) : (
                    <td key={head[index]} className="px-2 py-3 text-end whitespace-nowrap last:pe-0">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && rows.length > SHORT && (
        <button type="button" className="link min-h-11" onClick={() => setAll(true)}>
          {fill(a.showAll, { n: rows.length })}
        </button>
      )}
    </>
  )
}

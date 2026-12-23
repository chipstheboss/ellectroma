import { useQuery } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { categoriesQuery, productsQuery } from '../api/queries'
import { GridSkeleton, ProductGrid } from '../components/Cards'
import { LoadError, NotFound, Notice, PageMeta } from '../components/ui'
import { fill, useLocale } from '../i18n'

const filterNames = ['q', 'min_price', 'max_price', 'in_stock'] as const
const sorts = ['newest', 'price_asc', 'price_desc', 'name'] as const

/** One category, or every product at /products. Filters live in the address. */
export function CategoryPage() {
  const { slug } = useParams()
  const { t, locale } = useLocale()
  const [search, setSearch] = useSearchParams()
  const categories = useQuery(categoriesQuery(locale))
  const category = categories.data?.find((item) => item.slug === slug)

  // Ignore anything in the address that the API would refuse.
  const number = (name: string) => {
    const value = search.get(name)
    return value && /^\d{1,6}$/.test(value) ? value : undefined
  }
  const sort = sorts.find((name) => name === search.get('sort')) ?? 'newest'
  const filters = {
    q: search.get('q')?.slice(0, 100) || undefined,
    min_price: number('min_price'),
    max_price: number('max_price'),
    in_stock: search.get('in_stock') === '1' ? '1' : undefined,
  }
  const active = filterNames.filter((name) => filters[name]).length
  const page = Number(number('page') ?? 1) || 1
  const products = useQuery(
    productsQuery({ category: slug, ...filters, sort, page, per_page: 12 }, locale),
  )

  if (slug && categories.data && !category) return <NotFound />

  const update = (values: Record<string, string | undefined>) => {
    const next = new URLSearchParams(search)
    next.delete('page')
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setSearch(next, { preventScrollReset: !('page' in values) })
  }

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    update(
      Object.fromEntries(
        filterNames.map((name) => [name, String(form.get(name) ?? '').trim()]),
      ),
    )
  }
  const clear = () =>
    update(Object.fromEntries(filterNames.map((name) => [name, undefined])))

  const title = slug ? category?.name : t.allProducts
  const meta = products.data?.meta
  const label = 'mb-1.5 block text-sm font-medium text-navy'

  return (
    <div className="shell pt-6 lg:pt-8">
      <PageMeta title={title} noindex={active > 0} />
      <h1 className="min-h-10 text-section sm:text-section-lg">{title}</h1>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-[16rem_1fr] lg:items-start lg:gap-6">
        <details
          className="group card px-4 lg:sticky lg:top-36"
          open={active > 0 || window.matchMedia('(min-width: 64rem)').matches}
        >
          <summary className="flex min-h-13 list-none items-center gap-2 font-medium text-navy [&::-webkit-details-marker]:hidden">
            {t.filters}
            {active > 0 && (
              <span className="rounded-full bg-mint px-2 text-sm">{active}</span>
            )}
            <Chevron className="ms-auto transition-transform group-open:rotate-180" />
          </summary>
          {/* The key resets the fields when the address changes. */}
          <form
            key={JSON.stringify(filters)}
            onSubmit={applyFilters}
            className="flex flex-col gap-4 pt-1 pb-4"
          >
            <div>
              <label className={label} htmlFor="q">
                {t.search}
              </label>
              <input
                id="q"
                name="q"
                type="search"
                maxLength={100}
                defaultValue={filters.q}
                className="field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(['min_price', 'max_price'] as const).map((name) => (
                <div key={name}>
                  <label className={label} htmlFor={name}>
                    {name === 'min_price' ? t.minPrice : t.maxPrice}
                  </label>
                  <input
                    id={name}
                    name={name}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={999999}
                    step={1}
                    defaultValue={filters[name]}
                    className="field"
                  />
                </div>
              ))}
            </div>
            <label className="flex min-h-11 items-center gap-3 text-navy">
              <input
                type="checkbox"
                name="in_stock"
                value="1"
                defaultChecked={Boolean(filters.in_stock)}
                className="size-5 accent-navy"
              />
              {t.inStockOnly}
            </label>
            <button type="submit" className="btn btn-primary">
              {t.apply}
            </button>
            {active > 0 && (
              <button type="button" className="btn btn-secondary" onClick={clear}>
                {t.clear}
              </button>
            )}
          </form>
        </details>

        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p role="status">
              {meta ? fill(t.resultsCount, { n: meta.total }) : t.loading}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="text-navy">
                {t.sort}
              </label>
              <span className="relative">
                <select
                  id="sort"
                  value={sort}
                  onChange={(event) => update({ sort: event.target.value })}
                  className="field w-auto appearance-none py-2 pe-10"
                >
                  <option value="newest">{t.sortNewest}</option>
                  <option value="price_asc">{t.sortPriceAsc}</option>
                  <option value="price_desc">{t.sortPriceDesc}</option>
                  <option value="name">{t.sortName}</option>
                </select>
                <Chevron className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2" />
              </span>
            </div>
          </div>

          {products.isPending ? (
            <GridSkeleton count={6} space="aside" />
          ) : products.isError ? (
            <LoadError onRetry={() => void products.refetch()} />
          ) : products.data.data.length === 0 ? (
            <Notice
              icon="search"
              title={active > 0 ? t.noResults : t.emptyCategory}
              text={active > 0 ? t.noResultsText : undefined}
            >
              {active > 0 && (
                <button type="button" className="btn btn-secondary" onClick={clear}>
                  {t.clear}
                </button>
              )}
            </Notice>
          ) : (
            <div
              aria-busy={products.isPlaceholderData}
              className={products.isPlaceholderData ? 'opacity-60' : undefined}
            >
              <ProductGrid space="aside" level="h2" products={products.data.data} />
            </div>
          )}

          {meta && meta.last_page > 1 && (
            <nav
              aria-label={t.pagination}
              className="mt-8 flex items-center justify-center gap-4"
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => update({ page: String(page - 1) })}
              >
                {t.previous}
              </button>
              <span>{fill(t.pageOf, { n: page, total: meta.last_page })}</span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page >= meta.last_page}
                onClick={() => update({ page: String(page + 1) })}
              >
                {t.next}
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}

function Chevron({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`size-5 shrink-0 fill-none stroke-navy ${className}`}
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="m5 8 5 5 5-5" />
    </svg>
  )
}

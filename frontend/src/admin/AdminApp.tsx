import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from '@tanstack/react-query'
import { useLayoutEffect, useMemo, useState } from 'react'
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  ScrollRestoration,
} from 'react-router'
import { ApiError } from '../api/client'
import { LoadError, Skeleton } from '../components/ui'
import { LocaleContext } from '../i18n'
import { send, useLowStockCount, useOne, useSend, type AdminUser } from './api'
import { AdSpendPage, CategoriesPage, CitiesPage } from './CrudPages'
import { DashboardPage } from './DashboardPage'
import { OrderPage } from './OrderPage'
import { OrdersPage } from './OrdersPage'
import { PackPage, PacksPage } from './PackPages'
import { ProductPage, ProductsPage } from './ProductPages'
import { ReportsPage } from './ReportsPage'
import { ReviewsPage } from './ReviewsPage'
import { AdminContext, adminLocales, fill, storeLocales, useAdmin, type AdminLocale } from './text'
import './theme.css'
import { Errors, Field, Form, Page } from './ui'

const me = '/admin/me'
const LOCALE_KEY = 'admin-locale'

/** Separate from the store's client, so customer data never mixes with it. */
function createClient() {
  const onError = (error: Error) => {
    // The session ended: drop everything loaded and show the login form.
    if (error instanceof ApiError && error.status === 401 && client.getQueryData(['admin', me])) {
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[1] !== me })
      void client.resetQueries({ queryKey: ['admin', me] })
    }
  }
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  })
  return client
}

export function AdminApp() {
  const [client] = useState(createClient)
  const [locale, setLocale] = useState<AdminLocale>(() =>
    localStorage.getItem(LOCALE_KEY) === 'fr' ? 'fr' : 'ar',
  )
  // See theme.css.
  useLayoutEffect(() => {
    document.documentElement.classList.add('admin')
    return () => document.documentElement.classList.remove('admin')
  }, [])
  // Before the children load, because the API answers in the page's language.
  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  const value = useMemo(
    () => ({
      ...adminLocales[locale],
      setLocale: (next: AdminLocale) => {
        localStorage.setItem(LOCALE_KEY, next)
        setLocale(next)
      },
    }),
    [locale],
  )

  return (
    <QueryClientProvider client={client}>
      <LocaleContext value={storeLocales[locale]}>
        <AdminContext value={value}>
          <meta name="robots" content="noindex, nofollow" />
          <Gate />
          <ScrollRestoration getKey={({ key, pathname }) => (key === 'default' ? pathname : key)} />
        </AdminContext>
      </LocaleContext>
    </QueryClientProvider>
  )
}

/** Only decides what to show. Laravel checks every request itself. */
function Gate() {
  const user = useOne<AdminUser>(me)
  if (user.data) return <Shell />
  if (user.isPending) {
    return (
      <div className="p-6">
        <Skeleton className="h-40" />
      </div>
    )
  }
  const denied = user.error instanceof ApiError && [401, 403].includes(user.error.status)
  return denied ? <Login /> : <LoadError onRetry={() => void user.refetch()} />
}

function LanguageButton({ className = 'link min-h-11' }: { className?: string }) {
  const { a, locale, setLocale } = useAdmin()
  return (
    <button type="button" className={className} onClick={() => setLocale(locale === 'ar' ? 'fr' : 'ar')}>
      {a.language}
    </button>
  )
}

function Login() {
  const { a } = useAdmin()
  const client = useQueryClient()
  const login = useSend<AdminUser>((user) => client.setQueryData(['admin', me], user))
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <title>{`${a.login} | ${a.admin}`}</title>
      <h1 className="mb-6 text-2xl">{a.admin}</h1>
      <div className="card p-5">
        <Form
          state={login}
          submit={a.login}
          onSubmit={(data) =>
            login.mutate({ method: 'POST', path: '/admin/login', body: Object.fromEntries(data) })
          }
        >
          <Field label={a.email} name="email" type="email" autoComplete="username" dir="ltr" required />
          <Field label={a.password} name="password" type="password" autoComplete="current-password" dir="ltr" required />
        </Form>
      </div>
      <div className="mt-4">
        <LanguageButton />
      </div>
    </main>
  )
}

const icons = {
  dashboard: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2ZM9 8h6M9 12h6',
  products: 'M4 8l8-4 8 4v8l-8 4-8-4ZM4 8l8 4 8-4M12 12v8',
  reviews: 'M4 5h16v11H10l-4 4v-4H4ZM8 10h8',
  more: 'M5 7h14M5 12h14M5 17h14',
}

const main = ['dashboard', 'orders', 'products', 'reviews'] as const
const others = [
  ['reports', 'reports'],
  ['packs', 'packs'],
  ['categories', 'categories'],
  ['cities', 'cities'],
  ['ad-spend', 'adSpend'],
] as const

function LowStockBadge({ count, className }: { count: number; className: string }) {
  const { a } = useAdmin()
  if (count === 0) return null
  return (
    <span className={`min-w-6 rounded-full bg-danger px-1.5 text-center text-xs leading-6 font-semibold text-white ${className}`}>
      <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
      <span className="sr-only">{fill(a.lowStockCount, { n: count })}</span>
    </span>
  )
}

function Shell() {
  const { a } = useAdmin()
  const lowStock = useLowStockCount()
  const side = 'flex min-h-11 items-center rounded-2xl px-4 text-white hover:bg-navy-light aria-[current=page]:bg-mint aria-[current=page]:text-navy'
  return (
    <div className="pb-24 lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr] lg:pb-0">
      <nav aria-label={a.menu} className="on-navy sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto bg-navy p-4 lg:flex">
        <p className="mb-3 px-4 font-semibold text-white">{a.admin}</p>
        {main.map((name) => (
          <NavLink key={name} to={`/admin/${name}`} className={side}>
            {a[name]}
            {name === 'products' && <LowStockBadge count={lowStock} className="ms-auto" />}
          </NavLink>
        ))}
        {others.map(([path, name]) => (
          <NavLink key={path} to={`/admin/${path}`} className={side}>
            {a[name]}
          </NavLink>
        ))}
        <NavLink to="/admin/more" className={side}>
          {a.more}
        </NavLink>
      </nav>

      <main className="min-w-0">
        <Routes>
          <Route index element={<Navigate to="/admin/orders" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:id" element={<ProductPage />} />
          <Route path="packs" element={<PacksPage />} />
          <Route path="packs/:id" element={<PackPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="cities" element={<CitiesPage />} />
          <Route path="ad-spend" element={<AdSpendPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="*" element={<Navigate to="/admin/orders" replace />} />
        </Routes>
      </main>

      <nav
        aria-label={a.menu}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {([...main, 'more'] as const).map((name) => (
          <NavLink
            key={name}
            to={`/admin/${name}`}
            className="relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs text-ink aria-[current=page]:bg-mint-soft aria-[current=page]:font-semibold aria-[current=page]:text-navy"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-navy" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={icons[name]} />
            </svg>
            {a[name]}
            {name === 'products' && <LowStockBadge count={lowStock} className="absolute start-1/2 top-1 ms-1" />}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function MorePage() {
  const { a, locale } = useAdmin()
  const client = useQueryClient()
  const [error, setError] = useState<unknown>()
  const row = 'card flex min-h-14 w-full items-center px-5 text-start font-medium text-navy hover:bg-mint-soft'

  const logout = async () => {
    try {
      await send('POST', '/admin/logout')
    } catch (failure) {
      if (!(failure instanceof ApiError && failure.status === 401)) return setError(failure)
    }
    // Nothing about customers stays in memory.
    client.clear()
    window.location.assign('/admin')
  }

  return (
    <Page title={a.more}>
      <ul className="flex flex-col gap-3">
        {others.map(([path, name]) => (
          <li key={path}>
            <Link to={`/admin/${path}`} className={row}>
              {a[name]}
            </Link>
          </li>
        ))}
        <li>
          <a href={`/${locale}`} className={row}>
            {a.viewStore}
          </a>
        </li>
        <li>
          <LanguageButton className={row} />
        </li>
        <li>
          <button type="button" className={row} onClick={() => void logout()}>
            {a.logout}
          </button>
        </li>
      </ul>
      <Errors error={error} />
    </Page>
  )
}

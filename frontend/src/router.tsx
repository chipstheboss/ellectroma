import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate, redirect, type RouteObject } from 'react-router'
import { Layout } from './components/Layout'
import { PageLoader } from './components/Motion'
import { NotFound } from './components/ui'
import type { InfoPageName } from './content/types'
import { languages, type Locale } from './i18n'
import { CrashPage } from './pages/CrashPage'

/** Each page is downloaded only when it is opened. */
const page = (load: () => Promise<ComponentType>) => ({
  lazy: { Component: load },
})

const infoPages: InfoPageName[] = ['contact', 'delivery', 'returns', 'privacy', 'terms']
const category = () =>
  page(async () => (await import('./pages/CategoryPage')).CategoryPage)

/**
 * A new list for each language: React Router empties `lazy` once a page has
 * loaded, so a shared route object would break the second language.
 */
const pages = (): RouteObject[] => [
  { index: true, ...page(async () => (await import('./pages/HomePage')).HomePage) },
  { path: 'products', ...category() },
  { path: 'category/:slug', ...category() },
  { path: 'product/:slug', ...page(async () => (await import('./pages/ProductPage')).ProductPage) },
  { path: 'pack/:slug', ...page(async () => (await import('./pages/PackPage')).PackPage) },
  { path: 'choose', ...page(async () => (await import('./pages/GuidePage')).GuidePage) },
  { path: 'track', ...page(async () => (await import('./pages/TrackPage')).TrackPage) },
  { path: 'cart', ...page(async () => (await import('./pages/CartPage')).CartPage) },
  { path: 'checkout', ...page(async () => (await import('./pages/CheckoutPage')).CheckoutPage) },
  { path: 'thank-you', ...page(async () => (await import('./pages/ThankYouPage')).ThankYouPage) },
  { path: 'review/:token', ...page(async () => (await import('./pages/ReviewPage')).ReviewPage) },
  ...infoPages.map((name) => ({
    path: name,
    ...page(async () => {
      const { InfoPage } = await import('./pages/InfoPage')
      return () => <InfoPage name={name} />
    }),
  })),
  { path: '*', element: <NotFound /> },
]

const localeRoutes = (locale: Locale): RouteObject => ({
  path: `/${locale}`,
  element: <Layout locale={locale} />,
  children: [
    {
      errorElement: <CrashPage />,
      hydrateFallbackElement: <PageLoader />,
      children: pages(),
    },
  ],
})

export const router = createBrowserRouter([
  ...languages.map(localeRoutes),
  {
    // Its own download: customers never fetch the admin code.
    path: '/admin/*',
    ...page(async () => (await import('./admin/AdminApp')).AdminApp),
    errorElement: <CrashPage />,
    hydrateFallbackElement: <p />,
  },
  // The store used to be in Arabic too: old links open the French page. Same as routes/web.php.
  { path: '/ar/*', loader: ({ request }) => redirect(request.url.slice(new URL(request.url).origin.length).replace(/^\/ar/, '/fr')) },
  // French is the default for the root and for any address without a language.
  { path: '*', element: <Navigate to="/fr" replace /> },
])

import { useQuery } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigation,
} from 'react-router'
import { categoriesQuery } from '../api/queries'
import { useCart } from '../cart/cart'
import { fill, LocaleContext, locales, useLocale, type Locale } from '../i18n'
import { usePageViews } from '../pixels'
import { ConsentBanner } from './ConsentBanner'
import { WhatsAppLink } from './WhatsApp'

export function Layout({ locale }: { locale: Locale }) {
  const { t } = locales[locale]
  const { pathname } = useLocation()
  const isNavigating = useNavigation().state !== 'idle'
  const main = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  usePageViews(pathname)

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  // Tell keyboard and screen reader users that the page changed.
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  // The product and pack pages have their own bar at the bottom on phones.
  const hasOrderBar = /^\/\w+\/(product|pack)\//.test(pathname)

  return (
    <LocaleContext value={locales[locale]}>
      <a
        href="#main"
        className="btn btn-primary fixed start-4 top-2 z-50 -translate-y-24 focus:translate-y-0"
      >
        {t.skip}
      </a>
      {isNavigating && (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-50 h-1 animate-pulse bg-mint"
        >
          <span className="sr-only">{t.loading}</span>
        </div>
      )}
      <Header key={pathname} />
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className="min-h-[70vh] outline-none"
      >
        <Outlet />
      </main>
      <Footer />
      <WhatsAppLink
        iconOnly
        className={`fixed end-4 z-30 size-14 place-items-center rounded-full border-2 border-navy bg-mint text-navy shadow-lg hover:bg-white ${
          hasOrderBar ? 'bottom-6 hidden lg:grid' : 'bottom-6 grid'
        }`}
      />
      <ConsentBanner aboveOrderBar={hasOrderBar} />
      {/* Every full page load has the key "default", so tell them apart by address. */}
      <ScrollRestoration
        getKey={({ key, pathname }) => (key === 'default' ? pathname : key)}
      />
    </LocaleContext>
  )
}

function Header() {
  const { t, to, locale } = useLocale()
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const { data: categories = [] } = useQuery(categoriesQuery(locale))
  const count = useCart().reduce((sum, item) => sum + item.quantity, 0)
  const other = locale === 'ar' ? 'fr' : 'ar'

  const links = [
    ...categories.map((category) => ({
      to: to(`/category/${category.slug}`),
      label: category.name,
    })),
    { to: to('/products'), label: t.allProducts },
  ]

  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-white"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          toggle.current?.focus()
        }
      }}
    >
      <div className="shell flex min-h-16 items-center gap-2">
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={t.menu}
          onClick={() => setOpen(!open)}
          className="-ms-2 grid size-12 place-items-center rounded-2xl text-navy hover:bg-mint-soft lg:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-6 stroke-current"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
          </svg>
        </button>
        <Link
          to={to()}
          className="me-auto flex items-center gap-2 rounded-xl py-2 text-xl font-semibold text-navy lg:me-8"
        >
          <span aria-hidden="true" className="size-3 rounded-full bg-mint ring-4 ring-navy" />
          <span className="ps-1">{t.siteName}</span>
        </Link>
        <nav aria-label={t.mainNav} className="me-auto hidden lg:block">
          <NavList links={links} className="flex gap-1" />
        </nav>
        <Link
          to={{ pathname: pathname.replace(/^\/\w+/, `/${other}`), search }}
          aria-label={t.switchLanguage}
          className="flex min-h-12 items-center rounded-2xl px-3 text-sm font-medium text-navy hover:bg-mint-soft"
        >
          {t.otherLanguage}
        </Link>
        <Link
          to={to('/cart')}
          aria-label={fill(t.cartCount, { n: count })}
          className="relative -me-2 grid size-12 place-items-center rounded-2xl text-navy hover:bg-mint-soft"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-6 fill-none stroke-current"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 8h14l-1 12H6ZM9 10V7a3 3 0 0 1 6 0v3" />
          </svg>
          {count > 0 && (
            <span
              aria-hidden="true"
              className="absolute end-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-mint px-1 text-xs font-semibold text-navy"
            >
              {count}
            </span>
          )}
        </Link>
      </div>
      <nav
        id="menu"
        aria-label={t.mainNav}
        hidden={!open}
        className="border-t border-line lg:hidden"
      >
        <NavList links={links} className="shell flex flex-col py-3" />
      </nav>
    </header>
  )
}

function NavList({
  links,
  className,
}: {
  links: { to: string; label: string }[]
  className: string
}) {
  return (
    <ul className={className}>
      {links.map((link) => (
        <li key={link.to}>
          <NavLink
            to={link.to}
            className="flex min-h-12 items-center rounded-2xl px-3 text-navy hover:bg-mint-soft aria-[current=page]:bg-mint-soft aria-[current=page]:font-medium"
          >
            {link.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Footer() {
  const { t, to } = useLocale()
  const pages = ['contact', 'delivery', 'returns', 'privacy', 'terms'] as const
  return (
    <footer className="on-navy mt-12 bg-navy pt-12 pb-28 text-white">
      <div className="shell grid gap-8 sm:grid-cols-2">
        <div>
          <p className="text-xl font-semibold">{t.siteName}</p>
          <p className="mt-2 max-w-xs text-white/85">{t.tagline}</p>
        </div>
        <nav aria-label={t.help}>
          <ul className="grid grid-cols-2 gap-x-4">
            {pages.map((page) => (
              <li key={page}>
                <Link
                  to={to(`/${page}`)}
                  className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                >
                  {t[page]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}

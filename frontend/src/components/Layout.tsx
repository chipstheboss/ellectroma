import { useQuery } from '@tanstack/react-query'
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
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
      <p className="on-navy bg-navy px-gutter py-2 text-center text-sm font-medium text-white">
        {t.announcement}
      </p>
      <Header key={pathname} />
      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className="min-h-[70vh] outline-none"
      >
        <Outlet />
      </main>
      <Footer hasOrderBar={hasOrderBar} />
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
  const navigate = useNavigate()
  const [open, setOpen] = useState<'menu' | 'search' | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const searchButton = useRef<HTMLButtonElement>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const searchId = useId()
  const { data: categories = [] } = useQuery(categoriesQuery(locale))
  const count = useCart().reduce((sum, item) => sum + item.quantity, 0)
  const other = locale === 'ar' ? 'fr' : 'ar'

  useEffect(() => {
    if (open === 'search') searchField.current?.focus()
  }, [open])

  const links = [
    ...categories.map((category) => ({
      to: to(`/category/${category.slug}`),
      label: category.name,
    })),
    { to: to('/products'), label: t.allProducts },
  ]

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    const text = searchField.current?.value.trim()
    setOpen(null)
    void navigate(to(text ? `/products?q=${encodeURIComponent(text)}` : '/products'))
  }

  const languageLink = (className: string) => (
    <Link
      to={{ pathname: pathname.replace(/^\/\w+/, `/${other}`), search }}
      aria-label={t.switchLanguage}
      className={`min-h-11 items-center rounded-control px-3 text-sm font-medium text-navy hover:bg-mint-soft ${className}`}
    >
      {t.otherLanguage}
    </Link>
  )

  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-white"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          const button = open === 'menu' ? menuButton : searchButton
          setOpen(null)
          button.current?.focus()
        }
      }}
    >
      <div className="shell flex min-h-14 flex-wrap items-center gap-1">
        <Link
          to={to()}
          className="me-auto flex min-h-11 items-center gap-2 rounded-control ps-1 text-xl font-bold text-navy lg:me-8"
        >
          <span aria-hidden="true" className="size-3 rounded-full bg-mint ring-4 ring-navy" />
          <span className="ps-1">{t.siteName}</span>
        </Link>
        <form
          id={searchId}
          role="search"
          onSubmit={submitSearch}
          className={`order-last w-full gap-2 pb-3 lg:order-none lg:me-auto lg:flex lg:w-auto lg:max-w-md lg:grow lg:py-1.5 ${
            open === 'search' ? 'flex' : 'hidden'
          }`}
        >
          <input
            ref={searchField}
            type="search"
            maxLength={100}
            aria-label={t.search}
            placeholder={t.search}
            className="field min-h-11 min-w-0 py-2"
          />
          <button type="submit" aria-label={t.searchButton} className="btn-icon bg-mint-soft hover:bg-mint">
            <SearchIcon />
          </button>
        </form>
        {languageLink('hidden sm:flex')}
        <button
          ref={searchButton}
          type="button"
          aria-expanded={open === 'search'}
          aria-controls={searchId}
          aria-label={t.search}
          onClick={() => setOpen(open === 'search' ? null : 'search')}
          className="btn-icon lg:hidden"
        >
          <SearchIcon />
        </button>
        {/* In the bar that stays on screen, so it is always there and never covers anything. */}
        <WhatsAppLink iconOnly className="btn-icon" />
        <Link
          to={to('/cart')}
          aria-label={fill(t.cartCount, { n: count })}
          className="btn-icon relative"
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
              className="absolute end-0 top-0 grid min-w-5 place-items-center rounded-full bg-mint px-1 text-xs font-bold text-navy"
            >
              {count}
            </span>
          )}
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-expanded={open === 'menu'}
          aria-controls="menu"
          aria-label={t.menu}
          onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          className="btn-icon -me-2 lg:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-6 stroke-current"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d={open === 'menu' ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
          </svg>
        </button>
      </div>
      <nav
        id="menu"
        aria-label={t.mainNav}
        hidden={open !== 'menu'}
        className="absolute inset-x-0 top-full border-y border-line bg-white shadow-lift lg:hidden"
      >
        <div className="shell py-3">
          <NavList links={links} />
          {languageLink('flex sm:hidden')}
        </div>
      </nav>
      <nav aria-label={t.mainNav} className="hidden lg:block">
        <ul className="shell flex flex-wrap gap-x-8">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                className="flex min-h-11 items-center border-b-3 border-transparent text-sm font-medium text-navy hover:border-line aria-[current=page]:border-mint-strong"
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.500 4.500" />
    </svg>
  )
}

function NavList({ links }: { links: { to: string; label: string }[] }) {
  return (
    <ul className="flex flex-col">
      {links.map((link) => (
        <li key={link.to}>
          <NavLink
            to={link.to}
            className="flex min-h-12 items-center rounded-control px-3 text-navy hover:bg-mint-soft aria-[current=page]:bg-mint-soft aria-[current=page]:font-medium"
          >
            {link.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Footer({ hasOrderBar }: { hasOrderBar: boolean }) {
  const { t, to, locale } = useLocale()
  const { data: categories = [] } = useQuery(categoriesQuery(locale))
  const columns = [
    {
      title: t.shop,
      links: [
        ...categories.map(({ slug, name }) => ({ to: to(`/category/${slug}`), label: name })),
        { to: to('/products'), label: t.allProducts },
      ],
    },
    {
      title: t.help,
      links: (['contact', 'delivery', 'returns', 'privacy', 'terms'] as const).map((page) => ({
        to: to(`/${page}`),
        label: t[page],
      })),
    },
  ]
  return (
    <footer
      // Leaves room for the order bar at the bottom of phones.
      className={`on-navy mt-section bg-navy pt-12 text-white lg:mt-section-lg lg:pb-12 ${hasOrderBar ? 'pb-28' : 'pb-10'}`}
    >
      <div className="shell grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <p className="text-xl font-bold">{t.siteName}</p>
          <p className="mt-2 max-w-xs text-white/85">{t.tagline}</p>
        </div>
        {columns.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-base text-white">{title}</h2>
            <ul className="mt-1">
              {links.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-11 items-center text-white/85 underline-offset-4 hover:text-white hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}

import { Link } from 'react-router'
import { hasPixels, useConsent } from '../consent'
import { useLocale } from '../i18n'

/**
 * Always in reach while browsing. On the start side on phones, away from the add buttons, and on product
 * and pack pages, away from the order form. Elsewhere on large screens, away from the banner's order button.
 * Hidden where the visitor is ordering or following an order, on phones that show the order bar, and behind the consent question.
 */
export function GuideButton({ pathname, hasOrderBar }: { pathname: string; hasOrderBar: boolean }) {
  const { t, to } = useLocale()
  const consent = useConsent()
  const [, , section, slug] = pathname.split('/')
  if (['choose', 'cart', 'checkout', 'thank-you', 'track', 'review'].includes(section)) return null
  if (hasPixels && consent === null) return null

  return (
    <Link
      to={to(section === 'category' && slug ? `/choose?category=${slug}` : '/choose')}
      className={`btn fixed start-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 rounded-full bg-navy px-5 text-white shadow-lift ring-2 ring-white hover:bg-navy-light ${
        hasOrderBar ? 'max-lg:hidden' : 'lg:start-auto lg:end-4'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 shrink-0 fill-none stroke-mint"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.500v.01" />
      </svg>
      {t.guideTitle}
    </Link>
  )
}

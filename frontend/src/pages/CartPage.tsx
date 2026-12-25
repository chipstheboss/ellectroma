import { Link } from 'react-router'
import { useCartLines } from '../cart/useCartLines'
import { CartLines } from '../components/CartLines'
import { Benefits } from '../components/Details'
import { PackOffer, Suggestions } from '../components/Suggestions'
import { LoadError, Notice, PageMeta } from '../components/ui'
import { cents, useLocale } from '../i18n'

export function CartPage() {
  const { t, to, price } = useLocale()
  const { rows, lines, isError, blocked, retry } = useCartLines()
  const subtotal = lines.reduce(
    (sum, line) => sum + cents(line.price) * line.quantity,
    0,
  )

  return (
    <div className="shell pt-6 lg:pt-8">
      <PageMeta title={t.cart} noindex />
      <h1 className="mb-6 text-section sm:text-section-lg">{t.cart}</h1>
      {rows.length === 0 ? (
        <Notice icon="empty" title={t.cartEmpty} text={t.cartEmptyText}>
          <Link className="btn btn-primary" to={to('/products')}>
            {t.browse}
          </Link>
        </Notice>
      ) : isError ? (
        <LoadError onRetry={retry} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <CartLines rows={rows} className="card divide-y divide-line px-4 *:py-5 sm:px-6" />
            <PackOffer />
          </div>
          <div className="card p-5 sm:p-6 lg:sticky lg:top-36">
            <p
              aria-live="polite"
              className="flex justify-between text-xl font-bold text-navy"
            >
              <span>{t.subtotal}</span>
              <span>{price({ cents: subtotal })}</span>
            </p>
            <p className="mt-1 text-sm">{t.feeAtCheckout}</p>
            {blocked ? (
              <p role="alert" className="my-4 font-medium text-danger">
                {t.cartBlocked}
              </p>
            ) : (
              <Link className="btn btn-primary my-4 min-h-14 w-full" to={to('/checkout')}>
                {t.checkout}
              </Link>
            )}
            <Benefits items={[t.benefitCod, t.benefitFee]} />
          </div>
        </div>
      )}
      <div className="mt-section">
        <Suggestions limit={6} className="sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router'
import { cart } from '../cart/cart'
import { useCartLines } from '../cart/useCartLines'
import { OrderForm } from '../components/OrderForm'
import { LoadError, Notice, PageMeta, Skeleton } from '../components/ui'
import { cents, useLocale } from '../i18n'

export function CheckoutPage() {
  const { t, to, price } = useLocale()
  const { rows, lines, isLoading, isError, blocked, retry } = useCartLines()
  // Keeps "your cart is empty" from flashing before the thank-you page.
  const [ordered, setOrdered] = useState(false)
  const back = (
    <Link className="link" to={to('/cart')}>
      {t.backToCart}
    </Link>
  )

  return (
    <div className="shell max-w-5xl py-8">
      <PageMeta title={t.checkout} noindex />
      <h1 className="mb-6 text-section sm:text-section-lg">{t.checkout}</h1>
      {ordered ? (
        <Skeleton className="h-96" />
      ) : rows.length === 0 ? (
        <Notice title={t.cartEmpty} text={t.cartEmptyText}>
          <Link className="btn btn-primary" to={to('/products')}>
            {t.browse}
          </Link>
        </Notice>
      ) : isError ? (
        <LoadError onRetry={retry} />
      ) : isLoading ? (
        <Skeleton className="h-96" />
      ) : blocked ? (
        <Notice title={t.cartBlocked}>{back}</Notice>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
          <section
            aria-labelledby="summary"
            className="card p-5 sm:p-6 lg:order-2"
          >
            <h2 id="summary" className="mb-3 text-xl">
              {t.yourOrder}
            </h2>
            <ul className="mb-3 flex flex-col gap-2">
              {lines.map((line) => (
                <li
                  key={`${line.kind}-${line.slug}`}
                  className="flex justify-between gap-4"
                >
                  <span>
                    {line.name} <bdi dir="ltr">×{line.quantity}</bdi>
                  </span>
                  <span className="shrink-0 text-navy">
                    {price({ cents: cents(line.price) * line.quantity })}
                  </span>
                </li>
              ))}
            </ul>
            {back}
          </section>
          <section aria-label={t.orderTitle} className="card p-4 sm:p-6">
            <OrderForm
              lines={lines}
              onOrdered={() => {
                setOrdered(true)
                cart.clear()
              }}
            />
          </section>
        </div>
      )}
    </div>
  )
}

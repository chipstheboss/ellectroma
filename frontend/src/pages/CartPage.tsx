import { Link } from 'react-router'
import { cart } from '../cart/cart'
import { useCartLines } from '../cart/useCartLines'
import { Picture } from '../components/Art'
import { LoadError, Notice, PageMeta, Quantity, Skeleton } from '../components/ui'
import { cents, fill, useLocale } from '../i18n'

export function CartPage() {
  const { t, to, price } = useLocale()
  const { rows, lines, isLoading, isError, blocked, retry } = useCartLines()
  const subtotal = lines.reduce(
    (sum, line) => sum + cents(line.price) * line.quantity,
    0,
  )

  return (
    <div className="shell max-w-3xl pt-6 lg:pt-8">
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
      ) : isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton count={rows.length} className="h-32" />
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {rows.map(({ item, line, gone, inStock }) => (
              <li key={`${item.kind}-${item.slug}`} className="card p-4 sm:p-5">
                <div className="flex items-start gap-4">
                  {line && (
                    <Picture
                      className="aspect-square w-20 shrink-0 rounded-control bg-image"
                      src={line.photo}
                      kind={line.art}
                    />
                  )}
                  <div className="min-w-0 grow">
                    {line && (
                      <>
                        <Link
                          className="text-lg font-medium text-navy hover:underline"
                          to={to(`/${item.kind}/${item.slug}`)}
                        >
                          {line.name}
                        </Link>
                        <p>{price(line.price)}</p>
                      </>
                    )}
                    {(gone || !inStock) && (
                      <p className="font-medium text-danger">
                        {gone ? t.itemGone : t.outOfStock}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="link min-h-11 shrink-0"
                    aria-label={fill(t.removeItem, { name: line?.name ?? '' })}
                    onClick={() => cart.remove(item)}
                  >
                    {t.remove}
                  </button>
                </div>
                {line && inStock && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <Quantity
                      label={line.name}
                      value={item.quantity}
                      onChange={(quantity) => cart.setQuantity(item, quantity)}
                    />
                    <p className="font-bold text-navy">
                      {price({ cents: cents(line.price) * item.quantity })}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-6 card p-5 sm:p-6">
            <p
              aria-live="polite"
              className="flex justify-between text-lg font-bold text-navy"
            >
              <span>{t.subtotal}</span>
              <span>{price({ cents: subtotal })}</span>
            </p>
            <p className="mt-1 text-sm">{t.feeAtCheckout}</p>
            {blocked ? (
              <p role="alert" className="mt-4 font-medium text-danger">
                {t.cartBlocked}
              </p>
            ) : (
              <Link className="btn btn-primary mt-4 w-full" to={to('/checkout')}>
                {t.checkout}
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  )
}

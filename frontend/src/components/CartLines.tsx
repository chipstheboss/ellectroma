import { Link } from 'react-router'
import { cart } from '../cart/cart'
import type { useCartLines } from '../cart/useCartLines'
import { cents, fill, useLocale } from '../i18n'
import { Picture } from './Art'
import { Price, Quantity, Skeleton } from './ui'

/** What is in the cart, for the cart page and the side panel. */
export function CartLines({
  rows,
  className = '',
}: {
  rows: ReturnType<typeof useCartLines>['rows']
  className?: string
}) {
  const { t, to, price } = useLocale()
  return (
    <ul className={`flex flex-col ${className}`}>
      {rows.map(({ item, line, gone, inStock }) => (
        <li key={`${item.kind}-${item.slug}`} className="cart-line">
          {!line && !gone ? (
            <Skeleton className="h-28" />
          ) : (
            <div className="flex gap-4 max-[23rem]:gap-3">
              {line && (
                <Picture
                  className="aspect-square w-24 shrink-0 self-start max-[23rem]:w-20 rounded-control bg-image sm:w-28"
                  src={line.photo}
                  kind={line.art}
                />
              )}
              <div className="flex min-w-0 grow flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {line && (
                      <>
                        <Link
                          className="font-medium text-navy hover:underline"
                          to={to(`/${item.kind}/${item.slug}`)}
                        >
                          {line.name}
                        </Link>
                        <p className="text-sm">{price(line.price)}</p>
                      </>
                    )}
                    {(gone || !inStock) && (
                      <p className="font-medium text-danger">{gone ? t.itemGone : t.outOfStock}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-icon -me-2 -mt-2 text-ink hover:text-danger"
                    aria-label={fill(t.removeItem, { name: line?.name ?? '' })}
                    onClick={() => cart.remove(item)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
                    </svg>
                  </button>
                </div>
                {line && inStock && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Quantity
                      label={line.name}
                      value={item.quantity}
                      onChange={(quantity) => cart.setQuantity(item, quantity)}
                    />
                    <Price className="text-lg" amount={(cents(line.price) * item.quantity / 100).toFixed(2)} />
                  </div>
                )}
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

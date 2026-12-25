import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { cartPanel, useCartPanel } from '../cart/panel'
import { useCartLines } from '../cart/useCartLines'
import { cents, fill, useLocale } from '../i18n'
import { CartLines } from './CartLines'
import { PackOffer, Suggestions } from './Suggestions'
import { LoadError, Notice } from './ui'

/** The cart at the left of the screen, in both languages. The page stays where it was behind it. */
export function CartPanel() {
  const { t } = useLocale()
  const { pathname } = useLocation()
  const open = useCartPanel()
  const dialog = useRef<HTMLDialogElement>(null)
  // Loads nothing before it is first needed, then stays, so it is not empty while sliding out.
  const [used, setUsed] = useState(open)
  if (open && !used) setUsed(true)

  useEffect(() => {
    if (open) dialog.current?.showModal()
    else dialog.current?.close()
  }, [open])
  useEffect(() => cartPanel.close, [pathname])

  return (
    <dialog
      ref={dialog}
      aria-label={t.cart}
      className="cart-panel"
      onClose={cartPanel.close}
      onClick={(event) => {
        // The dialog itself is only hit outside its content. A link may lead to the page already open.
        const target = event.target as Element
        if (target === dialog.current || target.closest('a')) cartPanel.close()
      }}
    >
      {used && <Content />}
    </dialog>
  )
}

function Content() {
  const { t, to, price } = useLocale()
  const { rows, lines, isError, blocked, retry } = useCartLines()
  const count = rows.reduce((sum, { item }) => sum + item.quantity, 0)
  const subtotal = lines.reduce((sum, line) => sum + cents(line.price) * line.quantity, 0)

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line bg-white px-5 py-3">
        <p className="text-xl font-bold text-navy">{t.cart}</p>
        <span role="status" className="rounded-full bg-mint px-2.5 text-sm font-bold text-navy">
          <span className="sr-only">{fill(t.cartCount, { n: count })}</span>
          <span aria-hidden="true">{count}</span>
        </span>
        <button type="button" className="btn-icon ms-auto -me-2" aria-label={t.closeCart} onClick={cartPanel.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 stroke-current" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div className="flex grow flex-col gap-6 overflow-y-auto overscroll-contain p-5">
        {rows.length === 0 ? (
          <Notice icon="empty" title={t.cartEmpty} text={t.cartEmptyText} />
        ) : isError ? (
          <LoadError onRetry={retry} />
        ) : (
          <CartLines rows={rows} className="card divide-y divide-line px-4 *:py-4" />
        )}
        <PackOffer />
        <Suggestions limit={4} className="" />
      </div>

      {rows.length > 0 && (
        <div className="border-t border-line bg-white px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p aria-live="polite" className="flex justify-between text-lg font-bold text-navy">
            <span>{t.subtotal}</span>
            <span>{price({ cents: subtotal })}</span>
          </p>
          <p className="text-sm">{t.feeAtCheckout}</p>
          {blocked && (
            <p role="alert" className="mt-3 font-medium text-danger">
              {t.cartBlocked}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Link className="btn btn-secondary grow px-3" to={to('/cart')}>
              {t.viewCart}
            </Link>
            {!blocked && (
              <Link className="btn btn-primary grow px-3" to={to('/checkout')}>
                {t.checkout}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

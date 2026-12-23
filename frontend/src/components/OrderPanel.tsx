import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router'
import { cart } from '../cart/cart'
import type { Line } from '../cart/useCartLines'
import { fill, useLocale } from '../i18n'
import { OrderForm } from './OrderForm'
import { WhatsAppLink } from './WhatsApp'

/** Order form of a product or pack page, with the button that follows the scroll. */
export function OrderPanel({
  item,
  inStock,
}: {
  item: Omit<Line, 'quantity'>
  inStock: boolean
}) {
  const { t, to } = useLocale()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [formVisible, setFormVisible] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const { hash } = useLocation()
  const navigation = useNavigationType()
  const message = fill(t.whatsappProduct, { name: item.name })

  useEffect(() => {
    if (!panel.current) return
    const observer = new IntersectionObserver(([entry]) =>
      setFormVisible(entry.isIntersecting),
    )
    observer.observe(panel.current)
    return () => observer.disconnect()
  }, [])

  // Order buttons on cards link to #order, which only exists once the item has loaded.
  // Going back restores the old position instead.
  useEffect(() => {
    if (hash === '#order' && navigation !== 'POP') panel.current?.scrollIntoView()
  }, [hash, navigation])

  const goToForm = () => {
    panel.current?.scrollIntoView()
    panel.current?.querySelector('input')?.focus({ preventScroll: true })
  }

  return (
    <section
      ref={panel}
      id="order"
      aria-labelledby="order-title"
      className="card p-4 sm:p-6"
    >
      {inStock ? (
        <>
          <h2 id="order-title" className="mb-4 text-xl">
            {t.orderTitle}
          </h2>
          <OrderForm lines={[{ ...item, quantity }]} onQuantity={setQuantity} />
          <button
            type="button"
            className="btn btn-secondary mt-3 w-full"
            onClick={() => {
              cart.add({ kind: item.kind, slug: item.slug, quantity })
              setAdded(true)
            }}
          >
            {t.addToCart}
          </button>
          <p role="status" className="mt-2 text-center">
            {added && (
              <>
                {t.addedToCart}.{' '}
                <Link className="link" to={to('/cart')}>
                  {t.viewCart}
                </Link>
              </>
            )}
          </p>
        </>
      ) : (
        <>
          <h2 id="order-title" className="mb-2 text-xl">
            {t.outOfStock}
          </h2>
          <p className="mb-4">{t.outOfStockText}</p>
          <WhatsAppLink message={message} className="btn btn-secondary w-full" />
        </>
      )}
      {inStock && !formVisible && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <button
            type="button"
            className="btn btn-primary grow text-lg"
            onClick={goToForm}
          >
            {t.orderNow}
          </button>
          <WhatsAppLink
            iconOnly
            message={message}
            className="grid size-12 shrink-0 place-items-center rounded-control border border-navy bg-white text-navy"
          />
        </div>
      )}
    </section>
  )
}

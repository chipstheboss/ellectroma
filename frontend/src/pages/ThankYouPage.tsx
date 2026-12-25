import { useState } from 'react'
import { Link } from 'react-router'
import { readLastOrder } from '../cart/lastOrder'
import { Notice, NoticeIcon, PageMeta } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsApp'
import { useLocale } from '../i18n'
import { usePurchase } from '../pixels'

export function ThankYouPage() {
  const { t, to, price } = useLocale()
  const [order] = useState(readLastOrder)
  usePurchase(order)

  if (!order) {
    return (
      <div className="shell">
        <PageMeta title={t.noOrder} noindex />
        <Notice icon="empty" level="h1" title={t.noOrder} text={t.noOrderText}>
          <Link className="btn btn-primary" to={to('/track')}>
            {t.trackTitle}
          </Link>
        </Notice>
      </div>
    )
  }

  return (
    <div className="shell max-w-2xl py-10">
      <PageMeta title={t.thanksTitle} noindex />
      <NoticeIcon name="success" />
      <h1 className="mt-4 text-section sm:text-section-lg">{t.thanksTitle}</h1>
      <p className="mt-3 text-lg">{t.thanksText}</p>
      <div className="mt-6 rounded-card bg-mint p-6 text-navy">
        <p>{t.orderNumber}</p>
        <p dir="ltr" className="text-2xl font-bold select-all rtl:text-right">
          {order.number}
        </p>
      </div>
      <div className="card mt-4 p-6">
        <ul className="flex flex-col gap-2 border-b border-line pb-4">
          {order.items.map((item, index) => (
            <li key={index} className="flex justify-between gap-4">
              <span>
                {item.name} <bdi dir="ltr">×{item.quantity}</bdi>
              </span>
              <span className="shrink-0 text-navy">{price(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-2">
          <dt>{t.deliveryFee}</dt>
          <dd className="text-end text-navy">{price(order.delivery_fee)}</dd>
          <dt className="text-lg font-bold text-navy">{t.payOnDelivery}</dt>
          <dd className="text-end text-lg font-bold text-navy">
            {price(order.total)}
          </dd>
        </dl>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <WhatsAppLink
          className="btn btn-primary"
          message={`${t.orderNumber}: ${order.number}`}
        />
        <Link className="btn btn-secondary" to={to('/track')}>
          {t.trackTitle}
        </Link>
        <Link className="btn btn-secondary" to={to()}>
          {t.backHome}
        </Link>
      </div>
    </div>
  )
}

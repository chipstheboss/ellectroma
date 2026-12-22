import { whatsappUrl } from './helpers'
import { fill, useAdmin } from './text'

export function ContactButtons({
  order,
}: {
  order: { customer_name: string; phone: string; number: string }
}) {
  const { a } = useAdmin()
  const icon = (path: string) => (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
  const message = fill(a.whatsappMessage, {
    name: order.customer_name,
    number: order.number,
  })
  return (
    <div className="flex gap-2">
      <a href={`tel:${order.phone}`} aria-label={`${a.call}: ${order.customer_name}`} className="btn btn-primary grow px-3">
        {icon('M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z')}
        {a.call}
      </a>
      {/* 05 numbers are landlines, which rarely have it. */}
      {!order.phone.startsWith('+2125') && (
        <a
          href={whatsappUrl(order.phone, message)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${a.whatsapp}: ${order.customer_name}`}
          className="btn grow border-2 border-navy bg-mint px-3 text-navy hover:bg-mint-soft"
        >
          {icon('M21 11.500a8.500 8.500 0 0 1-12.500 7.500L3 21l2-5.500a8.500 8.500 0 1 1 16-4ZM9 10h7M9 13.500h4')}
          {a.whatsapp}
        </a>
      )}
    </div>
  )
}

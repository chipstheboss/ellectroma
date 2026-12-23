import { Link } from 'react-router'
import { business } from '../config/business'
import { useLocale } from '../i18n'

/** Opens a chat, or the contact page while the number is still missing. */
export function WhatsAppLink({
  message,
  className,
  iconOnly,
  label,
}: {
  message?: string
  label?: string
  className: string
  iconOnly?: boolean
}) {
  const { t, to } = useLocale()
  const content = (
    <>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 shrink-0 fill-none stroke-current"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 11.500a8.500 8.500 0 0 1-12.500 7.500L3 21l2-5.500a8.500 8.500 0 1 1 16-4Z" />
        <path d="M9 10h7M9 13.500h4" />
      </svg>
      <span className={iconOnly ? 'sr-only' : undefined}>
        {iconOnly ? t.whatsappHelp : (label ?? t.whatsapp)}
      </span>
    </>
  )

  if (!business.whatsapp) {
    return (
      <Link className={className} to={to('/contact')}>
        {content}
      </Link>
    )
  }

  const text = message ? `?text=${encodeURIComponent(message)}` : ''
  return (
    <a
      className={className}
      href={`https://wa.me/${business.whatsapp}${text}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  )
}

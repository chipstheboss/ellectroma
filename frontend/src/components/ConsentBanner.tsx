import { Link } from 'react-router'
import { hasPixels, setConsent, useConsent } from '../consent'
import { useLocale } from '../i18n'

/** Asked once, and only when a pixel is set up. Both answers weigh the same. */
export function ConsentBanner({ aboveOrderBar }: { aboveOrderBar: boolean }) {
  const { t, to } = useLocale()
  const consent = useConsent()
  if (!hasPixels || consent !== null) return null

  return (
    <section
      aria-label={t.consentTitle}
      className={`fixed inset-x-3 z-40 mx-auto max-w-xl rounded-3xl border-2 border-navy bg-white p-4 text-sm shadow-lg ${
        aboveOrderBar ? 'bottom-24 lg:bottom-3' : 'bottom-3'
      }`}
    >
      <p>
        {t.consentText}{' '}
        <Link className="link" to={to('/privacy')}>
          {t.privacy}
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" className="btn btn-secondary px-3" onClick={() => setConsent('denied')}>
          {t.consentNo}
        </button>
        <button type="button" className="btn btn-secondary px-3" onClick={() => setConsent('granted')}>
          {t.consentYes}
        </button>
      </div>
    </section>
  )
}

/** On the privacy page: see and change the answer. */
export function ConsentChoice() {
  const { t } = useLocale()
  const consent = useConsent()
  if (!hasPixels || consent === null) return null
  return (
    <p className="flex flex-wrap items-center gap-x-4">
      {consent === 'granted' ? t.consentGranted : t.consentDenied}
      <button
        type="button"
        className="link min-h-11"
        onClick={() => setConsent(consent === 'granted' ? 'denied' : 'granted')}
      >
        {t.consentChange}
      </button>
    </p>
  )
}

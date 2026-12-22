import { PageMeta } from '../components/ui'
import { useLocale } from '../i18n'

/** Shown when a page breaks, or when its code could not be downloaded. */
export function CrashPage() {
  const { t } = useLocale()
  return (
    <div role="alert" className="shell flex flex-col items-center gap-4 py-16 text-center">
      <PageMeta title={t.crashTitle} noindex />
      <h1 className="text-2xl">{t.crashTitle}</h1>
      <p>{t.errorText}</p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => window.location.reload()}
      >
        {t.reload}
      </button>
    </div>
  )
}

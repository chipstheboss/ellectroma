import { useState } from 'react'
import { useLocale } from '../i18n'

/** Bars moving like sound: the store's loading sign. The text beside it says what is loading. */
export function Equalizer({ className = 'h-5' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`equalizer ${className}`}>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

/** While a whole page loads. */
export function PageLoader() {
  const { t } = useLocale()
  return (
    <div role="status" className="grid min-h-[70vh] place-items-center">
      <Equalizer className="h-16 text-navy" />
      <span className="sr-only">{t.loading}</span>
    </div>
  )
}

/** A title whose words rise one after the other. Whole words, because Arabic letters are joined. */
export function RisingText({ children }: { children: string }) {
  return children.split(' ').map((word, index) => (
    <span key={index}>
      {index > 0 && ' '}
      <span className="rise inline-block" style={{ animationDelay: `${index * 70}ms` }}>
        {word}
      </span>
    </span>
  ))
}

/** The bar above the header: short facts that pass by. */
export function TopBar() {
  const { t } = useLocale()
  const [paused, setPaused] = useState(false)
  return (
    <div className="on-navy flex items-center bg-navy text-sm font-medium text-white">
      <p className="sr-only">{t.announcements.join('. ')}</p>
      <div aria-hidden="true" className="marquee min-w-0 grow py-2" data-paused={paused || undefined}>
        <div className="marquee-track">
          {[0, 1, 2, 3].flatMap((copy) =>
            t.announcements.map((text) => (
              <span key={`${copy}-${text}`} className="flex shrink-0 items-center gap-2 pe-8 whitespace-nowrap">
                <svg viewBox="0 0 20 20" className="size-4 fill-none stroke-mint" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m4 10.500 4 4 8-9" />
                </svg>
                {text}
              </span>
            )),
          )}
        </div>
      </div>
      <PauseButton paused={paused} onChange={setPaused} className="grid h-9 w-11 shrink-0 place-items-center text-mint hover:text-white" />
    </div>
  )
}

function PauseButton({
  paused,
  onChange,
  className,
}: {
  paused: boolean
  onChange: (paused: boolean) => void
  className: string
}) {
  const { t } = useLocale()
  return (
    <button
      type="button"
      aria-label={paused ? t.motionPlay : t.motionPause}
      onClick={() => onChange(!paused)}
      className={`${className} motion-reduce:hidden`}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4 fill-current rtl:-scale-x-100">
        <path d={paused ? 'M6 4l10 6-10 6Z' : 'M5 4h3.500v12H5ZM11.500 4H15v12h-3.500Z'} />
      </svg>
    </button>
  )
}

/**
 * A band of large moving text. It repeats what the page says elsewhere, so screen
 * readers skip it. Anything that moves for long needs a way to stop it.
 */
export function Marquee({ items }: { items: string[] }) {
  const [paused, setPaused] = useState(false)
  // Two identical halves: when the first has left, the second is in its place.
  const half = [...items, ...items]
  return (
    <div className="relative mt-section overflow-x-clip py-5 lg:mt-section-lg">
      <div className="marquee -mx-4 -rotate-1 bg-mint py-3 text-navy lg:py-5 rtl:rotate-1" data-paused={paused || undefined}>
        <div aria-hidden="true" className="marquee-track">
          {[...half, ...half].map((item, index) => (
            <span key={index} className="flex shrink-0 items-center gap-6 pe-6 text-section font-bold whitespace-nowrap lg:gap-10 lg:pe-10 lg:text-hero-md">
              {item}
              <span className="size-3 rounded-full bg-white ring-4 ring-navy" />
            </span>
          ))}
        </div>
      </div>
      <PauseButton
        paused={paused}
        onChange={setPaused}
        className="btn-icon absolute end-4 top-1/2 -translate-y-1/2 bg-white shadow-card"
      />
    </div>
  )
}

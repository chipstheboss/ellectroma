import { useRef, useState } from 'react'
import { fill, useLocale } from '../i18n'
import { Picture } from './Art'

interface Photo {
  url: string
  small_url: string
  alt: string
}

/** Photos to swipe on phones. Larger screens also get arrows and thumbnails. */
export function Gallery({ photos, kind }: { photos: Photo[]; kind: string }) {
  const { t, locale } = useLocale()
  const list = useRef<HTMLUListElement>(null)
  const [selected, setSelected] = useState(0)
  const sizes = '(min-width: 1280px) 650px, (min-width: 1024px) 50vw, calc(100vw - 32px)'

  if (photos.length === 0) {
    return (
      <div>
        <Picture kind={kind} />
        <p className="mt-2 text-center text-sm">{t.noPhoto}</p>
      </div>
    )
  }

  const show = (index: number) => {
    const element = list.current
    if (!element) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({
      // Negative in Arabic, where the first photo is on the right.
      left: element.clientWidth * index * (locale === 'ar' ? -1 : 1),
      behavior: calm ? 'instant' : 'smooth',
    })
  }

  const arrow = (step: 1 | -1) => {
    const target = selected + step
    const disabled = target < 0 || target >= photos.length
    return (
      <button
        type="button"
        aria-disabled={disabled}
        aria-label={step === 1 ? t.photoNext : t.photoPrevious}
        onClick={() => !disabled && show(target)}
        className={`btn-icon absolute top-1/2 hidden -translate-y-1/2 bg-white shadow-card aria-disabled:cursor-default aria-disabled:text-ink/50 sm:grid ${
          step === 1 ? 'end-3' : 'start-3'
        }`}
      >
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className="size-5 fill-none stroke-current rtl:-scale-x-100"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={step === 1 ? 'm8 5 5 5-5 5' : 'm12 5-5 5 5 5'} />
        </svg>
      </button>
    )
  }

  return (
    <div>
      <div className="relative">
        <ul
          ref={list}
          // Focusable, so the arrow keys move through the photos.
          tabIndex={photos.length > 1 ? 0 : undefined}
          aria-label={t.photos}
          onScroll={({ currentTarget: { scrollLeft, clientWidth } }) =>
            setSelected(Math.round(Math.abs(scrollLeft) / clientWidth))
          }
          className="flex snap-x snap-mandatory overflow-x-auto rounded-card bg-image [scrollbar-width:none]"
        >
          {photos.map((photo, index) => (
            <li key={photo.url} className="w-full shrink-0 snap-center snap-always">
              <Picture
                eager={index === 0}
                className="aspect-square"
                src={photo.url}
                small={photo.small_url}
                sizes={sizes}
                alt={photo.alt}
                kind={kind}
              />
            </li>
          ))}
        </ul>
        {photos.length > 1 && (
          <>
            {arrow(-1)}
            {arrow(1)}
            <p className="absolute end-3 bottom-3 rounded-full bg-white px-3 py-1 text-sm font-medium text-navy sm:hidden">
              <span className="sr-only">
                {fill(t.photoCount, { n: selected + 1, total: photos.length })}
              </span>
              <bdi dir="ltr" aria-hidden="true">
                {selected + 1}/{photos.length}
              </bdi>
            </p>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <ul className="mt-3 hidden gap-3 overflow-x-auto p-1 sm:flex">
          {photos.map((photo, index) => (
            <li key={photo.url} className="shrink-0">
              <button
                type="button"
                aria-label={fill(t.photo, { n: index + 1 })}
                aria-current={index === selected}
                onClick={() => show(index)}
                className="block size-18 overflow-hidden rounded-control border-2 border-line aria-[current=true]:border-navy"
              >
                <img src={photo.small_url} alt="" width={72} height={72} className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

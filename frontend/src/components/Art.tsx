import { useState, type ReactNode } from 'react'

/** Original line drawings, shown until real photos are uploaded. */
const drawings: Record<string, ReactNode> = {
  earbuds: (
    <>
      <path d="M62 66c0-14 9-23 21-23s20 9 20 21-8 20-19 20v44c0 6-4 10-9 10s-9-4-9-10V92c-3-6-4-14-4-26Z" />
      <path d="M150 82c0-14-9-23-21-23s-20 9-20 21 8 20 19 20v44c0 6 4 10 9 10s9-4 9-10v-36c3-6 4-14 4-26Z" />
      <circle cx="87" cy="64" r="8" className="fill-navy" />
      <circle cx="125" cy="80" r="8" className="fill-navy" />
    </>
  ),
  headphones: (
    <>
      <path d="M44 116v-14c0-32 24-56 56-56s56 24 56 56v14" fill="none" />
      <rect x="34" y="104" width="30" height="50" rx="14" />
      <rect x="136" y="104" width="30" height="50" rx="14" />
      <path d="M64 114v30M136 114v30" />
    </>
  ),
  smartwatches: (
    <>
      <path d="M78 62l6-28h32l6 28M78 138l6 28h32l6-28" />
      <rect x="62" y="60" width="76" height="80" rx="24" />
      <path d="M100 82v20l13 9" fill="none" />
      <path d="M142 92v16" />
    </>
  ),
  'power-banks': (
    <>
      <rect x="62" y="36" width="76" height="128" rx="18" />
      <path d="M90 52h20" />
      <path d="M106 78l-20 26h26l-20 26" fill="none" />
    </>
  ),
  pack: (
    <>
      <path d="M46 78l54-26 54 26v56l-54 28-54-28Z" />
      <path d="M46 78l54 26 54-26M100 104v58M73 65l54 26v18" fill="none" />
    </>
  ),
}

export function Art({ kind, className = '' }: { kind?: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={`fill-white stroke-navy ${className}`}
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="100" cy="100" r="88" className="fill-drawing" stroke="none" />
      {drawings[kind ?? ''] ?? drawings.pack}
    </svg>
  )
}

/** A photo when there is one, otherwise the drawing. */
export function Picture({
  src,
  small,
  sizes,
  alt = '',
  kind,
  eager,
  className = 'aspect-square rounded-card bg-image',
}: {
  src?: string | null
  /** The 480 pixel version. */
  small?: string | null
  /** Displayed width. For the first photo of a page, keep it equal to PageService.php. */
  sizes?: string
  alt?: string
  kind?: string
  eager?: boolean
  /** Shape and background. */
  className?: string
}) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div
      // The first photo of a page never waits for an effect.
      data-loading={(src && !eager && !loaded) || undefined}
      className={`photo grid place-items-center overflow-hidden ${className}`}
    >
      {src ? (
        <img
          // Already there when it comes from the browser's cache.
          ref={(image) => {
            if (image?.complete) setLoaded(true)
          }}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          src={src}
          srcSet={small ? `${small} 480w, ${src} 1200w` : undefined}
          sizes={small ? sizes : undefined}
          width={1200}
          height={1200}
          decoding="async"
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          className="size-full min-h-0 object-cover"
        />
      ) : (
        <Art kind={kind} className="w-3/4" />
      )}
    </div>
  )
}

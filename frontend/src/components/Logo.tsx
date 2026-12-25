/** The store's symbol: a ring "e" around a mint dot. The ring takes the text color. Same shape as public/favicon.svg. */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d="M90 50A40 40 0 1 0 81.5 74.6" className="fill-none stroke-current" strokeWidth="14" strokeLinecap="round" />
      <path d="M10 43H32.3A19 19 0 0 0 32.3 57H10ZM90 43H67.7A19 19 0 0 1 67.7 57H90Z" className="fill-current" />
      <circle cx="50" cy="50" r="14" className="origin-center fill-mint transition duration-300 group-hover:scale-115" />
    </svg>
  )
}

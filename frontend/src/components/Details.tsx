import type { ReactNode } from 'react'
import { Text } from './ui'

export function Benefits({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-3 text-navy">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-6 shrink-0 fill-none stroke-navy"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="12" className="fill-mint" stroke="none" />
            <path d="m7 12.500 3.500 3.500 6.500-7.500" />
          </svg>
          <span>
            <Text>{item}</Text>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function Details({ children }: { children: ReactNode }) {
  return <div className="card flex flex-col divide-y divide-line px-5 sm:px-8">{children}</div>
}

export function DetailsBlock({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="py-6">
      <h2 className="mb-2 text-xl">{title}</h2>
      {children}
    </section>
  )
}

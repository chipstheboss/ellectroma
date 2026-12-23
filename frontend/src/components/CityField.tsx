import { useQuery } from '@tanstack/react-query'
import { useId, useState, type KeyboardEvent, type Ref } from 'react'
import { citiesQuery, type City } from '../api/queries'
import { useLocale } from '../i18n'

/** Ignore accents, vowel marks and common Arabic spelling variants. */
const simplify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/(^|\s)ال/g, '$1')
    .trim()

/** Searchable city list that also works with the keyboard alone. */
export function CityField({
  value,
  onChange,
  error,
  inputRef,
}: {
  value: City | null
  onChange: (city: City | null) => void
  error?: string
  inputRef: Ref<HTMLInputElement>
}) {
  const { t, locale, price } = useLocale()
  const id = useId()
  const { data: cities = [], isPending, isError, refetch } = useQuery(citiesQuery(locale))
  const [text, setText] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const term = simplify(value ? '' : text)
  const matches = cities.filter((city) => simplify(city.name).includes(term))
  const current = matches[Math.min(active, matches.length - 1)]

  const choose = (city: City) => {
    onChange(city)
    setText(city.name)
    setOpen(false)
  }

  const show = () => {
    setOpen(true)
    setActive(Math.max(0, value ? cities.findIndex((city) => city.id === value.id) : 0))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return show()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const count = matches.length || 1
      const next = (Math.min(active, count - 1) + step + count) % count
      setActive(next)
      document.getElementById(`${id}-${matches[next]?.id}`)?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (current) choose(current)
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block font-medium text-navy">
        {t.city}
      </label>
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && current ? `${id}-${current.id}` : undefined}
        aria-required="true"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete="off"
        className="field pe-11"
        placeholder={isPending ? t.loading : t.cityPlaceholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setActive(0)
          setOpen(true)
          if (value) onChange(null)
        }}
        onClick={() => !open && show()}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setOpen(false)
          // Typing a full city name is as good as choosing it.
          const exact = cities.find((city) => simplify(city.name) === simplify(text))
          if (!value && exact) choose(exact)
        }}
      />
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="pointer-events-none absolute end-4 top-[2.85rem] size-5 fill-none stroke-navy"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="m5 8 5 5 5-5" />
      </svg>
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label={t.city}
        hidden={!open || matches.length === 0}
        className="absolute inset-x-0 z-20 mt-1 max-h-64 overflow-y-auto rounded-control border border-field bg-white p-1 shadow-lift"
        // Keep the focus in the field while using the list.
        onMouseDown={(event) => event.preventDefault()}
      >
        {matches.map((city) => (
          <li
            key={city.id}
            id={`${id}-${city.id}`}
            role="option"
            aria-selected={value?.id === city.id}
            className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-navy hover:bg-mint-soft ${
              city === current ? 'bg-mint-soft outline-2 -outline-offset-2 outline-navy' : ''
            }`}
            onClick={() => choose(city)}
          >
            <span>{city.name}</span>
            <span className="text-sm">{price(city.delivery_fee)}</span>
          </li>
        ))}
      </ul>
      <div role="status">
        {open && !isPending && !isError && matches.length === 0 && (
          <p className="mt-1 text-sm">{t.cityNone}</p>
        )}
      </div>
      {isError && (
        <p role="alert" className="mt-1 text-sm">
          {t.cityError}{' '}
          <button type="button" className="link" onClick={() => void refetch()}>
            {t.retry}
          </button>
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

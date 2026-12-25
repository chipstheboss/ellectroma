import { useSearchParams } from 'react-router'
import { addDays, today } from './text'

export const whatsappUrl = (phone: string, message: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`

/** 0612345678 is easier to read than +212612345678. */
export const localPhone = (phone: string) =>
  phone.replace(/^\+212/, '0').replace(/(\d{2})(?=\d)/g, '$1 ')

/** Empty fields are sent as null. */
export const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim() || null

/** Filters kept in the address, so going back finds the same list. */
export function useFilters() {
  const [search, setSearch] = useSearchParams()
  return {
    get: (name: string) => search.get(name) ?? '',
    set: (values: Record<string, string>) => {
      const next = new URLSearchParams(search)
      next.delete('page')
      for (const [name, value] of Object.entries(values)) {
        if (value) next.set(name, value)
        else next.delete(name)
      }
      setSearch(next, { replace: true, preventScrollReset: true })
    },
    clear: () => setSearch({}, { replace: true, preventScrollReset: true }),
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** The chosen period, the last 30 days at first. */
export function usePeriod() {
  const { get } = useFilters()
  const now = today()
  const presets = {
    today: now,
    days7: addDays(now, -6),
    days30: addDays(now, -29),
    thisMonth: `${now.slice(0, 8)}01`,
    days90: addDays(now, -89),
    thisYear: `${now.slice(0, 4)}-01-01`,
  }
  const from = DATE.test(get('from')) ? get('from') : presets.days30
  const to = DATE.test(get('to')) && get('to') >= from ? get('to') : now < from ? from : now
  const preset = to === now ? (Object.keys(presets) as (keyof typeof presets)[]).find((key) => presets[key] === from) : undefined
  return { from, to, now, presets, preset }
}

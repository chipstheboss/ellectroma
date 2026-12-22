import { useSearchParams } from 'react-router'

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

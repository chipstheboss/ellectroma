import { createContext, useContext } from 'react'
import { ApiError } from '../api/client'
import { createLocale, dateLocales, fill, locales } from '../i18n'
import { fr as store } from '../i18n/fr'
import { ar, type AdminText } from './ar'
import { fr } from './fr'

/** The admin is for the store's team, so it has no English. */
export type AdminLocale = 'ar' | 'fr'

/** For the components shared with the store, which itself has no Arabic: only the texts the admin shows. */
export const storeLocales = {
  fr: locales.fr,
  ar: createLocale('fr', {
    ...store,
    currency: 'درهم',
    loading: 'جارٍ التحميل…',
    rating: 'التقييم: {n} من 5',
    retry: 'إعادة المحاولة',
    errorTitle: 'تعذّر تحميل المحتوى',
    errorText: 'تحقق من اتصالك بالإنترنت ثم أعد المحاولة.',
  }),
}

const create = (locale: AdminLocale, a: AdminText) => {
  const { price } = storeLocales[locale]
  const dates = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : dateLocales.fr, options)
  const dateTime = dates({
    timeZone: 'Africa/Casablanca',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const day = dates({ timeZone: 'UTC', dateStyle: 'medium' })
  const shortDay = dates({ timeZone: 'UTC', day: 'numeric', month: 'short' })
  const month = dates({ timeZone: 'UTC', month: 'short', year: 'numeric' })
  const weekday = dates({ timeZone: 'UTC', weekday: 'long' })
  const compact = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

  return {
    locale,
    a,
    /** Products, packs, categories and cities have no Arabic name. */
    name: (item: { name_fr: string }) => item.name_fr,
    /** Also keeps a minus sign in front of the number in Arabic. */
    money: (amount: string) =>
      amount.startsWith('-') ? `\u200e−${price(amount.slice(1))}` : price(amount),
    dateTime: (value: string) => dateTime.format(new Date(value)),
    /** A plain date such as 2026-12-21. */
    day: (value: string) => day.format(new Date(`${value}T00:00:00Z`)),
    shortDay: (value: string) => shortDay.format(new Date(`${value}T00:00:00Z`)),
    month: (value: string) => month.format(new Date(`${value}T00:00:00Z`)),
    /** 1 is Monday. 1 January 2024 was one. */
    weekday: (day: number) => weekday.format(new Date(Date.UTC(2024, 0, day))),
    /** For chart scales. The sign stays in front of the number in Arabic. */
    number: (value: number) => `\u200e${compact.format(value).replace('-', '−')}`,
    percent: (value: number | null) => (value === null ? '–' : `\u200e${compact.format(value).replace('-', '−')}\u00a0%`),
    errors: (error: unknown): string[] => {
      if (!error) return []
      if (!(error instanceof ApiError)) return [a.networkError]
      const fields = Object.values(error.errors).flat()
      if (fields.length > 0) return [...new Set(fields)]
      return [error.status >= 500 && error.status !== 503 ? a.serverError : error.message]
    },
  }
}

export const adminLocales = { ar: create('ar', ar), fr: create('fr', fr) }
export const AdminContext = createContext({
  ...adminLocales.ar,
  setLocale: (() => {}) as (locale: AdminLocale) => void,
})
export const useAdmin = () => useContext(AdminContext)

/** Today in Morocco, as 2026-12-21. */
export const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date())

export const addDays = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export { fill }

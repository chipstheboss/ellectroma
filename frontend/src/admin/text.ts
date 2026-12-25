import { createContext, useContext } from 'react'
import { ApiError } from '../api/client'
import { dateLocales, fill, locales } from '../i18n'
import { ar, type AdminText } from './ar'
import { fr } from './fr'

/** The admin is for the store's team, so it has no English. */
export type AdminLocale = 'ar' | 'fr'

const create = (locale: AdminLocale, a: AdminText) => {
  const { price } = locales[locale]
  const dates = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(dateLocales[locale], options)
  const dateTime = dates({
    timeZone: 'Africa/Casablanca',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const day = dates({ timeZone: 'UTC', dateStyle: 'medium' })

  return {
    locale,
    a,
    /** The name in the current language. */
    name: (item: { name_ar: string; name_fr: string }) => item[`name_${locale}`],
    /** Also keeps a minus sign in front of the number in Arabic. */
    money: (amount: string) =>
      amount.startsWith('-') ? `\u200e−${price(amount.slice(1))}` : price(amount),
    dateTime: (value: string) => dateTime.format(new Date(value)),
    /** A plain date such as 2026-12-21. */
    day: (value: string) => day.format(new Date(`${value}T00:00:00Z`)),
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

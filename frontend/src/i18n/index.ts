import { createContext, useContext } from 'react'
import { ar, type Messages } from './ar'
import { fr } from './fr'

export type Locale = 'ar' | 'fr'

export interface LocaleContextValue {
  locale: Locale
  t: Messages
  /** Address of a page in the current language: to('/cart') gives /ar/cart. */
  to: (path?: string) => string
  /** Price in dirhams from an API amount or a number of centimes. */
  price: (amount: string | { cents: number }) => string
  /** A number of months, with the right Arabic plural. */
  months: (count: number) => string
}

/** Spaces between thousands: "1.098" could be read as one dirham. */
const numberFormat = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2 })

export const cents = (amount: string) => Math.round(Number(amount) * 100)

const create = (locale: Locale, t: Messages): LocaleContextValue => ({
  locale,
  t,
  to: (path = '') => `/${locale}${path}`,
  price: (amount) => {
    const value = typeof amount === 'string' ? cents(amount) : amount.cents
    const text = numberFormat
      .format(value / 100)
      .replace(/,00$/, '')
      .replace(/\s/g, '\u00a0')
    return `${text}\u00a0${t.currency}`
  },
  months: (count) => {
    const form = new Intl.PluralRules(locale).select(count)
    const text = form in t.months ? t.months[form as keyof typeof t.months] : t.months.other
    return fill(text, { n: count })
  },
})

export const locales: Record<Locale, LocaleContextValue> = {
  ar: create('ar', ar),
  fr: create('fr', fr),
}

export const LocaleContext = createContext(locales.ar)

/** Current language, its text and its formatting. */
export const useLocale = () => useContext(LocaleContext)

/** Replace {name} style placeholders. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match),
  )

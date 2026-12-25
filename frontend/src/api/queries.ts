import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import type { Locale } from '../i18n'
import { api } from './client'
import type { components } from './schema'

type Schemas = components['schemas']
export type Category = Schemas['Category']
export type Product = Schemas['Product']
export type ProductDetail = Schemas['ProductDetail']
export type Pack = Schemas['Pack']
export type City = Schemas['City']
export type Review = Schemas['Review']
export type Recommendations = Schemas['Recommendations']
export type Guide = Schemas['Guide']
export type Order = Schemas['Order']
export type TrackedOrder = Schemas['TrackedOrder']
export type OrderInput = Schemas['OrderInput']

export interface Page<T> {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export type Params = Record<string, string | number | undefined>

const query = (params: Params) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

const one = <T>(path: `/${string}`, locale: Locale) =>
  queryOptions({
    queryKey: [locale, path],
    queryFn: async ({ signal }) =>
      (await api<{ data: T }>(path, locale, { signal })).data,
  })

const page = <T>(path: `/${string}`, params: Params, locale: Locale) =>
  queryOptions({
    queryKey: [locale, path, params],
    queryFn: ({ signal }) =>
      api<Page<T>>(`${path}${query(params)}`, locale, { signal }),
  })

const slugPath = (base: string, slug: string) =>
  `/${base}/${encodeURIComponent(slug)}` as const

export const categoriesQuery = (locale: Locale) =>
  one<Category[]>('/categories', locale)
export const citiesQuery = (locale: Locale) => one<City[]>('/cities', locale)
export const packsQuery = (locale: Locale) => one<Pack[]>('/packs', locale)
export const packQuery = (slug: string, locale: Locale) =>
  one<Pack>(slugPath('packs', slug), locale)
export const productQuery = (slug: string, locale: Locale) =>
  one<ProductDetail>(slugPath('products', slug), locale)
export const productsQuery = (params: Params, locale: Locale) => ({
  ...page<Product>('/products', params, locale),
  placeholderData: keepPreviousData,
})
export const recommendationsQuery = (products: string[], packs: string[], locale: Locale) => {
  const search = new URLSearchParams([
    ...products.map((slug) => ['products[]', slug]),
    ...packs.map((slug) => ['packs[]', slug]),
  ])
  return {
    ...one<Recommendations>(`/recommendations?${search}`, locale),
    placeholderData: keepPreviousData,
  }
}
export const guideQuery = (params: Params, locale: Locale) =>
  one<Guide>(`/guide${query(params)}`, locale)
export const reviewsQuery = (params: Params, locale: Locale) =>
  page<Review>('/reviews', params, locale)
export const reviewLinkQuery = (token: string, locale: Locale) => ({
  ...one<{ products: { id: number; name: string }[] }>(
    slugPath('review-links', token),
    locale,
  ),
  // The link stops working once used, so never answer from an old copy.
  staleTime: 0,
  refetchOnWindowFocus: false,
})

export const createOrder = (input: OrderInput, key: string, locale: Locale) =>
  api<{ data: Order }>('/orders', locale, {
    body: input,
    headers: { 'Idempotency-Key': key },
  }).then((response) => response.data)

/** Sent as a POST, so the phone number never appears in an address. */
export const trackOrder = (body: { number: string; phone: string }, locale: Locale) =>
  api<{ data: TrackedOrder }>('/orders/track', locale, { body }).then((response) => response.data)

export const submitReviews = (
  token: string,
  body: {
    customer_name: string
    reviews: { product_id: number; rating: number; comment: string | null }[]
  },
  locale: Locale,
) => api(`/review-links/${encodeURIComponent(token)}/reviews`, locale, { body })

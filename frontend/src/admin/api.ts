import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, baseUrl } from '../api/client'
import type { Page, Params } from '../api/queries'
import type { components } from '../api/schema'
import type { AdminLocale } from './text'

/** The API always sends every field of these resources. */
type Full<T> = T extends (infer Item)[]
  ? Full<Item>[]
  : T extends object
    ? { [Key in keyof T]-?: Full<T[Key]> }
    : T
type Schemas = components['schemas']
export type AdminUser = Full<Schemas['AdminUser']>
export type AdminProduct = Full<Schemas['AdminProduct']>
export type AdminPack = Full<Schemas['AdminPack']>
export type AdminCategory = Full<Schemas['AdminCategory']>
export type AdminCity = Full<Schemas['AdminCity']>
export type AdminOrder = Full<Schemas['AdminOrder']>
export type AdminReview = Full<Schemas['AdminReview']>
export type AdminAdSpend = Full<Schemas['AdminAdSpend']>
export type Statistics = Full<Schemas['Statistics']>
export type Report = Full<Schemas['Report']>
export type OrderStatus = Schemas['OrderStatus']

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'
type Path = `/${string}`

const locale = () => document.documentElement.lang as AdminLocale

const csrfToken = () => {
  const cookie = /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)
  return cookie ? decodeURIComponent(cookie[1]) : undefined
}

const refreshCsrf = () =>
  fetch(`${baseUrl}/csrf-cookie`, { credentials: 'include' })

function call(method: Method, path: Path, body?: unknown, signal?: AbortSignal) {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': locale(),
  }
  const token = csrfToken()
  if (method !== 'GET' && token) headers['X-XSRF-TOKEN'] = token
  const isFile = body instanceof FormData
  if (body !== undefined && !isFile) headers['Content-Type'] = 'application/json'

  return fetch(baseUrl + path, {
    method,
    headers,
    signal,
    // The session cookie. Scripts cannot read it.
    credentials: 'include',
    body: isFile ? body : body === undefined ? undefined : JSON.stringify(body),
  })
}

async function request(method: Method, path: Path, body?: unknown, signal?: AbortSignal) {
  if (method !== 'GET' && !csrfToken()) await refreshCsrf()
  let response = await call(method, path, body, signal)
  if (response.status === 419) {
    // The CSRF token expired with the previous session.
    await refreshCsrf()
    response = await call(method, path, body, signal)
  }
  if (!response.ok) {
    throw new ApiError(response.status, await response.json().catch(() => undefined))
  }
  return response
}

export async function send<T>(method: Method, path: Path, body?: unknown, signal?: AbortSignal) {
  const response = await request(method, path, body, signal)
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const queryString = (params: Params) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export async function download(path: Path, name: string) {
  const blob = await (await request('GET', path)).blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export const useOne = <T>(path: Path, enabled = true) =>
  useQuery({
    queryKey: ['admin', path],
    queryFn: async ({ signal }) =>
      (await send<{ data: T }>('GET', path, undefined, signal)).data,
    enabled,
  })

export const usePage = <T>(path: Path, params: Params = {}, refetchInterval?: number) =>
  useQuery({
    queryKey: ['admin', path, params],
    queryFn: ({ signal }) =>
      send<Page<T>>('GET', `${path}${queryString(params)}`, undefined, signal),
    placeholderData: keepPreviousData,
    refetchInterval,
  })

/** Counts the products to restock. Refreshed while the admin is open, because orders lower the stock. */
export const useLowStockCount = () =>
  usePage<AdminProduct>('/admin/products', { low_stock: 1, per_page: 1 }, 60_000).data?.meta.total ?? 0

export interface Change {
  method: Exclude<Method, 'GET'>
  path: Path
  body?: unknown
}

/** Send a change, then refresh whatever is on screen. */
export function useSend<T = unknown>(onDone?: (data: T) => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ method, path, body }: Change) =>
      (await send<{ data: T } | undefined>(method, path, body))?.data as T,
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ['admin'] })
      onDone?.(data)
    },
  })
}
export type Send = Pick<ReturnType<typeof useSend>, 'isPending' | 'error'>

/** Every figure is calculated by Laravel. */
export const useStatistics = (from: string, to: string) =>
  useQuery({
    queryKey: ['admin', 'statistics', from, to],
    queryFn: async ({ signal }) =>
      (
        await send<{ data: Statistics }>(
          'GET',
          `/admin/statistics${queryString({ from, to })}`,
          undefined,
          signal,
        )
      ).data,
    placeholderData: keepPreviousData,
  })

export const useReport = (from: string, to: string) =>
  useQuery({
    queryKey: ['admin', 'reports', from, to],
    queryFn: async ({ signal }) =>
      (await send<{ data: Report }>('GET', `/admin/reports${queryString({ from, to })}`, undefined, signal)).data,
    placeholderData: keepPreviousData,
  })

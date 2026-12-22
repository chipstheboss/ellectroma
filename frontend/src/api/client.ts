import type { Locale } from '../i18n'

/** The built site is served by Laravel, on the same address as the API. */
export const baseUrl = import.meta.env.DEV
  ? import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')
  : '/api/v1'

export class ApiError extends Error {
  readonly status: number
  /** Field errors from the API, in the visitor's language. */
  readonly errors: Record<string, string[]>

  constructor(status: number, body?: unknown) {
    const { message, errors } = (body ?? {}) as Partial<ApiError>
    super(message ?? `API request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors ?? {}
  }
}

export const isNotFound = (error: unknown) =>
  error instanceof ApiError && error.status === 404

interface RequestOptions {
  signal?: AbortSignal
  body?: unknown
  headers?: Record<string, string>
}

/** The only place the frontend talks to a server: the Laravel API. */
export async function api<T>(
  path: `/${string}`,
  locale: Locale,
  { signal, body, headers }: RequestOptions = {},
): Promise<T> {
  if (!baseUrl) {
    throw new Error('VITE_API_BASE_URL is missing. Copy .env.example to .env.')
  }

  const response = await fetch(baseUrl + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Language': locale,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  const json: unknown = await response.json().catch(() => undefined)
  if (!response.ok) throw new ApiError(response.status, json)

  return json as T
}

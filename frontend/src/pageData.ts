import type { QueryClient } from '@tanstack/react-query'

/**
 * What Laravel wrote into the HTML (see PageService.php): pixel identifiers and
 * the first API answers. During development there is none of it.
 */
interface PageData {
  pixels: { meta?: string; tiktok?: string }
  queries: [key: unknown[], data: unknown][]
}

const read = (): PageData => {
  const text = document.getElementById('page-data')?.textContent
  const data = text ? (JSON.parse(text) as Partial<PageData>) : {}
  // PHP writes an empty list instead of an empty object.
  return { pixels: data.pixels ?? {}, queries: data.queries ?? [] }
}

const pageData = read()

export const pixelIds = pageData.pixels

export function fillCache(client: QueryClient) {
  for (const [key, data] of pageData.queries) client.setQueryData(key, data)
}

let servedPath = document
  .querySelector('meta[name=server-page]')
  ?.getAttribute('content')

/** The first page keeps the title and tags that Laravel wrote for it. */
export const isServedPage = (path: string) =>
  servedPath !== undefined && servedPath === path

/** Tags of the first page would be wrong on the next one. */
export function removeServedTags() {
  servedPath = undefined
  document.querySelectorAll('head [data-page]').forEach((tag) => tag.remove())
}

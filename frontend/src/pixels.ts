import { useEffect, useRef } from 'react'
import { useConsent } from './consent'
import { pixelIds } from './pageData'

/**
 * Meta and TikTok pixels. Nothing is loaded or sent before the visitor agrees,
 * and no name, phone number, city or address is ever passed to them.
 */

export interface Content {
  id: string
  quantity: number
  price: number
}

type Queue = unknown[] & Record<string, unknown>

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & Record<string, unknown>
    _fbq?: unknown
    ttq?: Queue & {
      load: (id: string) => void
      page: () => void
      track: (...args: unknown[]) => void
    }
    TiktokAnalyticsObject?: string
  }
}

export const contentId = (item: { kind: 'product' | 'pack'; id: number }) =>
  `${item.kind}-${item.id}`

function addScript(src: string) {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.append(script)
}

/** Meta's loader: calls wait in a queue until the script arrives. */
function loadMeta(id: string) {
  const queue: unknown[] = []
  const fbq = ((...args: unknown[]) => {
    if (typeof fbq.callMethod === 'function') fbq.callMethod(...args)
    else queue.push(args)
  }) as NonNullable<Window['fbq']>
  // Page views are sent by usePageViews, so no address is sent twice.
  Object.assign(fbq, { queue, loaded: true, version: '2.0', disablePushState: true })
  fbq.push = fbq
  window.fbq = window._fbq = fbq
  addScript('https://connect.facebook.net/en_US/fbevents.js')
  // Otherwise Meta also reads buttons and forms on its own.
  fbq('set', 'autoConfig', false, id)
  fbq('init', id)
}

/** TikTok's loader. */
function loadTiktok(id: string) {
  const src = 'https://analytics.tiktok.com/i18n/pixel/events.js'
  const ttq = [] as unknown as NonNullable<Window['ttq']>
  const defer = (target: Queue, name: string) => {
    target[name] = (...args: unknown[]) => {
      target.push([name, ...args])
    }
  }
  const methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']
  const instance = [] as unknown as Queue
  for (const name of methods) {
    defer(ttq, name)
    defer(instance, name)
  }
  Object.assign(instance, { _u: src })
  Object.assign(ttq, {
    methods,
    setAndDefer: defer,
    instance: () => instance,
    _i: { [id]: instance },
    _t: { [id]: Date.now() },
    _o: { [id]: {} },
  })
  window.TiktokAnalyticsObject = 'ttq'
  window.ttq = ttq
  addScript(`${src}?sdkid=${encodeURIComponent(id)}&lib=ttq`)
}

let loaded = false

function load() {
  if (loaded) return
  loaded = true
  if (pixelIds.meta) loadMeta(pixelIds.meta)
  if (pixelIds.tiktok) loadTiktok(pixelIds.tiktok)
}

/** Review links are secret, so their address must not reach a pixel. */
const isPrivate = (path: string) => /\/review\//.test(path)

export function usePageViews(path: string) {
  const consent = useConsent()
  const last = useRef('')
  useEffect(() => {
    if (consent !== 'granted' || isPrivate(path) || last.current === path) return
    last.current = path
    load()
    window.fbq?.('track', 'PageView')
    window.ttq?.page()
  }, [consent, path])
}

export interface StoreEvent {
  name: 'ViewContent' | 'InitiateCheckout' | 'Purchase'
  contents: Content[]
  /** In dirhams. */
  value: number
  /** Lets Meta and TikTok drop a repeat of the same event. */
  id?: string
}

function send({ name, contents, value, id }: StoreEvent) {
  load()
  window.fbq?.(
    'track',
    name,
    {
      content_type: 'product',
      content_ids: contents.map((item) => item.id),
      contents: contents.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        item_price: item.price,
      })),
      num_items: contents.reduce((sum, item) => sum + item.quantity, 0),
      value,
      currency: 'MAD',
    },
    ...(id ? [{ eventID: id }] : []),
  )
  window.ttq?.track(
    name,
    {
      contents: contents.map((item) => ({
        content_id: item.id,
        content_type: 'product',
        quantity: item.quantity,
        price: item.price,
      })),
      value,
      currency: 'MAD',
    },
    ...(id ? [{ event_id: id }] : []),
  )
}

/** Send an event once it exists and the visitor agrees. The same key is sent once per page. */
export function useStoreEvent(key: string, event: StoreEvent | null) {
  const consent = useConsent()
  const sent = useRef('')
  useEffect(() => {
    if (consent !== 'granted' || !event || sent.current === key) return
    sent.current = key
    send(event)
  })
}

const ORDERS_KEY = 'tracked-orders'

/** One Purchase per order, even after a reload or in a second tab. */
export function usePurchase(
  order: { number: string; total: string; contents?: Content[] } | null,
) {
  const consent = useConsent()
  useEffect(() => {
    if (consent !== 'granted' || !order?.contents) return
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '[]')
      const tracked = Array.isArray(saved) ? saved : []
      if (tracked.includes(order.number)) return
      localStorage.setItem(ORDERS_KEY, JSON.stringify([...tracked, order.number].slice(-20)))
    } catch {
      // Without storage a repeat could not be noticed, so send nothing.
      return
    }
    send({
      name: 'Purchase',
      contents: order.contents,
      value: Number(order.total),
      id: order.number,
    })
  }, [consent, order])
}

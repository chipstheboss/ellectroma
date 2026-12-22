import { useSyncExternalStore } from 'react'
import { pixelIds } from './pageData'

export type Consent = 'granted' | 'denied' | null

const KEY = 'ad-consent'

/** Without a pixel there is nothing to ask. */
export const hasPixels = Boolean(pixelIds.meta || pixelIds.tiktok)

const read = (): Consent => {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch {
    return null
  }
}

let current = read()
const listeners = new Set<() => void>()

/** Names used by the Meta and TikTok pixels. */
const pixelCookies = ['_fbp', '_fbc', '_ttp', '_tt_enable_cookie', 'ttcsid']

export function setConsent(next: Exclude<Consent, null>) {
  const withdrawn = current === 'granted' && next === 'denied'
  current = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Private browsing: the choice lasts until the page closes.
  }
  if (!withdrawn) return listeners.forEach((listener) => listener())

  const parent = location.hostname.split('.').slice(-2).join('.')
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]
    if (!pixelCookies.some((known) => name.startsWith(known))) continue
    for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${parent}`]) {
      document.cookie = `${name}=; max-age=0; path=/${domain}`
    }
  }
  // A loaded script cannot be removed, so start again without it.
  location.reload()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useConsent = () => useSyncExternalStore(subscribe, () => current)

import { useSyncExternalStore } from 'react'

/** Also read by public/theme.js, before the app starts. */
const KEY = 'theme'
const device = window.matchMedia('(prefers-color-scheme: dark)')

const read = () => {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null
  }
}

let chosen = read()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

const subscribe = (listener: () => void) => {
  // Another tab changed it.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return
    chosen = read()
    listener()
  }
  listeners.add(listener)
  device.addEventListener('change', listener)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    device.removeEventListener('change', listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function setDark(dark: boolean) {
  chosen = dark ? 'dark' : 'light'
  try {
    localStorage.setItem(KEY, chosen)
  } catch {
    // Private browsing: the choice lasts until the page closes.
  }
  notify()
}

/** The visitor's choice, or their device's setting until they choose. */
export const useDark = () =>
  useSyncExternalStore(subscribe, () => (chosen ? chosen === 'dark' : device.matches))

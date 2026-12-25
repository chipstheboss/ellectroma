import { useSyncExternalStore } from 'react'

let open = false
const listeners = new Set<() => void>()

const set = (next: boolean) => {
  if (open === next) return
  open = next
  listeners.forEach((listener) => listener())
}

/** The cart that slides in at the side. Only a visitor's own action opens it. */
export const cartPanel = {
  open: () => set(true),
  close: () => set(false),
}

export const useCartPanel = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open,
  )

import { useSyncExternalStore } from 'react'

export const MAX_QUANTITY = 10
const MAX_LINES = 20
const KEY = 'cart'

/** Only what was chosen. Names and prices always come fresh from the API. */
export interface CartItem {
  kind: 'product' | 'pack'
  slug: string
  quantity: number
}

const isItem = (value: unknown): value is CartItem => {
  const item = value as CartItem | null
  return (
    typeof item === 'object' &&
    item !== null &&
    (item.kind === 'product' || item.kind === 'pack') &&
    typeof item.slug === 'string' &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= MAX_QUANTITY
  )
}

const read = (): CartItem[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter(isItem).slice(0, MAX_LINES) : []
  } catch {
    return []
  }
}

let items = read()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

// Keep other open tabs in step.
window.addEventListener('storage', (event) => {
  if (event.key === KEY || event.key === null) {
    items = read()
    notify()
  }
})

const save = (next: CartItem[]) => {
  items = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage can be full or blocked. The cart still works until the tab closes.
  }
  notify()
}

const same = (a: Omit<CartItem, 'quantity'>, b: Omit<CartItem, 'quantity'>) =>
  a.kind === b.kind && a.slug === b.slug

export const clampQuantity = (quantity: number) =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1))

export const cart = {
  add(item: CartItem) {
    const current = items.find((other) => same(other, item))
    if (current) {
      cart.setQuantity(item, current.quantity + item.quantity)
    } else if (items.length < MAX_LINES) {
      save([...items, item])
    }
  },
  setQuantity(item: Omit<CartItem, 'quantity'>, quantity: number) {
    save(
      items.map((other) =>
        same(other, item)
          ? { ...other, quantity: clampQuantity(quantity) }
          : other,
      ),
    )
  },
  remove(item: Omit<CartItem, 'quantity'>) {
    save(items.filter((other) => !same(other, item)))
  },
  /** Puts a pack in place of the units it contains, and keeps any extra ones. */
  switchToPack(pack: { slug: string; items: { slug: string; quantity: number }[] }) {
    const rest = items.flatMap((item) => {
      const inside = item.kind === 'product' && pack.items.find(({ slug }) => slug === item.slug)
      const quantity = item.quantity - (inside ? inside.quantity : 0)
      return quantity > 0 ? [{ ...item, quantity }] : []
    })
    save([...rest, { kind: 'pack', slug: pack.slug, quantity: 1 }])
  },
  clear() {
    save([])
  },
}

export const useCart = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => items,
  )

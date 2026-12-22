import type { Order } from '../api/queries'
import type { Content } from '../pixels'

export type LastOrder = Order & { contents?: Content[] }

const KEY = 'last-order'

/** Kept until the tab closes. It holds no name, phone number or address. */
export function saveLastOrder(order: LastOrder) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(order))
  } catch {
    // The order is saved on the server either way.
  }
}

export function readLastOrder(): LastOrder | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as LastOrder | null
  } catch {
    return null
  }
}

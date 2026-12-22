import { contentId, useStoreEvent } from './pixels'

/** Once for each product or pack page. */
export function useViewContent(
  item: { kind: 'product' | 'pack'; id: number; price: string } | undefined,
) {
  const price = Number(item?.price)
  useStoreEvent(
    item ? contentId(item) : '',
    item
      ? {
          name: 'ViewContent',
          contents: [{ id: contentId(item), quantity: 1, price }],
          value: price,
        }
      : null,
  )
}

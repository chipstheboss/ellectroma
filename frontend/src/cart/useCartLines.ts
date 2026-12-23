import { useQueries } from '@tanstack/react-query'
import { isNotFound } from '../api/client'
import { packQuery, productQuery, type Pack, type ProductDetail } from '../api/queries'
import { useLocale } from '../i18n'
import { useCart } from './cart'

/** Something that can be ordered, with its current price. */
export interface Line {
  kind: 'product' | 'pack'
  id: number
  slug: string
  name: string
  price: string
  quantity: number
  photo?: string | null
  /** Drawing shown without a photo. */
  art?: string
}

/** The cart joined with current names, prices and availability. */
export function useCartLines() {
  const { locale } = useLocale()
  const items = useCart()
  const results = useQueries({
    queries: items.map((item) => {
      const options =
        item.kind === 'pack'
          ? packQuery(item.slug, locale)
          : productQuery(item.slug, locale)
      return {
        queryKey: options.queryKey as readonly unknown[],
        queryFn: options.queryFn as never,
      }
    }),
  })

  const rows = items.map((item, index) => {
    const { data, error } = results[index]
    const found = data as
      | Pick<ProductDetail, 'id' | 'name' | 'price' | 'in_stock' | 'images' | 'category'>
      | Pack
      | undefined
    return {
      item,
      gone: isNotFound(error),
      inStock: found?.in_stock ?? false,
      line: found && {
        ...item,
        id: found.id,
        name: found.name,
        price: found.price,
        photo: 'images' in found ? found.images[0]?.small_url : found.small_image,
        art: 'category' in found ? found.category.slug : 'pack',
      },
    }
  })

  return {
    rows,
    lines: rows.flatMap((row): Line[] =>
      row.line && row.inStock ? [row.line] : [],
    ),
    isLoading: results.some((result) => result.isPending),
    isError: results.some(
      (result) => result.isError && !isNotFound(result.error),
    ),
    blocked: rows.some((row) => row.gone || (row.line && !row.inStock)),
    retry: () =>
      results.forEach((result) => result.isError && void result.refetch()),
  }
}

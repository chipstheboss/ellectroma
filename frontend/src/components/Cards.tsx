import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Pack, Product, Review } from '../api/queries'
import { useLocale } from '../i18n'
import { Picture } from './Art'
import { Price, Skeleton, Stars, Stock } from './ui'

type Level = 'h2' | 'h3'

/** White card of a product or a pack: photo, name, price, stock and one button. */
function ItemCard({
  item,
  path,
  photo,
  label,
  level: Heading = 'h3',
}: {
  item: Pick<Product, 'name' | 'price' | 'old_price' | 'in_stock'>
  path: string
  photo: ReactNode
  label?: string
  level?: Level
}) {
  const { t, to } = useLocale()
  return (
    <article className="card card-lift flex h-full flex-col overflow-hidden">
      {photo}
      {label && (
        <p className="absolute start-3 top-3 rounded-full bg-white px-3 py-1 text-sm font-medium text-navy">
          {label}
        </p>
      )}
      <div className="flex grow flex-col p-3 sm:p-4">
        <Heading className="text-base font-medium">
          <Link className="card-link" to={to(path)}>
            {item.name}
          </Link>
        </Heading>
        <div className="mt-auto pt-2">
          <Price className="text-xl" amount={item.price} old={item.old_price} />
          <Stock className="mt-1" inStock={item.in_stock} />
        </div>
        {item.in_stock && (
          <Link
            className="btn btn-primary relative z-10 mt-3 px-2"
            to={to(`${path}#order`)}
            aria-label={`${t.orderNow}: ${item.name}`}
          >
            {t.orderNow}
          </Link>
        )}
      </div>
    </article>
  )
}

export function ProductCard({
  product,
  level,
  label,
  sizes = '(min-width: 640px) 288px, 60vw',
}: {
  product: Product
  level?: Level
  label?: string
  sizes?: string
}) {
  return (
    <ItemCard
      item={product}
      path={`/product/${product.slug}`}
      label={label}
      level={level}
      photo={
        <Picture
          className="aspect-square bg-image"
          src={product.images[0]?.url}
          small={product.images[0]?.small_url}
          sizes={sizes}
          kind={product.category.slug}
        />
      }
    />
  )
}

/** The full width of the page, or beside the filters. */
const grids = {
  page: { columns: 'grid-cols-2 md:grid-cols-4', sizes: '(min-width: 1280px) 293px, (min-width: 768px) 24vw, 46vw' },
  aside: { columns: 'grid-cols-2 md:grid-cols-3', sizes: '(min-width: 1280px) 312px, (min-width: 768px) 32vw, 46vw' },
}

/** Use h2 when the grid comes straight after the page title. */
export function ProductGrid({
  products,
  level,
  space = 'page',
}: {
  products: Product[]
  level?: Level
  space?: keyof typeof grids
}) {
  return (
    <ul className={`grid gap-3 sm:gap-shelf ${grids[space].columns}`}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} level={level} sizes={grids[space].sizes} />
        </li>
      ))}
    </ul>
  )
}

/** The same grid while it loads, so the page does not jump. */
export function GridSkeleton({ count, space = 'page' }: { count: number; space?: keyof typeof grids }) {
  return (
    <div className={`grid gap-3 sm:gap-shelf ${grids[space].columns}`}>
      <Skeleton count={count} className="aspect-1/2 sm:aspect-3/5" />
    </div>
  )
}

/** Wide card: the photo beside what the pack contains. */
export function PackCard({ pack }: { pack: Pack }) {
  const { t, to } = useLocale()
  return (
    <article className="card card-lift flex h-full flex-col overflow-hidden sm:flex-row">
      <Picture
        className="aspect-4/3 shrink-0 bg-image sm:aspect-square sm:w-1/2"
        src={pack.image}
        small={pack.small_image}
        sizes="(min-width: 1280px) 306px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        kind="pack"
      />
      <div className="flex grow flex-col gap-3 p-5 sm:justify-center">
        <h3 className="text-section">
          <Link className="card-link" to={to(`/pack/${pack.slug}`)}>
            {pack.name}
          </Link>
        </h3>
        <PackContents pack={pack} />
        <div>
          <Price className="text-2xl" amount={pack.price} old={pack.old_price} />
          <Stock className="mt-1" inStock={pack.in_stock} />
        </div>
        {pack.in_stock && (
          <Link
            className="btn btn-primary relative z-10"
            to={to(`/pack/${pack.slug}#order`)}
            aria-label={`${t.orderNow}: ${pack.name}`}
          >
            {t.orderNow}
          </Link>
        )}
      </div>
    </article>
  )
}

function PackContents({ pack }: { pack: Pack }) {
  const { t } = useLocale()
  return (
    <div>
      <p className="text-sm">{t.packContains}</p>
      <ul className="mt-1 flex flex-col gap-1 text-navy">
        {pack.items.map((item) => (
          <li key={item.slug} className="flex gap-2">
            <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-mint-strong" />
            <span>
              {item.name}
              {item.quantity > 1 && <> <bdi dir="ltr">×{item.quantity}</bdi></>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ReviewCard({
  review,
  showProduct,
}: {
  review: Review
  showProduct?: boolean
}) {
  const { locale } = useLocale()
  const date = new Date(review.created_at)
  return (
    <article className="card flex h-full flex-col gap-2 p-5">
      <Stars rating={review.rating} />
      {review.comment && (
        <p dir="auto" className="whitespace-pre-line text-navy">
          {review.comment}
        </p>
      )}
      <p className="mt-auto text-sm">
        <bdi className="font-medium text-navy">{review.customer_name}</bdi>
        {' · '}
        <time dateTime={review.created_at}>
          {date.toLocaleDateString(
            locale === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA',
            { dateStyle: 'medium' },
          )}
        </time>
      </p>
      {showProduct && <p className="text-sm">{review.product.name}</p>}
    </article>
  )
}

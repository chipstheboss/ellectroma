import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Pack, Product, Review } from '../api/queries'
import { dateLocales, useLocale } from '../i18n'
import { Art, Picture } from './Art'
import { cartPanel } from '../cart/panel'
import { AddButton } from './Suggestions'
import { Price, Skeleton, Stars, Stock } from './ui'

type Level = 'h2' | 'h3'

/** White card of a product or a pack: photo, name, price, stock and one button. */
function ItemCard({
  item,
  slug,
  path,
  photo,
  label,
  reasons = [],
  level: Heading = 'h3',
}: {
  item: Pick<Product, 'name' | 'price' | 'old_price' | 'in_stock'>
  slug: string
  path: string
  photo: ReactNode
  label?: string
  reasons?: string[]
  level?: Level
}) {
  const { t, to } = useLocale()
  return (
    <article className="card card-lift flex h-full flex-col overflow-hidden">
      <div className="relative">
        {photo}
        {item.in_stock && (
          // On the photo: two buttons side by side do not fit in a card on small phones.
          <div className="absolute end-2 bottom-2 z-10 sm:end-3 sm:bottom-3">
            <AddButton
              kind="product"
              slug={slug}
              name={item.name}
              onAdded={cartPanel.open}
              className="btn-icon rounded-full shadow-card"
            />
          </div>
        )}
      </div>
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
        {reasons.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1 text-sm text-navy">
            {reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-mint-strong" />
                {reason}
              </li>
            ))}
          </ul>
        )}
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
  reasons,
  sizes = '(min-width: 640px) 288px, 60vw',
}: {
  product: Product
  level?: Level
  label?: string
  /** Why the guide suggests it. */
  reasons?: string[]
  sizes?: string
}) {
  return (
    <ItemCard
      item={product}
      slug={product.slug}
      path={`/product/${product.slug}`}
      label={label}
      reasons={reasons}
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
        <li key={product.id} className="reveal">
          <ProductCard product={product} level={level} sizes={grids[space].sizes} />
        </li>
      ))}
    </ul>
  )
}

const sketches = ['headphones', 'smartwatches', 'earbuds', 'power-banks']

/** A card being prepared: its product draws itself, a different one in each card. */
export function CardSkeleton({ index }: { index: number }) {
  return (
    <div aria-hidden="true" className="card flex h-full flex-col overflow-hidden">
      <div className="grid aspect-square place-items-center bg-image">
        <div className="sketch w-3/4" style={{ animationDelay: `${(index % 4) * 200}ms` }}>
          <Art kind={sketches[index % sketches.length]} />
        </div>
      </div>
      <div className="flex grow flex-col gap-3 p-3 sm:p-4">
        <div className="skeleton h-4 w-4/5 rounded-full" />
        <div className="skeleton h-6 w-2/5 rounded-full" />
        <div className="skeleton mt-6 h-12 rounded-control" />
      </div>
    </div>
  )
}

/** The same grid while it loads, so the page does not jump. */
export function GridSkeleton({ count, space = 'page' }: { count: number; space?: keyof typeof grids }) {
  return (
    <div className={`grid gap-3 sm:gap-shelf ${grids[space].columns}`}>
      <Skeleton count={0} />
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} index={index} />
      ))}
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
  const { t, locale } = useLocale()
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
            dateLocales[locale],
            { dateStyle: 'medium' },
          )}
        </time>
      </p>
      {showProduct && <p className="text-sm">{review.product.name}</p>}
      {review.from_store && <p className="text-sm">{t.reviewFromStore}</p>}
    </article>
  )
}

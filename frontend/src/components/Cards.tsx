import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Pack, Product, Review } from '../api/queries'
import { useLocale } from '../i18n'
import { Picture } from './Art'
import { Price, Stars } from './ui'

/** A short fact on a card, such as "Pack". */
function Label({ children }: { children: string }) {
  return (
    <p className="w-fit rounded-full bg-mint-soft px-3 py-1 text-sm font-medium text-navy">
      {children}
    </p>
  )
}

type Level = 'h2' | 'h3'

/** White card of a product or a pack: photo, name, price and one button. */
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
    <article className="card card-lift flex h-full flex-col gap-3 p-3 sm:p-4">
      {photo}
      {item.in_stock ? label && <Label>{label}</Label> : <Label>{t.outOfStock}</Label>}
      <Heading className="text-base font-medium sm:text-lg">
        <Link className="card-link" to={to(path)}>
          {item.name}
        </Link>
      </Heading>
      <Price className="mt-auto text-lg sm:text-xl" amount={item.price} old={item.old_price} />
      {item.in_stock && (
        <Link
          className="btn btn-primary relative z-10 px-3"
          to={to(`${path}#order`)}
          aria-label={`${t.orderNow}: ${item.name}`}
        >
          {t.orderNow}
        </Link>
      )}
    </article>
  )
}

export function ProductCard({
  product,
  level,
  label,
  sizes = '(min-width: 640px) 256px, 70vw',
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
          src={product.images[0]?.url}
          small={product.images[0]?.small_url}
          sizes={sizes}
          kind={product.category.slug}
        />
      }
    />
  )
}

/** Use h2 when the grid comes straight after the page title. */
export function ProductGrid({ products, level }: { products: Product[]; level?: Level }) {
  return (
    <ul className="grid grid-cols-2 gap-shelf lg:grid-cols-3">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            level={level}
            sizes="(min-width: 1024px) 264px, 45vw"
          />
        </li>
      ))}
    </ul>
  )
}

const tints = ['bg-mint-soft', 'bg-sky-soft', 'bg-sand', 'on-navy bg-navy']

/** Tall card on a soft colour: name and price first, then a large photo. */
export function TallCard({ product, index }: { product: Product; index: number }) {
  const { t, to } = useLocale()
  const tint = tints[index % tints.length]
  const isNavy = tint.includes('on-navy')
  return (
    <article className={`card card-lift flex h-full flex-col gap-6 overflow-hidden ${tint}`}>
      <div className="px-6 pt-6">
        <h3 className={`text-xl ${isNavy ? 'text-white' : ''}`}>
          <Link className="card-link" to={to(`/product/${product.slug}`)}>
            {product.name}
          </Link>
        </h3>
        <Price className="mt-1 text-lg" amount={product.price} old={product.old_price} />
        {!product.in_stock && (
          <p className={`text-sm font-medium ${isNavy ? 'text-white' : 'text-navy'}`}>
            {t.outOfStock}
          </p>
        )}
      </div>
      <Picture
        className="mt-auto aspect-square"
        src={product.images[0]?.url}
        small={product.images[0]?.small_url}
        sizes="(min-width: 640px) 320px, 75vw"
        kind={product.category.slug}
      />
    </article>
  )
}

export function PackCard({ pack }: { pack: Pack }) {
  const { t } = useLocale()
  return (
    <ItemCard
      item={pack}
      path={`/pack/${pack.slug}`}
      label={t.pack}
      photo={
        <Picture
          src={pack.image}
          small={pack.small_image}
          sizes="(min-width: 640px) 256px, 70vw"
          kind="pack"
        />
      }
    />
  )
}

export function PackFeature({ pack }: { pack: Pack }) {
  const { t, to } = useLocale()
  return (
    <article className="card card-lift flex h-full flex-col overflow-hidden bg-mint-soft sm:flex-row">
      <Picture
        className="aspect-square sm:aspect-auto sm:w-1/2"
        src={pack.image}
        small={pack.small_image}
        sizes="(min-width: 1280px) 370px, (min-width: 640px) 33vw, 85vw"
        kind="pack"
      />
      <div className="flex flex-col items-start gap-4 p-6 sm:w-1/2 sm:justify-center lg:p-10">
        <h3 className="text-section lg:text-section-lg">
          <Link className="card-link" to={to(`/pack/${pack.slug}`)}>
            {pack.name}
          </Link>
        </h3>
        <PackContents pack={pack} />
        <Price className="text-2xl" amount={pack.price} old={pack.old_price} />
        {pack.in_stock ? (
          <Link
            className="btn btn-primary relative z-10"
            to={to(`/pack/${pack.slug}#order`)}
            aria-label={`${t.orderNow}: ${pack.name}`}
          >
            {t.orderNow}
          </Link>
        ) : (
          <p className="font-medium text-navy">{t.outOfStock}</p>
        )}
      </div>
    </article>
  )
}

export function PackContents({ pack }: { pack: Pack }) {
  const { t } = useLocale()
  return (
    <div>
      <p className="text-sm">{t.packContains}</p>
      <ul className="list-disc ps-5">
        {pack.items.map((item) => (
          <li key={item.slug}>
            {item.name}
            {item.quantity > 1 && <> <bdi dir="ltr">×{item.quantity}</bdi></>}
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

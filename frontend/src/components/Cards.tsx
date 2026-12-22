import { Link } from 'react-router'
import type { Pack, Product, Review } from '../api/queries'
import { useLocale } from '../i18n'
import { Picture } from './Art'
import { Price, Stars } from './ui'

const cardClass =
  'card group relative flex h-full flex-col gap-3 p-3 transition-shadow hover:shadow-lg hover:shadow-navy/10 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy'
// Stretches the link over the whole card.
const linkClass = 'outline-none after:absolute after:inset-0 after:rounded-3xl'

function OutOfStock() {
  const { t } = useLocale()
  return <p className="text-sm font-medium">{t.outOfStock}</p>
}

type Level = 'h2' | 'h3'

export function ProductCard({ product, level: Heading = 'h3' }: { product: Product; level?: Level }) {
  const { to } = useLocale()
  return (
    <article className={cardClass}>
      <Picture
        src={product.images[0]?.url}
        small={product.images[0]?.small_url}
        sizes="(min-width: 1024px) 264px, 45vw"
        kind={product.category.slug}
      />
      <div className="flex grow flex-col gap-1 px-1 pb-1">
        <Heading className="text-base font-medium">
          <Link className={linkClass} to={to(`/product/${product.slug}`)}>
            {product.name}
          </Link>
        </Heading>
        <Price
          className="mt-auto text-lg"
          amount={product.price}
          old={product.old_price}
        />
        {!product.in_stock && <OutOfStock />}
      </div>
    </article>
  )
}

/** Use h2 when the grid comes straight after the page title. */
export function ProductGrid({ products, level }: { products: Product[]; level?: Level }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} level={level} />
        </li>
      ))}
    </ul>
  )
}

export function PackCard({ pack }: { pack: Pack }) {
  const { t, to } = useLocale()
  return (
    <article className={`${cardClass} sm:flex-row sm:gap-5`}>
      <div className="sm:w-2/5">
        <Picture
          src={pack.image}
          small={pack.small_image}
          sizes="(min-width: 640px) 220px, 90vw"
          kind="pack"
        />
      </div>
      <div className="flex grow flex-col gap-2 p-2 sm:py-4">
        <h3 className="text-xl">
          <Link className={linkClass} to={to(`/pack/${pack.slug}`)}>
            {pack.name}
          </Link>
        </h3>
        <PackContents pack={pack} />
        <Price
          className="mt-auto text-xl"
          amount={pack.price}
          old={pack.old_price}
        />
        {!pack.in_stock && (
          <p className="text-sm font-medium">{t.outOfStock}</p>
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

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { isNotFound } from '../api/client'
import {
  productQuery,
  productsQuery,
  reviewsQuery,
  type ProductDetail,
} from '../api/queries'
import { Picture } from '../components/Art'
import { ProductCard, ReviewCard } from '../components/Cards'
import { Benefits, Details, DetailsBlock } from '../components/Details'
import { OrderPanel } from '../components/OrderPanel'
import { ProductShelf } from '../components/ProductShelf'
import {
  LoadError,
  NotFound,
  PageMeta,
  Price,
  Section,
  Skeleton,
  Stars,
  Text,
} from '../components/ui'
import { TO_FILL } from '../config/business'
import { fill, useLocale } from '../i18n'
import { useViewContent } from '../useViewContent'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { locale } = useLocale()
  const { data: product, error, isPending, refetch } = useQuery(productQuery(slug, locale))

  if (isPending) {
    return (
      <div className="shell grid gap-6 py-6 lg:grid-cols-2">
        <Skeleton count={2} className="h-96" />
      </div>
    )
  }
  if (isNotFound(error)) return <NotFound />
  if (!product) return <LoadError onRetry={() => void refetch()} />

  // The key gives each product its own quantity, photo and form.
  return <Product key={product.slug} product={product} />
}

function Product({ product }: { product: ProductDetail }) {
  const { t, locale, months } = useLocale()
  useViewContent({ ...product, kind: 'product' })
  const reviews = useQuery(
    reviewsQuery({ product: product.slug, per_page: 12 }, locale),
  )
  const others = useQuery(productsQuery({ per_page: 12 }, locale))

  // Same category first.
  const related = (others.data?.data ?? [])
    .filter((item) => item.slug !== product.slug)
    .sort(
      (a, b) =>
        Number(b.category.slug === product.category.slug) -
        Number(a.category.slug === product.category.slug),
    )
    .slice(0, 4)

  const warranty =
    product.warranty_months === null
      ? TO_FILL
      : product.warranty_months === 0
        ? t.noWarranty
        : months(product.warranty_months)

  return (
    <>
      <PageMeta title={product.name} description={product.description ?? undefined} />
      <div className="shell grid gap-x-10 gap-y-8 py-6 lg:py-10 lg:grid-cols-gallery lg:grid-rows-gallery">
        <Gallery product={product} />

        <div className="flex flex-col gap-5 lg:row-span-2">
          <div>
            <h1 className="text-section sm:text-section-lg">{product.name}</h1>
            {product.rating_average !== null && (
              <a href="#reviews" className="mt-2 inline-flex items-center gap-2">
                <Stars rating={product.rating_average} />
                <span className="text-sm">
                  {fill(t.reviewsCount, { n: product.reviews_count })}
                </span>
              </a>
            )}
            <Price
              className="mt-2 text-3xl"
              amount={product.price}
              old={product.old_price}
            />
          </div>
          <Benefits
            items={[
              t.benefitCod,
              t.benefitFee,
              product.warranty_months === 0
                ? t.noWarranty
                : fill(t.benefitWarranty, { n: warranty }),
            ]}
          />
          <OrderPanel item={{ ...product, kind: 'product' }} inStock={product.in_stock} />
        </div>

        <Details>
          <DetailsBlock title={t.description}>
            <p className="whitespace-pre-line">
              <Text>{product.description ?? TO_FILL}</Text>
            </p>
          </DetailsBlock>
          <DetailsBlock title={t.specs}>
            {product.specs.length > 0 ? (
              <dl>
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex justify-between gap-4 border-b border-line py-2 last:border-0"
                  >
                    <dt>{spec.label}</dt>
                    <dd className="text-end font-medium text-navy">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <Text>{TO_FILL}</Text>
            )}
          </DetailsBlock>
          <DetailsBlock title={t.boxContents}>
            <p className="whitespace-pre-line">
              <Text>{product.box_contents ?? TO_FILL}</Text>
            </p>
          </DetailsBlock>
          <DetailsBlock title={t.warranty}>
            <p>
              <Text>{warranty}</Text>
            </p>
          </DetailsBlock>
        </Details>
      </div>

      <div id="reviews">
        <Section title={t.reviewsTitle}>
          {reviews.isPending ? (
            <Skeleton className="h-32" />
          ) : reviews.isError ? (
            <LoadError onRetry={() => void reviews.refetch()} />
          ) : reviews.data.data.length === 0 ? (
            <p>{t.reviewsNone}</p>
          ) : (
            <>
              <p className="-mt-4 mb-6">{t.reviewsNote}</p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {reviews.data.data.map((review, index) => (
                  <li key={index}>
                    <ReviewCard review={review} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      </div>

      {related.length > 0 && (
        <ProductShelf title={t.related}>
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </ProductShelf>
      )}
    </>
  )
}

function Gallery({ product }: { product: ProductDetail }) {
  const { t } = useLocale()
  const [selected, setSelected] = useState(0)
  const image = product.images[selected]

  return (
    <div>
      <Picture
        eager
        src={image?.url}
        small={image?.small_url}
        sizes="(min-width: 1280px) 650px, (min-width: 1024px) 50vw, calc(100vw - 32px)"
        alt={image?.alt}
        kind={product.category.slug}
      />
      {!image && <p className="mt-2 text-center text-sm">{t.noPhoto}</p>}
      {product.images.length > 1 && (
        <ul aria-label={t.photos} className="mt-3 flex gap-3 overflow-x-auto p-1">
          {product.images.map((item, index) => (
            <li key={item.url} className="shrink-0">
              <button
                type="button"
                aria-label={fill(t.photo, { n: index + 1 })}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                className="block size-16 overflow-hidden rounded-control border-2 border-line aria-pressed:border-navy"
              >
                <img src={item.small_url} alt="" width={64} height={64} className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

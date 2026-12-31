import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { isNotFound } from '../api/client'
import {
  productQuery,
  productsQuery,
  reviewsQuery,
  type ProductDetail,
} from '../api/queries'
import { ProductCard, ReviewCard } from '../components/Cards'
import { Benefits, Details, DetailsBlock } from '../components/Details'
import { Gallery } from '../components/Gallery'
import { PageLoader } from '../components/Motion'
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
  Stock,
} from '../components/ui'
import { fill, useLocale } from '../i18n'
import { useViewContent } from '../useViewContent'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { locale } = useLocale()
  const { data: product, error, isPending, refetch } = useQuery(productQuery(slug, locale))

  if (isPending) {
    return (
      <PageLoader />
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

  // Null means not decided yet: nothing is shown. 0 means no warranty.
  const warranty = product.warranty_months ? months(product.warranty_months) : null
  const noWarranty = product.warranty_months === 0
  const hasDetails =
    product.description || product.specs.length > 0 || product.box_contents || product.warranty_months !== null

  return (
    <>
      <PageMeta title={product.name} description={product.description ?? undefined} />
      <div className="shell grid gap-x-10 gap-y-5 pt-4 lg:gap-y-8 lg:pt-8 lg:grid-cols-gallery lg:grid-rows-gallery">
        <Gallery photos={product.images} kind={product.category.slug} />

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
              className="mt-1 text-3xl"
              amount={product.price}
              old={product.old_price}
            />
            <Stock className="mt-2" inStock={product.in_stock} />
          </div>
          <Benefits
            items={[
              t.benefitCod,
              t.benefitFee,
              ...(noWarranty ? [t.noWarranty] : []),
              ...(warranty ? [fill(t.benefitWarranty, { n: warranty })] : []),
            ]}
          />
          <OrderPanel item={{ ...product, kind: 'product' }} inStock={product.in_stock} />
        </div>

        {hasDetails && (
          <Details>
            {product.description && (
              <DetailsBlock title={t.description}>
                <p className="whitespace-pre-line">{product.description}</p>
              </DetailsBlock>
            )}
            {product.specs.length > 0 && (
              <DetailsBlock title={t.specs}>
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
              </DetailsBlock>
            )}
            {product.box_contents && (
              <DetailsBlock title={t.boxContents}>
                <p className="whitespace-pre-line">{product.box_contents}</p>
              </DetailsBlock>
            )}
            {(warranty || noWarranty) && (
              <DetailsBlock title={t.warranty}>
                <p>{warranty ? fill(t.warrantyLength, { n: warranty }) : t.noWarranty}</p>
              </DetailsBlock>
            )}
          </Details>
        )}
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

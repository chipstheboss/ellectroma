import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { isNotFound } from '../api/client'
import { packQuery } from '../api/queries'
import { Benefits, Details, DetailsBlock } from '../components/Details'
import { Gallery } from '../components/Gallery'
import { OrderPanel } from '../components/OrderPanel'
import { LoadError, NotFound, PageMeta, Price, Skeleton, Stock, Text } from '../components/ui'
import { TO_FILL } from '../config/business'
import { useLocale } from '../i18n'
import { useViewContent } from '../useViewContent'

export function PackPage() {
  const { slug = '' } = useParams()
  const { t, to, locale } = useLocale()
  const { data: pack, error, isPending, refetch } = useQuery(packQuery(slug, locale))
  useViewContent(pack && { ...pack, kind: 'pack' })

  if (isPending) {
    return (
      <div className="shell grid gap-6 pt-4 lg:grid-cols-2 lg:pt-8">
        <Skeleton count={2} className="aspect-square" />
      </div>
    )
  }
  if (isNotFound(error)) return <NotFound />
  if (!pack) return <LoadError onRetry={() => void refetch()} />

  return (
    <div
      key={pack.slug}
      className="shell grid gap-x-10 gap-y-5 pt-4 lg:gap-y-8 lg:pt-8 lg:grid-cols-gallery lg:grid-rows-gallery"
    >
      <PageMeta title={pack.name} description={pack.description ?? undefined} />
      <Gallery
        kind="pack"
        photos={
          pack.image
            ? [{ url: pack.image, small_url: pack.small_image ?? pack.image, alt: pack.name }]
            : []
        }
      />
      <div className="flex flex-col gap-5 lg:row-span-2">
        <div>
          <h1 className="text-section sm:text-section-lg">{pack.name}</h1>
          <Price className="mt-1 text-3xl" amount={pack.price} old={pack.old_price} />
          <Stock className="mt-2" inStock={pack.in_stock} />
        </div>
        <Benefits items={[t.benefitCod, t.benefitFee]} />
        <OrderPanel item={{ ...pack, kind: 'pack' }} inStock={pack.in_stock} />
      </div>
      <Details>
        <DetailsBlock title={t.packContains}>
          <ul className="flex flex-col gap-2">
            {pack.items.map((item) => (
              <li key={item.slug}>
                <Link className="link" to={to(`/product/${item.slug}`)}>
                  {item.name}
                </Link>
                {item.quantity > 1 && <> <bdi dir="ltr">×{item.quantity}</bdi></>}
              </li>
            ))}
          </ul>
        </DetailsBlock>
        <DetailsBlock title={t.description}>
          <p className="whitespace-pre-line">
            <Text>{pack.description ?? TO_FILL}</Text>
          </p>
        </DetailsBlock>
      </Details>
    </div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { isNotFound } from '../api/client'
import { packQuery } from '../api/queries'
import { Picture } from '../components/Art'
import { Benefits, Details, DetailsBlock } from '../components/Details'
import { OrderPanel } from '../components/OrderPanel'
import { LoadError, NotFound, PageMeta, Price, Skeleton, Text } from '../components/ui'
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
      <div className="shell grid gap-6 py-6 lg:grid-cols-2">
        <Skeleton count={2} className="h-96" />
      </div>
    )
  }
  if (isNotFound(error)) return <NotFound />
  if (!pack) return <LoadError onRetry={() => void refetch()} />

  return (
    <div
      key={pack.slug}
      className="shell grid gap-x-10 gap-y-8 py-6 lg:py-10 lg:grid-cols-gallery lg:grid-rows-gallery"
    >
      <PageMeta title={pack.name} description={pack.description ?? undefined} />
      <div>
        <Picture
          eager
          src={pack.image}
          small={pack.small_image}
          sizes="(min-width: 1280px) 650px, (min-width: 1024px) 50vw, calc(100vw - 32px)"
          alt={pack.name}
          kind="pack"
        />
        {!pack.image && <p className="mt-2 text-center text-sm">{t.noPhoto}</p>}
      </div>
      <div className="flex flex-col gap-5 lg:row-span-2">
        <div>
          <h1 className="text-section sm:text-section-lg">{pack.name}</h1>
          <Price className="mt-2 text-3xl" amount={pack.price} old={pack.old_price} />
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

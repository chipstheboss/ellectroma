import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { categoriesQuery, packsQuery, productsQuery } from '../api/queries'
import { Picture } from '../components/Art'
import { GridSkeleton, PackCard, ProductCard, ProductGrid } from '../components/Cards'
import { ProductShelf } from '../components/ProductShelf'
import { LoadError, PageMeta, Price, Section, Skeleton, Text } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsApp'
import { business } from '../config/business'
import { useLocale } from '../i18n'

export function HomePage() {
  const { t, to, locale } = useLocale()
  const sold = useQuery(productsQuery({ sort: 'best_selling', per_page: 4 }, locale))
  const newest = useQuery(productsQuery({ per_page: 8 }, locale))
  const categories = useQuery(categoriesQuery(locale))
  const packs = useQuery(packsQuery(locale))

  // Called best sellers only when there are real sales behind it.
  const hasSales = Boolean(sold.data?.data.length)
  const products = (hasSales ? sold : newest).data?.data ?? []
  const news = newest.data?.data ?? []
  // Keep the same choice as PageService.php, which preloads this photo.
  const hero = products.find((product) => product.in_stock) ?? products[0]
  const isLoading = sold.isPending || (!hasSales && newest.isPending)
  const seeAll = (
    <Link className="link inline-flex min-h-11 items-center" to={to('/products')}>
      {t.seeAll}
    </Link>
  )

  return (
    <>
      <PageMeta />
      <section className="shell pt-4 lg:pt-8">
        <div className="on-navy grid grid-cols-[1fr_44%] items-end overflow-hidden rounded-card bg-navy text-white md:grid-cols-[1fr_auto]">
          <div className="col-span-2 p-5 pb-4 md:col-span-1 md:p-8 md:pb-0 lg:px-14">
            <h1 className="text-hero text-white md:text-hero-md lg:text-hero-lg">{t.heroTitle}</h1>
            <p className="mt-2 max-w-prose text-white/85 lg:mt-4 lg:text-lg">{t.heroText}</p>
          </div>
          <div className="flex flex-col items-start gap-3 self-center p-5 pt-0 md:self-start md:p-8 md:pt-6 lg:px-14">
            {hero && (
              <div>
                <p className="font-medium lg:text-lg">{hero.name}</p>
                <Price className="text-2xl lg:text-3xl" amount={hero.price} old={hero.old_price} />
              </div>
            )}
            <Link
              className="btn btn-primary px-5 lg:min-h-14 lg:px-10 lg:text-lg"
              to={to(hero ? `/product/${hero.slug}` : '/products')}
            >
              {hero ? t.orderNow : t.browse}
            </Link>
          </div>
          <div className="self-end overflow-hidden rounded-ss-card md:col-start-2 md:row-span-2 md:row-start-1 md:min-h-hero md:w-hero md:self-stretch md:rounded-none lg:min-h-hero-lg lg:w-hero-lg">
            {isLoading ? (
              <Skeleton className="aspect-square md:aspect-auto md:h-full" />
            ) : (
              hero && (
                <Picture
                  eager
                  className="aspect-square bg-image md:aspect-auto md:h-full"
                  src={hero.images[0]?.url}
                  small={hero.images[0]?.small_url}
                  sizes="(min-width: 1024px) 480px, (min-width: 768px) 352px, 44vw"
                  alt={hero.images[0]?.alt}
                  kind={hero.category.slug}
                />
              )
            )}
          </div>
        </div>
      </section>

      {categories.isError ? (
        <LoadError onRetry={() => void categories.refetch()} />
      ) : (
        <ProductShelf title={t.categories} size="category" loading={categories.isPending}>
          {categories.data?.map((category) => (
            <Link
              key={category.slug}
              to={to(`/category/${category.slug}`)}
              className="card card-lift flex h-full flex-col overflow-hidden text-center font-medium text-navy lg:flex-row lg:items-center lg:text-start"
            >
              <Picture
                className="aspect-square bg-image lg:w-28 lg:shrink-0"
                src={
                  category.image ??
                  news.find((item) => item.category.slug === category.slug && item.images[0])
                    ?.images[0].small_url
                }
                kind={category.slug}
              />
              <span className="my-auto px-2 py-3 lg:px-4">{category.name}</span>
            </Link>
          ))}
        </ProductShelf>
      )}

      {newest.isError ? (
        <LoadError onRetry={() => void newest.refetch()} />
      ) : (
        (newest.isPending || news.length > 0) && (
          <Section title={t.newProducts} action={seeAll}>
            {newest.isPending ? <GridSkeleton count={8} /> : <ProductGrid products={news} />}
          </Section>
        )
      )}

      {packs.isError ? (
        <LoadError onRetry={() => void packs.refetch()} />
      ) : (
        packs.data?.length !== 0 && (
          <Section title={t.packs}>
            <ul className="grid gap-shelf lg:grid-cols-2">
              {packs.isPending ? (
                <Skeleton count={2} className="h-72" />
              ) : (
                packs.data?.map((pack) => (
                  <li key={pack.id}>
                    <PackCard pack={pack} />
                  </li>
                ))
              )}
            </ul>
          </Section>
        )
      )}

      {hasSales && (
        <ProductShelf title={t.bestSellers} action={seeAll}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} label={t.bestSeller} />
          ))}
        </ProductShelf>
      )}

      <Section title={t.whyTitle}>
        {/* Three reasons, or four once the WhatsApp number is known: no card is ever left alone. */}
        <ul className={`grid gap-3 sm:gap-shelf ${business.whatsapp ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'}`}>
          <Reason
            title={t.whyCodTitle}
            text={t.whyCodText}
            icon="M3 7h18v10H3ZM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM6 10v4M18 10v4"
          />
          <Reason
            title={t.whyDeliveryTitle}
            text={t.whyDeliveryText}
            icon="M2 6h12v10H2ZM14 10h4l4 3v3h-8M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"
          >
            <Link className="link inline-flex min-h-11 items-center" to={to('/delivery')}>
              {t.deliveryCities}
            </Link>
          </Reason>
          <Reason
            title={t.returns}
            text={t.whyReturnsText}
            icon="M4 9h11a5 5 0 0 1 0 10H8M8 5 4 9l4 4"
          >
            <Link className="link inline-flex min-h-11 items-center" to={to('/returns')}>
              {t.whyReturnsLink}
            </Link>
          </Reason>
          {business.whatsapp && (
            <Reason
              title={t.whatsapp}
              text={t.whyWhatsappText}
              icon="M21 11.500a8.500 8.500 0 0 1-12.500 7.500L3 21l2-5.500a8.500 8.500 0 1 1 16-4Z"
            >
              <WhatsAppLink className="link inline-flex min-h-11 items-center gap-2" />
            </Reason>
          )}
        </ul>
      </Section>

      <Section title={t.faqTitle} aside>
        <div className="card divide-y divide-line px-5 sm:px-8">
          {t.faq.map(({ q, a }) => (
            <details key={q} className="group">
              <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 text-lg font-medium text-navy [&::-webkit-details-marker]:hidden">
                {q}
                <svg
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                  className="size-5 shrink-0 fill-none stroke-navy transition-transform group-open:rotate-180"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="m5 8 5 5 5-5" />
                </svg>
              </summary>
              <p className="pb-5">
                <Text>{a}</Text>
              </p>
            </details>
          ))}
        </div>
      </Section>
    </>
  )
}

function Reason({
  title,
  text,
  icon,
  children,
}: {
  title: string
  text: string
  icon: string
  children?: ReactNode
}) {
  return (
    <li className="card flex gap-4 p-5 md:flex-col">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-12 shrink-0 rounded-control bg-mint fill-none stroke-navy p-3"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
      <div>
        <h3 className="text-lg">{title}</h3>
        <p className="mt-1">{text}</p>
        {children}
      </div>
    </li>
  )
}

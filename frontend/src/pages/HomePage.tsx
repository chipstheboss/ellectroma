import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { categoriesQuery, packsQuery, productsQuery } from '../api/queries'
import { Picture } from '../components/Art'
import { PackCard, PackFeature, ProductCard, TallCard } from '../components/Cards'
import { ProductShelf } from '../components/ProductShelf'
import { LoadError, PageMeta, Section, Skeleton, Text } from '../components/ui'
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
  const list = hasSales ? sold : newest
  const products = list.data?.data ?? []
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
      <section className="shell grid items-center gap-8 pt-8 md:grid-cols-2 lg:gap-10 lg:pt-12">
        <div className="flex flex-col items-start gap-5">
          <h1 className="text-hero lg:text-hero-lg">{t.heroTitle}</h1>
          <p className="max-w-prose text-lg lg:text-xl">{t.heroText}</p>
          <Link
            className="btn btn-primary min-h-14 px-10 text-lg"
            to={to(hero ? `/product/${hero.slug}` : '/products')}
          >
            {t.orderNow}
          </Link>
        </div>
        {isLoading ? (
          <div>
            <Skeleton className="aspect-square" />
          </div>
        ) : (
          hero && (
            <Picture
              eager
              src={hero.images[0]?.url}
              small={hero.images[0]?.small_url}
              sizes="(min-width: 1280px) 596px, (min-width: 768px) calc(50vw - 40px), calc(100vw - 32px)"
              alt={hero.images[0]?.alt}
              kind={hero.category.slug}
            />
          )
        )}
      </section>

      {categories.isError ? (
        <LoadError onRetry={() => void categories.refetch()} />
      ) : (
        <ProductShelf title={t.categories} size="category" loading={categories.isPending}>
          {categories.data?.map((category) => (
            <Link
              key={category.slug}
              to={to(`/category/${category.slug}`)}
              className="card card-lift flex h-full flex-col gap-3 p-3 text-center font-medium text-navy sm:p-4"
            >
              <Picture
                src={
                  category.image ??
                  news.find((item) => item.category.slug === category.slug && item.images[0])
                    ?.images[0].small_url
                }
                kind={category.slug}
              />
              <span className="my-auto">{category.name}</span>
            </Link>
          ))}
        </ProductShelf>
      )}

      {newest.isError ? (
        <LoadError onRetry={() => void newest.refetch()} />
      ) : (
        (newest.isPending || news.length > 0) && (
          <ProductShelf title={t.newProducts} size="tall" action={seeAll} loading={newest.isPending}>
            {news.map((product, index) => (
              <TallCard key={product.id} product={product} index={index} />
            ))}
          </ProductShelf>
        )
      )}

      {packs.isError ? (
        <LoadError onRetry={() => void packs.refetch()} />
      ) : (
        packs.data?.length !== 0 && (
          <ProductShelf title={t.packs} text={t.packsText} wideFirst loading={packs.isPending}>
            {packs.data?.map((pack, index) =>
              index === 0 ? (
                <PackFeature key={pack.id} pack={pack} />
              ) : (
                <PackCard key={pack.id} pack={pack} />
              ),
            )}
          </ProductShelf>
        )
      )}

      {/* When the newest products stand in for it, the row above already reports the error. */}
      {(isLoading || products.length > 0) && (
        <ProductShelf
          title={hasSales ? t.bestSellers : t.ourProducts}
          action={seeAll}
          loading={isLoading}
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              label={hasSales ? t.bestSeller : undefined}
            />
          ))}
        </ProductShelf>
      )}

      <Section title={t.whyTitle}>
        <ul className="grid gap-shelf sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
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

      <Section title={t.faqTitle}>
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
    <li className="card p-6">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-12 rounded-control bg-mint fill-none stroke-navy p-3"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
      <h3 className="mt-5 text-lg">{title}</h3>
      <p className="mt-1">{text}</p>
      {children}
    </li>
  )
}

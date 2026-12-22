import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import {
  categoriesQuery,
  packsQuery,
  productsQuery,
  reviewsQuery,
} from '../api/queries'
import { Art, Picture } from '../components/Art'
import { PackCard, ProductGrid, ReviewCard } from '../components/Cards'
import { LoadError, PageMeta, Price, Section, Skeleton, Text } from '../components/ui'
import { useLocale } from '../i18n'

export function HomePage() {
  const { t, to, locale } = useLocale()
  const sold = useQuery(productsQuery({ sort: 'best_selling', per_page: 4 }, locale))
  const newest = useQuery(productsQuery({ per_page: 8 }, locale))
  const categories = useQuery(categoriesQuery(locale))
  const packs = useQuery(packsQuery(locale))
  const reviews = useQuery(reviewsQuery({ per_page: 6 }, locale))

  // Called best sellers only when there are real sales behind it.
  const hasSales = Boolean(sold.data?.data.length)
  const list = hasSales ? sold : newest
  const products = list.data?.data ?? []
  const hero = products.find((product) => product.in_stock) ?? products[0]
  const isLoading = sold.isPending || (!hasSales && newest.isPending)

  return (
    <>
      <PageMeta />
      <section className="pt-4 sm:pt-6">
        <div className="shell">
          <div className="grid items-center gap-6 rounded-[2rem] bg-mint-soft p-5 sm:p-10 lg:grid-cols-2">
            <div className="flex flex-col items-start gap-4">
              <h1 className="text-3xl leading-tight sm:text-5xl sm:leading-tight">
                {t.heroTitle}
              </h1>
              <p className="max-w-prose text-lg">{t.heroText}</p>
              <Link className="btn btn-primary" to={to('/products')}>
                {t.browse}
              </Link>
            </div>
            {isLoading ? (
              <div>
                <Skeleton className="h-80 !bg-white" />
              </div>
            ) : (
              hero && (
                <div className="card mx-auto w-full max-w-sm p-4">
                  <Picture
                    eager
                    src={hero.images[0]?.url}
                    small={hero.images[0]?.small_url}
                    sizes="(min-width: 448px) 352px, calc(100vw - 104px)"
                    kind={hero.category.slug}
                  />
                  <p className="mt-4 text-sm">{t.heroProduct}</p>
                  <h2 className="text-xl">{hero.name}</h2>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <Price className="text-2xl" amount={hero.price} old={hero.old_price} />
                    <Link
                      className="btn btn-secondary"
                      to={to(`/product/${hero.slug}`)}
                    >
                      {t.viewProduct}
                    </Link>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      <Section title={t.categories}>
        {categories.isError ? (
          <LoadError onRetry={() => void categories.refetch()} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {categories.isPending ? (
              <Skeleton count={4} className="h-44" />
            ) : (
              categories.data.map((category) => (
                <li key={category.slug}>
                  <Link
                    to={to(`/category/${category.slug}`)}
                    className="card flex h-full flex-col items-center gap-3 p-5 text-center font-medium text-navy transition-colors hover:bg-mint-soft"
                  >
                    {category.image ? (
                      <img
                        src={category.image}
                        alt=""
                        loading="lazy"
                        width={96}
                        height={96}
                        className="size-24 rounded-2xl object-cover"
                      />
                    ) : (
                      <Art kind={category.slug} className="size-24" />
                    )}
                    {category.name}
                  </Link>
                </li>
              ))
            )}
          </ul>
        )}
      </Section>

      <Section
        title={hasSales ? t.bestSellers : t.ourProducts}
        action={
          <Link className="link" to={to('/products')}>
            {t.seeAll}
          </Link>
        }
      >
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            <Skeleton count={4} />
          </div>
        ) : list.isError ? (
          <LoadError onRetry={() => void list.refetch()} />
        ) : (
          <ProductGrid products={products} />
        )}
      </Section>

      {packs.data?.length !== 0 && (
        <Section title={t.packs} className="bg-mint-soft">
          <p className="-mt-4 mb-6">{t.packsText}</p>
          {packs.isError ? (
            <LoadError onRetry={() => void packs.refetch()} />
          ) : (
            <ul className="grid gap-4 lg:grid-cols-2">
              {packs.isPending ? (
                <Skeleton count={2} className="h-64 !bg-white" />
              ) : (
                packs.data.map((pack) => (
                  <li key={pack.id}>
                    <PackCard pack={pack} />
                  </li>
                ))
              )}
            </ul>
          )}
        </Section>
      )}

      <Section title={t.howTitle}>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            [t.how1Title, t.how1Text],
            [t.how2Title, t.how2Text],
            [t.how3Title, t.how3Text],
          ].map(([title, text], index) => (
            <li key={title} className="card p-6">
              <span
                aria-hidden="true"
                className="grid size-11 place-items-center rounded-full bg-mint text-lg font-semibold text-navy"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 text-lg">{title}</h3>
              <p className="mt-1">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {Boolean(reviews.data?.data.length) && (
        <Section title={t.reviewsTitle}>
          <p className="-mt-4 mb-6">{t.reviewsNote}</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.data?.data.map((review, index) => (
              <li key={index}>
                <ReviewCard review={review} showProduct />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t.faqTitle}>
        <div className="max-w-3xl divide-y divide-line border-y border-line">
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

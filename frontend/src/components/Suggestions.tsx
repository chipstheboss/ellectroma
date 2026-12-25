import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { recommendationsQuery, type Recommendations } from '../api/queries'
import { cart, useCart } from '../cart/cart'
import { fill, useLocale } from '../i18n'
import { Picture } from './Art'
import { Price } from './ui'

/** The API ranks the products from real orders and packs: see RecommendationService.php. */
function useSuggestions() {
  const { locale } = useLocale()
  const items = useCart()
  const slugs = (kind: 'product' | 'pack') =>
    items.filter((item) => item.kind === kind).map((item) => item.slug).sort()
  const products = slugs('product')
  const packs = slugs('pack')
  const { data } = useQuery(recommendationsQuery(products, packs, locale))
  // The previous answer stays while the next one loads: leave out what was just added.
  const offer = data?.pack_offer
  return {
    products: data?.products.filter(({ product }) => !products.includes(product.slug)) ?? [],
    offer:
      offer && !packs.includes(offer.pack.slug) && offer.pack.items.some((item) => products.includes(item.slug))
        ? offer
        : null,
    owned: products,
  }
}

/** Products to add with one press. Shows nothing when there is nothing to suggest. */
export function Suggestions({ limit, className }: { limit: number; className: string }) {
  const { t, to } = useLocale()
  const { products } = useSuggestions()
  const isEmpty = useCart().length === 0
  if (products.length === 0) return null

  return (
    <section aria-labelledby="suggestions">
      <h2 id="suggestions" className="text-xl">
        {isEmpty ? t.suggestEmpty : t.suggestTitle}
      </h2>
      <ul className={`mt-4 grid gap-3 ${className}`}>
        {products.slice(0, limit).map(({ product, reason, with: partner }) => (
          <li key={product.slug} className="cart-line card card-lift flex items-center gap-3 p-3">
            <Picture
              className="aspect-square w-20 shrink-0 rounded-control bg-image"
              src={product.images[0]?.small_url}
              kind={product.category.slug}
            />
            <div className="min-w-0 grow">
              {reason !== 'other' && (
                <p className="mb-1 w-fit rounded-control bg-mint-soft px-2 py-0.5 text-xs font-medium text-navy">
                  {reason === 'bought_together' ? t.boughtTogether : fill(t.goesWith, { name: partner ?? '' })}
                </p>
              )}
              <Link className="card-link font-medium text-navy" to={to(`/product/${product.slug}`)}>
                {product.name}
              </Link>
              <Price amount={product.price} old={product.old_price} />
            </div>
            <AddButton kind="product" slug={product.slug} name={product.name} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Small round button that adds one unit. */
export function AddButton({
  kind,
  slug,
  name,
  onAdded,
  className = 'btn-icon rounded-full',
}: {
  kind: 'product' | 'pack'
  slug: string
  name: string
  onAdded?: () => void
  className?: string
}) {
  const { t } = useLocale()
  return (
    <button
      type="button"
      aria-label={fill(t.addItem, { name })}
      onClick={() => {
        cart.add({ kind, slug, quantity: 1 })
        onAdded?.()
      }}
      className={`${className} relative z-10 bg-mint hover:bg-navy hover:text-mint`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  )
}

/** Offers the pack that replaces products of the cart, with the real difference in price. */
export function PackOffer() {
  const { offer, owned } = useSuggestions()
  return offer && <Offer {...offer} owned={owned} />
}

function Offer({
  pack,
  saving,
  owned,
}: NonNullable<Recommendations['pack_offer']> & { owned: string[] }) {
  const { t, price } = useLocale()
  const missing = pack.items.filter((item) => !owned.includes(item.slug)).map((item) => item.name)
  return (
    <section aria-labelledby="pack-offer" className="cart-line on-navy flex items-center gap-4 rounded-card bg-navy p-4 text-white">
      <Picture
        className="aspect-square w-20 shrink-0 rounded-control bg-image"
        src={pack.small_image}
        kind="pack"
      />
      <div className="min-w-0 grow">
        <h2 id="pack-offer" className="text-base text-white">
          {pack.name} · {price(pack.price)}
        </h2>
        <p className="text-sm font-medium text-mint">{fill(t.packSaving, { amount: price(saving) })}</p>
        {missing.length > 0 && (
          <p className="text-sm text-white/85">{fill(t.packAdds, { names: missing.join(' + ') })}</p>
        )}
        <button
          type="button"
          className="btn btn-primary mt-2 min-h-11 px-4 py-2 text-sm"
          onClick={() => cart.switchToPack(pack)}
        >
          {t.packSwitch}
        </button>
      </div>
    </section>
  )
}

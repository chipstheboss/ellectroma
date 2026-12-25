import { useQuery } from '@tanstack/react-query'
import { citiesQuery } from '../api/queries'
import { ConsentChoice } from '../components/ConsentBanner'
import { DetailsBlock, Details } from '../components/Details'
import { LoadError, PageMeta, Skeleton, Text } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsApp'
import { business, TO_FILL } from '../config/business'
import { ar } from '../content/ar'
import { en } from '../content/en'
import { fr } from '../content/fr'
import type { InfoPageName } from '../content/types'
import { useLocale } from '../i18n'

const contents = { ar, fr, en }

/** Contact, delivery, returns, privacy and terms. */
export function InfoPage({ name }: { name: InfoPageName }) {
  const { t, locale } = useLocale()
  const { intro, sections } = contents[locale][name]

  return (
    <div className="shell max-w-3xl py-8">
      <PageMeta title={t[name]} description={intro} />
      <h1 className="text-section sm:text-section-lg">{t[name]}</h1>
      <p className="mt-3 mb-4 text-lg">{intro}</p>
      {name === 'contact' && <ContactLinks />}
      {name === 'privacy' && <ConsentChoice />}
      <Details>
        {name === 'delivery' && <DeliveryCities />}
        {sections.map((section) => (
          <DetailsBlock key={section.title} title={section.title}>
            {section.text.map((text) => (
              <p key={text}>
                <Text>{text}</Text>
              </p>
            ))}
          </DetailsBlock>
        ))}
      </Details>
    </div>
  )
}

function ContactLinks() {
  const { t } = useLocale()
  const rows = [
    {
      label: t.whatsapp,
      value: business.whatsapp && (
        <WhatsAppLink className="link inline-flex min-h-11 items-center gap-2" />
      ),
    },
    {
      label: t.phone,
      value: business.phone && (
        <a className="link inline-flex min-h-11 items-center" dir="ltr" href={`tel:${business.phone.replace(/[^\d+]/g, '')}`}>
          {business.phone}
        </a>
      ),
    },
    {
      label: t.email,
      value: business.email && (
        <a className="link inline-flex min-h-11 items-center wrap-anywhere" dir="ltr" href={`mailto:${business.email}`}>
          {business.email}
        </a>
      ),
    },
  ]
  return (
    <dl className="card mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 p-5 sm:gap-x-6">
      {rows.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="font-medium text-navy">{label}</dt>
          <dd className="min-w-0">{value || <Text>{TO_FILL}</Text>}</dd>
        </div>
      ))}
    </dl>
  )
}

function DeliveryCities() {
  const { t, locale, price } = useLocale()
  const cities = useQuery(citiesQuery(locale))
  return (
    <DetailsBlock title={t.deliveryCities}>
      {cities.isPending ? (
        <Skeleton className="h-48" />
      ) : cities.isError ? (
        <LoadError onRetry={() => void cities.refetch()} />
      ) : (
        <dl className="grid gap-x-8 sm:grid-cols-2">
          {cities.data.map((city) => (
            <div
              key={city.id}
              className="flex justify-between gap-4 border-b border-line py-2"
            >
              <dt>{city.name}</dt>
              <dd className="text-navy">{price(city.delivery_fee)}</dd>
            </div>
          ))}
        </dl>
      )}
    </DetailsBlock>
  )
}

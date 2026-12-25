import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { guideQuery, type Guide } from '../api/queries'
import { Picture } from '../components/Art'
import { GridSkeleton, ProductCard } from '../components/Cards'
import { LoadError, Notice, PageMeta } from '../components/ui'
import { WhatsAppLink } from '../components/WhatsApp'
import { fill, useLocale } from '../i18n'

const steps = ['category', 'use', 'budget'] as const
type Step = (typeof steps)[number]

/** The visitor has no preference. Kept in the address, so the question is not asked again. */
const ANY = 'any'

/**
 * Three questions, then up to three products. The rules are in RecommendationService.php.
 * Answers live in the address, so the browser's back button returns to the last question.
 */
export function GuidePage() {
  const { t, to, locale, price } = useLocale()
  const [search] = useSearchParams()
  const heading = useRef<HTMLHeadingElement>(null)
  const answers = Object.fromEntries(steps.map((step) => [step, search.get(step) || undefined])) as Record<Step, string | undefined>

  // Ignore anything in the address that the API would refuse.
  const chosen = (step: Step) => (answers[step] === ANY ? undefined : answers[step])
  const use = Object.keys(t.uses).find((name) => name === chosen('use')) as keyof typeof t.uses | undefined
  const budget = /^[1-9]\d{0,4}$/.test(chosen('budget') ?? '') ? chosen('budget') : undefined
  const guide = useQuery({
    ...guideQuery({ category: chosen('category')?.slice(0, 255), use, budget }, locale),
    placeholderData: keepPreviousData,
  })
  const data = guide.isPlaceholderData ? undefined : guide.data

  // A question with nothing to choose from is not asked.
  const options: Record<Step, number> = {
    category: data?.categories.length ?? 0,
    use: data?.uses.length ?? 0,
    budget: data?.budgets.length ?? 0,
  }
  const step = steps.find((name) => !answers[name] && options[name] > 0)

  const position = step ?? (data ? 'results' : undefined)
  const lastPosition = useRef(position)
  useEffect(() => {
    if (!position || lastPosition.current === position) return
    // Tell keyboard and screen reader users that the question changed.
    if (lastPosition.current) heading.current?.focus({ preventScroll: true })
    lastPosition.current = position
  }, [position])

  const link = (name: Step, value?: string) => {
    const next = new URLSearchParams()
    for (const other of steps) {
      if (other === name) break
      const answer = answers[other]
      if (answer) next.set(other, answer)
    }
    if (value) next.set(name, value)
    return `${to('/choose')}${next.size ? `?${next}` : ''}`
  }

  const categoryName = guide.data?.categories.find((item) => item.slug === answers.category)?.name
  const given = [
    { step: 'category' as const, text: answers.category === ANY ? t.guideAnyCategory : categoryName },
    { step: 'use' as const, text: answers.use === ANY ? t.guideAnyUse : use && t.uses[use] },
    { step: 'budget' as const, text: answers.budget === ANY ? t.guideAnyBudget : budget && fill(t.guideUpTo, { amount: price(budget) }) },
  ].filter((answer) => answer.text)

  return (
    <div className="shell pt-6 lg:pt-8">
      <PageMeta title={t.guideTitle} description={t.guideText} />
      <h1 className="text-section sm:text-section-lg">{t.guideTitle}</h1>
      <p className="mt-2 max-w-prose">{t.guideText}</p>

      {given.length > 0 && (
        <ul aria-label={t.guideAnswers} className="mt-4 flex flex-wrap gap-2">
          {given.map((answer) => (
            <li key={answer.step}>
              <Link
                to={link(answer.step)}
                aria-label={fill(t.guideChange, { answer: answer.text ?? '' })}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-mint-soft px-4 font-medium text-navy hover:bg-mint"
              >
                {answer.text}
                <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m4 16 1-4 8-8 3 3-8 8Z" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 lg:mt-8">
        {guide.isError ? (
          <LoadError onRetry={() => void guide.refetch()} />
        ) : !data ? (
          <GridSkeleton count={4} />
        ) : (
          <>
            {(step || data.total > 0) && (
              <h2 ref={heading} tabIndex={-1} className="mb-4 text-xl outline-none lg:text-section">
                {step ? t.guideQuestions[step] : t.guideResults}
              </h2>
            )}
            {step === 'category' && (
              <Choices>
                {data.categories.map((category) => (
                  <Choice key={category.slug} to={link('category', category.slug)}>
                    <Picture className="aspect-square w-20 shrink-0 bg-image sm:w-28" src={category.image} kind={category.slug} />
                    <span className="px-4">{category.name}</span>
                  </Choice>
                ))}
                <Choice to={link('category', ANY)}>
                  <span className="px-5">{t.guideAnyCategory}</span>
                </Choice>
              </Choices>
            )}
            {step === 'use' && (
              <Choices>
                {data.uses.map((name) => (
                  <Choice key={name} to={link('use', name)}>
                    <span className="px-5">{t.uses[name]}</span>
                  </Choice>
                ))}
                <Choice to={link('use', ANY)}>
                  <span className="px-5">{t.guideAnyUse}</span>
                </Choice>
              </Choices>
            )}
            {step === 'budget' && (
              <Choices>
                {data.budgets.map((limit) => (
                  <Choice key={limit} to={link('budget', String(limit))}>
                    <span className="px-5">{fill(t.guideUpTo, { amount: price(String(limit)) })}</span>
                  </Choice>
                ))}
                <Choice to={link('budget', ANY)}>
                  <span className="px-5">{t.guideAnyBudget}</span>
                </Choice>
              </Choices>
            )}
            {!step && <Results guide={data} use={use} />}
          </>
        )}
      </div>
    </div>
  )
}

function Results({ guide, use }: { guide: Guide; use?: Guide['uses'][number] }) {
  const { t, to } = useLocale()
  const reasons = {
    use: use ? fill(t.guideReasonUse, { use: t.uses[use] }) : '',
    budget: t.guideReasonBudget,
    best_selling: t.guideReasonSold,
    cheapest: t.guideReasonCheapest,
  }
  const actions = (
    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
      <Link className="btn btn-secondary" to={to('/choose')}>
        {t.guideRestart}
      </Link>
      <Link className="link inline-flex min-h-11 items-center" to={to('/products')}>
        {t.allProducts}
      </Link>
      <WhatsAppLink className="link inline-flex min-h-11 items-center gap-2" />
    </div>
  )

  if (guide.products.length === 0) {
    return (
      <Notice icon="search" title={t.guideNone} text={t.guideNoneText}>
        {actions}
      </Notice>
    )
  }
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-shelf md:grid-cols-3">
        {guide.products.map(({ product, reasons: names }) => (
          <li key={product.id}>
            <ProductCard
              product={product}
              reasons={names.map((name) => reasons[name])}
              sizes="(min-width: 1280px) 397px, (min-width: 768px) 32vw, 46vw"
            />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">{t.guideHow}</p>
      {actions}
    </>
  )
}

function Choices({ children }: { children: ReactNode }) {
  return <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
}

function Choice({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="card flex h-full min-h-16 items-center overflow-hidden text-lg font-medium text-navy transition hover:bg-mint hover:shadow-lift"
      >
        {children}
      </Link>
    </li>
  )
}

import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { reviewLinkQuery, submitReviews } from '../api/queries'
import { LoadError, Notice, PageMeta, Skeleton } from '../components/ui'
import { fill, useLocale } from '../i18n'

/** Opened from the single-use link the store sends after a delivery. */
export function ReviewPage() {
  const { token = '' } = useParams()
  const { t, to, locale } = useLocale()
  const link = useQuery(reviewLinkQuery(token, locale))
  const [error, setError] = useState('')
  const send = useMutation({
    mutationFn: (body: Parameters<typeof submitReviews>[1]) =>
      submitReviews(token, body, locale),
    retry: false,
    onError: (failure) =>
      setError(failure instanceof ApiError ? failure.message : t.errorText),
  })

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (send.isPending) return
    const form = new FormData(event.currentTarget)
    const reviews = (link.data?.products ?? []).flatMap(({ id }) => {
      const rating = Number(form.get(`rating-${id}`))
      const comment = String(form.get(`comment-${id}`) ?? '').trim()
      return rating ? [{ product_id: id, rating, comment: comment || null }] : []
    })
    const name = String(form.get('name')).trim()
    if (name.length < 2) return setError(t.errName)
    if (reviews.length === 0) return setError(t.reviewNeedOne)
    setError('')
    send.mutate({ customer_name: name, reviews })
  }

  const content = () => {
    if (send.isSuccess) {
      return (
        <Notice title={t.reviewThanks} text={t.reviewThanksText}>
          <Link className="btn btn-primary" to={to()}>
            {t.backHome}
          </Link>
        </Notice>
      )
    }
    if (link.isPending) return <Skeleton className="h-96" />
    if (link.isError) {
      return link.error instanceof ApiError && link.error.status < 500 ? (
        <Notice title={t.reviewInvalid} text={t.reviewInvalidText}>
          <Link className="btn btn-primary" to={to('/contact')}>
            {t.contact}
          </Link>
        </Notice>
      ) : (
        <LoadError onRetry={() => void link.refetch()} />
      )
    }
    return (
      <form onSubmit={submit} noValidate className="flex flex-col gap-6">
        <p>{t.reviewIntro}</p>
        <div>
          <label htmlFor="name" className="mb-1.5 block font-medium text-navy">
            {t.reviewName}
          </label>
          <input id="name" name="name" maxLength={60} className="field" />
        </div>
        {link.data.products.map(({ id, name }) => (
          <fieldset key={id} className="card p-5">
            <legend className="px-2 text-lg font-medium text-navy">{name}</legend>
            <div
              role="radiogroup"
              aria-label={`${t.reviewRating}: ${name}`}
              className="flex gap-2"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="grid size-12 cursor-pointer place-items-center rounded-control border border-field text-navy has-checked:border-navy has-checked:bg-navy has-checked:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy"
                >
                  <input
                    type="radio"
                    name={`rating-${id}`}
                    value={n}
                    aria-label={fill(t.reviewStars, { n })}
                    className="sr-only"
                  />
                  <span aria-hidden="true">{n}</span>
                </label>
              ))}
            </div>
            <label
              htmlFor={`comment-${id}`}
              className="mt-4 mb-1.5 block font-medium text-navy"
            >
              {t.reviewComment}
            </label>
            <textarea
              id={`comment-${id}`}
              name={`comment-${id}`}
              rows={3}
              maxLength={1000}
              className="field"
            />
          </fieldset>
        ))}
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
        <button
          type="submit"
          aria-disabled={send.isPending}
          className="btn btn-primary"
        >
          {send.isPending ? t.loading : t.reviewSend}
        </button>
      </form>
    )
  }

  return (
    <div className="shell max-w-2xl py-8">
      <PageMeta title={t.reviewTitle} noindex />
      <h1 className="mb-4 text-section sm:text-section-lg">{t.reviewTitle}</h1>
      {content()}
    </div>
  )
}

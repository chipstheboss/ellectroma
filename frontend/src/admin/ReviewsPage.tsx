import { useState } from 'react'
import { Stars } from '../components/ui'
import { usePage, useSend, type AdminReview } from './api'
import { useFilters } from './helpers'
import { RecordReviewDialog } from './RecordReview'
import { fill, useAdmin } from './text'
import { Dialog, Empty, Errors, Loaded, Page, Pager, Tabs } from './ui'

const states = ['pending', 'approved', 'hidden'] as const

export function ReviewsPage() {
  const { a, name, dateTime } = useAdmin()
  const { get, set } = useFilters()
  const state = states.find((value) => value === get('state')) ?? 'pending'
  const reviews = usePage<AdminReview>('/admin/reviews', {
    review_status: state,
    page: get('page'),
  })
  const [recording, setRecording] = useState(false)
  const [hiding, setHiding] = useState<AdminReview>()
  const update = useSend(() => setHiding(undefined))
  const patch = (review: AdminReview, body: object) =>
    update.mutate({ method: 'PATCH', path: `/admin/reviews/${review.id}`, body })

  return (
    <Page
      title={a.reviews}
      action={
        <button type="button" className="btn btn-primary px-4" onClick={() => setRecording(true)}>
          {a.recordReview}
        </button>
      }
    >
      <Tabs label={a.status} value={state} options={states.map((value) => [value, a[value]])} onChange={(value) => set({ state: value })} />
      <div className="mt-4">
        {!hiding && <Errors error={update.error} />}
        <Loaded query={reviews}>
          {({ data, meta }) => (
            <>
              {data.length === 0 && <Empty />}
              <ul className="flex flex-col gap-3">
                {data.map((review) => (
                  <li key={review.id} className="card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-navy">{review.customer_name}</p>
                      <Stars rating={review.rating} />
                    </div>
                    <p className="text-sm">
                      {name(review.product)} · <bdi>{review.order_number}</bdi> · {dateTime(review.created_at)}
                      {review.from_store && ` · ${a.fromStore}`}
                    </p>
                    <p dir="auto" className="my-3 break-words whitespace-pre-line">
                      {review.comment ?? a.noComment}
                    </p>
                    {review.hidden_reason && (
                      <p className="mb-3 text-sm">{fill(a.hiddenAs, { reason: a[review.hidden_reason] })}</p>
                    )}
                    <div className="flex gap-2">
                      {!review.approved && (
                        <button type="button" className="btn btn-primary grow" disabled={update.isPending} onClick={() => patch(review, { approved: true })}>
                          {a.approve}
                        </button>
                      )}
                      {!review.hidden_reason && (
                        <button
                          type="button"
                          className="btn btn-secondary grow"
                          onClick={() => {
                            update.reset()
                            setHiding(review)
                          }}
                        >
                          {a.hide}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <Pager meta={meta} />
            </>
          )}
        </Loaded>
      </div>
      {recording && (
        <RecordReviewDialog
          onClose={() => setRecording(false)}
          onDone={() => {
            setRecording(false)
            set({ state: 'approved' })
          }}
        />
      )}
      {hiding && (
        <Dialog title={a.hideTitle} onClose={() => setHiding(undefined)}>
          <p className="mb-4">{a.hideText}</p>
          <Errors error={update.error} />
          <div className="flex flex-col gap-2">
            {(['spam', 'abuse'] as const).map((reason) => (
              <button
                key={reason}
                type="button"
                className="btn btn-secondary"
                disabled={update.isPending}
                onClick={() => patch(hiding, { approved: false, hidden_reason: reason })}
              >
                {a[reason]}
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </Page>
  )
}

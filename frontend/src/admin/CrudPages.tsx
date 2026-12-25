import { useState, type ReactNode } from 'react'
import { useOne, usePage, useSend, type AdminAdSpend, type AdminCategory, type AdminCity } from './api'
import { useFilters } from './helpers'
import { SingleImage } from './images'
import { NameFields } from './ProductPages'
import { fill, today, useAdmin } from './text'
import { Check, Dialog, Empty, Field, Form, Loaded, MoneyField, Page, Pager, RemoveButton } from './ui'

/** A list whose items are added and edited in a dialog. */
function Crud<T extends { id: number }>({
  title,
  path,
  items,
  label,
  row,
  fields,
  extra,
}: {
  title: string
  path: `/${string}`
  items: (list: (data: T[]) => ReactNode) => ReactNode
  label: (item: T) => string
  row: (item: T) => ReactNode
  fields: (item?: T) => ReactNode
  extra?: (item: T) => ReactNode
}) {
  const { a } = useAdmin()
  const [editing, setEditing] = useState<T | 'new'>()
  const save = useSend(() => setEditing(undefined))
  const item = editing === 'new' ? undefined : editing
  const open = (next: T | 'new') => {
    save.reset()
    setEditing(next)
  }

  const list = (data: T[]) => (
    <>
      {data.length === 0 && <Empty />}
      <ul className="grid gap-3 md:grid-cols-2">
        {data.map((entry) => (
          <li key={entry.id} className="card flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-semibold text-navy">{label(entry)}</p>
              {row(entry)}
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <button type="button" className="link min-h-11 px-2" aria-label={`${a.edit}: ${label(entry)}`} onClick={() => open(entry)}>
                {a.edit}
              </button>
              <RemoveButton path={`${path}/${entry.id}`} name={label(entry)} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )

  return (
    <Page
      title={title}
      action={
        <button type="button" className="btn btn-primary px-4" onClick={() => open('new')}>
          {a.add}
        </button>
      }
    >
      {items(list)}
      {editing && (
        <Dialog title={item ? label(item) : `${a.add}: ${title}`} onClose={() => setEditing(undefined)}>
          <Form
            state={save}
            submit={a.save}
            onSubmit={(data) => {
              const body: Record<string, unknown> = Object.fromEntries(data)
              // An unticked box is missing from form data.
              if (data.has('has_active')) body.active = data.has('active')
              delete body.has_active
              save.mutate({
                method: item ? 'PATCH' : 'POST',
                path: item ? `${path}/${item.id}` : path,
                body,
              })
            }}
          >
            {fields(item)}
          </Form>
          {item && extra && <div className="mt-6 border-t border-line pt-4">{extra(item)}</div>}
        </Dialog>
      )}
    </Page>
  )
}

export function CategoriesPage() {
  const { a, name } = useAdmin()
  const categories = useOne<AdminCategory[]>('/admin/categories')
  return (
    <Crud<AdminCategory>
      title={a.categories}
      path="/admin/categories"
      items={(list) => <Loaded query={categories}>{list}</Loaded>}
      label={name}
      row={(category) => <p>{fill(a.productsCount, { n: category.products_count })}</p>}
      fields={(category) => (
        <>
          <NameFields item={category} />
          <Field label={a.position} name="position" type="number" inputMode="numeric" min={0} max={10000} required defaultValue={category?.position ?? 0} />
        </>
      )}
      extra={(category) => (
        <SingleImage
          url={categories.data?.find(({ id }) => id === category.id)?.image ?? null}
          path={`/admin/categories/${category.id}/image`}
        />
      )}
    />
  )
}

export function CitiesPage() {
  const { a, name, money } = useAdmin()
  const cities = useOne<AdminCity[]>('/admin/cities')
  return (
    <Crud<AdminCity>
      title={a.cities}
      path="/admin/cities"
      items={(list) => <Loaded query={cities}>{list}</Loaded>}
      label={name}
      row={(city) => (
        <div className="text-sm">
          <p>
            {a.deliveryFee}: {money(city.delivery_fee)}
          </p>
          <p>
            {a.deliveryCost}: {money(city.delivery_cost)}
          </p>
          {!city.active && <p className="font-medium text-danger">{a.inactive}</p>}
        </div>
      )}
      fields={(city) => (
        <>
          <Field label={a.nameAr} name="name_ar" dir="rtl" required maxLength={255} defaultValue={city?.name_ar} />
          <Field label={a.nameFr} name="name_fr" dir="ltr" required maxLength={255} defaultValue={city?.name_fr} />
          <Field label={a.nameEn} name="name_en" dir="ltr" lang="en" hint={a.nameEnHint} maxLength={255} defaultValue={city?.name_en ?? ''} />
          <MoneyField label={a.fee} name="delivery_fee" required defaultValue={city?.delivery_fee} />
          <MoneyField label={a.cost} name="delivery_cost" required defaultValue={city?.delivery_cost} />
          <input type="hidden" name="has_active" value="1" />
          <Check label={a.active} name="active" defaultChecked={city?.active ?? true} />
        </>
      )}
    />
  )
}

export function AdSpendPage() {
  const { a, money, day } = useAdmin()
  const { get } = useFilters()
  const spend = usePage<AdminAdSpend>('/admin/ad-spend', { page: get('page'), per_page: 30 })
  const platforms = [...new Set(spend.data?.data.map((entry) => entry.platform))]
  return (
    <Crud<AdminAdSpend>
      title={a.adSpend}
      path="/admin/ad-spend"
      items={(list) => (
        <Loaded query={spend}>
          {({ data, meta }) => (
            <>
              {list(data)}
              <Pager meta={meta} />
            </>
          )}
        </Loaded>
      )}
      label={(entry) => `${entry.platform} · ${day(entry.date)}`}
      row={(entry) => <p className="text-lg">{money(entry.amount)}</p>}
      fields={(entry) => (
        <>
          <Field label={a.date} name="date" type="date" required defaultValue={entry?.date ?? today()} />
          <Field label={a.platform} name="platform" hint={a.platformHint} list="platforms" autoComplete="off" required maxLength={50} defaultValue={entry?.platform} />
          <datalist id="platforms">
            {platforms.map((platform) => (
              <option key={platform} value={platform} />
            ))}
          </datalist>
          <MoneyField label={a.amount} name="amount" required defaultValue={entry?.amount} />
        </>
      )}
    />
  )
}

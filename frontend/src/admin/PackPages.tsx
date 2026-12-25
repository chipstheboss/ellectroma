import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useOne, usePage, useSend, type AdminPack, type AdminProduct } from './api'
import { text, useFilters } from './helpers'
import { SingleImage } from './images'
import { NameFields } from './ProductPages'
import { fill, useAdmin } from './text'
import { Area, Check, Empty, Field, Form, Loaded, MoneyField, Page, Pager, RemoveButton, Select } from './ui'

export function PacksPage() {
  const { a, name, money } = useAdmin()
  const { get } = useFilters()
  const packs = usePage<AdminPack>('/admin/packs', { page: get('page') })
  return (
    <Page
      title={a.packs}
      action={
        <Link to="/admin/packs/new" className="btn btn-primary px-4">
          {a.newPack}
        </Link>
      }
    >
      <Loaded query={packs}>
        {({ data, meta }) => (
          <>
            {data.length === 0 && <Empty />}
            <ul className="grid gap-3 md:grid-cols-2">
              {data.map((pack) => (
                <li key={pack.id} className="card relative p-4">
                  <Link to={`/admin/packs/${pack.id}`} className="text-lg font-semibold text-navy after:absolute after:inset-0 after:rounded-3xl">
                    {name(pack)}
                  </Link>
                  <p>
                    {money(pack.price)}
                    {!pack.active && ` · ${a.inactive}`}
                  </p>
                  <p className="text-sm">{pack.items.map((item) => name(item)).join(' + ')}</p>
                  <p className={pack.available_quantity === 0 ? 'font-medium text-danger' : ''}>
                    {fill(a.available, { n: pack.available_quantity })}
                  </p>
                </li>
              ))}
            </ul>
            <Pager meta={meta} />
          </>
        )}
      </Loaded>
    </Page>
  )
}

export function PackPage() {
  const { a, name } = useAdmin()
  const { id = '' } = useParams()
  const isNew = id === 'new'
  const pack = useOne<AdminPack>(`/admin/packs/${id}`, !isNew)
  return (
    <Page title={isNew ? a.newPack : pack.data ? name(pack.data) : a.packs} back="/admin/packs">
      {isNew ? (
        <PackForm key="new" />
      ) : (
        <Loaded query={pack}>{(data) => <PackForm key={data.id} pack={data} />}</Loaded>
      )}
    </Page>
  )
}

function PackForm({ pack }: { pack?: AdminPack }) {
  const { a, name } = useAdmin()
  const navigate = useNavigate()
  const products = usePage<AdminProduct>('/admin/products', { sort: 'name', per_page: 100 })
  const [saved, setSaved] = useState(false)
  const [items, setItems] = useState(() =>
    (pack?.items ?? [{ product_id: 0, quantity: 1 }]).map(({ product_id, quantity }, key) => ({ key, product_id, quantity })),
  )
  const save = useSend<AdminPack>((data) => {
    setSaved(true)
    if (!pack) void navigate(`/admin/packs/${data.id}`, { replace: true })
  })

  const submit = (data: FormData) => {
    setSaved(false)
    save.mutate({
      method: pack ? 'PATCH' : 'POST',
      path: pack ? `/admin/packs/${pack.id}` : '/admin/packs',
      body: {
        ...Object.fromEntries(
          ['name_ar', 'name_fr', 'name_en', 'slug', 'description_ar', 'description_fr', 'description_en', 'price', 'old_price'].map((field) => [field, text(data, field)]),
        ),
        active: data.get('active') === 'on',
        items: items.map(({ key }) => ({
          product_id: text(data, `item-${key}`),
          quantity: text(data, `quantity-${key}`),
        })),
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {pack ? (
        <div className="card p-4 sm:p-5">
          <SingleImage url={pack.image} path={`/admin/packs/${pack.id}/image`} />
        </div>
      ) : (
        <p>{a.createFirst}</p>
      )}
      <section className="card p-4 sm:p-5">
        <Loaded query={products}>
          {({ data: list }) => (
            <Form state={save} submit={a.save} onSubmit={submit}>
              <Check label={a.active} name="active" defaultChecked={pack?.active} />
              <NameFields item={pack} />
              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyField label={a.price} name="price" required defaultValue={pack?.price} />
                <MoneyField label={a.oldPrice} name="old_price" hint={a.oldPriceHint} defaultValue={pack?.old_price ?? ''} />
              </div>
              <h2 className="text-lg">{a.packItems}</h2>
              {items.map((item) => (
                <div key={item.key} className="rounded-2xl border border-line p-3">
                  <div className="grid grid-cols-[1fr_6rem] gap-3">
                    <Select label={a.chooseProduct} name={`item-${item.key}`} required defaultValue={item.product_id || ''}>
                      <option value="" disabled>
                        {a.chooseProduct}
                      </option>
                      {list.map((product) => (
                        <option key={product.id} value={product.id}>
                          {name(product)}
                        </option>
                      ))}
                    </Select>
                    <Field label={a.quantity} name={`quantity-${item.key}`} type="number" inputMode="numeric" min={1} max={100} required defaultValue={item.quantity} />
                  </div>
                  {items.length > 1 && (
                    <button type="button" className="min-h-11 font-medium text-danger underline underline-offset-4" onClick={() => setItems(items.filter((other) => other !== item))}>
                      {a.remove}
                    </button>
                  )}
                </div>
              ))}
              {items.length < 20 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setItems([...items, { key: Math.max(...items.map((item) => item.key)) + 1, product_id: 0, quantity: 1 }])}
                >
                  {a.addItem}
                </button>
              )}
              <Area label={a.descriptionAr} name="description_ar" dir="rtl" lang="ar" maxLength={5000} defaultValue={pack?.description_ar ?? ''} />
              <Area label={a.descriptionFr} name="description_fr" dir="ltr" lang="fr" maxLength={5000} defaultValue={pack?.description_fr ?? ''} />
              <Area label={a.descriptionEn} name="description_en" dir="ltr" lang="en" maxLength={5000} defaultValue={pack?.description_en ?? ''} />
            </Form>
          )}
        </Loaded>
        <p role="status" className="mt-2">
          {saved && !save.isPending && a.saved}
        </p>
      </section>
      {pack && <RemoveButton path={`/admin/packs/${pack.id}`} name={name(pack)} onDone={() => void navigate('/admin/packs', { replace: true })} />}
    </div>
  )
}

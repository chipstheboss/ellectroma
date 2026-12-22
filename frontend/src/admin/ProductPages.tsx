import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Picture } from '../components/Art'
import { useOne, usePage, useSend, type AdminCategory, type AdminProduct } from './api'
import { text, useFilters } from './helpers'
import { ProductImages } from './images'
import { fill, useAdmin } from './text'
import { Area, Check, Dialog, Empty, Errors, Field, Form, Loaded, MoneyField, Page, Pager, RemoveButton, SearchBox, Select, Tabs } from './ui'

const sorts = ['newest', 'stock', 'name'] as const

export function ProductsPage() {
  const { a, name, money } = useAdmin()
  const { get, set } = useFilters()
  const sort = sorts.find((value) => value === get('sort')) ?? 'newest'
  const products = usePage<AdminProduct>('/admin/products', {
    q: get('q').slice(0, 100),
    sort,
    page: get('page'),
  })
  const [stockOf, setStockOf] = useState<AdminProduct>()

  return (
    <Page
      title={a.products}
      action={
        <Link to="/admin/products/new" className="btn btn-primary px-4">
          {a.newProduct}
        </Link>
      }
    >
      <SearchBox label={a.search} />
      <div className="my-3">
        <Tabs
          label={a.position}
          value={sort}
          options={[
            ['newest', a.sortNewest],
            ['stock', a.sortStock],
            ['name', a.sortName],
          ]}
          onChange={(value) => set({ sort: value })}
        />
      </div>
      <Loaded query={products}>
        {({ data, meta }) => (
          <>
            {data.length === 0 && <Empty />}
            <ul className="grid gap-3 md:grid-cols-2">
              {data.map((product) => (
                <li key={product.id} className="card relative flex gap-4 p-4">
                  <div className="w-20 shrink-0">
                    <Picture src={product.images[0]?.url} />
                  </div>
                  <div className="min-w-0 grow">
                    <Link to={`/admin/products/${product.id}`} className="font-semibold text-navy after:absolute after:inset-0 after:rounded-3xl">
                      {name(product)}
                    </Link>
                    <p>
                      {money(product.price)}
                      {!product.active && ` · ${a.inactive}`}
                    </p>
                    <button
                      type="button"
                      className={`relative z-10 mt-1 min-h-11 rounded-full border px-4 font-medium ${product.stock === 0 ? 'border-danger text-danger' : 'border-field text-navy'}`}
                      onClick={() => setStockOf(product)}
                    >
                      {a.stock}: {product.stock}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <Pager meta={meta} />
          </>
        )}
      </Loaded>
      {stockOf && <StockDialog product={stockOf} onClose={() => setStockOf(undefined)} />}
    </Page>
  )
}

/** Adds or removes units, so an order placed meanwhile is never overwritten. */
function StockDialog({ product, onClose }: { product: AdminProduct; onClose: () => void }) {
  const { a, name } = useAdmin()
  const [units, setUnits] = useState('')
  const change = useSend(onClose)
  const send = (sign: 1 | -1) =>
    change.mutate({
      method: 'POST',
      path: `/admin/products/${product.id}/stock`,
      body: { change: sign * Number(units) },
    })
  const disabled = !/^\d{1,6}$/.test(units) || Number(units) === 0 || change.isPending
  return (
    <Dialog title={name(product)} onClose={onClose}>
      <p className="mb-4">{fill(a.stockNow, { n: product.stock })}</p>
      <Field
        label={a.units}
        name="units"
        type="number"
        inputMode="numeric"
        min={1}
        value={units}
        onChange={(event) => setUnits(event.target.value)}
      />
      <Errors error={change.error} />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" className="btn btn-primary px-3" disabled={disabled} onClick={() => send(1)}>
          {a.stockAdd}
        </button>
        <button type="button" className="btn btn-secondary px-3" disabled={disabled} onClick={() => send(-1)}>
          {a.stockRemove}
        </button>
      </div>
    </Dialog>
  )
}

export function ProductPage() {
  const { a, name } = useAdmin()
  const { id = '' } = useParams()
  const isNew = id === 'new'
  const product = useOne<AdminProduct>(`/admin/products/${id}`, !isNew)
  return (
    <Page title={isNew ? a.newProduct : product.data ? name(product.data) : a.products} back="/admin/products">
      {isNew ? (
        <ProductForm key="new" />
      ) : (
        <Loaded query={product}>{(data) => <ProductForm key={data.id} product={data} />}</Loaded>
      )}
    </Page>
  )
}

/** "Écouteurs sans fil" becomes "ecouteurs-sans-fil". */
const toSlug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** French name and address. The address follows the name until the first save. */
export function NameFields({ item }: { item?: { name_ar: string; name_fr: string; slug: string } }) {
  const { a } = useAdmin()
  const [slug, setSlug] = useState(item?.slug ?? '')
  return (
    <>
      <Field label={a.nameAr} name="name_ar" dir="rtl" lang="ar" required maxLength={255} defaultValue={item?.name_ar} />
      <Field
        label={a.nameFr}
        name="name_fr"
        dir="ltr"
        lang="fr"
        required
        maxLength={255}
        defaultValue={item?.name_fr}
        onChange={(event) => !item && setSlug(toSlug(event.target.value))}
      />
      <Field label={a.slug} name="slug" hint={a.slugHint} dir="ltr" required maxLength={255} value={slug} onChange={(event) => setSlug(event.target.value)} />
    </>
  )
}

const specFields = ['label_ar', 'label_fr', 'value_ar', 'value_fr'] as const

function ProductForm({ product }: { product?: AdminProduct }) {
  const { a, name } = useAdmin()
  const navigate = useNavigate()
  const categories = useOne<AdminCategory[]>('/admin/categories')
  const [saved, setSaved] = useState(false)
  const [stock, setStock] = useState(false)
  const [specs, setSpecs] = useState(() => (product?.specs ?? []).map((spec, key) => ({ key, ...spec })))
  const save = useSend<AdminProduct>((data) => {
    setSaved(true)
    if (!product) void navigate(`/admin/products/${data.id}`, { replace: true })
  })
  const specLabels = {
    label_ar: a.specLabelAr,
    label_fr: a.specLabelFr,
    value_ar: a.specValueAr,
    value_fr: a.specValueFr,
  }

  const submit = (data: FormData) => {
    setSaved(false)
    const body: Record<string, unknown> = {
      active: data.get('active') === 'on',
      specs: specs.map(({ key }) =>
        Object.fromEntries(specFields.map((field) => [field, text(data, `spec-${key}-${field}`)])),
      ),
    }
    for (const field of ['name_ar', 'name_fr', 'slug', 'category_id', 'description_ar', 'description_fr', 'box_contents_ar', 'box_contents_fr', 'warranty_months', 'price', 'old_price', 'cost_price']) {
      body[field] = text(data, field)
    }
    if (!product) body.stock = text(data, 'stock') ?? 0
    save.mutate({
      method: product ? 'PATCH' : 'POST',
      path: product ? `/admin/products/${product.id}` : '/admin/products',
      body,
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {product ? (
        <>
          <section className="card flex items-center justify-between gap-3 p-4">
            <p className="font-medium text-navy">{fill(a.stockNow, { n: product.stock })}</p>
            <button type="button" className="btn btn-secondary px-4" onClick={() => setStock(true)}>
              {a.edit}
            </button>
          </section>
          <ProductImages product={product} />
        </>
      ) : (
        <p>{a.createFirst}</p>
      )}
      <section className="card p-4 sm:p-5">
        <Loaded query={categories}>
          {(list) => (
            <Form state={save} submit={a.save} onSubmit={submit}>
              <Check label={a.active} name="active" defaultChecked={product?.active} />
              <NameFields item={product} />
              <Select label={a.category} name="category_id" required defaultValue={product?.category_id}>
                {list.map((category) => (
                  <option key={category.id} value={category.id}>
                    {name(category)}
                  </option>
                ))}
              </Select>
              <div className="grid gap-4 sm:grid-cols-3">
                <MoneyField label={a.price} name="price" required defaultValue={product?.price} />
                <MoneyField label={a.oldPrice} name="old_price" hint={a.oldPriceHint} defaultValue={product?.old_price ?? ''} />
                <MoneyField label={a.costPrice} name="cost_price" required defaultValue={product?.cost_price} />
              </div>
              {!product && <Field label={a.stockStart} name="stock" type="number" inputMode="numeric" min={0} defaultValue={0} />}
              <Field label={a.warranty} name="warranty_months" hint={a.warrantyHint} type="number" inputMode="numeric" min={0} max={120} defaultValue={product?.warranty_months ?? ''} />
              <Area label={a.descriptionAr} name="description_ar" dir="rtl" lang="ar" maxLength={5000} defaultValue={product?.description_ar ?? ''} />
              <Area label={a.descriptionFr} name="description_fr" dir="ltr" lang="fr" maxLength={5000} defaultValue={product?.description_fr ?? ''} />
              <Area label={a.boxAr} name="box_contents_ar" dir="rtl" lang="ar" maxLength={2000} defaultValue={product?.box_contents_ar ?? ''} />
              <Area label={a.boxFr} name="box_contents_fr" dir="ltr" lang="fr" maxLength={2000} defaultValue={product?.box_contents_fr ?? ''} />
              <h2 className="text-lg">{a.specs}</h2>
              {specs.map((spec, index) => (
                <fieldset key={spec.key} className="grid gap-3 rounded-2xl border border-line p-3 sm:grid-cols-2">
                  <legend className="px-2 text-sm">{index + 1}</legend>
                  {specFields.map((field) => (
                    <Field
                      key={field}
                      label={specLabels[field]}
                      name={`spec-${spec.key}-${field}`}
                      dir={field.endsWith('ar') ? 'rtl' : 'ltr'}
                      required
                      maxLength={255}
                      defaultValue={spec[field]}
                    />
                  ))}
                  <button type="button" className="min-h-11 justify-self-start font-medium text-danger underline underline-offset-4" onClick={() => setSpecs(specs.filter((other) => other !== spec))}>
                    {a.remove}
                  </button>
                </fieldset>
              ))}
              {specs.length < 30 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setSpecs([
                      ...specs,
                      { key: Math.max(-1, ...specs.map((spec) => spec.key)) + 1, label_ar: '', label_fr: '', value_ar: '', value_fr: '' },
                    ])
                  }
                >
                  {a.addSpec}
                </button>
              )}
            </Form>
          )}
        </Loaded>
        <p role="status" className="mt-2">
          {saved && !save.isPending && a.saved}
        </p>
      </section>
      {product && <RemoveButton path={`/admin/products/${product.id}`} name={name(product)} onDone={() => void navigate('/admin/products', { replace: true })} />}
      {product && stock && <StockDialog product={product} onClose={() => setStock(false)} />}
    </div>
  )
}

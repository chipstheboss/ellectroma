import { useState, type ChangeEvent } from 'react'
import { useSend, type AdminProduct } from './api'
import { useAdmin } from './text'
import { Errors, RemoveButton } from './ui'

const MAX_SIDE = 1600

/** Phone photos are often too large, so make them lighter for the store first. */
async function shrink(file: File) {
  const photo = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(photo.width * scale)
  canvas.height = Math.round(photo.height * scale)
  const context = canvas.getContext('2d')!
  // JPEG has no transparency: without this it would turn black.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(photo, 0, 0, canvas.width, canvas.height)
  photo.close()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error())), 'image/jpeg', 0.85),
  )
}

function Upload({
  path,
  label,
  fields = {},
}: {
  path: `/${string}`
  label: string
  fields?: Record<string, string>
}) {
  const { a } = useAdmin()
  const [unreadable, setUnreadable] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const upload = useSend()
  const busy = preparing || upload.isPending

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setUnreadable(false)
    setPreparing(true)
    try {
      const body = new FormData()
      body.set('image', await shrink(file), 'photo.jpg')
      for (const [name, value] of Object.entries(fields)) body.set(name, value)
      upload.mutate({ method: 'POST', path, body })
    } catch {
      setUnreadable(true)
    }
    setPreparing(false)
    input.value = ''
  }

  return (
    <div>
      <label className={`btn btn-secondary w-full cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy ${busy ? 'opacity-60' : ''}`}>
        {busy ? a.uploading : label}
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(event) => void choose(event)} />
      </label>
      {unreadable && (
        <p role="alert" className="mt-1 font-medium text-danger">
          {a.badImage}
        </p>
      )}
      <Errors error={upload.error} />
    </div>
  )
}

/** The single picture of a category or pack. */
export function SingleImage({ url, path }: { url: string | null; path: `/${string}` }) {
  const { a } = useAdmin()
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg">{a.image}</h2>
      {url ? <img src={url} alt="" className="size-32 rounded-2xl object-cover" /> : <p>{a.noImage}</p>}
      <Upload path={path} label={url ? a.replaceImage : a.addImage} />
    </section>
  )
}

export function ProductImages({ product }: { product: AdminProduct }) {
  const { a } = useAdmin()
  const move = useSend()
  const { images } = product
  const path = `/admin/products/${product.id}/images` as const
  const makeMain = async (id: number) => {
    const order = [id, ...images.map((image) => image.id).filter((other) => other !== id)]
    for (const [position, imageId] of order.entries()) {
      if (images.find((image) => image.id === imageId)?.position === position) continue
      await move.mutateAsync({ method: 'PATCH', path: `${path}/${imageId}`, body: { position } })
    }
  }
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="mb-3 text-lg">{a.images}</h2>
      {images.length === 0 && <p className="mb-3">{a.noImage}</p>}
      <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((image, index) => (
          <li key={image.id} className="flex flex-col items-center gap-1 text-center text-sm">
            <img src={image.url} alt="" className="aspect-square w-full rounded-2xl object-cover" />
            {index === 0 ? (
              <span className="flex min-h-11 items-center font-medium text-navy">{a.mainImage}</span>
            ) : (
              <button type="button" className="link min-h-11" disabled={move.isPending} onClick={() => void makeMain(image.id).catch(() => {})}>
                {a.makeMain}
              </button>
            )}
            <RemoveButton path={`${path}/${image.id}`} name={`${a.image} ${index + 1}`} />
          </li>
        ))}
      </ul>
      <Errors error={move.error} />
      <Upload
        path={path}
        label={a.addImage}
        fields={{ position: String(Math.max(-1, ...images.map((image) => image.position)) + 1) }}
      />
    </section>
  )
}

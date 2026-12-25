import type { HeadsetColor } from '../headset'
import { useLocale } from '../i18n'

const swatches: Record<HeadsetColor, string> = {
  blue: 'bg-headset-blue',
  black: 'bg-headset-black',
  green: 'bg-headset-green',
}

export function HeadsetColors({ value, onChange }: { value: HeadsetColor; onChange: (color: HeadsetColor) => void }) {
  const { t, locale } = useLocale()
  return (
    <div role="group" aria-label={t.color}>
      <p aria-live="polite">
        {t.color}{locale === 'fr' ? '\u00a0' : ''}: <span className="font-medium">{t.colors[value]}</span>
      </p>
      <div className="-ms-1.5 flex">
        {(Object.keys(swatches) as HeadsetColor[]).map((color) => (
          <button
            key={color}
            type="button"
            aria-label={t.colors[color]}
            aria-pressed={color === value}
            onClick={() => onChange(color)}
            className="group/swatch grid size-11 place-items-center rounded-full"
          >
            <span
              className={`size-7 rounded-full border-2 border-white outline-offset-2 outline-mint group-aria-pressed/swatch:outline-3 ${swatches[color]}`}
            />
          </button>
        ))}
      </div>
      {/* Each line adds up to 1, so greys such as the metal stay grey. */}
      <svg aria-hidden="true" className="absolute size-0">
        <filter id="headset-black" colorInterpolationFilters="sRGB">
          <feColorMatrix values="0.9 0.1 0 0 0  0.9 0.1 0 0 0  0.9 0.1 0 0 0  0 0 0 1 0" />
        </filter>
        <filter id="headset-green" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 0.2 0.8 0 0  0.3 0.7 0 0 0  0 0 0 1 0" />
        </filter>
      </svg>
    </div>
  )
}

/** The product whose photo is blue and which exists in these colours. */
export const COLORED_PRODUCT = 'casque-pliable'

export type HeadsetColor = 'blue' | 'black' | 'green'

/** Written in full, so Tailwind finds them. Blue is the photo itself. The filters are in HeadsetColors. */
export const headsetFilter: Record<HeadsetColor, string> = {
  blue: '',
  black: '[filter:url(#headset-black)]',
  green: '[filter:url(#headset-green)]',
}

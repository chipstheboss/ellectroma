import type { PointerEvent } from 'react'

/** Tells the CSS where the mouse is: --x and --y in pixels, --px and --py from -1 to 1. */
export function followPointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - left
  const y = event.clientY - top
  const { style } = event.currentTarget
  style.setProperty('--x', `${x}px`)
  style.setProperty('--y', `${y}px`)
  style.setProperty('--px', String((x / width) * 2 - 1))
  style.setProperty('--py', String((y / height) * 2 - 1))
}

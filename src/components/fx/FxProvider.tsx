'use client'

import { useEffect } from 'react'
import CustomCursor from './CustomCursor'
import SoundToggle from './SoundToggle'
import { sfx, type SfxKind } from '@/lib/sfx'

const KINDS: readonly string[] = [
  'click',
  'nav',
  'copy',
  'download',
  'hover',
  'open',
  'toggle',
  'error',
]

/** Browsers do not count these as a gesture, so they must not unlock the sound. */
const SILENT_KEYS: readonly string[] = ['Escape', 'Shift', 'Control', 'Alt', 'Meta']

function isKind(v: string | null): v is SfxKind {
  return v !== null && KINDS.includes(v)
}

/** Sound kind for a press target. null means stay silent (data-sfx="none"). */
function kindFor(target: EventTarget | null): SfxKind | null {
  if (!(target instanceof Element)) return 'click'
  const tagged = target.closest('[data-sfx]')
  if (tagged) {
    const v = tagged.getAttribute('data-sfx')
    if (v === 'none') return null
    if (isKind(v)) return v
  }
  if (target.closest('a[download]')) return 'download'
  if (target.closest('a[href^="#"]')) return 'nav'
  return 'click'
}

function press(target: EventTarget | null): void {
  sfx.unlock()
  const kind = kindFor(target)
  if (kind) sfx.play(kind)
}

/**
 * Sound wakes on the visitor's first real gesture: a mouse press, a tap or a key.
 * A finger or pen going down is not one yet (it may be a swipe), so those wait for the tap itself.
 */
function useSoundOnPress(): void {
  useEffect(() => {
    let mouse = true
    const onDown = (e: PointerEvent) => {
      mouse = e.pointerType === 'mouse'
      if (mouse) press(e.target)
    }
    const onClick = (e: MouseEvent) => {
      // detail is 0 when a key pressed the button: keys unlock the sound but stay quiet.
      if (!mouse && e.detail > 0) press(e.target)
    }
    const onKey = (e: KeyboardEvent) => {
      if (!SILENT_KEYS.includes(e.key)) sfx.unlock()
    }
    const options = { capture: true, passive: true } as const
    document.addEventListener('pointerdown', onDown, options)
    document.addEventListener('click', onClick, options)
    document.addEventListener('keydown', onKey, options)
    return () => {
      document.removeEventListener('pointerdown', onDown, options)
      document.removeEventListener('click', onClick, options)
      document.removeEventListener('keydown', onKey, options)
    }
  }, [])
}

export default function FxProvider() {
  useSoundOnPress()

  return (
    <>
      <CustomCursor />
      <SoundToggle />
    </>
  )
}

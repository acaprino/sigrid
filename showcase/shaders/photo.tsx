// Keep the chosen photograph in this tab. The gallery URL and copied code never include its contents.
import { useEffect, useRef, useState } from 'react'
import { Button, Icon } from '../../src/primitives'
import type { Adjustments } from './artwork'

export const defaults: Adjustments = { strength: 1, zoom: 1, panX: 0.5, panY: 0.5 }
const formats = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

/** A static treatment of the chosen image when the device cannot run the full filter. */
export function stillPhoto(name: string, values: Record<string, number>): { blur?: number; overlay?: string } {
  switch (name) {
    case 'Frosted figure':
      return { blur: 8 * (values.fxBlurRadius ?? 1) }
    case 'Vermilion mist': {
      const width = 4 * (values.fxSilkWidth ?? 1)
      const depth = 14 * (values.fxLakeDepth ?? 1)
      return { overlay: [
        `linear-gradient(to top, #10192255 ${depth}%, transparent ${depth}%)`,
        `linear-gradient(to right, transparent ${66.8 - width}%, #ac0921df ${66.8 - width}%, #900319ef ${66.8 + width}%, transparent ${66.8 + width}%)`,
        `radial-gradient(ellipse at 77% 48%, rgb(255 198 139 / ${0.38 * (values.fxMist ?? 1)}), transparent 58%)`,
      ].join(', ') }
    }
    case 'Red grasp':
      return { overlay: 'repeating-linear-gradient(90deg, #ed10205c 0, transparent 6%), radial-gradient(#ff142b88, transparent 65%)' }
    case 'Aftertouch':
      return { overlay: 'radial-gradient(ellipse at 70% 72%, #ffbc5caa, #ed340f88 35%, #41141399)' }
    default:
      return {}
  }
}

export function usePhoto() {
  const [url, setUrl] = useState<string>()
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(defaults)
  const request = useRef(0)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  useEffect(() => () => { request.current++ }, [])

  async function choose(file?: File) {
    const current = ++request.current
    setError('')
    if (!file) {
      setUrl(undefined)
      setSettings(defaults)
      trigger.current?.focus()
      return
    }
    if (!formats.includes(file.type)) {
      setError('Choose a JPEG, PNG, WebP or AVIF photo.')
      return
    }
    const next = URL.createObjectURL(file)
    const image = new Image()
    image.src = next
    try {
      await image.decode()
      if (current === request.current) {
        setUrl(next)
        setSettings(defaults)
        return
      }
    } catch {
      if (current === request.current) setError('Could not read this photo. Try a different file.')
    }
    URL.revokeObjectURL(next)
  }

  return { url, choose, settings, setSettings, error, setError, trigger }
}

export function PhotoPicker({ photo }: { photo: ReturnType<typeof usePhoto> }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept={formats.join(',')}
        aria-label="Local photo"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void photo.choose(file)
        }}
      />
      <Button ref={photo.trigger} variant="outline" onAction={() => input.current?.click()}>
        <Icon name="upload" />
        {photo.url ? 'Change photo' : 'Choose photo'}
      </Button>
    </>
  )
}

export async function saveFrame(canvas: HTMLCanvasElement, name: string) {
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!png) throw new Error('Empty frame')
  const url = URL.createObjectURL(png)
  const link = document.createElement('a')
  link.download = name + '.png'
  link.href = url
  link.click()
  // Keep the object URL valid until the browser has started its download.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Isolated bench for `Lightbox` (inline data-URI SVG thumbnails, keyboard & pointer open, ArrowLeft/ArrowRight
// navigation, captions & live counter, boundary button disabling, return-flight motion, and opener focus restoration).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'
import { Lightbox, type LightboxImage } from '../../src/components'
import { FOCUS_RING } from '../../src/lib/focus'
import { cn } from '../../src/lib/utils'

const drawn = (ground: string, sun: string, hill: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="${ground}"/><circle cx="600" cy="150" r="60" fill="${sun}"/><path d="M0 400 Q200 250 400 380 T800 340 V500 H0Z" fill="${hill}"/></svg>`,
  )}`

const PICTURES: readonly LightboxImage[] = [
  {
    id: 'p1',
    src: drawn('#cfe3f3', '#f6d98a', '#7fae8b'),
    alt: 'A hill under a morning sun',
    caption: 'The site from the north, in the morning.',
  },
  {
    id: 'p2',
    src: drawn('#f3d9c4', '#e98b5b', '#8c6f5e'),
    alt: 'The same hill at sunset',
  },
  {
    id: 'p3',
    src: drawn('#2c3550', '#e8e6da', '#1d2438'),
    alt: 'The hill at night',
    caption: 'After the lights were set.',
  },
]

export default function LightboxBench() {
  const [open, setOpen] = React.useState(false)
  const [at, setAt] = React.useState(0)
  const [origin, setOrigin] = React.useState<{ imageId: string; element: HTMLImageElement } | undefined>(undefined)
  const thumbnails = React.useRef(new Map<string, HTMLImageElement>())

  const openFromThumbnail = (index: number) => {
    const picture = PICTURES[index]
    if (!picture) return
    const element = thumbnails.current.get(picture.id)
    setOrigin(element ? { imageId: picture.id, element } : undefined)
    setAt(index)
    setOpen(true)
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Lightbox bench</Heading>
        <Text variant="muted" data-testid="lightbox-telemetry">
          open:{String(open)} index:{at} picture:{PICTURES[at]?.id ?? 'none'}
        </Text>
      </Column>

      <Column gap="sm">
        <Heading level={2}>Site photographs</Heading>
        <Cluster gap="sm" wrap>
          {PICTURES.map((picture, index) => (
            <button
              key={picture.id}
              type="button"
              aria-label={`Open: ${picture.alt}`}
              onClick={() => openFromThumbnail(index)}
              className={cn('h-20 w-32 overflow-hidden rounded-md shadow-xs', FOCUS_RING)}
            >
              <img
                ref={(element) => {
                  if (element) thumbnails.current.set(picture.id, element)
                  else thumbnails.current.delete(picture.id)
                }}
                src={picture.src}
                alt=""
                className="size-full object-cover"
              />
            </button>
          ))}
        </Cluster>
        <Cluster gap="sm" wrap>
          <Button
            onClick={() => {
              setOrigin(undefined)
              setAt(0)
              setOpen(true)
            }}
          >
            Open gallery
          </Button>
        </Cluster>
      </Column>

      <Lightbox
        open={open}
        onOpenChange={setOpen}
        title="Photos of the site"
        images={PICTURES}
        index={at}
        onIndexChange={setAt}
        origin={origin}
      />
    </Column>
  )
}

// Real targets and local artwork for the media, instrument and motion pages. Previews never request a graphics context.
import * as React from 'react'
import { MediaGrid, MediaCard, MediaShelf, MediaStage, ImageCompare, FlipCard, Lightbox, type MediaGridProps } from '../../src/components'
import { Button, Cluster, Column, Heading, Select, Text, RotaryDial, RulerSlider, WheelPicker, Rating, MotionText, DotMatrix, Milestone, MaterialSurface, VoiceOrb } from '../../src/primitives'
import { Section, useShowcaseLinks } from '../parts'

const covers = [
  ['hebrides', 'Outer Hebrides', 'A walking guide'], ['faroe', 'Faroe Islands', 'Above the cliffs'],
  ['lofoten', 'Lofoten', 'The midnight sun'], ['azores', 'Azores', 'The crater lakes'],
  ['cover', 'The crossing', 'Field notes'], ['hebrides', 'After the rain', 'Light on the dunes'],
].map(([key, title, caption], i) => ({ id: String(i), src: 'photos/' + key + '.jpg', alt: title!, title: title!, caption: caption!, description: caption! }))
const layouts = ['grid', 'list', 'mosaic', 'masonry'] as const
const ratios = ['tall', 'square', 'photo', 'tall', 'wide', 'square'] as const
const lens = ['18 mm', '28 mm', '35 mm', '50 mm', '85 mm'].map(label => ({ value: label, label }))

function Collection({ id, animated, preview }: SampleProps) {
  const [layout, setLayout] = React.useState<MediaGridProps['layout']>('grid')
  const [at, setAt] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  const [origin, setOrigin] = React.useState<{ imageId: string; element: HTMLImageElement | null }>()
  const items = React.useMemo(() => covers.slice(0, preview ? 2 : 6).map((cover, i) => ({
    ...cover, alt: '', focus: [i === 5 ? 90 : 45, 50] as const, ratio: layout === 'masonry' ? ratios[i] : 'tall' as const,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      event.currentTarget.focus({ preventScroll: true })
      setOrigin({ imageId: cover.id, element: event.currentTarget.querySelector('img') })
      setAt(i)
      setOpen(true)
    },
  })), [preview, layout])
  return <Column gap="md">
    {id === 'media-grid' && <>
      {!preview && <Cluster wrap>{layouts.map(l => <Button key={l} variant="outline" aria-pressed={l === layout} onAction={() => setLayout(l)}>{l[0]!.toUpperCase() + l.slice(1)}</Button>)}</Cluster>}
      <MediaGrid aria-label="Island guides" layout={layout} items={items} animated={animated} maxColumns={3} />
    </>}
    {id === 'media-card' && <MediaCard {...items[at]!} ratio="photo" />}
    {id === 'media-shelf' && <MediaShelf aria-label="Island guides" animated={animated}>{items.map(item => <MediaCard key={item.id} {...item} />)}</MediaShelf>}
    {id === 'media-stage' && <MediaStage {...covers[at]!} tools={<Button variant="outline" glass onAction={() => setOpen(true)}>View photo</Button>}>
      <Button variant="outline" glass onAction={() => setAt((at + 1) % covers.length)}>Next island</Button>
    </MediaStage>}
    {!preview && <Lightbox open={open} onOpenChange={setOpen} animated={animated} title="Island guides" images={covers} index={at} onIndexChange={setAt} origin={origin} />}
  </Column>
}

export type SampleProps = { id: string; animated?: boolean; preview?: boolean }

export function MediaSample({ id, animated = false, preview = false }: SampleProps) {
  const link = useShowcaseLinks()
  const [value, setValue] = React.useState(40)
  const [rating, setRating] = React.useState(3.5)
  const [wheel, setWheel] = React.useState('35 mm')
  const [count, setCount] = React.useState(0)
  const [texture, setTexture] = React.useState<'silk' | 'paper' | 'mesh' | 'ember-glow' | 'fibra' | 'node-pulse'>('silk')
  const [unit, setUnit] = React.useState<'morph' | 'word' | 'character' | 'flap'>('morph')
  const [effect, setEffect] = React.useState<'fade-in-blur' | 'blur' | 'slide' | 'scale' | 'fade'>('fade-in-blur')
  const change = <Button variant="outline" onAction={() => setCount(c => c + 1)}>Next reading</Button>
  const dial = { value, onValueChange: setValue, min: 0, max: 100, formatValue: (n: number) => n + ' mm', 'aria-label': 'Focal length' }
  const matrix = Array.from({ length: 7 }, (_, y) => Array.from({ length: 17 }, (_, x) => y >= 4 - 2 * Math.cos((x + count) / 2) ? 1 : 0))
  switch (id) {
    case 'image-compare': return <ImageCompare aria-label="Reveal the first island" before={covers[0]!} after={covers[2]!} value={value} onValueChange={setValue} />
    case 'rotary-dial': return <Column><RotaryDial {...dial} /><Text variant="note">Focal length in millimetres</Text></Column>
    case 'ruler-slider': return <RulerSlider {...dial} />
    case 'wheel-picker': return <Column><Text variant="strong">Lens · {wheel}</Text><WheelPicker aria-label="Lens" options={lens} value={wheel} onValueChange={setWheel} /></Column>
    case 'rating': return <Rating aria-label="Rate this guide" step={0.5} value={rating} onValueChange={setRating} />
    case 'flip-card': return <FlipCard label="Turn card" animated={animated} front={<Column><Heading size="card">Which country is Lofoten in?</Heading>
      <Button variant="outline" onAction={() => setCount(c => c + 1)}>Save for review · {count}</Button></Column>}
      back={<Column><Heading size="card">Norway</Heading><Button variant="outline" onAction={() => setCount(0)}>Clear review count</Button></Column>} />
    case 'motion-text': return <Column>
      <Heading size="display" level={3}><MotionText by={unit} effect={effect} animated={animated}>{unit === 'flap' ? String(1240 + count) : unit === 'morph' ? (count % 2 ? 'Continue' : 'Confirm') : count % 2 ? 'Midnight sun' : 'Northern lights'}</MotionText></Heading>
      {!preview && <Cluster wrap>
        <Select aria-label="Transition" options={['morph', 'word', 'character', 'flap'].map(value => ({ value, label: value }))} value={unit} onValueChange={v => setUnit(v as typeof unit)} />
        {(unit === 'word' || unit === 'character') && <Select aria-label="Effect" options={['fade-in-blur', 'blur', 'slide', 'scale', 'fade'].map(value => ({ value, label: value }))} value={effect} onValueChange={v => setEffect(v as typeof effect)} />}
        {change}
      </Cluster>}
    </Column>
    case 'dot-matrix': return <Column><DotMatrix animated={animated} rows={matrix} aria-label={`Wave sample ${count + 1}`} />{!preview && change}</Column>
    case 'milestone': return <Column><Milestone animated={animated} trigger={count}><Heading size="card">{count} walks completed</Heading></Milestone>
      <Button onAction={() => setCount(c => c + 1)}>Finish a walk</Button></Column>
    case 'material-surface': return <Column>
      <MaterialSurface texture={texture} level={value / 100} shader={!preview} animated={animated}>
        {texture === 'node-pulse' ? <Cluster pad="md">
          <Button asChild size="sm" variant="outline" glass="dark">
            <a {...link('shaders', 'shader-node-pulse')}>Open in Shaders</a>
          </Button>
        </Cluster> : null}
      </MaterialSurface>
      {!preview && <><Select aria-label="Texture" options={[
        { value: 'paper', label: 'Paper' }, { value: 'mesh', label: 'Mesh' }, { value: 'silk', label: 'Silk' },
        { value: 'ember-glow', label: 'Ember glow' }, { value: 'fibra', label: 'Fibra' }, { value: 'node-pulse', label: 'Node pulse' },
      ]} value={texture} onValueChange={v => setTexture(v as typeof texture)} />
        {texture === 'silk' && <RulerSlider {...dial} aria-label="Silk position" formatValue={v => v + '%'} />}</>}
    </Column>
    case 'voice-orb': return <Column><VoiceOrb label={value > 0 ? 'Listening' : 'Silent'} level={value / 100} animated={animated} />
      {!preview && <RulerSlider {...dial} aria-label="Input level" formatValue={v => v + '%'} />}</Column>
    default: return <Collection id={id} animated={animated} preview={preview} />
  }
}

export function MediaExample({ id, title, animated }: { id: string; title: string; animated: boolean }) {
  return <Section id={id} title={title} unframed>
    <div className={id === 'media-grid' || id === 'media-shelf' ? 'w-full min-w-0' : 'w-full max-w-md min-w-0'}>
      <MediaSample id={id} animated={animated} />
    </div>
  </Section>
}

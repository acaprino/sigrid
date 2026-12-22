// Real targets and local artwork for the media, instrument and motion pages. Previews never request a graphics context.
import * as React from 'react'
import { ChipStrip, FocusCard, MediaGrid, MediaCard, MediaShelf, MediaHero, MediaStage, ImageCompare, FlipCard, Lightbox, type MediaGridProps } from '../../src/components'
import { Button, Icon, Cell, Cluster, Column, Heading, Select, Text, ToggleGroup, ToggleGroupItem, RotaryDial, RulerSlider, WheelPicker, Rating, MotionText, DotMatrix, Milestone, MaterialSurface, SilkStage, VoiceOrb } from '../../src/primitives'
import { Section, useShowcaseLinks } from '../parts'

const covers = ([
  ['hebrides', 'Outer Hebrides', 'A walking guide', 'Walks', 'tall'],
  ['faroe', 'Faroe Islands', 'Above the cliffs', 'Walks', 'square'],
  ['lofoten', 'Lofoten', 'The midnight sun', 'Field notes', 'photo'],
  ['azores', 'Azores', 'The crater lakes', 'Walks', 'tall'],
  ['cover', 'The crossing', 'Field notes', 'Field notes', 'wide'],
  ['dunes', 'After the rain', 'Light on the dunes', 'Field notes', 'square', 'hebrides'],
] as const).map(([id, title, caption, kind, shape, photo = id]) => ({
  id, src: 'photos/' + photo + '.jpg', alt: title, title, caption, description: caption, kind, shape,
}))
const layouts = ['grid', 'list', 'mosaic', 'masonry'] as const
const lens = ['18 mm', '28 mm', '35 mm', '50 mm', '85 mm'].map(label => ({ value: label, label }))

function Hero({ preview }: { preview: boolean }) {
  const [at, setAt] = React.useState(0)
  const [saved, setSaved] = React.useState<readonly string[]>(['faroe'])
  const [state, setState] = React.useState<'Picture' | 'On its way' | 'No picture'>('Picture')
  const guide = covers[at]!
  const kept = saved.includes(guide.id)
  return <Column gap="md">
    <MediaHero level={3} src={state === 'Picture' ? guide.src : null} pending={state === 'On its way'} focus={[45, 50]} title={guide.title}
      kicker={kept ? 'Saved for the weekend' : guide.description} start={<Text variant="strong">This week</Text>}
      actions={kept
        ? <Button shape="pill" variant="outline" glass="dark" onAction={() => setSaved(saved.filter(id => id !== guide.id))}>Undo</Button>
        : <Button shape="pill" onAction={() => setSaved([...saved, guide.id])}>Save the walk</Button>}>
      {preview ? undefined : <Column pad="md">
        <Cluster wrap={false} align="start" gap="sm">{covers.slice(0, 4).map((cover, i) => i === at ? null : <Cell key={cover.id} grow>
          <MediaCard src={cover.src} alt="" title={cover.title} ratio="photo" captionAt="below" done={saved.includes(cover.id)} onClick={() => setAt(i)} />
        </Cell>)}</Cluster>
      </Column>}
    </MediaHero>
    {!preview && <ToggleGroup aria-label="Picture state" value={state} onValueChange={setState}>{(['Picture', 'On its way', 'No picture'] as const).map(s => <ToggleGroupItem key={s} value={s}>{s}</ToggleGroupItem>)}</ToggleGroup>}
  </Column>
}

function Collection({ id, animated, preview }: SampleProps) {
  const [layout, setLayout] = React.useState<NonNullable<MediaGridProps['layout']>>('grid')
  const [filter, setFilter] = React.useState('All')
  const [selected, setSelected] = React.useState(covers[0]!.id)
  const [open, setOpen] = React.useState(false)
  const [origin, setOrigin] = React.useState<{ imageId: string; element: HTMLImageElement | null }>()
  const images = React.useMemo(() => id === 'media-grid' && !preview && filter !== 'All'
    ? covers.filter(cover => cover.kind === filter) : covers, [id, preview, filter])
  const at = Math.max(0, images.findIndex(cover => cover.id === selected))
  const items = React.useMemo(() => (preview ? images.slice(0, 2) : images).map(cover => ({
    ...cover, alt: '', focus: [cover.id === 'dunes' ? 90 : 45, 50] as const, ratio: layout === 'masonry' ? cover.shape : 'tall' as const,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      event.currentTarget.focus({ preventScroll: true })
      setOrigin({ imageId: cover.id, element: event.currentTarget.querySelector('img') })
      setSelected(cover.id)
      setOpen(true)
    },
  })), [images, preview, layout])
  return <Column gap="md">
    {id === 'media-grid' && <>
      {!preview && <ToggleGroup aria-label="Layout" value={layout} onValueChange={setLayout}>{layouts.map(l => <ToggleGroupItem key={l} value={l}>{l[0]!.toUpperCase() + l.slice(1)}</ToggleGroupItem>)}</ToggleGroup>}
      {!preview && <ChipStrip aria-label="Guide type" surface="sheet" wrap animated={animated} onToggle={setFilter}
        items={['All', 'Walks', 'Field notes'].map(value => ({ value, label: value, pressed: filter === value }))} />}
      <MediaGrid aria-label="Island guides" layout={layout} items={items} animated={animated} maxColumns={3} />
    </>}
    {id === 'media-card' && <MediaCard {...items[at]!} ratio="photo" />}
    {id === 'media-shelf' && <MediaShelf aria-label="Island guides" animated={animated}>{items.map(item => <MediaCard key={item.id} {...item} />)}</MediaShelf>}
    {id === 'media-stage' && <MediaStage {...covers[at]!} tools={<Button variant="outline" glass onAction={() => setOpen(true)}>View photo</Button>}>
      <Button variant="outline" glass onAction={() => setSelected(covers[(at + 1) % covers.length]!.id)}>Next island</Button>
    </MediaStage>}
    {!preview && <Lightbox open={open} onOpenChange={setOpen} animated={animated} title="Island guides" images={images} index={at}
      onIndexChange={index => setSelected(images[index]!.id)} origin={origin} />}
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
    case 'media-hero': return <Hero preview={preview} />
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
    case 'silk-stage': return <Column>
      <div className="h-80 w-full">
        <SilkStage lit={value > 0} level={value / 100} animated={animated}>
          <Column gap="xs" pad="lg"><Heading size="display" level={3}>{value > 0 ? 'I’m listening' : 'What’s on your mind?'}</Heading><Text variant="soft">Say it all as it comes</Text></Column>
        </SilkStage>
      </div>
      {!preview && <RulerSlider {...dial} aria-label="Voice level" formatValue={v => v + '%'} />}
      {!preview && <FocusCard aria-label="Now" silk eyebrow="Now" title="Send the draft to the team" subtitle="11:00 · 45 min" actions={[{ id: 'done', label: 'Complete', icon: <Icon name="check" /> }, { id: 'timer', label: 'Start the timer', icon: <Icon name="focus" />, iconOnly: true }]} />}
    </Column>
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

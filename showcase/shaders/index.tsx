// Keep one live preview. The named presets and the reduced-motion fallback use first frames of the same scenes.
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { CopyButton, SearchableSelect } from '../../src/components'
import { usePhone } from '../../src'
import { useMotionAllowed } from '../../src/internal/motion'
import {
  Button, Cell, Cluster, Column, Heading, Icon, RadioGroup, RadioGroupItem, Slider, Text, ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'
import { Page } from '../parts'
import type { Tuning } from './artwork'
import source from './artwork.tsx?raw'
import { PhotoPicker, saveFrame, stillPhoto, usePhoto } from './photo'
import { plasmaShapes } from './plasma'
import { scenes, type Scene } from './scenes'
import { initialTuning, Settings } from './settings'

const ShaderArtwork = lazy(() => import('./artwork'))
type Photo = ReturnType<typeof usePhoto>
const slug = (scene: Scene) => scene.id ?? 'shader-' + scene.name.toLowerCase().replace(/ /g, '-')
const options = scenes.map((scene) => ({ value: slug(scene), label: scene.name }))

function Picker({ preset, index, onSelect }: { preset: Scene; index: number; onSelect: (id: string) => void }) {
  const grid = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    const area = grid.current
    const item = selected.current
    if (!area || !item || expanded) return
    // Keep the focus ring visible without moving the page or the preview.
    const box = area.getBoundingClientRect()
    const tile = item.getBoundingClientRect()
    const inset = parseFloat(getComputedStyle(area).paddingInlineStart)
    if (tile.left < box.left + inset) area.scrollLeft += tile.left - box.left - inset
    else if (tile.right > box.right - inset) area.scrollLeft += tile.right - box.right + inset
  }, [preset, expanded])

  return (
    <Column gap="lg" as="section" aria-label="Preset library">
      <Cluster justify="between">
        <Cluster>
          <Heading level={2} size="card" icon={<Icon name="image" />}>Presets</Heading>
          <Text numeric variant="soft" aria-live="polite" aria-atomic>
            <Text srOnly>{preset.name} {preset.shape} </Text>
            {String(index + 1).padStart(2, '0')} / {scenes.length}
          </Text>
        </Cluster>
        <Button variant="ghost" edge="end" aria-expanded={expanded} onAction={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Show all'}
        </Button>
      </Cluster>
      <RadioGroup
        ref={grid}
        aria-label="Shader preset"
        orientation="horizontal"
        className={expanded
          ? 'grid grid-cols-2 gap-4 @lg/showcase:grid-cols-3 @3xl/showcase:grid-cols-5'
          : '-m-2 grid grid-flow-col auto-cols-[44%] gap-4 overflow-x-auto overscroll-x-contain p-2 @lg/showcase:auto-cols-[30%] @3xl/showcase:auto-cols-[calc((100%-4rem)/5)]'}
        value={preset.name}
        onValueChange={(value) => {
          const next = scenes.find((scene) => scene.name === value)
          if (next) onSelect(slug(next))
        }}
      >
        {scenes.map((scene) => {
          const chosen = scene.name === preset.name
          const id = 'pick-' + slug(scene)
          return (
            <div key={id} ref={chosen ? selected : undefined} className="grid min-w-0 content-start gap-2">
              <div className="relative grid">
                <img alt="" src={chosen ? preset.poster : scene.poster} className="pointer-events-none absolute inset-0 size-full rounded-md object-cover" />
                <RadioGroupItem
                  id={id}
                  value={scene.name}
                  aria-label={scene.name}
                  variant="swatch"
                  className="aspect-video h-auto w-full rounded-md pointer-coarse:h-auto pointer-coarse:w-full"
                />
              </div>
              <label htmlFor={id} className="cursor-pointer">
                <Text truncate variant={chosen ? 'strong' : 'soft'}>{scene.name}</Text>
              </label>
            </div>
          )
        })}
      </RadioGroup>
    </Column>
  )
}

function Preview({ panel, preset, photo, tuning, speed, active, onUnavailable }: {
  panel: RefObject<HTMLDivElement | null>; preset: Scene; photo: Photo; tuning: Tuning
  speed: number; active: boolean; onUnavailable: () => void
}) {
  const [spot, setSpot] = useState<{ x: number; y: number }>()
  const ripple = preset.name === 'Dot ripple' && active
  const still = !active && photo.url && preset.sample ? stillPhoto(preset.name, tuning.values) : undefined
  const { zoom, panX, panY, strength } = photo.settings
  function aim(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    setSpot({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height })
  }
  return (
    <div className="relative aspect-video max-h-[34svh] w-full overflow-hidden rounded-lg bg-paper-2 @3xl/showcase:min-h-80 @3xl/showcase:max-h-[52svh]">
      <div className="absolute inset-0 flex items-center justify-center [container-type:size]">
        <div
          role="img"
          aria-label={preset.name}
          ref={panel}
          className={photo.url ? 'relative max-w-full overflow-hidden' : 'relative size-full'}
          onPointerMove={ripple ? aim : undefined}
          onPointerDown={ripple ? aim : undefined}
          onPointerLeave={ripple ? (event) => {
            if (event.pointerType !== 'touch') setSpot(undefined)
          } : undefined}
        >
          <img alt="" draggable={false} src={photo.url ?? preset.poster}
            style={still ? {
              filter: still.blur ? `blur(${still.blur * strength}px)` : undefined,
              transform: `scale(${zoom})`, transformOrigin: `${panX * 100}% ${panY * 100}%`,
            } : undefined}
            className={photo.url ? 'block max-h-[100cqh] max-w-full' : 'absolute inset-0 size-full object-cover'} />
          {still?.overlay && <span aria-hidden="true" className="pointer-events-none absolute inset-0"
            style={{ background: still.overlay, opacity: strength }} />}
          {active && (
            <Suspense fallback={null}>
              <div className="pointer-events-none absolute inset-0">
                <ShaderArtwork
                  key={photo.url ?? preset.shape}
                  preset={preset}
                  photo={photo.url ?? preset.sample}
                  settings={photo.settings}
                  tuning={tuning}
                  speed={speed}
                  spot={ripple ? spot : undefined}
                  onUnavailable={onUnavailable}
                />
              </div>
            </Suspense>
          )}
        </div>
      </div>
      {!active && !photo.url && preset.clip && (
        <div className="absolute end-3 bottom-3">
          <Button asChild glass="dark" variant="outline">
            <a href={preset.clip} target="_blank" rel="noopener noreferrer"><Icon name="play" />Play video</a>
          </Button>
        </div>
      )}
    </div>
  )
}

function exampleCode(preset: Scene, photo: Photo, tuning: Tuning) {
  const settings = photo.url || preset.sample
    ? ` photo="./photo.jpg" settings={${JSON.stringify(photo.settings)}}` : ''
  const code = [
    preset.contain && '  contain: true,',
    preset.grain != null && `  grain: ${preset.grain},`,
    `  controls: ${JSON.stringify(preset.controls)},`,
    `  motion: ${JSON.stringify(preset.motion)},`,
    preset.paint && `  paint: \`${preset.paint}\`,`,
    preset.filter && `  filter: \`${preset.filter}\`,`,
  ].filter(Boolean).join('\n')
  return `// Run npm install shaders@5.0.1 and give the parent a height.
// <ShaderArtwork preset={preset} tuning={tuning}${settings} />
${source}
export const preset: Study = {
  name: '${preset.name}',
${code}
}
export const tuning: Tuning = ${JSON.stringify(tuning, null, 2)}
`
}

export default function ShaderGallery({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  const plasma = id === 'shader-blue-wings' ? plasmaShapes[0] : plasmaShapes.find((shape) => shape.id === id)
  const preset: Scene = plasma ?? scenes.find((scene) => slug(scene) === id) ?? scenes[0]!
  const panel = useRef<HTMLDivElement>(null)
  const phone = usePhone()
  const localPhoto = usePhoto()
  const [plasmaId, setPlasmaId] = useState(plasma?.id ?? plasmaShapes[0].id)
  const [edits, setEdits] = useState<Record<string, Tuning>>({})
  const [paused, setPaused] = useState(false)
  const [unavailable, setUnavailable] = useState(() => typeof navigator !== 'undefined' && !('gpu' in navigator))
  // Keep the local file when switching back to a photo filter. Procedural studies need WebGPU to relight it.
  const photo = unavailable && !preset.sample ? { ...localPhoto, url: undefined } : localPhoto
  const motion = useMotionAllowed()
  const live = motion && !unavailable
  const index = scenes.findIndex((scene) => scene.name === preset.name)
  const select = (next: string) => onSelect(next === plasmaShapes[0].id ? plasmaId : next)
  const turn = (step: number) => select(options[(index + step + options.length) % options.length]!.value)
  const initial = useMemo(() => initialTuning(preset), [preset])
  const key = slug(preset)
  const tuning = edits[key] ?? initial
  const modified = tuning !== initial
  const active = !unavailable && (motion || Boolean(photo.url) || modified)

  function change(next?: Tuning) {
    setEdits((prev) => {
      const updated = { ...prev }
      if (next) updated[key] = next
      else delete updated[key]
      return updated
    })
  }

  async function save() {
    const canvas = panel.current?.querySelector('canvas')
    try {
      if (!canvas) throw new Error('Waiting for renderer')
      await saveFrame(canvas, slug(preset))
      photo.setError('')
    } catch (error) {
      photo.setError('Could not save this frame. Wait for the preview and try again.')
      throw error
    }
  }

  return (
    <Page
      title="Shaders"
      actions={
        <>
          {!unavailable && !preset.sample && <PhotoPicker photo={photo} />}
          <CopyButton label="Copy React code" showLabel={!phone} value={exampleCode(preset, photo, tuning)} variant="outline" />
        </>
      }
    >
      <Column gap="xl">
        {photo.error && <Text role="alert">{photo.error}</Text>}
        <div className="grid min-w-0 items-start gap-4 @3xl/showcase:grid-cols-[minmax(0,1fr)_20rem] @3xl/showcase:gap-6">
          <Column gap="md">
            <Preview
              panel={panel}
              preset={preset}
              photo={photo}
              tuning={tuning}
              speed={paused || !motion ? 0 : tuning.speed}
              active={active}
              onUnavailable={() => setUnavailable(true)}
            />
            <Cluster justify="between" gap="md" wrap={false}>
              {live ? (
                <div className="flex min-w-0 flex-1 items-center gap-3 @lg/showcase:max-w-80">
                  <Button size="icon" aria-label={paused ? 'Play' : 'Pause'} variant="outline" onAction={() => setPaused(!paused)}>
                    <Icon name={paused ? 'play' : 'pause'} />
                  </Button>
                  <span className="@max-sm/showcase:hidden"><Text variant="soft">Speed</Text></span>
                  <Slider className="min-w-0 flex-1" aria-label="Playback speed" value={tuning.speed}
                    onValueChange={(speed) => change({ ...tuning, speed })} min={0.25} max={3} step={0.25} />
                  <Text numeric variant="soft">{tuning.speed.toFixed(2)}×</Text>
                </div>
              ) : (
                <Text role="status" variant="muted">
                  {unavailable && photo.url ? 'Static preview. Full effects need WebGPU.'
                    : unavailable ? 'Still preview. WebGPU is unavailable.' : 'Still preview. Motion is off.'}
                </Text>
              )}
              {!unavailable && <Button onAction={save} disabled={!active}><Icon name="download" />Save PNG</Button>}
            </Cluster>
          </Column>
          <Column gap="lg" as="aside" aria-label="Shader controls">
            <Cluster gap="sm" wrap={false}>
              <Cell grow>
                <SearchableSelect
                  aria-label="Current shader"
                  searchLabel="Find a shader"
                  options={options}
                  value={options[index]!.value}
                  onValueChange={select}
                />
              </Cell>
              <Button size="icon" aria-label="Previous shader" variant="outline" onAction={() => turn(-1)}>
                <Icon name="moveLeft" className="rtl:rotate-180" />
              </Button>
              <Button size="icon" aria-label="Next shader" variant="outline" onAction={() => turn(1)}>
                <Icon name="moveRight" className="rtl:rotate-180" />
              </Button>
            </Cluster>
            {preset.sample && (
              <Cluster justify="between" gap="sm">
                <Cluster gap="sm" wrap={false}>
                  <img alt="" className="size-8 rounded-sm object-cover" src={photo.url ?? preset.sample} />
                  <Text variant="soft">Background photo</Text>
                </Cluster>
                <PhotoPicker photo={photo} />
              </Cluster>
            )}
            <Settings
              key={photo.url}
              preset={preset}
              photo={photo}
              tuning={tuning}
              change={change}
              reset={() => change()}
              modified={modified}
              shape={plasma && (
                <ToggleGroup aria-label="Plasma shape" fill value={plasma.id} onValueChange={(next) => {
                  setPlasmaId(next)
                  onSelect(next)
                }}>
                  {plasmaShapes.map(({ id, shape }) => <ToggleGroupItem key={id} value={id}>{shape}</ToggleGroupItem>)}
                </ToggleGroup>
              )}
            />
          </Column>
        </div>
        <Picker preset={preset} index={index} onSelect={(next) => {
          select(next)
          // A pointer selection deep in the library should reveal the result. Arrow keys stay in the picker.
          if (!document.activeElement?.matches(':focus-visible')) panel.current?.scrollIntoView({ block: 'nearest' })
        }} />
      </Column>
    </Page>
  )
}

// Keep one live preview. The named presets and the reduced-motion fallback use first frames of the same scenes.
import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { CopyButton, SearchableSelect } from '../../src/components'
import { usePhone } from '../../src'
import { useShaderRate } from '../../src/components/shaders/artwork'
import {
  Button, Cell, Cluster, Column, Heading, Icon, RadioGroup, RadioGroupItem, Slider, Text, ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'
import { Page } from '../parts'
import { ShaderArtwork } from '../../src/shaders'
import { PhotoPicker, saveFrame, stillPhoto, usePhoto } from './photo'
import { plasmaShapes, scenes, webApps, type Scene } from './scenes'
import { initialTuning, Settings, type Tuning } from './settings'
import { backgrounds, effects, findRecipe, recipeId, studyFrame } from './recipes'
import { Stage } from './stage'

const Library = lazy(() => import('./library'))
type Photo = ReturnType<typeof usePhoto>
const slug = (scene: Scene) => scene.id ?? 'shader-' + scene.name.toLowerCase().replace(/ /g, '-')
const options = scenes.map((scene) => ({ value: slug(scene), label: scene.name }))

const Picker = memo(function Picker({ preset, index, onSelect }: { preset: Scene; index: number; onSelect: (id: string) => void }) {
  const grid = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  // Native lazy loading can fetch several screens ahead, including a whole horizontal strip.
  // Reserve every radio for keyboard navigation, but fetch only nearby thumbnails.
  useEffect(() => {
    const area = grid.current
    if (!area) return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const img = entry.target as HTMLImageElement
        img.src = img.dataset.poster!
        observer.unobserve(img)
      }
    }, { root: expanded ? null : area, rootMargin: expanded ? '160px' : '0px 160px' })
    for (const image of area.querySelectorAll('img[data-poster]:not([src])')) observer.observe(image)
    return () => observer.disconnect()
  }, [expanded, preset])
  useEffect(() => {
    const area = grid.current
    const item = selected.current
    if (!area || !item || expanded) return
    // Keep the focus ring visible without moving the page or the preview.
    const box = area.getBoundingClientRect()
    const tile = item.getBoundingClientRect()
    const style = getComputedStyle(area)
    const inset = parseFloat(style.paddingInlineStart)
    if (preset === webApps[0]) {
      // Show the collection from its first tile when jumping from either end of the strip.
      area.scrollLeft += style.direction === 'rtl' ? tile.right - box.right + inset : tile.left - box.left - inset
    } else if (tile.left < box.left + inset) area.scrollLeft += tile.left - box.left - inset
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
        <Cluster gap="sm">
          <Button variant="ghost" onAction={() => {
            setExpanded(false)
            onSelect(slug(webApps[0]!))
          }}>Web apps</Button>
          <Button variant="ghost" edge="end" aria-expanded={expanded} onAction={() => setExpanded(!expanded)}>
            {expanded ? 'Show less' : 'Show all'}
          </Button>
        </Cluster>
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
                <img alt="" decoding="async" data-poster={scene.poster} src={chosen ? preset.poster : undefined} className="pointer-events-none absolute inset-0 size-full rounded-md object-cover" />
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
})

function Preview({ panel, preset, photo, tuning, paused, active, onReady, onUnavailable }: {
  panel: RefObject<HTMLDivElement | null>; preset: Scene; photo: Photo; tuning: Tuning
  paused: boolean; active: boolean; onReady: () => void; onUnavailable: () => void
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
    <>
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
          <img alt="" draggable={false} fetchPriority="high" src={photo.url ?? preset.poster}
            style={still ? {
              transform: `scale(${zoom})`, transformOrigin: `${panX * 100}% ${panY * 100}%`,
            } : { objectPosition: photo.url ? undefined : preset.preset.posterPosition }}
            className={photo.url ? 'block max-h-[100cqh] max-w-full' : 'absolute inset-0 size-full object-cover'} />
          {still?.overlay && <span aria-hidden="true" className="pointer-events-none absolute inset-0"
            style={{
              background: still.overlay, opacity: strength,
              backdropFilter: still.blur ? `blur(${still.blur}px)` : undefined,
            }} />}
          {active && (
            <div className={tuning.followPointer ? 'absolute inset-0' : 'pointer-events-none absolute inset-0'}>
              <ShaderArtwork
                preset={preset.preset}
                photo={photo.url ?? preset.sample}
                poster={false}
                maxFps={tuning.maxFps}
                settings={photo.settings}
                tuning={tuning}
                paused={paused}
                spot={ripple ? spot : undefined}
                onReady={onReady}
                onUnavailable={onUnavailable}
              />
            </div>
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
    </>
  )
}

function exampleCode(preset: Scene, photo: Photo, edit?: Tuning) {
  const name = preset.exportName
  const image = photo.url || preset.sample
  const settings = image ? ` photo="./photo.jpg" settings={${JSON.stringify(photo.settings)}}` : ''
  const { maxFps, ...tuning } = edit ?? {}
  const limit = maxFps ? ` maxFps={${maxFps}}` : ''
  const edits = edit ? ` tuning={${JSON.stringify(tuning, null, 2)}}` : ''
  const poster = image ? '' : ` poster="./${slug(preset)}.webp"`
  return `// npm install shaders@5.0.1
// Give the parent a height. ${image ? 'Replace ./photo.jpg with your image.' : 'Serve the saved preset WebP beside the page.'}
import { ShaderArtwork, ${name} } from '@acaprino/sigrid/shaders'

export default function Background({ children }: { children?: React.ReactNode }) {
  return <ShaderArtwork preset={${name}}${poster}${settings}${limit}${edits}>
    {children}
  </ShaderArtwork>
}
`
}

export default function ShaderGallery({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  const [screen, setScreen] = useState(false)
  const [libraryEdits, setLibraryEdits] = useState<Record<string, Record<string, number>>>({})
  const stock = findRecipe(id)
  const frameMode = id.startsWith('shader-library-frame-')
  const study = stock?.study ?? (frameMode ? id.replace('shader-library-frame-', 'shader-') : id)
  const plasma = study === 'shader-blue-wings' ? plasmaShapes[0] : plasmaShapes.find((shape) => shape.id === study)
  const preset: Scene = plasma ?? scenes.find((scene) => slug(scene) === study) ?? scenes[0]!
  const panel = useRef<HTMLDivElement>(null)
  const phone = usePhone()
  const localPhoto = usePhoto()
  const [plasmaId, setPlasmaId] = useState(plasma?.id ?? plasmaShapes[0].id)
  const [edits, setEdits] = useState<Record<string, Tuning>>({})
  const [paused, setPaused] = useState(false)
  const [unavailable, setUnavailable] = useState(() => typeof navigator !== 'undefined' && !('gpu' in navigator))
  // Keep the local file when switching back to a photo filter. Procedural studies need WebGPU to relight it.
  const photo = unavailable && !preset.sample ? { ...localPhoto, url: undefined } : localPhoto
  const motion = useShaderRate() > 0
  const live = motion && !unavailable
  const index = scenes.findIndex((scene) => scene.name === preset.name)
  const select = useCallback((next: string) => onSelect(next === plasmaShapes[0].id ? plasmaId : next), [onSelect, plasmaId])
  const pick = useCallback((next: string) => {
    select(next)
    // Only pointer selection should reveal the preview. Keep arrow key focus in the strip.
    if (!document.activeElement?.matches(':focus-visible')) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [select])
  const turn = (step: number) => select(options[(index + step + options.length) % options.length]!.value)
  const initial = useMemo(() => initialTuning(preset.preset), [preset])
  const key = slug(preset)
  const tuning = edits[key] ?? initial
  const subject = tuning.values.fxSubject ?? 0
  const scene = useMemo(() => {
    const poster = preset.subjectPosters?.[`./meduse/${String(subject).padStart(2, '0')}.webp`]
    return poster ? { ...preset, poster } : preset
  }, [preset, subject])
  const modified = tuning !== initial
  const active = !unavailable && (motion || Boolean(photo.url) || modified)

  // Tie the export button to the current canvas, including a return from another collection.
  const instance = useMemo(() => active && !stock && !frameMode ? { preset: scene, url: photo.url } : undefined,
    [scene, photo.url, active, stock, frameMode])
  const [rendered, setRendered] = useState<typeof instance>()

  function change(next?: Tuning) {
    setEdits((prev) => {
      const updated = { ...prev }
      if (next) updated[key] = next
      else delete updated[key]
      return updated
    })
  }

  const save = () => saveFrame(panel.current, key, photo.setError)

  const frame = studyFrame(key, [preset.name, preset.shape].filter(Boolean).join(' '), scene.poster)
  const recipe = frameMode ? frame : stock
  const match = backgrounds.find((item) => item.study === key)
  const switcher = (
    <ToggleGroup aria-label="Shader collection" value={recipe ? recipe.sample ? 'photos' : 'backgrounds' : 'studies'}
      onValueChange={(next) => {
        if (next === 'studies') onSelect(recipe?.study ?? slug(scenes[0]!))
        else onSelect(recipeId(next === 'photos' ? effects[0]! : match ?? frame))
      }}>
      <ToggleGroupItem value="studies">Studies</ToggleGroupItem>
      <ToggleGroupItem value="backgrounds">Backgrounds</ToggleGroupItem>
      <ToggleGroupItem value="photos">Photo effects</ToggleGroupItem>
    </ToggleGroup>
  )
  if (recipe) {
    return (
      <Suspense fallback={<Page title="Shaders">{switcher}</Page>}>
        <Library frame={frame} recipe={recipe} onSelect={onSelect} photo={localPhoto} screen={screen} onScreen={setScreen}
          switcher={switcher} edits={libraryEdits} change={(next) => setLibraryEdits((prev) => {
            const updated = { ...prev }
            if (next) updated[recipe.id] = next
            else delete updated[recipe.id]
            return updated
          })} />
      </Suspense>
    )
  }
  return (
    <Page
      title="Shaders"
      actions={
        <>
          {!unavailable && !preset.sample && <PhotoPicker photo={photo} />}
          <CopyButton label="Copy React code" showLabel={!phone} value={exampleCode(preset, photo, modified ? tuning : undefined)} variant="outline" />
        </>
      }
    >
      <Column gap="lg">
        <Cluster justify="between">
          {switcher}
          <Button variant="outline" onAction={() => onSelect(recipeId(frame))}>
            <Icon name="image" />Use preset frame
          </Button>
        </Cluster>
        {photo.error && <Text role="alert">{photo.error}</Text>}
        <div className="grid min-w-0 items-start gap-4 @3xl/showcase:grid-cols-[minmax(0,1fr)_20rem] @3xl/showcase:gap-6">
          <Column gap="md">
            <Stage screen={screen} onScreen={setScreen}
              light={!photo.url && (preset.exportName === 'porcelain' || preset.exportName === 'daybreak')}>
              <Preview
                panel={panel}
                preset={scene}
                photo={photo}
                tuning={tuning}
                paused={paused}
                onReady={() => setRendered(instance)}
                active={active}
                onUnavailable={() => setUnavailable(true)}
              />
            </Stage>
            <Cluster justify="between" gap="md">
              {live ? (
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3 @lg/showcase:max-w-80">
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
              <Cluster gap="sm">
                {!photo.url && !preset.sample && (
                  <Button variant="outline" asChild>
                    <a href={scene.poster} download={key + '.webp'}><Icon name="download" />Save preset WebP</a>
                  </Button>
                )}
                {!unavailable && <Button onAction={save} disabled={!instance || rendered !== instance}><Icon name="download" />Save PNG</Button>}
              </Cluster>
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
              preset={preset.preset}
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
        <Picker preset={scene} index={index} onSelect={pick} />
      </Column>
    </Page>
  )
}

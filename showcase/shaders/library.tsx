// Browse native library effects without copying their renderer into the app.
import { lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { generatePresetCode } from 'shaders/react/codegen'
import { usePhone } from '../../src'
import { CopyButton } from '../../src/components'
import { useShaderRate } from '../../src/components/shaders/artwork'
import {
  Button, Cluster, Column, Heading, Icon, RadioGroup, RadioGroupItem, Slider, Text, ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'
import { Page } from '../parts'
import { PhotoPicker, saveFrame, type usePhoto } from './photo'
import { backgrounds, defaultsFor, effects, layersFor, recipeId, type Recipe } from './recipes'
import { ResetNotice } from './settings'
import { Stage } from './stage'

const Artwork = lazy(() => import('./library-artwork'))
type Values = Record<string, number>

function codeFor(recipe: Recipe, values: Values, speed: number) {
  const components = layersFor(recipe, values, speed, './' + (recipe.frame ?? 'photo.jpg'))
  const code = generatePresetCode({ components }, 'srgb')
  const help = recipe.frame ? ' Serve ' + recipe.frame + ' beside the page.' : recipe.sample ? ' Replace ./photo.jpg with your image URL.' : ''
  return `// npm install shaders@5.0.1
// Give the parent a height.${help}
${code.replace('<Shader ', '<Shader disableTelemetry style={{ width: "100%", height: "100%" }} ')}`
}

export default function Library({ recipe, frame, onSelect, photo, screen, onScreen, switcher, edits, change }: {
  recipe: Recipe; frame: Recipe; onSelect: (id: string) => void; photo: ReturnType<typeof usePhoto>
  screen: boolean; onScreen: (value: boolean) => void; switcher: ReactNode
  edits: Record<string, Values>; change: (next?: Values) => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const [unavailable, setUnavailable] = useState(() => !('gpu' in navigator))
  const [rendered, setRendered] = useState<string>()
  const [paused, setPaused] = useState(false)
  const motion = useShaderRate()
  const phone = usePhone()
  const original = recipe.sample && (photo.url ?? recipe.sample)
  const values = edits[recipe.id] ?? defaultsFor(recipe)
  const speed = values.speed ?? 1
  const animated = !recipe.sample && (!recipe.frame || Boolean(values.strength))
  const playing = !paused && motion > 0 && animated
  const layer = layersFor(recipe, values, playing ? speed * motion : 0, original ?? recipe.poster)
  // A new sampler, Bayer pattern or filter chain needs its own first frame before PNG export.
  const sceneKey = [recipe.id, original, values.matrix, Boolean(values.strength), Boolean(values.contrast || values.brightness)].join('|')
  const collection = recipe.sample ? effects : [...backgrounds, frame]
  const adjust = (key: string, value: number) => change({ ...values, [key]: value })
  const save = () => saveFrame(panel.current, recipeId(recipe), photo.setError)
  return (
    <Page title="Shaders" actions={
      <>
        {recipe.sample && <PhotoPicker photo={photo} />}
        <CopyButton label="Copy React code" showLabel={!phone} value={codeFor(recipe, values, playing ? speed : 0)} variant="outline" />
      </>
    }>
      <Column gap="lg">
        {switcher}
        {photo.error && <Text role="alert">{photo.error}</Text>}
        <div className="grid min-w-0 items-start gap-6 @3xl/showcase:grid-cols-[minmax(0,1fr)_20rem]">
          <Column gap="md">
            <Stage original={original} screen={screen} onScreen={onScreen}>
              <div role="img" aria-label={recipe.name} ref={panel} className="absolute inset-0">
                <img alt="" className="absolute inset-0 size-full object-cover" src={(original && photo.url) || recipe.poster} />
                {!unavailable && (
                  <Suspense fallback={null}>
                    <div className="pointer-events-none absolute inset-0">
                      <Artwork key={sceneKey} layer={layer} ready={() => setRendered(sceneKey)} unavailable={() => setUnavailable(true)} />
                    </div>
                  </Suspense>
                )}
              </div>
            </Stage>
            <Cluster>
              {!unavailable && <Button onAction={save} disabled={rendered !== sceneKey}><Icon name="download" />Save PNG</Button>}
              {recipe.sample && photo.url && <Button variant="outline" onAction={() => photo.choose()}>Remove photo</Button>}
              {(recipe.frame || (unavailable && !(original && photo.url))) && <Button variant="outline" asChild>
                <a href={recipe.poster} download={recipe.frame ?? recipeId(recipe) + '.webp'}>
                  <Icon name="download" />{recipe.frame ? 'Save source WebP' : 'Save preset WebP'}
                </a>
              </Button>}
              {recipe.study && <Button variant="outline" onAction={() => onSelect(recipe.study!)}>View original study</Button>}
            </Cluster>
            <RadioGroup aria-label="Library preset" orientation="horizontal" className={recipe.sample
                ? 'grid min-w-0 grid-cols-2 gap-3 @lg/showcase:grid-cols-4'
                : 'grid min-w-0 grid-cols-2 gap-3 @lg/showcase:grid-cols-3 @3xl/showcase:grid-cols-5'}
              value={recipeId(recipe)} onValueChange={onSelect}>
              {collection.map((item) => {
                const id = recipeId(item)
                return (
                  <div key={id} className="grid min-w-0 gap-2">
                    <div className="relative grid">
                      <img alt="" src={item.poster} className="pointer-events-none absolute inset-0 size-full rounded-md object-cover" />
                      <RadioGroupItem id={'pick-' + id} value={id} aria-label={item.name} variant="swatch"
                        className="aspect-video h-auto w-full rounded-md pointer-coarse:h-auto pointer-coarse:w-full" />
                    </div>
                    <label className="cursor-pointer" htmlFor={'pick-' + id}>
                      <Text variant={recipe === item ? 'strong' : 'soft'}>{item.name}</Text>
                    </label>
                  </div>
                )
              })}
            </RadioGroup>
            {unavailable && (
              <Text variant="muted" role="status">
                {original && photo.url ? 'Original photo.' : 'Preset preview.'} WebGPU is unavailable. Changes apply to the copied code only.
              </Text>
            )}
          </Column>
          <Column gap="lg" as="aside" aria-label="Library controls">
            <Cluster justify="between">
              <Heading level={2} size="card">{recipe.name}</Heading>
              <Button variant="ghost" size="sm" disabled={!edits[recipe.id]} onAction={() => change()}
                undo={{ label: recipe.name + ' reset', run: () => change(values) }}>
                <Icon name="refresh" />Reset
              </Button>
            </Cluster>
            {recipe.frame && <Text variant="soft">Use the preset’s first frame. Increase wave strength to animate it.</Text>}
            {recipe.id === 'dither' && (
              <Column gap="xs">
                <Text>Bayer matrix · M = {values.matrix ?? 2}</Text>
                <ToggleGroup aria-label="Bayer matrix" fill value={String(values.matrix ?? 2)} onValueChange={(m) => adjust('matrix', Number(m))}>
                  {['2', '4', '8'].map((m) => <ToggleGroupItem key={m} value={m}>{m} × {m}</ToggleGroupItem>)}
                </ToggleGroup>
              </Column>
            )}
            {Object.entries(recipe.controls).map(([key, [label, initial, min, max, step]]) => (
              <Column key={key} gap="xs">
                <Cluster justify="between">
                  <Text>{label}</Text>
                  <Text numeric variant="note">{values[key] ?? initial}</Text>
                </Cluster>
                <Slider aria-label={label} {...{ min, max, step }} value={values[key] ?? initial}
                  onValueChange={(value) => adjust(key, value)} />
              </Column>
            ))}
            {animated && motion > 0 && !unavailable && (
              <Cluster wrap={false}>
                <Button aria-label={paused ? 'Play' : 'Pause'} size="icon" variant="outline" onAction={() => setPaused(!paused)}>
                  <Icon name={paused ? 'play' : 'pause'} />
                </Button>
                <Slider className="min-w-0 flex-1" aria-label="Playback speed" value={speed}
                  onValueChange={(value) => adjust('speed', value)} min={0.25} max={3} step={0.25} />
                <Text numeric variant="soft">{speed}×</Text>
              </Cluster>
            )}
            <ResetNotice />
          </Column>
        </div>
      </Column>
    </Page>
  )
}

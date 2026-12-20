// Each study owns its effect controls. The other tabs edit its colour, composition or the shared source photo.
import { useMemo, useState, type ReactNode } from 'react'
import { toHex } from '../../src'
import { useInteractionUndo } from '../../src/assemblies'
import { Toasts, ColorPicker, type ToastItem } from '../../src/components'
import {
  Button, Cluster, Column, Icon, Select, Slider, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Text, ToggleGroup,
  ToggleGroupItem,
} from '../../src/primitives'
import type { ShaderControl as Control, ShaderPreset, ShaderTuning } from '../../src/shaders'
import { defaults, type usePhoto } from './photo'

export type Tuning = ShaderTuning & { maxFps?: 30 | 60 }
type Photo = ReturnType<typeof usePhoto>
type Range = { label: string; initial: number; min: number; max: number; step: number; unit?: string }
const percent = (label: string, initial = 1, min = 0, max = 2): Range => ({ label, initial, min, max, step: 0.01, unit: '%' })
const degrees = (label: string): Range => ({ label, initial: 0, min: -180, max: 180, step: 1, unit: '°' })
const colors = { fxHue: degrees('Hue'), fxSaturation: percent('Saturation'), fxContrast: percent('Contrast') }
const framing = {
  fxScale: percent('Scale', 1, 0.5, 3), fxRotation: degrees('Rotation'),
  fxPositionX: percent('Position X', 0, -0.5, 0.5), fxPositionY: percent('Position Y', 0, -0.5, 0.5),
}
const paths: Tuning['path'][] = ['Original', 'Slide', 'Rise', 'Orbit', 'Swing', 'Pulse', 'Spin']
const pathOptions = paths.map((value) => ({ value, label: value }))
const playbackModes: Tuning['playback'][] = ['Forward', 'Reverse', 'Bounce']
const adjustments = {
  strength: percent('Effect strength', 1, 0, 1), zoom: percent('Zoom', 1, 1, 3),
  panX: percent('Horizontal', 0.5, 0, 1), panY: percent('Vertical', 0.5, 0, 1),
}

function range(spec: Control): Range {
  if (typeof spec === 'string') return percent(spec, 1, 0.1)
  const [label, initial, min, max] = spec
  return { label, initial, min, max, step: 1 }
}

function effects(preset: ShaderPreset): Record<string, Range> {
  const values = Object.entries(preset.controls).map(([key, spec]) => [key, range(spec)])
  return Object.fromEntries(values)
}

function movements(preset: ShaderPreset): Record<string, Range> {
  return Object.fromEntries(Object.entries(preset.motion).map(([key, label]) => [key, percent(label)]))
}

export function initialTuning(preset: ShaderPreset): Tuning {
  const params = { ...effects(preset), ...movements(preset), ...colors, ...framing }
  const values = Object.fromEntries(Object.entries(params).map(([key, spec]) => [key, spec.initial]))
  if (preset.subjects) values.fxSubject = 0
  values.fxGrain = preset.grain ?? 0.037
  values.fxTime = 0
  return {
    values, shadows: toHex({ L: 0, C: 0, h: 0 }), highlights: toHex({ L: 1, C: 0, h: 0 }),
    speed: 1, playback: 'Forward', path: 'Original', travel: 1,
  }
}

function Dial({ spec, value, onChange, disabled }: {
  spec: Range; value: number; onChange: (value: number) => void; disabled?: boolean
}) {
  const { label, min, max, step, unit } = spec
  const shown = unit === '%' ? Math.round(value * 1000) / 10 : value
  return (
    <Column gap="xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 wrap-anywhere @max-[22rem]/showcase:min-h-[2lh]">
        <Text variant={disabled ? 'muted' : 'body'}>{label}</Text>
        <Text numeric variant="note">{shown}{unit}</Text>
      </div>
      <Slider aria-label={label} {...{ min, max, step, value, disabled }} onValueChange={onChange} />
    </Column>
  )
}

// Keep the footer in place between tabs. The last adjustment spans both columns on narrow screens.
const grid = 'grid min-w-0 grid-cols-2 gap-x-6 gap-y-4 [&>:last-child]:col-span-full @3xl/showcase:grid-cols-1'
const slot = 'grid min-h-11 items-center pointer-coarse:min-h-18 @max-[22rem]/showcase:min-h-[calc(2lh+1.5rem)] @max-[22rem]/showcase:pointer-coarse:min-h-[calc(2lh+3rem)]'

export function ResetNotice() {
  const [notices, setNotices] = useState<ToastItem[]>([])
  const dismiss = (id: string) => setNotices((items) => items.filter((item) => item.id !== id))
  useInteractionUndo({
    onOffer: ({ id, label, hint, undo }) => setNotices([{ id, text: label, undo: { hint, onClick: undo } }]),
    onConsumed: ({ id }) => dismiss(id),
  })
  return <Toasts items={notices} durationMs={5000} onDismiss={dismiss} />
}

export function Settings({ preset, photo, tuning, change, reset, modified, shape }: {
  preset: ShaderPreset; photo: Photo; tuning: Tuning; change: (next: Tuning) => void
  reset: () => void; modified: boolean; shape: ReactNode
}) {
  const [tab, setTab] = useState(photo.url ? 'Photo' : 'Effect')
  const subjects = useMemo(() => {
    const groups = new Map<string, { value: string; label: string }[]>()
    preset.subjects?.forEach(({ group, label }, index) => {
      const options = groups.get(group) ?? []
      options.push({ label, value: String(index) })
      groups.set(group, options)
    })
    return Array.from(groups, ([label, options]) => ({ label, options }))
  }, [preset])

  function dials(fields: Record<string, Range>) {
    return Object.entries(fields).map(([key, spec]) => (
      <Dial
        key={key}
        spec={spec}
        value={tuning.values[key] ?? spec.initial}
        onChange={(value) => change({ ...tuning, values: { ...tuning.values, [key]: value } })}
      />
    ))
  }
  const grain = { fxGrain: { ...percent('Grain', preset.grain ?? 0.037, 0, 0.25), step: 0.001 } }
  return (
    <Column gap="lg">
      <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
        <TabsList aria-label="Shader settings" scroll className="max-w-none">
          {['Effect', 'Motion', 'Color', 'Frame', 'Photo'].map((name) => (
            <TabsTrigger key={name} value={name} disabled={name === 'Photo' && !photo.url} className="flex-auto justify-center px-1">
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="Effect">
          <div className={grid}>
            {preset.subjects && <>
              <div className={slot}>
                <Select aria-label="Subject" options={[]} groups={subjects} value={String(tuning.values.fxSubject ?? 0)}
                  onValueChange={(value) => change({ ...tuning, values: { ...tuning.values, fxSubject: Number(value) } })} />
              </div>
              <div className={slot}>
                <Switch checked={tuning.followPointer ?? false}
                  onCheckedChange={(followPointer) => change({ ...tuning, followPointer })}>Follow pointer</Switch>
              </div>
            </>}
            {dials(effects(preset))}
            {shape
              ? <div className={slot}>{shape}</div>
              : dials({ fxTime: { label: 'Time offset', initial: 0, min: 0, max: 15, step: 0.05, unit: ' s' } })}
          </div>
        </TabsContent>
        <TabsContent value="Motion">
          <div className={grid}>
            {dials(movements(preset))}
            <div className={slot}>
              <ToggleGroup aria-label="Frame rate limit" fill value={String(tuning.maxFps ?? 60)}
                onValueChange={(value) => change({ ...tuning, maxFps: value === '30' ? 30 : 60 })}>
                <ToggleGroupItem value="30">30 fps</ToggleGroupItem>
                <ToggleGroupItem value="60">60 fps</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className={slot}>
              <Select
                aria-label="Motion path"
                options={pathOptions}
                value={tuning.path}
                onValueChange={(value) => {
                  const path = paths.find((item) => item === value)
                  if (path) change({ ...tuning, path })
                }}
              />
            </div>
            <Dial
              spec={percent(tuning.path === 'Spin' ? 'Spin speed' : 'Path range')}
              value={tuning.travel}
              disabled={tuning.path === 'Original'}
              onChange={(travel) => change({ ...tuning, travel })}
            />
            <div className={slot}>
              <ToggleGroup aria-label="Playback mode" fill value={tuning.playback}
                onValueChange={(playback) => change({ ...tuning, playback })}>
                {playbackModes.map((mode) => <ToggleGroupItem key={mode} value={mode}>{mode}</ToggleGroupItem>)}
              </ToggleGroup>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="Color">
          <div className={grid}>
            <ColorPicker className={slot} size="sm" aria-label="Shadows" triggerLabel="Shadows"
              value={tuning.shadows} onValueChange={(shadows) => change({ ...tuning, shadows })} />
            <ColorPicker className={slot} size="sm" aria-label="Highlights" triggerLabel="Highlights"
              value={tuning.highlights} onValueChange={(highlights) => change({ ...tuning, highlights })} />
            {dials(colors)}
          </div>
        </TabsContent>
        <TabsContent value="Frame">
          <div className={grid}>{dials(framing)}{dials(grain)}</div>
        </TabsContent>
        <TabsContent value="Photo">
          {photo.url && (
            <div className={grid}>
              {(Object.keys(adjustments) as (keyof typeof adjustments)[]).map((key) => (
                <Dial
                  key={key}
                  spec={adjustments[key]}
                  value={photo.settings[key]}
                  disabled={(key === 'panX' || key === 'panY') && photo.settings.zoom === 1}
                  onChange={(value) => photo.setSettings((prev) => ({ ...prev, [key]: value }))}
                />
              ))}
              <div className={slot}>
                <Cluster><Button variant="outline" onAction={() => photo.choose()}>Remove photo</Button></Cluster>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
      <Cluster>
        {tab === 'Photo' ? (
          <Button variant="ghost" edge="start" onAction={() => photo.setSettings(defaults)}
            undo={{ label: 'Photo settings reset', run: () => photo.setSettings(photo.settings) }}>
            <Icon name="refresh" />Reset photo
          </Button>
        ) : (
          <Button variant="ghost" edge="start" disabled={!modified} onAction={reset}
            undo={{ label: preset.name + ' reset', run: () => change(tuning) }}>
            <Icon name="refresh" />Reset shader
          </Button>
        )}
      </Cluster>
      <ResetNotice />
    </Column>
  )
}

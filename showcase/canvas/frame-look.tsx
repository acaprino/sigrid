// The size, theme and scheme of the selected frames, in the inspector.
import * as React from 'react'
import { Column, Grid, Input, Select, Text, ToggleGroup, ToggleGroupItem } from '../../src/primitives'
import { FormField } from '../../src/components'
import { MAX_SIZE, MIN_HEIGHT, MIN_WIDTH, PRESETS, type BoardFrame } from './layout'
import { themeLabel, type LoadedSource } from './sources'

type Size = { width?: number; height?: number }
type Look = { theme?: string | undefined; scheme?: BoardFrame['scheme'] | undefined }

const presetOf = (frame: BoardFrame) => Object.entries(PRESETS).find(([, [w, h]]) => w === frame.width && h === frame.height)?.[0]
const SCHEMES = { light: 'Light', dark: 'Dark' } as const

/** A frame's size, theme and scheme in a few words: what tells two frames of one screen apart. */
export const describeLook = (frame: BoardFrame, source: LoadedSource) =>
  `${frame.width} × ${frame.height} · ${themeLabel(frame.theme ?? source.theme)}` + (frame.scheme ? ` · ${SCHEMES[frame.scheme]}` : '')

export const lookSummary = (frame: BoardFrame, source: LoadedSource) =>
  `${presetOf(frame) ?? `${frame.width} × ${frame.height}`}, ${themeLabel(frame.theme ?? source.theme)}, ${frame.scheme ? SCHEMES[frame.scheme] : source.scheme ? SCHEMES[source.scheme] : 'System'}`

function SizeField({ axis, value, update }: { axis: 'width' | 'height'; value: number; update: (value: number) => void }) {
  const min = axis === 'width' ? MIN_WIDTH : MIN_HEIGHT
  // What is being typed. Null: the field shows the frame's own size, also when it changes elsewhere.
  const [typed, setTyped] = React.useState<string | null>(null)
  const [error, setError] = React.useState('')
  const commit = () => {
    if (typed === null) return
    const n = Number(typed)
    if (!typed.trim() || !Number.isInteger(n) || n < min || n > MAX_SIZE) return setError(`Use a whole number from ${min} to ${MAX_SIZE}.`)
    setError('')
    setTyped(null)
    // Also the size it shows: the other selected frames can have another one.
    update(n)
  }
  return <FormField label={axis === 'width' ? 'Width' : 'Height'} error={error || undefined}>
    <Input type="number" inputMode="numeric" min={min} max={MAX_SIZE} value={typed ?? String(value)} onChange={e => setTyped(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') commit() }} onBlur={commit} />
  </FormField>
}

export function FrameLook({ source, frame, count, resize, look }: {
  source: LoadedSource
  /** The one shown. A change goes to every selected frame. */
  frame: BoardFrame
  /** How many frames a change goes to. */
  count: number
  resize: (size: Size) => void
  look: (change: Look) => void
}) {
  const preset = presetOf(frame)
  return <Column gap="md" align="stretch">
    {count > 1 && <Text variant="note">A change here goes to the {count} selected frames.</Text>}
    <FormField label="Preview size">
      <Select value={preset ?? 'Custom'} options={[
        ...Object.entries(PRESETS).map(([value, [w, h]]) => ({ value, label: `${value} · ${w} × ${h}` })),
        ...(!preset ? [{ value: 'Custom', label: 'Custom' }] : []),
      ]} onValueChange={name => {
        const size = PRESETS[name as keyof typeof PRESETS]
        if (size) resize({ width: size[0], height: size[1] })
      }} />
    </FormField>
    <Grid min="xs" gap="sm">
      {(['width', 'height'] as const).map(axis => <SizeField key={`${frame.id}:${axis}`} axis={axis} value={frame[axis]} update={value => resize({ [axis]: value })} />)}
    </Grid>
    <FormField label="Theme">
      <Select value={frame.theme ?? 'default'} options={[
        { value: 'default', label: `Default · ${themeLabel(source.theme)}` },
        ...source.themes.map(id => ({ value: id, label: themeLabel(id) })),
      ]} onValueChange={value => look({ theme: value === 'default' ? undefined : value })} />
    </FormField>
    <FormField label="Scheme" help={`Default follows ${source.scheme ? `the source: ${source.scheme}` : 'the system'}.`}>
      <ToggleGroup aria-label="Scheme" value={frame.scheme ?? 'default'} onValueChange={value => look({ scheme: value === 'light' || value === 'dark' ? value : undefined })}>
        <ToggleGroupItem value="default">Default</ToggleGroupItem>
        <ToggleGroupItem value="light">Light</ToggleGroupItem>
        <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
      </ToggleGroup>
    </FormField>
  </Column>
}

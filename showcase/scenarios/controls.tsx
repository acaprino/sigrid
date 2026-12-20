// Small controlled fields and reversible operations shared by the interactive exercises.
import type { ReactNode } from 'react'
import { Button, Checkbox, Cluster, Column, Input, Picture, Select, Slider, Split, Switch, Text, Textarea } from '../../src/primitives'
import { FormField } from '../../src/components'
import { photoFor } from '../flow-look'

export const act = (label: string, run: () => void, disabled = false) => (
  <Button disabled={disabled} onAction={run}>
    {label}
  </Button>
)
export const destructive = (label: string, run: () => void, disabled = false) => (
  <Button variant="destructive" disabled={disabled} onAction={run}>
    {label}
  </Button>
)
export const alt = (label: string, run: () => void, disabled = false) => (
  <Button variant="outline" disabled={disabled} onAction={run}>
    {label}
  </Button>
)
export const note = (text: ReactNode) => (
  <Text as="p" variant="soft">
    {text}
  </Text>
)
export const status = (text: ReactNode) => (
  <Text as="p" role="status" variant="strong">
    {text}
  </Text>
)
export const facts = (values: Record<string, ReactNode>) => (
  <Column gap="xs">
    {Object.entries(values).map(([k, v]) => (
      <Split key={k} gap="sm">
        <Text variant="soft">{k}</Text>
        <Text variant="strong" numeric>
          {v}
        </Text>
      </Split>
    ))}
  </Column>
)
export const choose = (label: string, choices: string[], value: string, change: (v: string) => void) => (
  <FormField label={label}>
    <Select aria-label={label} value={value} onValueChange={change} options={choices.map((v) => ({ label: v, value: v }))} />
  </FormField>
)
export const field = (label: string, value: string, change: (v: string) => void, type = 'text', error?: string) => (
  <FormField label={label} error={error}>
    <Input type={type} autoComplete="off" value={value} onChange={(e) => change(e.target.value)} />
  </FormField>
)
export const area = (label: string, value: string, change: (v: string) => void) => (
  <FormField label={label}>
    <Textarea rows={3} value={value} onChange={(e) => change(e.target.value)} />
  </FormField>
)
export const check = (label: string, value: boolean, change: (v: boolean) => void) => (
  <Checkbox label={label} checked={value} onCheckedChange={(v) => change(!!v)} />
)
export const toggle = (label: string, value: boolean, change: (v: boolean) => void) => (
  <Switch checked={value} onCheckedChange={change}>
    {label}
  </Switch>
)
export const range = (label: string, value: number, change: (v: number) => void, min: number, max: number, unit = '', step = 1) => (
  <Column gap="xs">
    <Split>
      <Text variant="strong">{label}</Text>
      <Text numeric>
        {value}
        {unit}
      </Text>
    </Split>
    <div className="px-2 pointer-coarse:px-3">
      <Slider aria-label={label} min={min} max={max} step={step} value={value} onValueChange={change} formatValue={(v) => v + unit} />
    </div>
  </Column>
)
export const photo = (key: string) => <Picture {...photoFor(key)} fit="cover" ratio="wide" />
export const money = (cents: number) => '€' + (cents / 100).toFixed(2)
export function move<T>(items: T[], from: number, to: number) {
  const copy = items.slice()
  copy.splice(to, 0, copy.splice(from, 1)[0]!)
  return copy
}
export function reorder(items: string[], update: (v: string[]) => void) {
  return (
    <Column gap="xs">
      {items.map((item, i) => (
        <Split key={item + '-' + items.slice(0, i).filter((n) => n === item).length} gap="xs">
          <Text>
            {i + 1}. {item}
          </Text>
          <Cluster gap="sm" pad="xs">
            {[-1, 1].map((delta) => (
              <Button
                key={delta}
                variant="outline"
                size="sm"
                aria-label={'Move ' + item + (delta < 0 ? ' up' : ' down')}
                disabled={i + delta < 0 || i + delta >= items.length}
                onAction={() => update(move(items, i, i + delta))}
              >
                {delta < 0 ? '↑' : '↓'}
              </Button>
            ))}
          </Cluster>
        </Split>
      ))}
    </Column>
  )
}
export function dayTime(mins: number) {
  const m = ((mins % 1440) + 1440) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
export function dateAfter(iso: string, days: number) {
  const d = new Date(iso + 'T00:00:00Z')
  if (!Number.isFinite(d.getTime())) return 'Choose a date'
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function SceneMap({ points, selected, onPick }: { points: string[]; selected: string; onPick: (point: string) => void }) {
  return (
    <div className="relative h-52 overflow-hidden rounded-md border border-line">
      <svg viewBox="0 0 300 210" preserveAspectRatio="none" className="absolute inset-0 size-full text-ink-mute" aria-hidden="true">
        <path d="M-20 165L310 28M0 22L290 195M100 0V210M213 0V210" stroke="currentColor" opacity=".22" strokeWidth="12" fill="none" />
        <path d="M-5 60 Q105 73 136 166T306 175" fill="none" stroke="currentColor" strokeDasharray="4 4" />
      </svg>
      {points.map((p, i) => (
        <div className="absolute" key={p} style={{ top: [12, 67, 40][i] + '%', left: [5, 49, 12][i] + '%' }}>
          <Button variant={selected === p ? 'default' : 'outline'} size="sm" aria-pressed={selected === p} onAction={() => onPick(p)}>
            {p}
          </Button>
        </div>
      ))}
    </div>
  )
}

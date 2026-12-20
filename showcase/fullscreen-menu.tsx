// Eight starting points for one menu. Layout and reveal can then change independently.
import * as React from 'react'
import { PortalContainerProvider } from '../src/index'
import { FullscreenMenu, type FullscreenMenuLayout, type FullscreenMenuTransition } from '../src/layout'
import { Button, Heading, Icon, Select, Text } from '../src/primitives'
import { MENU_LAYOUTS, MENU_TRANSITIONS } from './fullscreen-options'
import { Section } from './parts'

const examples = [
  ['Circle reveal', 'list', 'circle-reveal'], ['Curtain drop', 'list', 'curtain'],
  ['Blinds', 'list', 'blinds'], ['Push back', 'list', 'push-back'],
  ['Big type', 'big-type', 'curtain'], ['Liquid blob', 'list', 'liquid'],
  ['Tile grid', 'grid', 'circle-reveal'], ['Pill expand', 'list', 'pill-expand'],
] as const
const places = [
  { id: 'today', label: 'Today', icon: 'date' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'tasks', label: 'Tasks', icon: 'tasks' },
  { id: 'saved', label: 'Saved', icon: 'pin' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
] as const

export function FullscreenMenuSample({ animated }: { animated: boolean }) {
  const [layout, setLayout] = React.useState<FullscreenMenuLayout>('list')
  const [transition, setTransition] = React.useState<FullscreenMenuTransition>('circle-reveal')
  const [place, setPlace] = React.useState('today')
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const page = React.useRef<HTMLDivElement>(null)
  const active = places.find(p => p.id === place)!
  const pill = transition === 'pill-expand'
  return (
    <Section id="fullscreen-menu" title="FullscreenMenu"
      note="Choose an example, then open Places in the phone. Mix a layout with any entrance. Screen expansion follows your motion settings.">
      <div className="flex flex-wrap items-start gap-6">
        <div data-sample="fullscreen-menu" className="relative h-[30rem] w-full max-w-sm overflow-hidden rounded-lg border border-line bg-paper-2">
          <div ref={page} className="flex h-full flex-col gap-6 bg-paper p-4">
            <div className={pill ? 'order-last self-center' : 'self-start'}>
              <PortalContainerProvider container={layer}>
                <FullscreenMenu aria-label="Places" places={places} value={place} onValueChange={setPlace}
                  layout={layout} transition={transition} pageRef={page} animated={animated} />
              </PortalContainerProvider>
            </div>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
              <Icon name={active.icon} className="size-6 text-accent" />
              <Heading level={2} size="page">{active.label}</Heading>
              <Text variant="muted">Workspace</Text>
            </div>
          </div>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </div>
        <div className="flex min-w-0 max-w-sm flex-1 basis-64 flex-col gap-4">
          <Heading level={2} size="label">Examples</Heading>
          <div className="grid grid-cols-2 gap-2">
            {examples.map(([name, form, effect]) => (
              <Button key={name} variant="outline" aria-pressed={layout === form && transition === effect}
                onClick={() => { setLayout(form); setTransition(effect) }}>{name}</Button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Text>Layout</Text>
            <Select aria-label="Layout" value={layout} options={MENU_LAYOUTS.map(([value, label]) => ({ value, label }))}
              onValueChange={value => setLayout(value as FullscreenMenuLayout)} />
          </div>
          <div className="flex flex-col gap-2">
            <Text>Entrance</Text>
            <Select aria-label="Entrance" value={transition} options={MENU_TRANSITIONS.map(([value, label]) => ({ value, label }))}
              onValueChange={value => setTransition(value as FullscreenMenuTransition)} />
          </div>
        </div>
      </div>
    </Section>
  )
}

// One live menu for the responsive, selection and motion contracts. The second uses internal visibility.
import * as React from 'react'
import { applyMotionFeel, applyMotionSettings, ITALIAN_WORDS, WordsProvider } from '../../src'
import { FullscreenMenu, type FullscreenMenuLayout, type FullscreenMenuTransition } from '../../src/layout'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'
import { MENU_LAYOUTS, MENU_TRANSITIONS } from '../fullscreen-options'

const places = [
  { id: 'mail', label: 'Mail', icon: 'inbox', count: 3 },
  { id: 'drafts', label: 'Drafts', icon: 'file' },
  { id: 'later', label: 'Later', icon: 'date', disabled: true },
  { id: 'saved', label: 'Saved', icon: 'pin' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
] as const

export default function FullscreenMenuBench() {
  const page = React.useRef<HTMLDivElement>(null)
  const [value, setValue] = React.useState('drafts')
  const [open, setOpen] = React.useState(false)
  const [repeat, setRepeat] = React.useState(0)
  const [layout, setLayout] = React.useState<FullscreenMenuLayout>('list')
  const [transition, setTransition] = React.useState<FullscreenMenuTransition>('circle-reveal')
  const [still, setStill] = React.useState(false)
  const shared = { places, value, onValueChange: setValue, onReselect: () => setRepeat(n => n + 1) }
  return (
    <div ref={page} data-menu-page="">
      <Column gap="lg">
        <Heading level={1}>FullscreenMenu bench</Heading>
        <Cluster>
          <FullscreenMenu {...shared} aria-label="Places" open={open} onOpenChange={setOpen}
            layout={layout} transition={transition} pageRef={page} animated={still ? false : undefined} />
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            <FullscreenMenu {...shared} aria-label="Pagine" trigger="pill" layout="grid" />
          </WordsProvider>
          <FullscreenMenu {...shared} places={[]} aria-label="Empty" />
        </Cluster>
        <Text>Current {value} · Repeats {repeat}</Text>
        <Cluster>
          {MENU_LAYOUTS.map(([id, name]) => <Button variant="outline" key={id} onClick={() => setLayout(id)}>{name}</Button>)}
        </Cluster>
        <Cluster>
          {MENU_TRANSITIONS.map(([id, name]) => <Button variant="outline" key={id} onClick={() => setTransition(id)}>{name}</Button>)}
        </Cluster>
        <Cluster>
          <Button variant="outline" onClick={() => setStill(v => !v)}>Local switch</Button>
          <Button variant="outline" onClick={() => applyMotionSettings({ preset: 'quiet' })}>Minimal</Button>
          <Button variant="outline" onClick={() => applyMotionSettings({ off: ['screen-expand'] })}>Disable expansion</Button>
          <Button variant="outline" onClick={() => applyMotionFeel({ pace: 2 })}>Double pace</Button>
          <Button variant="outline" onClick={() => applyMotionSettings({ speed: { 'screen-expand': 1.5 } })}>Slower expansion</Button>
        </Cluster>
      </Column>
    </div>
  )
}

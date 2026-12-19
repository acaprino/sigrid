// Faro is a local lighting simulation. Each room keeps its own dimmer, lamps and evening schedule.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider, extendFrame } from '../src/index'
import {
  Button, Card, Cluster, Column, Grid, Heading, Icon, Page, ProgressRing, Select, Sheet, SheetContent,
  SheetDescription, SheetFooter, SheetHeader, SheetTitle, Slider, Split, Switch, Text, type IconName,
} from '../src/primitives'
import { Dialog, FieldGroup, FieldRow, Toasts, type ToastItem } from '../src/components'
import { Places, ThemeShell, ToolbarButton, useAppShell, type ThemePlace } from '../src/layout'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { useExampleState } from './example-state'
import type { BenchAppProps } from './theme-bench-apps'

const FRAME = extendFrame('suite', { shell: 'line', statusBar: false, measure: 'page', tabIcons: true })
export const LUME_PLACES = [
  { id: 'living', label: 'Soggiorno', icon: 'sofa' },
  { id: 'study', label: 'Studio', icon: 'laptop' },
  { id: 'bedroom', label: 'Camera', icon: 'bed' },
] as const satisfies readonly ThemePlace[]

type RoomId = (typeof LUME_PLACES)[number]['id']
type Schedule = { time: string; repeat: string }
type Room = {
  level: number
  lamps: { name: string; icon: IconName; on: boolean }[]
  schedule: Schedule
}

const ROOMS: Record<RoomId, Room> = {
  living: {
    level: 65,
    lamps: [
      { name: 'Piantana', icon: 'lamp', on: true },
      { name: 'Luce TV', icon: 'tv', on: false },
      { name: 'Libreria', icon: 'library', on: true },
    ],
    schedule: { time: '23:30', repeat: 'Ogni giorno' },
  },
  study: {
    level: 85,
    lamps: [
      { name: 'Scrivania', icon: 'lamp', on: true },
      { name: 'Luce monitor', icon: 'laptop', on: true },
    ],
    schedule: { time: '20:00', repeat: 'Da lunedì a venerdì' },
  },
  bedroom: {
    level: 30,
    lamps: [
      { name: 'Comodino', icon: 'lamp', on: true },
      { name: 'Armadio', icon: 'lightbulb', on: false },
    ],
    schedule: { time: '22:30', repeat: 'Disattivato' },
  },
}

const times = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0')
  const value = hour + (index % 2 ? ':30' : ':00')
  return { value, label: value }
})
const repeats = ['Ogni giorno', 'Da lunedì a venerdì', 'Fine settimana', 'Disattivato'].map((value) => ({ value, label: value }))
const percent = (level: number) => level + '%'

function Lighting({ scheme, onToggleScheme, desktop, place, onPlaceChange, animated }: BenchAppProps) {
  const current = LUME_PLACES.find((room) => room.id === place) ?? LUME_PLACES[0]
  const [rooms, setRooms] = useExampleState('rooms', ROOMS)
  const { id, label } = current
  const { schedule } = rooms[id]
  const [draft, setDraft] = React.useState<Schedule | null>(null)
  const edit = React.useRef<HTMLButtonElement>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const dismiss = (key: string) => setNotices((items) => items.filter((item) => item.id !== key))
  useInteractionUndo({
    onOffer: (entry) => setNotices([{ id: entry.id, text: entry.label, undo: { label: 'Annulla', hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
  })

  function update(target: RoomId, patch: Partial<Room>) {
    setRooms((previous) => ({ ...previous, [target]: { ...previous[target], ...patch } }))
  }

  const toggle = <ToolbarButton label={scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro'}
    icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} onClick={onToggleScheme} />
  const close = () => setDraft(null)
  const title = 'Spegnimento automatico'
  const description = 'Le luci della stanza si spengono insieme.'
  const fields = draft && (
    <FieldGroup variant="quiet" aria-label={title}>
      <FieldRow label="Ripeti" icon={<Icon name="date" />}>
        <Select options={repeats} value={draft.repeat} onValueChange={(repeat) => setDraft({ ...draft, repeat })} />
      </FieldRow>
      <FieldRow label="Ora" icon={<Icon name="clock" />}>
        <Select options={times} value={draft.time} disabled={draft.repeat === 'Disattivato'}
          onValueChange={(time) => setDraft({ ...draft, time })} />
      </FieldRow>
    </FieldGroup>
  )
  const save = draft && (
    <Button disabled={draft.time === schedule.time && draft.repeat === schedule.repeat}
      onAction={() => { update(id, { schedule: draft }); close() }}
      undo={{ label: label + ' · Programma aggiornato', run: () => update(id, { schedule }) }}>
      Salva
    </Button>
  )

  const screens: Partial<Record<RoomId, React.ReactNode>> = {}
  for (const room of LUME_PLACES) {
    screens[room.id] = (
      <RoomScreen label={room.label} room={rooms[room.id]} edit={room.id === id ? edit : null}
        onEdit={() => setDraft(rooms[room.id].schedule)} update={(patch) => update(room.id, patch)} />
    )
  }

  return (
    <ThemeShell frame={FRAME} brand={{ name: 'Faro', mark: <Icon name="lightbulb" /> }}
      desktop={desktop} animated={animated} places={LUME_PLACES} place={id} onPlaceChange={(next) => onPlaceChange?.(next)}
      pageHead={{ title: label, level: 2, end: toggle }} tools={toggle}
      actions={notices.length > 0 && <Toasts inline items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />}
      overlays={desktop ? (
        <Dialog open={!!draft} onOpenChange={close} title={title} description={description} animated={animated}
          restoreFocusTo={edit} footer={save}>{fields}</Dialog>
      ) : (
        <Sheet open={!!draft} onOpenChange={close}>
          <SheetContent side="bottom" animated={animated}>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>{description}</SheetDescription>
            </SheetHeader>
            <Column pad="lg">{fields}</Column>
            <SheetFooter>{save}</SheetFooter>
          </SheetContent>
        </Sheet>
      )}
    >
      <Places current={id} screens={screens} />
    </ThemeShell>
  )
}

function RoomScreen({ label, room, edit, onEdit, update }: {
  label: string
  room: Room
  edit: React.Ref<HTMLButtonElement>
  onEdit: () => void
  update: (patch: Partial<Room>) => void
}) {
  const narrow = useAppShell().sidebar === 'drawer'
  const { level, lamps, schedule } = room
  const lit = lamps.filter((lamp) => lamp.on).length
  return (
    <Page>
      {!narrow && <Heading size="page" level={2}>{label}</Heading>}
      <Grid gap="lg">
        <Card gap="lg">
          <Column align="center">
            <ProgressRing size="lg" aria-label="Luminosità della stanza" value={lit ? level : 0}
              valueText={percent(lit ? level : 0)} caption={lit ? 'Luminosità' : 'Luci spente'}>
              {percent(lit ? level : 0)}
            </ProgressRing>
          </Column>
          <Cluster wrap={false}>
            <Icon name="moon" />
            <Slider aria-label="Luminosità" value={level} min={1} max={100} disabled={!lit}
              formatValue={percent} onValueChange={(next) => update({ level: next })} />
            <Icon name="sun" />
          </Cluster>
        </Card>
        <Column gap="lg">
          <FieldGroup label="Lampade accese" end={<Text variant="note">{lit} su {lamps.length}</Text>}>
            {lamps.map((lamp) => (
              <FieldRow key={lamp.name} label={lamp.name} icon={<Icon name={lamp.icon} />}>
                <Switch checked={lamp.on} onCheckedChange={(on) => update({
                  lamps: lamps.map((item) => item === lamp ? { ...item, on } : item),
                })} />
              </FieldRow>
            ))}
          </FieldGroup>
          <Card>
            <Split>
              <Column gap="xs">
                <Heading size="small">Spegnimento</Heading>
                <Text variant="note">{schedule.repeat}{schedule.repeat !== 'Disattivato' && <> · <Text numeric>{schedule.time}</Text></>}</Text>
              </Column>
              <Button ref={edit} variant="outline" onAction={onEdit}>Modifica</Button>
            </Split>
          </Card>
        </Column>
      </Grid>
    </Page>
  )
}

export function LumeDemo(props: BenchAppProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <Lighting {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}

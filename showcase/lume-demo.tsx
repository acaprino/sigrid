// Faro is a local lighting simulation. Each room keeps its own dimmer, lamps and evening schedule.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider, extendFrame } from '../src/index'
import {
  Button, Card, Cluster, Column, Grid, Heading, Icon, Page, ProgressRing, Select, Sheet, SheetContent,
  SheetBody, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Slider, Switch, Text, WheelPicker, type IconName,
} from '../src/primitives'
import { Dialog, FieldGroup, FieldRow, Toasts, type ToastItem } from '../src/components'
import { Places, ThemeShell, ToolbarButton, useAppShell, type ThemePlace } from '../src/layout'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { useExampleState } from './example-state'
import { useTitleLevel } from './title-level'
import type { BenchAppProps } from './theme-bench-apps'

const FRAME = extendFrame('suite', { shell: 'line', statusBar: false, measure: 'page', tabIcons: true })
export const LUME_PLACES = [
  { id: 'living', label: 'Soggiorno', icon: 'sofa' },
  { id: 'study', label: 'Studio', icon: 'laptop' },
  { id: 'bedroom', label: 'Camera', icon: 'bed' },
] as const satisfies readonly ThemePlace[]

const OFF = 'Disattivato'
type RoomPlace = (typeof LUME_PLACES)[number]
type RoomId = RoomPlace['id']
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
      { name: 'Scaffale', icon: 'library', on: false },
    ],
    schedule: { time: '20:00', repeat: 'Da lunedì a venerdì' },
  },
  bedroom: {
    level: 30,
    lamps: [
      { name: 'Comodino', icon: 'lamp', on: true },
      { name: 'Armadio', icon: 'lightbulb', on: false },
      { name: 'Angolo lettura', icon: 'sofa', on: false },
    ],
    schedule: { time: '22:30', repeat: OFF },
  },
}

const times = Array.from({ length: 24 * 4 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, '0')
  const value = hour + ':' + String((index % 4) * 15).padStart(2, '0')
  return { value, label: value }
})
const repeats = ['Ogni giorno', 'Da lunedì a venerdì', 'Fine settimana', OFF].map((value) => ({ value, label: value }))
const percent = (level: number) => level + '%'
type ChangeRoom = (id: RoomId, patch: Partial<Room>) => void
type EditSchedule = (place: RoomPlace, schedule: Schedule, source: HTMLElement) => void
type Editor = { place: RoomPlace; draft: Schedule }

function Lighting({ scheme, onToggleScheme, desktop, place, onPlaceChange, animated }: BenchAppProps) {
  const current = LUME_PLACES.find((room) => room.id === place) ?? LUME_PLACES[0]
  const [rooms, setRooms] = useExampleState('rooms', ROOMS)
  const { id, label } = current
  const [editor, setEditor] = React.useState<Editor | null>(null)
  const target = editor?.place ?? current
  const edit = React.useRef<HTMLElement | null>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const dismiss = (key: string) => setNotices((items) => items.filter((item) => item.id !== key))
  useInteractionUndo({
    onOffer: (entry) => setNotices([{ id: entry.id, text: entry.label, undo: { label: 'Annulla', hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
  })

  const update: ChangeRoom = React.useCallback((target, patch) => {
    setRooms((previous) => ({ ...previous, [target]: { ...previous[target], ...patch } }))
  }, [setRooms])
  const open: EditSchedule = React.useCallback((place, draft, source) => {
    edit.current = source
    setEditor({ place, draft })
  }, [])

  const toggle = <ToolbarButton label={scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro'}
    icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} onClick={onToggleScheme} />
  const screens: Partial<Record<RoomId, React.ReactNode>> = {}
  for (const room of LUME_PLACES) {
    screens[room.id] = <RoomScreen place={room} room={rooms[room.id]} onEdit={open} update={update} />
  }

  return (
    <ThemeShell frame={FRAME} brand={{ name: 'Faro', mark: <Icon name="lightbulb" /> }}
      desktop={desktop} animated={animated} places={LUME_PLACES} place={id} onPlaceChange={(next) => onPlaceChange?.(next)}
      pageHead={{ title: label, level: useTitleLevel(), end: toggle }} tools={toggle}
      actions={notices.length > 0 && <Toasts inline items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />}
      overlays={
        <ScheduleEditor room={target} schedule={rooms[target.id].schedule} edit={edit} desktop={!!desktop}
          animated={animated} update={update} draft={editor?.draft}
          change={(draft) => setEditor({ place: target, draft })} close={() => setEditor(null)} />
      }
    >
      <Places current={id} screens={screens} />
    </ThemeShell>
  )
}

const RoomScreen = React.memo(function RoomScreen({ place, room, onEdit, update }: {
  place: RoomPlace
  room: Room
  onEdit: EditSchedule
  update: ChangeRoom
}) {
  const narrow = useAppShell().sidebar === 'drawer'
  const titleLevel = useTitleLevel()
  const { id, label } = place
  const { level, lamps, schedule } = room
  const lit = lamps.filter((lamp) => lamp.on).length
  const brightness = lit ? level : 0
  const count = lit === 0 ? 'Tutte spente' : lit === lamps.length ? 'Tutte accese'
    : (lit === 1 ? '1 accesa' : lit + ' accese') + ' su ' + lamps.length
  const dim = (next: number) => update(id, { level: Math.min(100, Math.max(1, next)) })
  return (
    <Page>
      {!narrow && <Heading size="page" level={titleLevel}>{label}</Heading>}
      <Grid gap="xl">
        <Column gap={narrow ? 'lg' : 'xl'}>
          <Cluster justify="center">
            <ProgressRing size="lg" tip="none" countdown aria-label="Luminosità della stanza" value={brightness}
              valueText={percent(brightness)} caption={lit ? 'Luminosità' : 'Luci spente'}>
              {percent(brightness)}
            </ProgressRing>
          </Cluster>
          <Cluster wrap={false}>
            <Button size="icon" variant="secondary" aria-label="Riduci luminosità" disabled={brightness <= 1}
              onClick={() => dim(level - 10)}><Icon name="minus" /></Button>
            <Slider aria-label="Luminosità" value={brightness} min={lit ? 1 : 0} max={100} disabled={!lit}
              formatValue={percent} onValueChange={dim} />
            <Button size="icon" variant="secondary" aria-label="Aumenta luminosità" disabled={!lit || level === 100}
              onClick={() => dim(level + 10)}><Icon name="plus" /></Button>
          </Cluster>
        </Column>
        <Column gap="lg">
          <FieldGroup label="Lampade" end={<Text variant="note">{count}</Text>}>
            {lamps.map((lamp) => (
              <FieldRow key={lamp.name} label={lamp.name} icon={<Icon name={lamp.icon} />}>
                <Switch color="emerald" checked={lamp.on} onCheckedChange={(on) => update(id, {
                  lamps: lamps.map((item) => item === lamp ? { ...item, on } : item),
                })} />
              </FieldRow>
            ))}
          </FieldGroup>
          <Card title="Spegnimento" description={schedule.repeat}
            end={schedule.repeat !== OFF && <Text numeric variant="strong">{schedule.time}</Text>}
            onClick={(event) => onEdit(place, schedule, event.currentTarget)} />
        </Column>
      </Grid>
    </Page>
  )
})

function ScheduleEditor({ room, schedule, edit, desktop, animated, update, draft, change, close }: {
  draft: Schedule | undefined
  change: (draft: Schedule) => void
  room: RoomPlace
  schedule: Schedule
  edit: React.RefObject<HTMLElement | null>
  desktop: boolean
  animated: boolean | undefined
  update: ChangeRoom
  close: () => void
}) {
  const value = draft ?? schedule
  const off = value.repeat === OFF
  const title = 'Spegnimento automatico'
  const description = (off ? 'Spegnimento disattivato in ' : 'Tutte le luci in ') + room.label.toLocaleLowerCase('it-IT') + '.'
  const changeTime = (time: string) => change({ ...value, time })
  const repeat = (
    <FieldRow label="Ripeti" icon={<Icon name="date" />}>
      <Select options={repeats} value={value.repeat} onValueChange={(repeat) => change({ ...value, repeat })} />
    </FieldRow>
  )
  const save = (
    <Button disabled={value.time === schedule.time && value.repeat === schedule.repeat}
      onAction={() => { update(room.id, { schedule: value }); close() }}
      undo={{ label: room.label + (off ? ' · Nessun orario' : ' · ' + value.time), run: () => update(room.id, { schedule }) }}>
      Salva
    </Button>
  )

  if (desktop) return (
    <Dialog open={!!draft} onOpenChange={close} title={title} description={description} animated={animated}
      restoreFocusTo={edit} footer={save}>
      <FieldGroup variant="quiet" aria-label={title}>
        {repeat}
        <FieldRow label="Ora" icon={<Icon name="clock" />}>
          <Select options={times} value={value.time} disabled={off} onValueChange={changeTime} />
        </FieldRow>
      </FieldGroup>
    </Dialog>
  )

  return (
    <Sheet open={!!draft} onOpenChange={close}>
      <SheetContent side="bottom" animated={animated}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <Column gap="lg">
            <FieldGroup variant="quiet" aria-label={title}>{repeat}</FieldGroup>
            <WheelPicker aria-label="Ora" options={times} value={value.time} disabled={off} onValueChange={changeTime} />
          </Column>
        </SheetBody>
        <SheetFooter>{save}</SheetFooter>
      </SheetContent>
    </Sheet>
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

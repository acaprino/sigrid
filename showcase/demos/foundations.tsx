// Live foundation demos: tokens, palettes, hue scales, theme hooks, and motion examples.
import * as React from 'react'
import {
  COLORS, COLOR_NAMES, DENSITIES, HUE_NAMES, MOTION_EASE_NAMES, TONE_PRESETS,
  applyTheme, contrast, grayScale, hueScale, isMotionEase, markHueAttrs, tokensFor, useMotion,
  type ColorHarmony, type DensityId, type MotionEase, type ThemeDef, type ThemeScheme, type ThemeTone, type TonePreset,
} from '../../src/index'
import {
  Attention, Badge, Button, Card as SampleCard, Checkbox, Cluster, Column, Dot, DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger, HoverFollow, Icon, Input, Kbd, Popover, PopoverContent, PopoverDescription,
  PopoverHeader, PopoverTitle, PopoverTrigger, Select, Sheet, SheetContent, SheetDescription, SheetHeader,
  SheetTitle, Shortcut, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Text, ToggleGroup, ToggleGroupItem,
  Tooltip, Combobox,
} from '../../src/primitives'
import { DateField, Dialog, Disclosure, FormField, ItemList, ItemRow, Reasoning, ToolCall, Tree } from '../../src/components'
import { DrawerButton, NavItem, Sidebar, SidebarGroup, Toolbar, ToolbarButton, ToolbarSearch, ToolbarSpacer, ToolbarTab, ToolbarTabs } from '../../src/layout'
import { BaseColorChoice, ColorMatch, DensityChoice, LOOK_TEXT_BY_LANGUAGE, ThemeCatalogChoice, TonePresetChoice } from '../../src/assemblies'
import { cn } from '../../src/lib/utils'
import { Cell, Row, Section } from '../parts'
import { AS_CHOSEN, CURATED_ACCENTS, DEFAULT_SHOWCASE_SEED, PALETTE_PRESETS, STRIP, paletteById, type PaletteId } from '../look-state'
import { PEOPLE, SwipeRowsDemo, TONE_SAMPLES } from './shared'
import { TREE_OUTLINE } from './components'

export function Tokens() {
  const swatch = (name: string, cls: string) => (
    <div key={name} data-cell={name} className="flex min-w-0 flex-col items-start gap-2">
      <span data-token={name} className={`block h-10 w-full rounded-md shadow-xs outline-1 -outline-offset-1 outline-(--image-outline) ${cls}`} />
      <span className="max-w-full truncate font-mono text-2xs text-ink-soft">{name}</span>
    </div>
  )
  const swatchRow = (label: string, items: React.ReactNode) => (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="min-w-0 text-xs font-medium text-ink-mute first-letter:uppercase">{label}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">{items}</div>
    </div>
  )
  return (
    <Section id="tokens" title="Tokens" note="Live semantic tokens computed by the theme engine for the active Look settings; typography, corners, and elevation come from `theme.css`.">
      {swatchRow('Surfaces', <>
        {swatch('paper', 'bg-paper')}
        {swatch('paper-2', 'bg-paper-2')}
        {swatch('raised', 'bg-raised')}
        {swatch('sidebar-paper', 'bg-sidebar-paper')}
        {swatch('selected', 'bg-selected')}
        {swatch('accent-soft', 'bg-accent-soft')}
      </>)}
      {swatchRow('Ink and lines', <>
        {swatch('ink', 'bg-ink')}
        {swatch('ink-soft', 'bg-ink-soft')}
        {swatch('ink-mute', 'bg-ink-mute')}
        {swatch('line', 'bg-line')}
        {swatch('input', 'bg-input')}
        {swatch('ring', 'bg-ring')}
      </>)}
      {swatchRow('Primary and marks', <>
        {swatch('primary', 'bg-primary')}
        {swatch('primary-foreground', 'bg-primary-foreground')}
        {swatch('accent-mark', 'bg-accent-mark')}
        {swatch('accent', 'bg-accent')}
        {swatch('accent-hover', 'bg-accent-hover')}
        {swatch('accent-active', 'bg-accent-active')}
      </>)}
      {swatchRow('Secondary and spot', <>
        {swatch('selected', 'bg-selected')}
        {swatch('selected-ink', 'bg-selected-ink')}
        {swatch('sidebar-selected', 'bg-sidebar-selected')}
        {swatch('spot', 'bg-spot')}
        {swatch('spot-soft', 'bg-spot-soft')}
        {swatch('spot-ink', 'bg-spot-ink')}
      </>)}
      {swatchRow('Harmony roles', (['harmony-1', 'harmony-2', 'harmony-3', 'harmony-4'] as const).map((slot) => (
        <div key={slot} data-cell={slot} className="flex min-w-0 flex-col items-start gap-2">
          <span data-token={slot} style={{ backgroundColor: `var(--color-${slot})` }} className="block h-10 w-full rounded-md shadow-xs outline-1 -outline-offset-1 outline-(--image-outline)" />
          <span className="max-w-full truncate font-mono text-2xs text-ink-soft">{slot}</span>
        </div>
      )))}
      {swatchRow('Status', <>
        {swatch('destructive', 'bg-destructive')}
        {swatch('destructive-soft', 'bg-destructive-soft')}
        {swatch('success', 'bg-success')}
        {swatch('warning', 'bg-warning')}
        {swatch('info', 'bg-info')}
      </>)}
      <Row label="Text sizes">
        <span data-text="2xs" className="text-2xs">12px label</span>
        <span data-text="xs" className="text-xs">13px date</span>
        <span data-text="sm" className="text-sm">14px text</span>
        <span data-text="base" className="text-base font-heading">16px title</span>
        <span data-text="lg" className="text-lg font-heading">18px card title</span>
        <span data-text="xl" className="text-xl font-heading">20px section title</span>
        <span data-text="2xl" className="text-2xl font-heading">24px page title</span>
      </Row>
      <Row label="Ink levels">
        <span className="text-sm text-ink">ink</span>
        <span className="text-sm text-ink-soft">ink-soft</span>
        <span className="text-sm text-ink-mute">ink-mute</span>
        <span className="text-sm text-accent">accent text</span>
        <span className="text-sm text-destructive">destructive</span>
      </Row>
      <Row label="Corners">
        {(['sm', 'md', 'lg'] as const).map((r) => (
          <Cell key={r} label={`rounded-${r}`}>
            <span data-radius={r} className={`block size-10 border border-input ${r === 'sm' ? 'rounded-sm' : r === 'md' ? 'rounded-md' : 'rounded-lg'}`} />
          </Cell>
        ))}
      </Row>
      <Row label="Elevation">
        {(['xs', 'sm', 'md', 'lg', 'float'] as const).map((s) => (
          <Cell key={s} label={`shadow-${s}`}>
            <span data-shadow={s} className={`block size-12 rounded-lg bg-raised ${{ xs: 'shadow-xs', sm: 'shadow-sm', md: 'shadow-md', lg: 'shadow-lg', float: 'shadow-float' }[s]}`} />
          </Cell>
        ))}
      </Row>
      <Row label="Data colours">
        {COLORS.map((c) => (
          <span key={c} title={COLOR_NAMES[c]} {...markHueAttrs(c)} data-mark-dot="" className="size-2 rounded-full bg-(--mark-dot)" />
        ))}
      </Row>
    </Section>
  )
}

const SCALE_TONES = [...TONE_PRESETS, 'gray'] as const
const SCALE_TONE_NAMES: Readonly<Record<(typeof SCALE_TONES)[number], string>> = { calm: 'Calm', balanced: 'Balanced', vivid: 'Vivid', gray: 'Gray' }

/** The eighteen tints as scales of twelve steps, in the tone chosen here and the scheme chosen above (`src/hues.ts`). */
export function HueScales({ scheme, animated }: { scheme: ThemeScheme; animated: boolean }) {
  const [tone, setTone] = React.useState<TonePreset | 'gray'>('vivid')
  const columns = 'grid grid-cols-[4.5rem_1fr] items-center gap-2'
  return (
    <Section id="hue-scales" title="Tints and their scales" note="The eighteen tints by name, each in twelve steps: 1 and 2 backgrounds, 3 to 5 the backgrounds of a component, 6 to 8 borders, 9 and 10 the fill and its hover (with the label that reads on them), 11 and 12 text. In the three tones, and as the gray of the tint. A board to look at: the theme engine does not read its roles from these scales, and no part offers their steps as classes.">
      <ToggleGroup aria-label="Tone of the scales" value={tone} onValueChange={(v) => v && setTone(v as TonePreset | 'gray')} animated={animated}>
        {SCALE_TONES.map((id) => (
          <ToggleGroupItem key={id} value={id}>
            {SCALE_TONE_NAMES[id]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div data-sample="hue-scales" data-tone={tone} className="flex max-w-4xl flex-col gap-1">
        <div className={columns}>
          <span />
          <div className="grid grid-cols-12 gap-0.5 text-center text-2xs text-ink-mute tabular-nums">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        </div>
        {HUE_NAMES.map((hue, at) => {
          const scale = tone === 'gray' ? grayScale(hue, scheme) : hueScale(hue, tone, scheme)
          return (
            <div key={hue} data-hue={hue} className={columns}>
              <span className="truncate text-2xs text-ink-soft">{COLOR_NAMES[COLORS[at]!]}</span>
              <div className="grid grid-cols-12 gap-0.5 text-(color:--scale-on)" style={{ '--scale-on': scale.on } as React.CSSProperties}>
                {scale.steps.map((hex, i) => (
                  <span key={i} data-step={i + 1} title={`${i + 1}: ${hex}`} style={{ '--scale-step': hex } as React.CSSProperties} className="grid h-6 place-items-center rounded-sm bg-(--scale-step) text-2xs font-medium">
                    {i === 8 ? 'Aa' : null}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}


/** The hover background that glides from row to row: over an app's own rows of two heights (`HoverFollow`), and in an `ItemList`. */
export function HoverRows({ animated }: { animated: boolean }) {
  const [list, setList] = React.useState<HTMLUListElement | null>(null)
  const [chosen, setChosen] = React.useState('Receipt')
  return (
    <Section id="hover" title="Hover background" note="With animations one background follows the mouse from row to row, also between rows of different heights; without, each row has its own. ItemList has it by itself; HoverFollow gives it to rows of an app's own.">
      <Row label="rows of an app's own">
        <ul ref={setList} data-sample="hover-rows" className="flex w-64 flex-col gap-0.5">
          {['Overview', 'Documents', 'Shared with me', 'Quarterly report', 'Archive'].map((name, i) => (
            <li key={name} data-hover-row="" className={`relative flex items-center rounded-md px-2 text-sm hover:bg-selected/60 [[data-hover-follow]_&]:hover:bg-transparent ${i === 2 || i === 3 ? 'h-7 ps-6' : 'h-9'}`}>
              {name}
            </li>
          ))}
          <HoverFollow container={list} rows="[data-hover-row]" as="li" animated={animated} />
        </ul>
      </Row>
      <Row label="a list of things">
        <ItemList aria-label="Sample messages" animated={animated} className="w-80">
          {['Kitchen quote', 'Receipt', 'Invoice for March'].map((name) => (
            <ItemRow key={name} title={name} description={name === 'Receipt' ? 'City parking' : undefined} current={chosen === name} onClick={() => setChosen(name)} />
          ))}
        </ItemList>
      </Row>
    </Section>
  )
}


/** The one pass of light that says something new is here (`Attention`): around a control, over a whole bar, over a card, and as the laser a theme asks for. */
export function AttentionDemo({ animated }: { animated: boolean }) {
  const [version, setVersion] = React.useState(0)
  const [bar, setBar] = React.useState(0)
  const [total, setTotal] = React.useState(1280)
  const [laser, setLaser] = React.useState(0)
  const news = (count: number, mark = true) => (
    <Cluster gap="sm" role="status">
      {mark && count > 0 ? <Dot tone="accent" /> : null}
      <Text variant="caption">{count > 0 ? `Version 2.${count} is ready` : 'Up to date'}</Text>
    </Cluster>
  )
  return (
    <Section id="attention" title="Passing light" note="One pass of light when something new arrives, then stillness: it never loops. The still mark beside it (a Dot, a Count) is the sign that stays, and the only one without motion. It plays with animations on and the Rich preset; its form is the theme's (attention: 'sheen' or 'laser'), so an app never chooses it.">
      <Row label="one button of the bar: an update is ready">
        <div className="flex w-xl flex-col gap-2">
          <Toolbar aria-label="Sample bar with an update button">
            <ToolbarButton label="Search" icon={<Icon name="search" />} />
            <ToolbarSpacer />
            <Attention trigger={version} animated={animated}>
              <ToolbarButton label="Updates" icon={<Icon name="download" />} keepWord>
                Updates
                <span aria-hidden="true" className={version > 0 ? 'flex' : 'invisible flex'}>
                  <Dot tone="accent" />
                </span>
              </ToolbarButton>
            </Attention>
            <ToolbarButton label="Settings" icon={<Icon name="settings" />} />
          </Toolbar>
          <Cluster gap="md" justify="between">
            {news(version, false)}
            <Button variant="outline" size="sm" onClick={() => setVersion((count) => count + 1)}>An update arrives</Button>
          </Cluster>
        </div>
      </Row>
      <Row label="the whole bar, toward the start">
        <div className="flex w-xl flex-col gap-2">
          <Toolbar aria-label="Sample bar lit edge to edge">
            <Attention trigger={bar} animated={animated} />
            <ToolbarButton label="Search" icon={<Icon name="search" />} />
            <ToolbarSpacer />
            <ToolbarButton label="Updates" icon={<Icon name="download" />} keepWord>
              Updates
            </ToolbarButton>
            <ToolbarButton label="Settings" icon={<Icon name="settings" />} />
          </Toolbar>
          <Cluster gap="md" justify="between">
            {news(bar)}
            <Button variant="outline" size="sm" onClick={() => setBar((count) => count + 1)}>An update arrives</Button>
          </Cluster>
        </div>
      </Row>
      <Row label="a card whose figure changed, toward the end">
        <div className="w-64">
          <SampleCard>
            <Attention trigger={total} toward="end" animated={animated} />
            <Text variant="caption">Balance in December</Text>
            <Text variant="strong">{total.toLocaleString('en-GB')} €</Text>
          </SampleCard>
        </div>
        <Button variant="outline" size="sm" onClick={() => setTotal((sum) => sum + 42)}>A payment arrives</Button>
      </Row>
      <Row label="the laser a theme asks for (attention: 'laser', Neo-Tokyo's)">
        <div data-attention="laser" className="flex w-xl flex-col gap-2">
          <Toolbar aria-label="Sample bar lit by a laser line">
            <Attention trigger={laser} animated={animated} />
            <ToolbarButton label="Search" icon={<Icon name="search" />} />
            <ToolbarSpacer />
            <ToolbarButton label="Updates" icon={<Icon name="download" />} keepWord>
              Updates
            </ToolbarButton>
            <ToolbarButton label="Settings" icon={<Icon name="settings" />} />
          </Toolbar>
          <Cluster gap="md" justify="between">
            {news(laser)}
            <Button variant="outline" size="sm" onClick={() => setLaser((count) => count + 1)}>An update arrives</Button>
          </Cluster>
        </div>
      </Row>
    </Section>
  )
}

/** The motion an app builds its own lists with (`useMotion()`): none of the toolkit's components use these pieces. */
export function MotionPieces({ animated }: { animated: boolean }) {
  const motion = useMotion(animated)
  const next = React.useRef(3)
  const [items, setItems] = React.useState([{ id: 3, fresh: false }, { id: 2, fresh: false }, { id: 1, fresh: false }])
  const [rows, setRows] = React.useState(['Call the dentist', 'Renew the contract', 'Book the survey', 'Send the report'])
  const [open, setOpen] = React.useState(false)
  const [cards, setCards] = React.useState([1])
  // Only the card just placed lands: the ones already there at load, or when Motion arrives, stay still.
  const placed = React.useRef<number | null>(null)
  const land = React.useCallback(
    (el: HTMLLIElement | null) => {
      if (!el || !motion || Number(el.dataset.card) !== placed.current) return
      placed.current = null
      motion.landCard(el)
    },
    [motion],
  )
  const ITEM = 'flex h-9 items-center justify-between gap-2 rounded-md bg-ink/4 pe-1 ps-3 text-sm'
  const item = (id: number) => (
    <>
      <span>Entry {id}</span>
      <Button variant="ghost" size="xs" icon={<Icon name="close" />} onClick={() => setItems((now) => now.filter((i) => i.id !== id))}>Remove</Button>
    </>
  )
  const row = (name: string) => (
    <>
      <span>{name}</span>
      <Button variant="ghost" size="xs" icon={<Icon name="check" />} onClick={() => setRows((now) => now.filter((r) => r !== name))}>Done</Button>
    </>
  )
  const chevron = <Icon name="chevron" />
  return (
    <Section id="motion-pieces" title="List, row, arrow and card motion" note="The pieces an app animates its own lists with, from `useMotion()`. With animations: a new entry comes down into its place while the others make room, and a removed one fades while they close up; a completed row fades and closes up in height; the arrow of a group turns a quarter; a card placed in a column comes down a little. Without, each change is immediate.">
      <Row label="list item">
        <div className="flex w-64 max-w-full flex-col items-start gap-2">
          <Button variant="outline" size="sm" data-sample="list-add" onClick={() => {
            const id = (next.current += 1)
            setItems((now) => [{ id, fresh: true }, ...now])
          }}>Add on top</Button>
          <ul data-sample="list-items" className="flex w-full flex-col gap-1">
            {motion ? (
              <motion.Presence pop>
                {items.map((i) => (
                  <motion.ListItem key={i.id} enter={i.fresh} className={ITEM}>{() => item(i.id)}</motion.ListItem>
                ))}
              </motion.Presence>
            ) : items.map((i) => <li key={i.id} className={ITEM}>{item(i.id)}</li>)}
          </ul>
        </div>
      </Row>
      <Row label="row exit">
        <div className="flex w-64 max-w-full flex-col items-start gap-2">
          <ul data-sample="row-exit" className="flex w-full flex-col">
            {motion ? (
              <motion.Presence>
                {rows.map((name) => (
                  <motion.m.li key={name} {...motion.rowExit()} className={`${ITEM} mb-1 overflow-hidden`}>{row(name)}</motion.m.li>
                ))}
              </motion.Presence>
            ) : rows.map((name) => <li key={name} className={`${ITEM} mb-1`}>{row(name)}</li>)}
          </ul>
          <Button variant="ghost" size="sm" onClick={() => setRows(['Call the dentist', 'Renew the contract', 'Book the survey', 'Send the report'])}>Put the rows back</Button>
        </div>
      </Row>
      <Row label="arrow">
        <div className="flex w-64 max-w-full flex-col items-start gap-1">
          <Button variant="ghost" data-sample="turn" aria-expanded={open} onClick={() => setOpen((now) => !now)}>
            {motion ? <motion.Turn open={open}>{chevron}</motion.Turn> : <span aria-hidden="true" className={`inline-flex ${open ? 'rotate-90' : ''}`}>{chevron}</span>}
            Kitchen renovation
          </Button>
          {open ? <p className="ps-9 text-sm text-ink-soft">Three tasks in this group.</p> : null}
        </div>
      </Row>
      <Row label="card landing">
        <div className="flex w-64 max-w-full flex-col items-start gap-2">
          <Button variant="outline" size="sm" data-sample="card-add" onClick={() => setCards((now) => [(placed.current = (now[0] ?? 0) + 1), ...now].slice(0, 4))}>Place a card</Button>
          <ul className="flex w-full flex-col gap-2 rounded-lg bg-paper-2 p-2">
            {cards.map((n) => (
              <li key={n} ref={land} data-card={n} className="rounded-md bg-raised px-3 py-2 text-sm shadow-xs">Card {n}</li>
            ))}
          </ul>
        </div>
      </Row>
    </Section>
  )
}



/**
 * A curated palette for the sample of the stated control border: cool gray surfaces with a blue accent. `stated` adds
 * the control border the palette states (`Surfaces.input`); without it the engine derives one from the dividers.
 */
function samplePalette(stated: boolean): ThemeDef {
  return {
    id: stated ? 'sample-stated' : 'sample-derived', label: stated ? 'Stated' : 'Derived', hue: 255, chroma: 0.012, accent: [0.07, 230], sidebar: 'tenue', palette: 'soft',
    surfaces: {
      // design-check-ignore-next-line color-value: Nord sample palette for control-border demo
      light: { paper: '#f2f4f8', sidebar: '#e9ecf2', raised: '#ffffff', line: '#d8dee9', ink: '#2e3440', accent: '#5e81ac', fill: '#5e81ac', ...(stated ? { input: '#7b8494' } : {}) },
      // design-check-ignore-next-line color-value: Nord sample palette for control-border demo
      dark: { paper: '#2e3440', sidebar: '#272c36', raised: '#373e4c', line: '#434c5e', ink: '#eceff4', accent: '#88c0d0', fill: '#88c0d0', ...(stated ? { input: '#9aa3b5' } : {}) },
    },
  }
}

/** One palette on a frame of its own, with a box to tick on a chosen row and the contrast of its border there, as the engine computed it. */
function ControlBorderFrame({ stated, scheme }: { stated: boolean; scheme: ThemeScheme }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (ref.current) applyTheme(ref.current, { theme: samplePalette(stated), scheme, tone: AS_CHOSEN })
  }, [stated, scheme])
  const colors = tokensFor(samplePalette(stated), scheme, AS_CHOSEN).colors
  const ratio = contrast(colors['input']!, colors['selected']!).toFixed(2)
  return (
    <Cell label={`${stated ? 'stated' : 'derived'}: ${ratio}:1 on the chosen row`}>
      <div ref={ref} data-sample={`control-border-${stated ? 'stated' : 'derived'}`} className="w-72 rounded-lg bg-paper p-2 text-ink shadow-xs">
        <ItemList aria-label={stated ? 'Stated control border' : 'Derived control border'}>
          <ItemRow title="Pay the rent" current control={<Checkbox aria-label="Complete «Pay the rent»" />} />
          <ItemRow title="Call the plumber" control={<Checkbox aria-label="Complete «Call the plumber»" />} />
        </ItemList>
      </div>
    </Cell>
  )
}

/** The views of a bar and a segment under bold tabs, with a choice that moves, so the line and the pill are seen moving. */
function BoldTabsSample({ animated }: { animated: boolean }) {
  const [view, setView] = React.useState('cleanup')
  const [filter, setFilter] = React.useState('all')
  return (
    <div data-tabs="bold" data-sample="hook-tabs" className="flex w-full max-w-xl flex-col gap-4">
      <div className="rounded-lg bg-sidebar-paper">
        <Toolbar aria-label="Sample bar with bold tabs">
          <ToolbarTabs aria-label="Views" value={view} onValueChange={setView}>
            <ToolbarTab value="cleanup">Cleanup</ToolbarTab>
            <ToolbarTab value="registry">Registry</ToolbarTab>
            <ToolbarTab value="services">Services and memory</ToolbarTab>
            <ToolbarTab value="off" disabled>
              Developers
            </ToolbarTab>
          </ToolbarTabs>
        </Toolbar>
      </div>
      <ToggleGroup aria-label="Filter" value={filter} onValueChange={setFilter} animated={animated}>
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="chosen">Chosen</ToggleGroupItem>
        <ToggleGroupItem value="attention">Attention</ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}

/** The looks a theme asks for by name (2026-11-24), each drawn under its own attribute so it shows whatever the page's theme says. */
export function ThemeHooks({ scheme, animated }: { scheme: ThemeScheme; animated: boolean }) {
  return (
    <Section id="theme-hooks" title="Looks a theme asks for" note="Five looks that are off unless a theme asks for them by name: bold tabs (tabs), boxed keys (keys), a status tone on a badge, strong control borders (controls) and a control border the palette states (surfaces.input). Each sample below is drawn under its own attribute, so it shows the look whatever this page's theme asks for. A tall status strip (statusStrip), the form of the passing light (attention: 'laser', seen in «Passing light») and the system's font are asked for the same way; the strip is seen in the frames of «Layout patterns». Window glass lets the desktop show through a frame. Component tints can add Clear, Blur or Frosted independently, even on a solid window.">
      <Row label="bold tabs">
        <BoldTabsSample animated={animated} />
      </Row>
      <Row label="boxed keys">
        <div data-keys="boxed" data-sample="hook-keys" className="flex flex-wrap items-center gap-4">
          <Kbd>Ctrl K</Kbd>
          <Shortcut keys={['Ctrl', 'Enter']} />
          <Shortcut keys={['G', 'T']} separator="then" />
          <Button>
            Send
            <Kbd>Enter</Kbd>
          </Button>
          <Button variant="outline">
            Save
            <Kbd>S</Kbd>
          </Button>
          <p className="text-sm text-ink-soft">
            Press <Kbd inText>N</Kbd> to add an item, <Kbd inText>Z</Kbd> to undo.
          </p>
        </div>
      </Row>
      <Row label="boxed keys, in a bar">
        <div data-keys="boxed" data-controls="strong" data-sample="hook-keys-bar" className="w-full max-w-xl">
          <Toolbar aria-label="Sample bar with keys" wrap>
            <ToolbarButton label="Commands" variant="quiet" shortcut="Ctrl K">
              Commands
            </ToolbarButton>
            <ToolbarButton label="Export" variant="outline">
              Export
            </ToolbarButton>
            <ToolbarButton label="Save" variant="default" shortcut="Ctrl S">
              Save
            </ToolbarButton>
            <ToolbarSpacer />
            <ToolbarSearch closed="field" label="Search" shortcut="Ctrl F" value="" onValueChange={() => {}} />
          </Toolbar>
        </div>
      </Row>
      <Row label="badge tone">
        {TONE_SAMPLES.map(([tone, word]) => (
          <Badge key={tone} tone={tone}>
            {word}
          </Badge>
        ))}
        <Badge variant="secondary">Draft</Badge>
      </Row>
      <Row label="strong control borders">
        <div data-controls="strong" data-sample="hook-controls" className="flex flex-wrap items-start gap-4">
          <Input aria-label="Sample strong border" defaultValue="Quarterly report" className="w-56" />
          <Input aria-label="Sample strong border, invalid" defaultValue="Quarterly report" aria-invalid className="w-56" />
          <Button variant="outline">Reply</Button>
        </div>
      </Row>
      <Row label="stated control border">
        <ControlBorderFrame stated={false} scheme={scheme} />
        <ControlBorderFrame stated scheme={scheme} />
      </Row>
    </Section>
  )
}



/** The curve and the pace, where the movements are shown: the same two choices as in Motion settings. */
export function MotionFeelSection({ animated, ease, onEase, pace, onPace }: { animated: boolean; ease: MotionEase; onEase: (ease: MotionEase) => void; pace: number; onPace: (pace: number) => void }) {
  const [far, setFar] = React.useState(false)
  return (
    <Section id="motion-feel" title="The feel: curve and pace" note="How the toolkit moves is the app's choice, once for the whole page: the curve of every movement (Fluent's own at first, one for each kind of movement, or one of the four of CSS) and the pace, a multiple of the toolkit’s base times (90 to 340 ms). Which movements play, and the preset, are chosen in Motion settings, the first section of Motion. Choose here, or there, and try the sections below: every movement follows. Nothing moves with animations off, or where the system asks for less motion.">
      <Row label="the curve">
        <ToggleGroup aria-label="Curve of the movements" value={ease} onValueChange={(v) => isMotionEase(v) && onEase(v)} animated={animated}>
          {MOTION_EASE_NAMES.map((name) => (
            <ToggleGroupItem key={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      <Row label="the pace">
        <ToggleGroup aria-label="Pace" value={String(pace)} onValueChange={(v) => onPace(Number(v))} animated={animated}>
          {[['0.5', 'Twice as quick'], ['0.75', 'Quick'], ['1', 'Normal'], ['1.5', 'Slow'], ['2', 'Slower']].map(([value, label]) => (
            <ToggleGroupItem key={value} value={value!}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      <Row label="one movement, to see it">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <Button variant="outline" className="self-start" animated={animated} onClick={() => setFar(!far)}>
            Move it
          </Button>
          {/* The block crosses its track on the curve and in the time chosen (the variables the toolkit's own movements read). */}
          <div className="rounded-md bg-paper-2 p-1">
            <div data-sample="motion-block" style={{ marginInlineStart: far ? 'calc(100% - 3rem)' : '0' }} className={cn('size-12 rounded-md bg-primary', animated && 'motion-safe:transition-[margin-inline-start] motion-safe:duration-(--motion-normal) motion-safe:ease-(--motion-ease-move)')} />
          </div>
        </div>
      </Row>
    </Section>
  )
}

export function MotionOpens({ animated }: { animated: boolean }) {
  const [busy, setBusy] = React.useState(false)
  const [collapsed, setCollapsed] = React.useState(false)
  const [drawer, setDrawer] = React.useState(false)
  const [place, setPlace] = React.useState('inbox')
  return (
    <Section id="motion-open" title="What opens in place" note="A row that opens, a branch, a group of the sidebar and the sidebar itself glide open and shut, and their arrow turns, after the person's own press. Opened or closed by the app (the reasoning below, with its button), the same parts change at once: nothing moves by itself. Where a browser cannot ease a height to and from its own, they only fade.">
      <Row label="a row that opens">
        <div className="flex w-full max-w-md flex-col gap-2">
          <Disclosure label="Advanced" summary="2 set" animated={animated}>
            <Text as="p">What most people do not need on most visits stays behind the row.</Text>
          </Disclosure>
          <ToolCall name="Search tasks" summary="2 results" input={'{ "done": false }'} output={'[{ "title": "Send the invoice" }]'} animated={animated} />
        </div>
      </Row>
      <Row label="opened by the app: at once">
        <div className="flex w-full max-w-md flex-col gap-2">
          <Button variant="outline" className="self-start" onClick={() => setBusy(!busy)}>
            {busy ? 'End the reasoning' : 'Start a reasoning'}
          </Button>
          <Reasoning busy={busy} seconds={3} animated={animated}>
            It opens while it is written and closes when it ends, with no movement: the app did it. Press its row and it glides.
          </Reasoning>
        </div>
      </Row>
      <Row label="a branch of a tree">
        <div className="h-64 w-full max-w-md">
          <Tree aria-label="An outline" nodes={TREE_OUTLINE} animated={animated} className="h-full" />
        </div>
      </Row>
      <Row label="the sidebar: its groups, and its width">
        <div className="flex h-80 w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-paper">
          <Sidebar aria-label="A sample sidebar" collapsed={collapsed} onCollapsedChange={setCollapsed} open={drawer} onOpenChange={setDrawer} animated={animated}>
            <SidebarGroup label="Mail" icon={<Icon name="mail" />} collapsible>
              {([['inbox', 'Inbox', 'inbox'], ['sent', 'Sent', 'send'], ['archive', 'Archive', 'archive']] as const).map(([id, name, icon]) => (
                <NavItem key={id} current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />}>
                  {name}
                </NavItem>
              ))}
            </SidebarGroup>
            <SidebarGroup label="Settings" icon={<Icon name="settings" />} collapsible defaultOpen={false}>
              <NavItem icon={<Icon name="account" />}>Account</NavItem>
              <NavItem icon={<Icon name="appearance" />}>Look</NavItem>
            </SidebarGroup>
          </Sidebar>
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 p-4 text-sm text-ink-mute">
            {/* Below 860px the sidebar is a drawer: this button opens it, and its groups glide the same way inside. */}
            <div className="md:hidden">
              <DrawerButton always label="Open the sidebar" onOpen={() => setDrawer(true)} animated={animated} />
            </div>
            <p className="m-0 max-md:hidden">The button at the foot of the sidebar shrinks it to its rail; the page takes the room.</p>
            <p className="m-0 md:hidden">On a narrow screen the sidebar is a drawer: open it, then open and shut its groups.</p>
          </div>
        </div>
      </Row>
    </Section>
  )
}

export function MotionSurfaces({ animated }: { animated: boolean }) {
  const [dialog, setDialog] = React.useState(false)
  const [sheet, setSheet] = React.useState(false)
  const [sheetSide, setSheetSide] = React.useState<'right' | 'bottom'>('right')
  const [choice, setChoice] = React.useState('week')
  const [person, setPerson] = React.useState<string | null>(null)
  const [day, setDay] = React.useState<string | null>(null)
  const [due, setDue] = React.useState<string | null>(null)
  return (
    <Section id="motion-surfaces" title="Opening and closing" note="Open and close the popover in quick succession to see it reverse direction. Use Escape, a press outside, or the close button to dismiss a surface.">
      <Row label="a window and two sheets">
        <Button variant="outline" onClick={() => setDialog(true)}>
          A window
        </Button>
        <Dialog open={dialog} onOpenChange={setDialog} title="A window" description="In Rich, the window rises and settles. Press Escape to close it." animated={animated} footer={<Button onClick={() => setDialog(false)}>Done</Button>} />
        <Button variant="outline" onClick={() => { setSheetSide('right'); setSheet(true) }}>
          A sheet at the side
        </Button>
        <Button variant="outline" onClick={() => { setSheetSide('bottom'); setSheet(true) }}>
          A sheet at the foot
        </Button>
        <Sheet open={sheet} onOpenChange={setSheet}>
          <SheetContent side={sheetSide} animated={animated}>
            <SheetHeader>
              <SheetTitle>A sheet</SheetTitle>
              <SheetDescription>It comes from its edge and goes back to it.</SheetDescription>
            </SheetHeader>
            <Column pad="lg">
              <FormField label="Due date">
                <DateField value={due} onChange={setDue} animated={animated} />
              </FormField>
            </Column>
          </SheetContent>
        </Sheet>
      </Row>
      <Row label="a menu, a card, a hint">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">A menu</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" animated={animated}>
            <DropdownMenuItem>Rename</DropdownMenuItem>
            <DropdownMenuItem>Move</DropdownMenuItem>
            <DropdownMenuItem>Archive</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">A card</Button>
          </PopoverTrigger>
          <PopoverContent align="start" animated={animated}>
            <PopoverHeader>
              <PopoverTitle>A card</PopoverTitle>
              <PopoverDescription>It comes from the side of its button.</PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
        <Tooltip label="A hint, from the side it is placed on" animated={animated}>
          <Button variant="outline">A hint (rest on it)</Button>
        </Tooltip>
      </Row>
      <Row label="the lists of the fields">
        <div className="w-48">
          <Select aria-label="When" value={choice} onValueChange={setChoice} animated={animated} options={[{ value: 'day', label: 'Today' }, { value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }]} />
        </div>
        <div className="w-56">
          <Combobox aria-label="Person" options={PEOPLE} value={person} onValueChange={setPerson} placeholder="A person" animated={animated} />
        </div>
        <div className="w-56">
          <DateField value={day} onChange={setDay} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}


export function MotionChoices({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('one')
  const [view, setView] = React.useState('list')
  return (
    <Section id="motion-choices" title="Choosing and pressing" unframed note="A button goes down a little under the finger and comes back; the mark of a check is stamped, the thumb of a switch slides, the pill under a choice or a tab glides to the new one, and the panel of the tab chosen comes in from the side of its tab. The fill, the border and the text of every control ease to the state under the pointer.">
      <Row label="staged exit & swipe">
        <SwipeRowsDemo animated={animated} />
      </Row>
      <Row label="a press, a check, a switch">
        <Button animated={animated}>Press me</Button>
        <Checkbox animated={animated} label="Stamped when checked" />
        <Switch animated={animated}>It slides</Switch>
      </Row>
      <Row label="one of a few">
        <ToggleGroup aria-label="View" value={view} onValueChange={setView} animated={animated}>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
          <ToggleGroupItem value="board">Board</ToggleGroupItem>
          <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
        </ToggleGroup>
      </Row>
      <Row label="tabs and their panels">
        <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-full max-w-md">
          <TabsList aria-label="Sample tabs">
            <TabsTrigger value="one">First</TabsTrigger>
            <TabsTrigger value="two">Second</TabsTrigger>
            <TabsTrigger value="three">Third</TabsTrigger>
          </TabsList>
          {(['one', 'two', 'three'] as const).map((id) => (
            <TabsContent key={id} value={id}>
              <SampleCard>
                <Text as="p">The panel of the {id === 'one' ? 'first' : id === 'two' ? 'second' : 'third'} tab. It comes in from the side of the tab pressed.</Text>
              </SampleCard>
            </TabsContent>
          ))}
        </Tabs>
      </Row>
    </Section>
  )
}


/* ———— The palette strip ———— */

function ThemePanel({ theme, scheme, tone }: { theme: PaletteId; scheme: ThemeScheme; tone: ThemeTone | null }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (ref.current) applyTheme(ref.current, { theme: paletteById(theme), scheme, tone })
  }, [theme, scheme, tone])
  const label = PALETTE_PRESETS.find((t) => t.id === theme)?.label ?? theme
  return (
    <div ref={ref} data-panel={`${theme}-${scheme}`} className="flex flex-col gap-4 rounded-lg bg-paper p-4 text-ink shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-2xs text-ink-mute">{scheme}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="xs">Save</Button>
        <Button size="xs" variant="outline">
          Skip
        </Button>
        <Button size="xs" variant="secondary">
          Later
        </Button>
        <Button size="xs" variant="ghost">
          Cancel
        </Button>
        <Button size="xs" variant="outline" data-force="focus">
          Focus
        </Button>
      </div>
      <Input placeholder="Search by name" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Checkbox aria-label="Done" defaultChecked />
        <Checkbox aria-label="Not done" />
        <Badge variant="secondary">Label</Badge>
        {/* The theme's second colour, worked out from its accent: what asks for attention and is not the action. */}
        <Badge tone="spot">Due</Badge>
        <span className="text-sm text-accent">Today</span>
        <span className="text-sm text-ink-mute">2 days</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleGroup aria-label="View" value="list" onValueChange={() => {}}>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
          <ToggleGroupItem value="board">Board</ToggleGroupItem>
        </ToggleGroup>
        <Kbd>Ctrl K</Kbd>
      </div>
    </div>
  )
}

export function Strip({ scheme }: { scheme: ThemeScheme }) {
  const [tone, setTone] = React.useState<ThemeTone | null>(null)
  return (
    <Section id="palettes" title="Palette comparison" unframed note="Compare core controls across three isolated palettes in both light and dark, and switch Tone to move all accent and data colours together.">
      <TonePresetChoice theme={paletteById('royal-blue')} scheme={scheme} tone={tone} onTone={setTone}
        text={{ label: 'Tone', hint: '', noEffect: 'The neutral gray baseline has no chroma to adjust.', presets: {
          calm: { name: 'Calm', note: 'Muted accents' },
          balanced: { name: 'Balanced', note: 'Moderate contrast between colours' },
          vivid: { name: 'Vivid', note: 'Saturated accents' },
        } }} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(['light', 'dark'] as const).flatMap((panelScheme) => STRIP.map((theme) => <ThemePanel key={`${theme}-${panelScheme}`} theme={theme} scheme={panelScheme} tone={tone} />))}
      </div>
    </Section>
  )
}

export function LookSettingsDemo({ scheme }: { scheme: ThemeScheme }) {
  const [seedColor, setSeedColor] = React.useState<string>(DEFAULT_SHOWCASE_SEED)
  const [harmony, setHarmony] = React.useState<ColorHarmony>('monochromatic')
  const [spot, setSpot] = React.useState<string | null | undefined>(null)
  const [tone, setTone] = React.useState<ThemeTone | null>(null)
  const [densityId, setDensityId] = React.useState<DensityId>('normal')
  const [chosenTheme, setChosenTheme] = React.useState<string | null>(PALETTE_PRESETS[0]!.id)
  const [baseColor, setBaseColor] = React.useState<string | null>(null)
  const lookText = LOOK_TEXT_BY_LANGUAGE.en
  return (
    <Section
      id="look-settings"
      title="ColorMatch and LookSettings"
      unframed
      note="Drop-in settings controls from @acaprino/sigrid/assemblies for seed colour, harmony, vividness tone, theme catalog, base colour palettes, and UI density — localized via LOOK_TEXT_BY_LANGUAGE."
    >
      <Row label="ColorMatch (seed colour, harmony, spot & tone)">
        <div className="w-full max-w-2xl">
          <ColorMatch
            colors={CURATED_ACCENTS.map((item) => ({ color: item.hex, label: item.label }))}
            color={seedColor}
            harmony={harmony}
            spot={spot}
            tone={tone}
            scheme={scheme}
            onColor={setSeedColor}
            onHarmony={setHarmony}
            onSpot={setSpot}
            onTone={setTone}
            text={{
              color: 'Brand colour',
              harmony: 'Harmony',
              spot: 'Spot colour',
              auto: 'Auto',
              own: 'Custom',
              none: 'None',
              tone: 'Tone',
              sample: { action: 'Save', chosen: 'Today', row: 'Inbox', due: 'Due', running: 'Syncing' },
            }}
          />
        </div>
      </Row>
      <Row label="DensityChoice">
        <div className="w-full max-w-2xl">
          <DensityChoice
            densities={DENSITIES}
            chosen={densityId}
            onDensity={(next) => setDensityId(next.id)}
            text={lookText.density}
          />
        </div>
      </Row>
      <Row label="ThemeCatalogChoice and BaseColorChoice">
        <div className="flex w-full max-w-2xl flex-col gap-6">
          <ThemeCatalogChoice
            themes={PALETTE_PRESETS.slice(0, 6)}
            chosen={baseColor ? null : chosenTheme}
            scheme={scheme}
            tone={tone}
            onTheme={(id) => {
              setBaseColor(null)
              setChosenTheme(id)
            }}
            text={lookText.themeCatalog}
          />
          <BaseColorChoice
            color={baseColor}
            seed={seedColor}
            onColor={setBaseColor}
            text={lookText.baseColor}
          />
        </div>
      </Row>
    </Section>
  )
}


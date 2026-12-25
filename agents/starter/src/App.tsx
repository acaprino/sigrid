// The app: the frame every screen stands in, the places a person moves between, and the wiring every app has (the
// commands and their palette, light and dark, motion, sound, the language of the toolkit's words, Undo in a notice).
// The first screen is a placeholder: replace the `home` view with the app's own screens, add a place for each, and keep the rest.
import { useEffect, useState, type ReactNode } from 'react'
import { ActionDisplayProvider, IconProvider, InteractionSound, LOCALE_BY_LANGUAGE, MotionProvider, WORDS_BY_LANGUAGE, WordsProvider, focusContent, useMedia, type SigridLanguage } from '@acaprino/sigrid'
import { LUCIDE_ICONS } from '@acaprino/sigrid/icons-lucide'
import { Button, Card, Cluster, Column, Count, Heading, Icon, Text } from '@acaprino/sigrid/primitives'
import { Empty, ItemList, ItemRow, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, NavItem, Places, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer } from '@acaprino/sigrid/layout'
import {
  CommandPalette, CommandsProvider, KeyHints, PALETTE_COMMAND, UNDO_COMMAND, formatKeys, useActionDisplayCommands, useCommand, useCommandPalette, useInteractionUndo,
  useKeptActionDisplay, useKeptMotion, useKeptSound, useMotionCommands, useSchemeCommands,
} from '@acaprino/sigrid/assemblies'
import { TauriNative } from '@acaprino/sigrid/tauri'
import { ACTION_DISPLAY, APP, LOOK, MOTION, SOUND, THEME } from './look'
import { Settings, useKeptLanguage } from './Settings'

// The app's commands and cues by name: a typo in an id fails the typecheck.
declare module '@acaprino/sigrid' {
  interface SigridCommands {
    'step.done': true
    'go.home': true
    'go.settings': true
  }
  interface SigridCues {
    'steps-left': true
  }
}

type Place = 'home' | 'settings'
const PLACES: Record<Place, { label: string; icon: ReactNode }> = {
  home: { label: 'Start', icon: <Icon name="now" /> },
  settings: { label: 'Settings', icon: <Icon name="settings" /> },
}

// Each place has an address (the part of the URL after #), so a link, the browser's Back and `sigrid-look` reach it.
const placeAt = (hash: string): Place => (Object.hasOwn(PLACES, hash.slice(1)) ? (hash.slice(1) as Place) : 'home')

/**
 * The root: the language the toolkit's parts speak (its words and its locale), the person's motion and sound, and the
 * registry of the commands, around the screens.
 */
export function App() {
  const [motion] = useKeptMotion(MOTION)
  const [sound] = useKeptSound(SOUND)
  const [actionDisplay] = useKeptActionDisplay(ACTION_DISPLAY)
  const [language, setLanguage] = useKeptLanguage()
  return (
    <IconProvider pack={LUCIDE_ICONS}>
      <ActionDisplayProvider value={actionDisplay}>
        <WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>
          <MotionProvider animated={motion.enabled} ease={motion.ease} pace={motion.pace} settings={motion.settings}>
            <CommandsProvider>
              <InteractionSound {...sound} pack={THEME.soundPack ?? undefined} />
              <Screens language={language} onLanguage={setLanguage} />
              <CommandPalette />
            </CommandsProvider>
          </MotionProvider>
        </WordsProvider>
      </ActionDisplayProvider>
    </IconProvider>
  )
}

function Screens({ language, onLanguage }: { language: SigridLanguage; onLanguage: (next: SigridLanguage) => void }) {
  const [place, setPlace] = useState<Place>(() => placeAt(window.location.hash))
  useEffect(() => {
    const follow = () => setPlace(placeAt(window.location.hash))
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  const [menu, setMenu] = useState(false)
  const palette = useCommandPalette()
  const [notices, setNotices] = useState<ToastItem[]>([])
  const [done, setDone] = useState<readonly string[]>([])
  // Under this width the frame is laid out as on a phone: the places are tabs at the foot.
  const narrow = useMedia('(width < 620px)')
  const go = (next: Place) => {
    window.location.hash = next === 'home' ? '' : next
    setPlace(next)
    setMenu(false)
  }
  const dismiss = (id: string) => setNotices((list) => list.filter((notice) => notice.id !== id))
  const left = STEPS.filter((step) => !done.includes(step.id))
  const next = left[0]

  // Light, dark and the system's look: three commands of the palette, the same in every app.
  useSchemeCommands(LOOK)
  // The motion presets and action display modes in the palette: the same choices as in Settings, from the keyboard.
  useMotionCommands(MOTION)
  useActionDisplayCommands(ACTION_DISPLAY)
  // An action is declared once: its name in the palette, its key, what it does, how it is taken back.
  useCommand({
    id: 'step.done',
    label: 'Mark the step done',
    group: 'Steps',
    keys: 'D',
    icon: <Icon name="check" />,
    when: place === 'home' && next !== undefined,
    cue: 'steps-left',
    undo: next ? { label: `Done: ${next.title}`, run: () => setDone((list) => list.filter((id) => id !== next.id)) } : undefined,
    run: () => {
      if (next) setDone((list) => [...list, next.id])
    },
  })
  useCommand({ id: 'go.home', label: 'Go to Start', group: 'Go to', keys: '1', icon: PLACES.home.icon, run: () => go('home') })
  useCommand({ id: 'go.settings', label: 'Go to Settings', group: 'Go to', keys: '2', icon: PLACES.settings.icon, run: () => go('settings') })
  // What can be taken back is done at once and offers Undo in a notice; Z takes the latest back.
  const { undoLast } = useInteractionUndo({
    group: 'Steps',
    onOffer: (entry) => setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
    onFailed: ({ id, label, undo }) => setNotices((list) => {
      const failure: ToastItem = { id, kind: 'error', text: `Could not undo “${label}”.`, undo: { label: 'Retry undo', onClick: undo } }
      return list.some((notice) => notice.id === id)
        ? list.map((notice) => notice.id === id ? failure : notice)
        : [...list, failure]
    }),
  })

  // Every screen is imported, never loaded with `lazy`, and draws its structure at once: `Places` keeps each place as
  // it was left and prepares the others before their first visit, so a change of place has no blank frame (R15).
  const screens: Record<Place, ReactNode> = {
    home: next ? (
      <Column gap="lg" pad="lg" width="page">
        <Card>
          <Text as="p" variant="note">{left.length === 1 ? 'Next · 1 step left' : `Next · ${left.length} steps left`}</Text>
          <Heading size="small">{next.title}</Heading>
          <Text as="p" variant="muted">{next.how}</Text>
          <Cluster>
            <Button command="step.done" icon={<Icon name="check" />}>Done</Button>
          </Cluster>
        </Card>
        {left.length > 1 && (
          <ItemList aria-label="Steps after this one">
            {left.slice(1).map((step) => (
              <ItemRow key={step.id} title={step.title} description={step.how} />
            ))}
          </ItemList>
        )}
      </Column>
    ) : (
      <Empty
        fill
        icon={<Icon name="check" />}
        title="Nothing left to do"
        description="Every step is done."
        // The notice with Undo leaves after a while, and a phone has no Z key.
        action={
          <Button
            variant="outline"
            onAction={() => {
              // Its own Undo, so that the notice still in sight and Z do not offer the same step again.
              if (!undoLast()) setDone((list) => list.slice(0, -1))
              // This button goes with the screen it is on.
              focusContent()
            }}
          >
            Take the last step back
          </Button>
        }
      />
    ),
    settings: <Settings language={language} onLanguage={onLanguage} />,
  }

  return (
    <>
      <TauriNative
        onExitPrompt={() =>
          setNotices((list) => [
            ...list.filter((notice) => notice.id !== 'sigrid.exit'),
            { id: 'sigrid.exit', text: language === 'it' ? 'Premi di nuovo indietro per uscire.' : 'Press back again to exit.' },
          ])
        }
      />
      <AppShell
        contentLabel={PLACES[place].label}
        titleBar={
          <TitleBar>
            <Toolbar aria-label={APP.name}>
              <ToolbarBrand name={APP.name} page={PLACES[place].label} />
              <ToolbarSpacer />
              <ToolbarButton label="Commands" icon={<Icon name="terminal" />} shortcut={formatKeys('Ctrl+K')} onClick={() => palette.setOpen(true)} />
            </Toolbar>
          </TitleBar>
        }
        sidebar={
          !narrow ? (
            <Sidebar aria-label="Places" open={menu} onOpenChange={setMenu}>
              <SidebarGroup>
                <NavItem
                  current={place === 'home'}
                  icon={PLACES.home.icon}
                  end={<Count value={left.length} label={(n) => (n === 1 ? 'step left' : 'steps left')} reserve cue="steps-left" />}
                  onClick={() => go('home')}
                >
                  {PLACES.home.label}
                </NavItem>
                <NavItem current={place === 'settings'} icon={PLACES.settings.icon} onClick={() => go('settings')}>
                  {PLACES.settings.label}
                </NavItem>
              </SidebarGroup>
            </Sidebar>
          ) : undefined
        }
        footer={
          !narrow ? (
            <>
              <Text>{left.length === 1 ? '1 step left' : `${left.length} steps left`}</Text>
              <ToolbarSpacer />
              <KeyHints ids={['step.done', UNDO_COMMAND, PALETTE_COMMAND]} />
            </>
          ) : undefined
        }
        bottomBar={
          narrow ? (
            <BottomTabs aria-label="Places" value={place} onValueChange={(to) => go(to as Place)}>
              <BottomTab value="home" icon={PLACES.home.icon}>{PLACES.home.label}</BottomTab>
              <BottomTab value="settings" icon={PLACES.settings.icon}>{PLACES.settings.label}</BottomTab>
            </BottomTabs>
          ) : undefined
        }
      >
        <Places current={place} screens={screens} />
      </AppShell>
      <Toasts items={notices} durationMs={5000} onDismiss={dismiss} />
    </>
  )
}

// The placeholder's content: what to do first in a new app. It goes when the first real screen comes.
const STEPS = [
  { id: 'read', title: 'Read the toolkit’s instructions', how: 'Start with AGENTS.md in this app. Use sigrid-catalog to check imports and props.' },
  { id: 'look', title: 'Choose the theme', how: 'Set the brand colour in src/look.ts. If you change the theme, check the icon pack and frame in src/App.tsx.' },
  { id: 'screen', title: 'Replace this screen', how: 'Pick a layout in the toolkit’s docs/patterns.md and an example in agents/examples. Add a route for each screen.' },
  { id: 'check', title: 'Check the app', how: 'Run npm run build and npm run audit, then npm run look to measure the pages in a browser.' },
]

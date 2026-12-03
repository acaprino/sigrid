// Settings: The page where a person chooses how the app moves and sounds: whether it moves at all, a preset, each behaviour and each movement, kept between visits, and the sounds of an action. One place, the same in every app.
// A whole app in the toolkit's frame, written by hand (showcase/written/settings.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { InteractionSound, MotionProvider, type InteractionSoundSamples } from '@acaprino/sigrid'
import { Column, Icon, Section } from '@acaprino/sigrid/primitives'
import { AppShell, TitleBar, Toolbar, ToolbarBrand } from '@acaprino/sigrid/layout'
import { CommandsProvider, MotionChoice, SoundSettings, useKeptMotion, useKeptSound, useMotionCommands, type MotionChoiceText } from '@acaprino/sigrid/assemblies'

// Where the choice is kept: one key for the app. The entry file calls `applyKeptMotion(KEPT)` before the first paint.
export const KEPT = { storageKey: 'settings-example.motion', defaultEnabled: true }

// The words are the app's: here in English, in the person's language in an app that has one.
const MOTION: MotionChoiceText = {
  label: 'Motion',
  hint: 'How the interface responds to gestures and visible changes. Your system’s reduced-motion preference takes priority.',
  enabled: { name: 'Animations', note: 'Show transitions when you act or when visible data changes.' },
  presets: {
    premium: { name: 'Premium', note: 'Longer moments, a small bounce, rows one after the other.' },
    calm: { name: 'Calm', note: 'Short and flat, nothing over 200 ms.' },
    quiet: { name: 'Quiet', note: 'Only what answers a press.' },
  },
  effects: {
    label: 'Behaviours',
    items: {
      bounce: { name: 'Bounce', note: 'A thing turned on or finished lands a hair past its place and settles.' },
      stagger: { name: 'One after the other', note: 'Rows and chips added together arrive a moment apart.' },
      follow: { name: 'Follow-through', note: 'What is inside a drawer or a page settles a moment after it.' },
      swing: { name: 'Wide refusal', note: 'A refused action swings wider.' },
    },
  },
  ease: { label: 'Curve', options: { fluent: 'Fluent (one per kind)', 'ease-in-out': 'Ease in and out', ease: 'Ease', 'ease-out': 'Ease out', 'ease-in': 'Ease in' } },
  pace: { label: 'Pace', value: (pace) => `×${pace} of the toolkit's times` },
  advanced: {
    label: 'Each movement',
    groups: { press: 'Press and colour', surfaces: 'Menus, windows and drawers', navigation: 'Tabs, pages and sidebars', lists: 'Lists and rows', feedback: 'Feedback', moments: 'Rare moments' },
    keyboard: 'Used from the keyboard many times a day: still until you turn it on.',
    quiet: 'The quiet preset keeps only what answers a press.',
    duration: (ms) => ms ? `${ms} ms` : 'Still',
    speed: { label: (movement) => `Speed of ${movement}`, options: { '0.5': 'Faster', '1': 'Its own', '1.5': 'Slower', '2': 'Slowest' } },
  },
}

/** The presets are also commands of the palette: the same choice from the keyboard. */
function MotionCommands() {
  useMotionCommands(KEPT)
  return null
}

export function App({ samples }: { samples?: InteractionSoundSamples | undefined }) {
  const [kept, change] = useKeptMotion(KEPT)
  const [sound, setSound] = useKeptSound('settings-example.sound')
  return (
    <MotionProvider animated={kept.enabled} ease={kept.ease} pace={kept.pace} settings={kept.settings}>
      <CommandsProvider>
        <MotionCommands />
        <InteractionSound {...sound} samples={samples} />
        <AppShell
          contentLabel="Settings"
          titleBar={
            <TitleBar>
              <Toolbar aria-label="Settings">
                <ToolbarBrand name="Settings" page="Motion and sound" />
              </Toolbar>
            </TitleBar>
          }
        >
          <Column gap="lg" pad="lg" width="prose">
            <Section title="Sound" icon={<Icon name="notifications" />}>
              <SoundSettings value={sound} onChange={setSound} samples={samples} />
            </Section>
            <Section title="Motion" icon={<Icon name="play" />}>
              <MotionChoice value={kept} onChange={change} text={MOTION} />
            </Section>
          </Column>
        </AppShell>
      </CommandsProvider>
    </MotionProvider>
  )
}

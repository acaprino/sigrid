// Settings: The page where a person chooses how the app moves and sounds: whether it moves at all, a preset, each behaviour and each movement, kept between visits, and the sounds of an action. One place, the same in every app.
// A whole app in the toolkit's frame, written by hand (showcase/written/settings.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { InteractionSound, MotionProvider, type InteractionSoundSamples } from '@acaprino/sigrid'
import { Column, Icon, Section } from '@acaprino/sigrid/primitives'
import { AppShell, TitleBar, Toolbar, ToolbarBrand } from '@acaprino/sigrid/layout'
import { CommandsProvider, MotionChoice, SoundSettings, useKeptMotion, useKeptSound, useMotionCommands } from '@acaprino/sigrid/assemblies'

// Where the choice is kept: one key for the app. The entry file calls `applyKeptMotion(KEPT)` before the first paint.
export const KEPT = { storageKey: 'settings-example.motion', defaultEnabled: false }

// The words of the two choices are the toolkit's, in the language of the app's `WordsProvider` (English and Italian
// come with it): the app passes none.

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
              <MotionChoice value={kept} onChange={change} />
            </Section>
          </Column>
        </AppShell>
      </CommandsProvider>
    </MotionProvider>
  )
}

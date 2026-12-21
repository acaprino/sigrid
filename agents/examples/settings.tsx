// Settings: The page where a person chooses how the app moves, sounds and displays action buttons: kept between visits, one place, the same in every app.
// A whole app in the toolkit's frame, written by hand (showcase/written/settings.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { ActionDisplayProvider, InteractionSound, MotionProvider } from '@acaprino/sigrid'
import { Column, Icon, Section } from '@acaprino/sigrid/primitives'
import { AppShell, TitleBar, Toolbar, ToolbarBrand } from '@acaprino/sigrid/layout'
import { ActionDisplayChoice, CommandsProvider, MotionChoice, SoundSettings, useActionDisplayCommands, useKeptActionDisplay, useKeptMotion, useKeptSound, useMotionCommands } from '@acaprino/sigrid/assemblies'

// Where the choices are kept: one key per preference. The entry file calls `applyKeptMotion(KEPT)` and `applyKeptActionDisplay(ACTION_DISPLAY)` before the first paint.
export const KEPT = { storageKey: 'settings-example.motion', defaultEnabled: false }
export const ACTION_DISPLAY = { storageKey: 'settings-example.action-display' }

// The words of these choices are the toolkit's, in the language of the app's `WordsProvider` (English and Italian
// come with it): the app passes none.

/** The presets and action display modes are also commands of the palette: the same choices from the keyboard. */
function PreferenceCommands() {
  useMotionCommands(KEPT)
  useActionDisplayCommands(ACTION_DISPLAY)
  return null
}

export function App() {
  const [kept, change] = useKeptMotion(KEPT)
  const [sound, setSound] = useKeptSound('settings-example.sound')
  const [actionDisplay, setActionDisplay] = useKeptActionDisplay(ACTION_DISPLAY)
  return (
    <ActionDisplayProvider value={actionDisplay}>
      <MotionProvider animated={kept.enabled} ease={kept.ease} pace={kept.pace} settings={kept.settings}>
        <CommandsProvider>
          <PreferenceCommands />
          <InteractionSound {...sound} />
          <AppShell
            contentLabel="Settings"
            titleBar={
              <TitleBar>
                <Toolbar aria-label="Settings">
                  <ToolbarBrand name="Settings" page="Preferences" />
                </Toolbar>
              </TitleBar>
            }
          >
            <Column gap="lg" pad="lg" width="prose">
              <Section title="Action buttons" icon={<Icon name="changeIcon" />}>
                <ActionDisplayChoice value={actionDisplay} onChange={setActionDisplay} />
              </Section>
              <Section title="Sound" icon={<Icon name="notifications" />}>
                <SoundSettings value={sound} onChange={setSound} />
              </Section>
              <Section title="Motion" icon={<Icon name="play" />}>
                <MotionChoice value={kept} onChange={change} />
              </Section>
            </Column>
          </AppShell>
        </CommandsProvider>
      </MotionProvider>
    </ActionDisplayProvider>
  )
}

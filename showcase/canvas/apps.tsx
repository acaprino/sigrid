// The test apps and the themes' own apps in Canvas frames. They are the apps of Themes & apps and the theme bench,
// drawn without the bench's bar at the size of the frame. A frame narrower than 600 px shows the phone form.
import * as React from 'react'
import { MotionProvider, isThemePresetId } from '../../src/index'
import { THEME_CHAPTERS } from '../catalog'
import { EXTRA_EXAMPLES, ExampleAppRenderer, IsolatedThemeStage, exampleInfo, isExampleId, type ExampleId, type ThemeChoice } from '../theme-page'
import type { StagePick } from '../theme-address'
import { ALL_THEMES, type LoadedSource, type PreviewProps, type SourceEntry } from './sources'
import type { Scheme } from './layout'
import { useViewport } from './viewport'

const NO_PICK: StagePick = {}
const BENCH_APPS = new Set(['specimen', 'frontdesk'])

function fileOf(id: ExampleId) {
  if (isThemePresetId(id)) return `showcase/${id}-demo.tsx`
  return BENCH_APPS.has(id) ? 'showcase/theme-bench-apps.tsx' : 'showcase/theme-layout-apps.tsx'
}

function AppPreview({ app, screen, theme, scheme: given }: PreviewProps & { app: ExampleId }) {
  const info = exampleInfo(app)
  const [place, setPlace] = React.useState(screen)
  // The app's own switch holds until the frame's scheme changes: on Default, that is when the system's does.
  const [scheme, setScheme] = React.useState<Scheme>(given)
  const [last, setLast] = React.useState<Scheme>(given)
  if (last !== given) {
    setLast(given)
    setScheme(given)
  }
  const { width, height } = useViewport()
  const choice: ThemeChoice = theme === 'base' ? 'base' : isThemePresetId(theme) ? theme : isThemePresetId(app) ? app : 'base'
  const desktop = width >= 600
  return (
    <MotionProvider animated>
      <IsolatedThemeStage bare stageId="canvas" choice={choice} scheme={scheme} pick={NO_PICK} lang={info.lang} desktop={desktop} height={height} label={info.appName}>
        <ExampleAppRenderer
          colors={NO_PICK} exampleId={app} choice={choice} scheme={scheme} desktop={desktop} animated
          onToggleScheme={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
          activePlace={info.places.some(p => p.id === place) ? place : info.places[0]!.id} onPlaceChange={setPlace}
          keysIn='[data-stage-id="canvas"]'
        />
      </IsolatedThemeStage>
    </MotionProvider>
  )
}

export function appSource(app: string): LoadedSource | null {
  if (!isExampleId(app)) return null
  const info = exampleInfo(app)
  return {
    ref: { kind: 'app', id: 'app:' + app, name: info.appName, file: fileOf(app) },
    screens: info.places.map(place => ({ id: place.id, name: place.label })),
    device: info.defaultDevice,
    theme: isThemePresetId(app) ? app : 'base',
    themes: ALL_THEMES,
    Preview: props => <AppPreview {...props} app={app} />,
  }
}

export function appEntries(): SourceEntry[] {
  return [
    ...EXTRA_EXAMPLES.map(entry => ({ value: 'app:' + entry.id, label: entry.appName, detail: `Test app · ${entry.places.length} places` })),
    ...THEME_CHAPTERS.map(entry => ({ value: 'app:' + entry.theme, label: entry.appName, detail: `${entry.label} app · ${exampleInfo(entry.theme).places.length} places` })),
  ]
}

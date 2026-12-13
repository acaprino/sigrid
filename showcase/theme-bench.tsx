// The theme bench: one example app at the full size of the window, in any theme, scheme and device, to check a theme
// where an app is really used instead of inside the theme page's 744px stage. The address holds the whole state:
// `?theme=brera&app=specimen&scheme=dark&device=phone&place=fields` (`theme=base` is the neutral base engine).
import './showcase.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionProvider, THEME_PRESETS, applyTheme, applyThemePreset, colorPalette, isColorHarmony, isThemePresetId, type ThemeScheme } from '../src/index'
import { Select, ToggleGroup, ToggleGroupItem, type SelectOption } from '../src/primitives'
import { Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer } from '../src/layout'
import { Icon } from '../src/primitives'
import { EXAMPLE_OPTIONS, ExampleAppRenderer, IsolatedThemeStage, exampleInfo, isExampleId, type ExampleId, type ThemeChoice } from './theme-page'

const THEME_OPTIONS: readonly SelectOption[] = [
  { value: 'base', label: 'Base', description: 'Neutral base engine' },
  ...THEME_PRESETS.map((theme) => ({ value: theme.id, label: theme.label, description: theme.description })),
]
// Solid, as the showcase's own page: the glass rules are keyed on the root and would clear a stage's sidebar ground.
// design-check-ignore-next-line color-value: neutral seed of the bench's own bar, as on the theme pages
const BENCH_LOOK = colorPalette({ id: 'bench', label: 'Bench', color: '#3b6ef5', material: 'solid' })
// `?harmony=` tries a colour harmony on the stage; without it the theme keeps its own.
const HARMONY = new URLSearchParams(location.search).get('harmony')
const NO_PICK = isColorHarmony(HARMONY) ? { harmony: HARMONY } : {}

function readAddress() {
  const params = new URLSearchParams(location.search)
  const theme = params.get('theme')
  const app = params.get('app')
  const choice: ThemeChoice = isThemePresetId(theme) ? theme : theme === 'base' ? 'base' : 'brera'
  const example: ExampleId = isExampleId(app) ? app : choice === 'base' ? 'specimen' : choice
  const scheme: ThemeScheme = params.get('scheme') === 'dark' ? 'dark' : 'light'
  const device: 'desktop' | 'phone' = params.get('device') === 'phone' ? 'phone' : 'desktop'
  return { choice, example, scheme, device, place: params.get('place'), animated: params.get('animated') !== '0' }
}

function Bench() {
  const start = React.useMemo(readAddress, [])
  const [choice, setChoice] = React.useState<ThemeChoice>(start.choice)
  const [example, setExample] = React.useState<ExampleId>(start.example)
  const [scheme, setScheme] = React.useState<ThemeScheme>(start.scheme)
  const [device, setDevice] = React.useState<'desktop' | 'phone'>(start.device)
  const info = exampleInfo(example)
  const [place, setPlace] = React.useState<string>(start.place ?? info.places[0]!.id)
  const activePlace = info.places.some((p) => p.id === place) ? place : info.places[0]!.id
  const [animated, setAnimated] = React.useState(start.animated)
  const viewport = React.useRef<HTMLDivElement>(null)
  const [stageHeight, setStageHeight] = React.useState(320)

  // The toolbar can wrap, so measure the space it leaves for the preview.
  React.useLayoutEffect(() => {
    const el = viewport.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setStageHeight(entry.contentRect.height)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  React.useLayoutEffect(() => {
    applyThemePreset(document.documentElement, null)
    applyTheme(document.documentElement, { theme: BENCH_LOOK, scheme })
  }, [scheme])

  React.useEffect(() => {
    const params = new URLSearchParams({ theme: choice, app: example, scheme, device, place: activePlace })
    if (!animated) params.set('animated', '0')
    history.replaceState(null, '', `?${params.toString()}`)
  }, [choice, example, scheme, device, activePlace, animated])

  const phone = device === 'phone'

  return (
    <MotionProvider animated={animated}>
      <div className="flex h-dvh min-h-0 flex-col bg-paper-2 text-ink">
        <Toolbar aria-label="Theme bench" wrap className="min-h-12 flex-none border-b border-line bg-paper px-2 py-1">
          <ToolbarBrand name="Theme bench" className="@max-sm/toolbar:hidden" />
          <Select size="sm" aria-label="Theme" options={THEME_OPTIONS} value={choice} onValueChange={(next) => next && setChoice(next as ThemeChoice)} />
          <Select
            size="sm"
            aria-label="Example app"
            options={EXAMPLE_OPTIONS}
            value={example}
            onValueChange={(next) => {
              if (!next || next === example) return
              setExample(next as ExampleId)
              setPlace(exampleInfo(next as ExampleId).places[0]!.id)
            }}
          />
          <ToggleGroup aria-label="Viewport" value={device} onValueChange={(next) => (next === 'desktop' || next === 'phone') && setDevice(next)}>
            <ToggleGroupItem value="desktop" className="@max-sm/toolbar:px-2">Desktop</ToggleGroupItem>
            <ToggleGroupItem value="phone" className="@max-sm/toolbar:px-2">Phone 390 px</ToggleGroupItem>
          </ToggleGroup>
          <ToolbarSpacer />
          <ToolbarButton
            label={animated ? 'Disable animations' : 'Enable animations'}
            icon={<Icon name="animations" />}
            pressed={animated}
            onClick={() => setAnimated(!animated)}
          />
          <ToolbarButton
            label={scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme'}
            icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
            onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
          />
        </Toolbar>
        <div ref={viewport} className="min-h-0 flex-1 p-2">
          <IsolatedThemeStage
            stageId="bench"
            choice={choice}
            scheme={scheme}
            pick={NO_PICK}
            desktop={!phone}
            width={phone ? 390 : undefined}
            height={phone ? Math.min(800, stageHeight) : stageHeight}
            label={`${info.appName} in ${THEME_OPTIONS.find((option) => option.value === choice)?.label ?? choice}`}
          >
            <ExampleAppRenderer
              colors={NO_PICK}
              exampleId={example}
              choice={choice}
              scheme={scheme}
              onToggleScheme={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
              desktop={!phone}
              activePlace={activePlace}
              onPlaceChange={setPlace}
              animated={animated}
              keysIn='[data-stage-id="bench"]'
            />
          </IsolatedThemeStage>
        </div>
      </div>
    </MotionProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Bench />)

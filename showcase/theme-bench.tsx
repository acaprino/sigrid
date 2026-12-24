// The theme bench: one example app at the full size of the window, in any theme, scheme and device, to check a theme
// without the showcase navigation. The address holds the whole state:
// `?theme=velina&app=velina&scheme=dark&device=phone&place=open` (`theme=base` is the neutral base engine).
import './showcase.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionProvider, applyTheme, applyThemePreset, colorPalette, isThemePresetId, type ThemeScheme } from '../src/index'
import { benchSearch, readStagePick } from './theme-address'
import { TitleLevel } from './title-level'
import { readThemePresetId } from '../src/theme-presets'
import { Select, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer } from '../src/layout'
import { Icon } from '../src/primitives'
import { COMPARISON_OPTIONS, EXAMPLE_GROUPS, ExampleAppRenderer, IsolatedThemeStage, exampleInfo, isExampleId, themeMark, useStageHeight, type ExampleId, type ThemeChoice } from './theme-page'

// Solid, as the showcase's own page: the glass rules are keyed on the root and would clear a stage's sidebar ground.
// design-check-ignore-next-line color-value: neutral seed of the bench's own bar, as on the theme pages
const BENCH_LOOK = colorPalette({ id: 'bench', label: 'Bench', color: '#3b6ef5', material: 'solid' })

function readAddress() {
  const params = new URLSearchParams(location.search)
  const theme = params.get('theme')
  const app = params.get('app')
  const choice: ThemeChoice = theme === 'base' ? 'base' : readThemePresetId(theme) ?? 'brera'
  const example: ExampleId = isExampleId(app) ? app : readThemePresetId(app) ?? (choice === 'base' ? 'specimen' : choice)
  const scheme: ThemeScheme = params.get('scheme') === 'dark' ? 'dark' : 'light'
  const device: 'desktop' | 'phone' = params.get('device') === 'phone' ? 'phone' : 'desktop'
  return { choice, example, scheme, device, place: params.get('place'), animated: params.get('animated') !== '0', pick: readStagePick(params) }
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
  const { viewport, stageHeight } = useStageHeight()

  React.useLayoutEffect(() => {
    applyThemePreset(document.documentElement, null)
    applyTheme(document.documentElement, { theme: BENCH_LOOK, scheme })
  }, [scheme])

  React.useEffect(() => {
    history.replaceState(null, '', benchSearch({ theme: choice, app: example, scheme, device, place: activePlace }, animated, start.pick))
  }, [choice, example, scheme, device, activePlace, animated, start.pick])

  const phone = device === 'phone'

  return (
    <MotionProvider animated={animated}>
      <div className="flex h-dvh min-h-0 flex-col bg-paper-2 text-ink">
        <Toolbar aria-label="Theme bench" wrap className="min-h-12 flex-none border-b border-line bg-paper px-2 py-1">
          <ToolbarBrand name="Theme bench" className="@max-sm/toolbar:hidden" />
          <Select size="sm" aria-label="Theme" options={COMPARISON_OPTIONS} renderMark={themeMark} value={choice} onValueChange={(next) => (next === 'base' || isThemePresetId(next)) && setChoice(next)} />
          <Select
            size="sm"
            aria-label="Example app"
            options={[]}
            groups={EXAMPLE_GROUPS}
            value={example}
            onValueChange={(next) => {
              if (!isExampleId(next) || next === example) return
              setExample(next)
              setPlace(exampleInfo(next).places[0]!.id)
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
            pick={start.pick}
            lang={info.lang}
            desktop={!phone}
            width={phone ? 390 : undefined}
            height={phone ? Math.min(800, stageHeight) : stageHeight}
            label={`${info.appName} in ${COMPARISON_OPTIONS.find((option) => option.value === choice)?.label ?? choice}`}
          >
            <TitleLevel.Provider value={1}>
              <ExampleAppRenderer
                colors={start.pick}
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
            </TitleLevel.Provider>
          </IsolatedThemeStage>
        </div>
      </div>
    </MotionProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Bench />)

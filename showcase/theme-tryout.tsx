// The live app of the central page: one theme at a time, drawn by the same stage and example apps as the theme pages.
import * as React from 'react'
import { THEME_PRESETS, usePhone, type ThemePresetId, type ThemeScheme } from '../src/index'
import { Button, Cluster, Column, Icon, Loading, Skeleton, Text } from '../src/primitives'
import { ChipStrip } from '../src/components'
import { NARROW, useMedia } from '../src/internal/media'
import { THEME_CHAPTERS, themeViewOf } from './catalog'
import { ExampleData } from './example-state'
import { useShowcaseLinks } from './parts'
import type { StagePick } from './theme-address'
import { ExampleAppRenderer, IsolatedThemeStage, exampleInfo } from './theme-page'

const STAGE_ID = 'overview'
const START: ThemePresetId = 'brera'
/** Each theme in its own colours: one object, so the stage is not painted again on every render. */
const OWN_LOOK: StagePick = {}
const TONES = new Map(THEME_PRESETS.map(({ id, color }) => [id, color]))

type Shown = { theme: ThemePresetId; place: string }
const firstPlace = (theme: ThemePresetId): Shown => ({ theme, place: exampleInfo(theme).places[0]!.id })

export function ThemeTryout({ scheme, animated, onScheme }: {
  scheme: ThemeScheme
  animated: boolean
  onScheme: (scheme: ThemeScheme) => void
}) {
  const link = useShowcaseLinks()
  const phone = usePhone()
  const narrow = useMedia(NARROW)
  const [chosen, setChosen] = React.useState<Shown>(() => firstPlace(START))
  // The page is drawn first and the app after it. A new theme is prepared behind the one in sight.
  const shown = React.useDeferredValue<Shown | null>(chosen, null)
  // On a phone the strip scrolls: the chosen theme starts in sight.
  const strip = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const chip = narrow ? strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]') : null
    if (chip?.parentElement) chip.parentElement.scrollLeft = chip.offsetLeft - (chip.parentElement.clientWidth - chip.offsetWidth) / 2
  }, [narrow, chosen.theme])
  const height = phone ? 620 : 600
  const chapter = THEME_CHAPTERS.find((entry) => entry.theme === chosen.theme)!
  const device = phone ? 'phone' : 'desktop'

  return (
    <Column gap="md">
      <div ref={strip} className="min-w-0">
        <ChipStrip
          aria-label="Theme of the live app"
          items={THEME_CHAPTERS.map(({ theme, label }) => ({ value: theme, label, color: TONES.get(theme), pressed: theme === chosen.theme }))}
          onToggle={(value) => {
            if (value !== chosen.theme) setChosen(firstPlace(value as ThemePresetId))
          }}
          surface="sheet"
          wrap={!narrow}
          animated={animated}
          className={narrow ? '-mx-1' : undefined}
        />
      </div>
      {shown ? (
        <ExampleData key={shown.theme} app={shown.theme}>
          <IsolatedThemeStage
            stageId={STAGE_ID}
            lang={exampleInfo(shown.theme).lang}
            choice={shown.theme}
            scheme={scheme}
            pick={OWN_LOOK}
            desktop={!phone}
            height={height}
            label={`${exampleInfo(shown.theme).appName} live app`}
          >
            <ExampleAppRenderer
              colors={OWN_LOOK}
              exampleId={shown.theme}
              choice={shown.theme}
              scheme={scheme}
              onToggleScheme={() => onScheme(scheme === 'dark' ? 'light' : 'dark')}
              desktop={!phone}
              activePlace={shown.place}
              onPlaceChange={(place) => setChosen({ theme: shown.theme, place })}
              animated={animated}
              keysIn={`[data-stage-id="${STAGE_ID}"]`}
            />
          </IsolatedThemeStage>
        </ExampleData>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line p-6" style={{ height }}>
          <Loading label="Opening the live app">
            <Column gap="md">
              <Skeleton width="30%" />
              <Skeleton width="60%" />
              <Skeleton width="45%" />
            </Column>
          </Loading>
        </div>
      )}
      <Cluster justify="between" align="center" gap="sm" wrap>
        <Text variant="soft"><Text variant="strong">{chapter.appName}</Text> · {chapter.origin}</Text>
        <Button asChild variant="outline" size="sm">
          <a {...link(themeViewOf(chosen.theme), undefined, { id: chosen.theme, device, place: chosen.place })}>
            Open {chapter.label}
            <Icon name="moveRight" className="rtl:rotate-180" />
          </a>
        </Button>
      </Cluster>
    </Column>
  )
}

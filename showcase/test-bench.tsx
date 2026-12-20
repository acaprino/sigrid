// Isolated component & system bench for Playwright E2E tests (behavior, interaction, resizing, adaptivity, sound, color, themes, shell).
// URL params: `?part=button&scheme=light|dark&dir=ltr|rtl&theme=base|<preset>&motion=off|quiet|calm|premium&width=<px>&fullscreen=1&sound=on&soundPack=precision`
// Exposes `window.__sigridBench` so browser specs can resize containers, toggle scheme/dir/motion/theme/sound,
// and inspect interaction bridge events live without reloading or losing state/focus.
import './showcase.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import {
  BASE_THEME,
  DEFAULT_MOTION_SETTINGS,
  DEFAULT_SOUND_VOLUME,
  InteractionSound,
  MotionProvider,
  WritingDirectionProvider,
  applyMotionSettings,
  applyTheme,
  applyThemePreset,
  isInteractionSoundPackId,
  isThemePresetId,
  useInteractionEvents,
  type InteractionSoundPackId,
  type ThemePresetId,
  type ThemeScheme,
} from '../src/index'
import { CommandsProvider } from '../src/assemblies'
import { BENCH_PARTS, isBenchPartId, type BenchPartId } from './bench/registry'

export type BenchDir = 'ltr' | 'rtl'
export type BenchMotion = 'off' | 'quiet' | 'calm' | 'premium'
export type BenchTheme = 'base' | ThemePresetId

export type BenchSoundConfig = {
  enabled: boolean
  pack: InteractionSoundPackId
  volume: number
  respectReducedMotion: boolean
}

export type RecordedInteractionEvent = {
  kind: string
  tone?: string | undefined
  cue?: string | undefined
  source?: string | undefined
  label?: string | undefined
}

export type BenchController = {
  setStageWidth: (px: number | null) => void
  setScheme: (scheme: ThemeScheme) => void
  setDir: (dir: BenchDir) => void
  setMotion: (motion: BenchMotion) => void
  setTheme: (theme: BenchTheme) => void
  setSound: (patch: Partial<BenchSoundConfig>) => void
  getEvents: () => RecordedInteractionEvent[]
  clearEvents: () => void
}

declare global {
  interface Window {
    __sigridBench?: BenchController
  }
}

const lazyCache = new Map<BenchPartId, React.LazyExoticComponent<React.ComponentType>>()

function getLazyPart(part: BenchPartId) {
  let cached = lazyCache.get(part)
  if (!cached) {
    cached = React.lazy(BENCH_PARTS[part])
    lazyCache.set(part, cached)
  }
  return cached
}

function readInitialConfig() {
  const params = new URLSearchParams(location.search)
  const rawPart = params.get('part')
  const part: BenchPartId | null = isBenchPartId(rawPart) ? rawPart : null
  const scheme: ThemeScheme = params.get('scheme') === 'dark' ? 'dark' : 'light'
  const dir: BenchDir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'
  const rawMotion = params.get('motion')
  const motion: BenchMotion = rawMotion === 'quiet' || rawMotion === 'calm' || rawMotion === 'premium' ? rawMotion : 'off'
  const rawTheme = params.get('theme')
  const theme: BenchTheme = rawTheme && isThemePresetId(rawTheme) ? rawTheme : 'base'
  const rawWidth = params.get('width')
  const parsedWidth = rawWidth ? Number(rawWidth) : NaN
  const stageWidth = Number.isFinite(parsedWidth) && parsedWidth > 0 ? Math.round(parsedWidth) : null
  const fullscreen = params.get('fullscreen') === '1'
  const soundEnabled = params.get('sound') === 'on'
  const rawPack = params.get('soundPack')
  const soundPack: InteractionSoundPackId = rawPack && isInteractionSoundPackId(rawPack) ? rawPack : 'precision'
  return { part, scheme, dir, motion, theme, stageWidth, fullscreen, soundEnabled, soundPack }
}

function BridgeRecorder({ eventsRef }: { eventsRef: React.RefObject<RecordedInteractionEvent[]> }) {
  useInteractionEvents((event) => {
    eventsRef.current.push({
      kind: event.kind,
      tone: event.tone,
      cue: event.cue,
      source: event.source,
      label: event.label,
    })
  })
  return null
}

function BenchRoot() {
  const initial = React.useMemo(readInitialConfig, [])
  const [scheme, setScheme] = React.useState<ThemeScheme>(initial.scheme)
  const [dir, setDir] = React.useState<BenchDir>(initial.dir)
  const [motion, setMotion] = React.useState<BenchMotion>(initial.motion)
  const [theme, setTheme] = React.useState<BenchTheme>(initial.theme)
  const [stageWidth, setStageWidth] = React.useState<number | null>(initial.stageWidth)
  const [sound, setSoundState] = React.useState<BenchSoundConfig>({
    enabled: initial.soundEnabled,
    pack: initial.soundPack,
    volume: DEFAULT_SOUND_VOLUME,
    respectReducedMotion: true,
  })
  const eventsRef = React.useRef<RecordedInteractionEvent[]>([])

  const setSound = React.useCallback((patch: Partial<BenchSoundConfig>) => {
    setSoundState((prev) => ({ ...prev, ...patch }))
  }, [])

  React.useLayoutEffect(() => {
    const root = document.documentElement
    root.dir = dir
    if (theme === 'base') {
      applyThemePreset(root, null)
      applyTheme(root, { theme: BASE_THEME, scheme })
    } else {
      applyThemePreset(root, theme, { scheme })
    }
  }, [theme, scheme, dir])

  React.useLayoutEffect(() => {
    if (motion === 'off') {
      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' })
    } else {
      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: motion })
    }
  }, [motion])

  React.useLayoutEffect(() => {
    const root = document.documentElement
    if (stageWidth !== null) {
      root.style.setProperty('--bench-stage-w', `${stageWidth}px`)
    } else {
      root.style.removeProperty('--bench-stage-w')
    }
  }, [stageWidth])

  React.useEffect(() => {
    window.__sigridBench = {
      setStageWidth,
      setScheme,
      setDir,
      setMotion,
      setTheme,
      setSound,
      getEvents: () => [...eventsRef.current],
      clearEvents: () => {
        eventsRef.current = []
      },
    }
    return () => {
      delete window.__sigridBench
    }
  }, [setSound])

  if (!initial.part) {
    return (
      <main data-bench-missing="" className="min-h-dvh bg-paper p-4 text-ink">
        <p>Unknown component bench part.</p>
      </main>
    )
  }

  const Part = getLazyPart(initial.part)

  return (
    <WritingDirectionProvider dir={dir}>
      <MotionProvider animated={motion !== 'off'}>
        <CommandsProvider palette={false}>
          <InteractionSound
            enabled={sound.enabled}
            pack={sound.pack}
            volume={sound.volume}
            respectReducedMotion={sound.respectReducedMotion}
          />
          <BridgeRecorder eventsRef={eventsRef} />
          {initial.fullscreen ? (
            <div
              data-bench-stage=""
              data-bench-part={initial.part}
              data-sized={stageWidth !== null ? '' : undefined}
              className="mx-auto h-dvh min-h-0 min-w-0 bg-paper text-ink"
            >
              <React.Suspense fallback={<div data-bench-loading="" />}>
                <div data-bench-ready={initial.part} className="h-full min-h-0">
                  <Part />
                </div>
              </React.Suspense>
            </div>
          ) : (
            <div className="min-h-dvh bg-paper text-ink">
              <main
                data-bench-stage=""
                data-bench-part={initial.part}
                data-sized={stageWidth !== null ? '' : undefined}
                className="mx-auto min-h-dvh min-w-0 p-4"
              >
                <React.Suspense fallback={<div data-bench-loading="" />}>
                  <div data-bench-ready={initial.part}>
                    <Part />
                  </div>
                </React.Suspense>
              </main>
            </div>
          )}
        </CommandsProvider>
      </MotionProvider>
    </WritingDirectionProvider>
  )
}

createRoot(document.getElementById('root')!).render(<BenchRoot />)

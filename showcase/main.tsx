// Entry point for the Sigrid showcase: mounts WordsProvider, MotionProvider, CommandsProvider, and ShowcaseShell
// with an HMR-safe React root so Vite hot updates never recreate the root container.
import './showcase.css'
import * as React from 'react'
import { createRoot, type Root as ReactRoot } from 'react-dom/client'
import {
  DEFAULT_MOTION_FEEL,
  DEFAULT_MOTION_SETTINGS,
  LOCALE_BY_LANGUAGE,
  MotionProvider,
  WORDS_BY_LANGUAGE,
  WordsProvider,
  type MotionEase,
  type MotionSettings,
  type SigridLanguage,
} from '../src/index'
import { CommandsProvider, applyKeptScheme } from '../src/assemblies'
import { INITIAL_LOOK, SCHEME_STORAGE_KEY, paletteById } from './look-state'
import { ShowcaseShell } from './shell'

function App({ language, onLanguage }: { language: SigridLanguage; onLanguage: (language: SigridLanguage) => void }) {
  const [animated, setAnimated] = React.useState(INITIAL_LOOK.animated)
  const [ease, setEase] = React.useState<MotionEase>(DEFAULT_MOTION_FEEL.ease)
  const [pace, setPace] = React.useState(DEFAULT_MOTION_FEEL.pace)
  const [motionSettings, setMotionSettings] = React.useState<MotionSettings>(DEFAULT_MOTION_SETTINGS)
  return (
    <MotionProvider animated={animated} ease={ease} pace={pace} settings={motionSettings}>
      <CommandsProvider>
        <ShowcaseShell
          animated={animated}
          onAnimated={setAnimated}
          ease={ease}
          onEase={setEase}
          pace={pace}
          onPace={setPace}
          motionSettings={motionSettings}
          onMotionSettings={setMotionSettings}
          language={language}
          onLanguage={onLanguage}
        />
      </CommandsProvider>
    </MotionProvider>
  )
}

function Root() {
  const [language, setLanguage] = React.useState<SigridLanguage>(INITIAL_LOOK.language)
  React.useLayoutEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return (
    <WordsProvider words={WORDS_BY_LANGUAGE[language]} locale={LOCALE_BY_LANGUAGE[language]}>
      <App language={language} onLanguage={setLanguage} />
    </WordsProvider>
  )
}

// The person's light, dark or system choice on the root before the first paint (the shell keeps it from here on).
if (INITIAL_LOOK.scheme === null) applyKeptScheme({ storageKey: SCHEME_STORAGE_KEY, theme: paletteById(INITIAL_LOOK.palette) })

const ROOT_KEY = '__sigridShowcaseRoot'
const container = document.getElementById('root')!
const host = container as HTMLElement & { [ROOT_KEY]?: ReactRoot }
const root = host[ROOT_KEY] ?? (host[ROOT_KEY] = createRoot(container))

root.render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)

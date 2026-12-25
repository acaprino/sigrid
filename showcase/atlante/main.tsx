// Full-window entry point for the same example mounted in the theme comparison stages.
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { applyThemePreset, IconProvider, MotionProvider, type ThemeScheme } from '../../src/index'
import { REMIX_ICONS } from '../../src/icons-remix'
import { MeridianDemo, MERIDIAN_PLACES } from '../meridian-demo'
import { TitleLevel } from '../title-level'
import '../full-window.css'

const placeOf = () => MERIDIAN_PLACES.find(p => '#' + p.id === window.location.hash)?.id ?? 'map'
function Atlante() {
  const [place, setPlace] = React.useState(placeOf)
  const [scheme, setScheme] = React.useState<ThemeScheme>('light')
  React.useLayoutEffect(() => applyThemePreset(document.documentElement, 'meridian', { scheme }), [scheme])
  React.useEffect(() => {
    const follow = () => setPlace(placeOf())
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  return (
    <MotionProvider animated={new URLSearchParams(location.search).get('animated') !== '0'}>
      <IconProvider pack={REMIX_ICONS}>
        <TitleLevel.Provider value={1}>
          <MeridianDemo scheme={scheme} onToggleScheme={() => setScheme(scheme === 'light' ? 'dark' : 'light')}
            place={place} onPlaceChange={p => { window.location.hash = p }} themePreset="meridian" standalone />
        </TitleLevel.Provider>
      </IconProvider>
    </MotionProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Atlante />)

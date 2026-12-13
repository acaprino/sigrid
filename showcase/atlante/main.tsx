// Full-window entry point for the same example mounted in the theme comparison stages.
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { applyThemePreset, IconProvider, type ThemeScheme } from '../../src/index'
import { LUCIDE_ICONS } from '../../src/icons-lucide'
import { MeridianDemo, MERIDIAN_PLACES } from '../meridian-demo'
import '../run.css'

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
    <IconProvider pack={LUCIDE_ICONS}>
      <MeridianDemo scheme={scheme} onToggleScheme={() => setScheme(scheme === 'light' ? 'dark' : 'light')}
        place={place} onPlaceChange={p => { window.location.hash = p }} themePreset="meridian" standalone />
    </IconProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Atlante />)

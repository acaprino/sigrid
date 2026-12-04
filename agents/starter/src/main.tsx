import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyDensity, applyFont, applyHeadingFont } from '@acaprino/sigrid'
import { applyKeptMotion, applyKeptScheme } from '@acaprino/sigrid/assemblies'
import { App } from './App'
import { DENSITY, FONT, HEADING, LOOK, MOTION } from './look'
import './app.css'

// The look of the app (src/look.ts), put on the root before the first paint: its colours in the scheme the person
// kept (the system's, light or dark, until they choose one from the palette), its measures, its type, and how it moves.
const root = document.documentElement
applyKeptScheme(LOOK)
applyDensity(root, DENSITY)
applyFont(root, FONT)
applyHeadingFont(root, HEADING?.font ?? null, HEADING?.weight)
applyKeptMotion(MOTION)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

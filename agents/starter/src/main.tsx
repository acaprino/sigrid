import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyKeptActionDisplay, applyKeptMotion, applyKeptScheme } from '@acaprino/sigrid/assemblies'
import { App } from './App'
import { ACTION_DISPLAY, LOOK, MOTION } from './look'
import './app.css'

// The complete theme of the app (src/look.ts), put on the root before the first paint: colours, corners, surfaces,
// density, typography, motion and action display in the preferences the person kept.
applyKeptScheme(LOOK)
applyKeptMotion(MOTION)
applyKeptActionDisplay(ACTION_DISPLAY)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

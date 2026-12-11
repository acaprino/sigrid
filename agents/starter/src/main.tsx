import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyKeptMotion, applyKeptScheme } from '@acaprino/sigrid/assemblies'
import { App } from './App'
import { LOOK, MOTION } from './look'
import './app.css'

// The complete theme of the app (src/look.ts), put on the root before the first paint: colours, corners, surfaces,
// density, typography and motion in the scheme the person kept (the system's until they choose one from the palette).
applyKeptScheme(LOOK)
applyKeptMotion(MOTION)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

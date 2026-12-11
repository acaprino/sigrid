// Standalone entry for the settings example.
import './showcase.css'
import { createRoot } from 'react-dom/client'
import { applyKeptMotion } from '@acaprino/sigrid/assemblies'
import { App, KEPT } from './written/settings'

applyKeptMotion(KEPT)
createRoot(document.getElementById('root')!).render(<App />)

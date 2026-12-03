// Standalone entry for the settings example.
import './showcase.css'
import { createRoot } from 'react-dom/client'
import { applyKeptMotion } from '@acaprino/sigrid/assemblies'
import { App, KEPT } from './written/settings'
import { useLocalSoundSamples } from './local-sound-samples'

function Settings() {
  return <App samples={useLocalSoundSamples()} />
}

applyKeptMotion(KEPT)
createRoot(document.getElementById('root')!).render(<Settings />)

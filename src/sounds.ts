// Lazy loader for Sigrid's recorded per-ambient and starter sound sets (`@acaprino/sigrid/sounds`).
// Loads only the requested ambient chunk on demand so apps pay zero bytes for sound sets they do not use.
import { useEffect, useState } from 'react'
import type { AmbientId } from './ambients'
import type { InteractionSoundSamples } from './internal/interaction-sound'

const ambientCache = new Map<AmbientId, Promise<InteractionSoundSamples>>()
let starterCache: Promise<InteractionSoundSamples> | undefined

/** Dynamically loads the seven recorded WAV cues for a given Sigrid ambient. */
export function loadAmbientSoundSamples(ambient: AmbientId): Promise<InteractionSoundSamples> {
  let pending = ambientCache.get(ambient)
  if (!pending) {
    pending = (async () => {
      switch (ambient) {
        case 'neotokyo': return (await import('./sounds-neotokyo')).NEOTOKYO_SOUNDS
        case 'desk': return (await import('./sounds-desk')).DESK_SOUNDS
        case 'corporate': return (await import('./sounds-corporate')).CORPORATE_SOUNDS
        case 'warm': return (await import('./sounds-warm')).WARM_SOUNDS
        case 'focus': return (await import('./sounds-focus')).FOCUS_SOUNDS
        case 'editorial': return (await import('./sounds-editorial')).EDITORIAL_SOUNDS
        case 'kinetic': return (await import('./sounds-kinetic')).KINETIC_SOUNDS
      }
    })()
    ambientCache.set(ambient, pending)
  }
  return pending
}

/** Dynamically loads the seven recorded starter WAV cues. */
export function loadStarterSoundSamples(): Promise<InteractionSoundSamples> {
  starterCache ??= import('./sounds-starter').then((mod) => mod.STARTER_SOUNDS)
  return starterCache
}

/** React hook that lazily loads the recorded WAV sample set for an active `AmbientId` (or `undefined` when `null`). */
export function useAmbientSoundSamples(ambient: AmbientId | null): InteractionSoundSamples | undefined {
  const [loaded, setLoaded] = useState<{ ambient: AmbientId; samples: InteractionSoundSamples } | null>(null)
  useEffect(() => {
    if (!ambient) return
    let active = true
    void loadAmbientSoundSamples(ambient).then((samples) => {
      if (active) setLoaded({ ambient, samples })
    })
    return () => { active = false }
  }, [ambient])
  return ambient && loaded?.ambient === ambient ? loaded.samples : undefined
}

// Lazy loader for Sigrid's recorded per-ambient and starter sound sets (`@acaprino/sigrid/sounds`).
// Loads only the requested ambient chunk on demand so apps pay zero bytes for sound sets they do not use.
import { useEffect, useState } from 'react'
import type { AmbientId } from './ambients'
import type { InteractionSoundSamples } from './internal/interaction-sound'

const ambientCache = new Map<AmbientId, Promise<InteractionSoundSamples>>()
let starterCache: Promise<InteractionSoundSamples> | undefined

/** Dynamically loads the seven recorded WAV cues for a given Sigrid ambient. */
export function loadAmbientSoundSamples(ambient: AmbientId): Promise<InteractionSoundSamples> {
  const existing = ambientCache.get(ambient)
  if (existing) return existing
  let loader: () => Promise<InteractionSoundSamples>
  switch (ambient) {
    case 'neotokyo': loader = async () => (await import('./sounds-neotokyo')).NEOTOKYO_SOUNDS; break
    case 'desk': loader = async () => (await import('./sounds-desk')).DESK_SOUNDS; break
    case 'corporate': loader = async () => (await import('./sounds-corporate')).CORPORATE_SOUNDS; break
    case 'warm': loader = async () => (await import('./sounds-warm')).WARM_SOUNDS; break
    case 'focus': loader = async () => (await import('./sounds-focus')).FOCUS_SOUNDS; break
    case 'editorial': loader = async () => (await import('./sounds-editorial')).EDITORIAL_SOUNDS; break
    case 'kinetic': loader = async () => (await import('./sounds-kinetic')).KINETIC_SOUNDS; break
    default: return Promise.reject(new Error(`Unknown Sigrid ambient: ${String(ambient)}`))
  }
  const pending = loader().catch((error) => {
    ambientCache.delete(ambient)
    throw error
  })
  ambientCache.set(ambient, pending)
  return pending
}

/** Dynamically loads the seven recorded starter WAV cues. */
export function loadStarterSoundSamples(): Promise<InteractionSoundSamples> {
  if (!starterCache) {
    starterCache = import('./sounds-starter')
      .then((mod) => mod.STARTER_SOUNDS)
      .catch((error) => {
        starterCache = undefined
        throw error
      })
  }
  return starterCache
}

/** React hook that lazily loads the recorded WAV sample set for an active `AmbientId` (or `undefined` when `null`). */
export function useAmbientSoundSamples(ambient: AmbientId | null): InteractionSoundSamples | undefined {
  const [loaded, setLoaded] = useState<{ ambient: AmbientId; samples: InteractionSoundSamples } | null>(null)
  useEffect(() => {
    if (!ambient) return
    let active = true
    void loadAmbientSoundSamples(ambient)
      .then((samples) => {
        if (active) setLoaded({ ambient, samples })
      })
      .catch(() => {})
    return () => { active = false }
  }, [ambient])
  return ambient && loaded?.ambient === ambient ? loaded.samples : undefined
}

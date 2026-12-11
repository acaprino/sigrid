// Lazy loader for Sigrid's recorded per-pack and starter sound sets (`@acaprino/sigrid/sounds`).
// Loads only the requested sound pack chunk on demand so apps pay zero bytes for sound sets they do not use.
import { useEffect, useState } from 'react'
import { warnDevOnce } from './internal/dev-warn'
import type { InteractionSoundPackId } from './internal/interaction-sound-bank'
import type { InteractionSoundSamples } from './internal/interaction-sound'

const packCache = new Map<InteractionSoundPackId, Promise<InteractionSoundSamples>>()
let starterCache: Promise<InteractionSoundSamples> | undefined

/** Dynamically loads the seven recorded WAV cues for a given Sigrid sound pack. */
export function loadSoundPackSamples(pack: InteractionSoundPackId): Promise<InteractionSoundSamples> {
  const existing = packCache.get(pack)
  if (existing) return existing
  let loader: () => Promise<InteractionSoundSamples>
  switch (pack) {
    case 'neotokyo': loader = async () => (await import('./sounds-neotokyo')).NEOTOKYO_SOUNDS; break
    case 'desk': loader = async () => (await import('./sounds-desk')).DESK_SOUNDS; break
    case 'corporate': loader = async () => (await import('./sounds-corporate')).CORPORATE_SOUNDS; break
    case 'warm': loader = async () => (await import('./sounds-warm')).WARM_SOUNDS; break
    case 'focus': loader = async () => (await import('./sounds-focus')).FOCUS_SOUNDS; break
    case 'editorial': loader = async () => (await import('./sounds-editorial')).EDITORIAL_SOUNDS; break
    case 'kinetic': loader = async () => (await import('./sounds-kinetic')).KINETIC_SOUNDS; break
    default: return Promise.reject(new Error(`Unknown Sigrid sound pack: ${String(pack)}`))
  }
  const pending = loader().catch((error) => {
    packCache.delete(pack)
    throw error
  })
  packCache.set(pack, pending)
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

/** React hook that lazily loads the recorded WAV sample set for an active `InteractionSoundPackId` (or `undefined` when `null`). */
export function useSoundPackSamples(pack: InteractionSoundPackId | null): InteractionSoundSamples | undefined {
  const [loaded, setLoaded] = useState<{ pack: InteractionSoundPackId; samples: InteractionSoundSamples } | null>(null)
  useEffect(() => {
    if (!pack) return
    let active = true
    void loadSoundPackSamples(pack)
      .then((samples) => {
        if (active) setLoaded({ pack, samples })
      })
      .catch((error: unknown) => {
        if (active) {
          warnDevOnce(`sound-pack:${pack}`, `[sigrid] Failed to load sound pack "${pack}"; falling back to synthesized cues.`, error)
        }
      })
    return () => { active = false }
  }, [pack])
  return pack && loaded?.pack === pack ? loaded.samples : undefined
}

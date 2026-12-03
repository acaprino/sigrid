// The sound preferences shared by the root listener and sound settings, kept under one storage key per app.
import { useCallback, useSyncExternalStore } from 'react'
import { clampSoundVolume, DEFAULT_SOUND_VOLUME, INTERACTION_SOUND_CUES, type InteractionSoundCue, type InteractionSoundMap } from '../internal/interaction-sound'
import { isInteractionSoundName, type InteractionSoundName } from '../internal/interaction-sound-bank'

/** Automatic playback, output volume (0 to 1), and per-event sound overrides. */
export type KeptSound = {
  enabled: boolean
  volume: number
  sounds: InteractionSoundMap
}

const DEFAULT: KeptSound = { enabled: false, volume: DEFAULT_SOUND_VOLUME, sounds: {} }
const cache = new Map<string, { text: string; value: KeptSound }>()
const temporary = new Map<string, KeptSound>()
const readers = new Map<string, Set<() => void>>()

function parse(text: string): KeptSound {
  try {
    const saved: unknown = JSON.parse(text)
    if (typeof saved !== 'object' || saved === null) return DEFAULT
    const { enabled, volume, sounds } = saved as Partial<KeptSound>
    const overrides: Partial<Record<InteractionSoundCue, InteractionSoundName | null>> = {}
    if (typeof sounds === 'object' && sounds !== null) {
      for (const cue of INTERACTION_SOUND_CUES) {
        const sound = sounds[cue]
        if (sound === null || isInteractionSoundName(sound)) overrides[cue] = sound
      }
    }
    return { enabled: enabled === true, volume: clampSoundVolume(volume), sounds: overrides }
  } catch {
    return DEFAULT
  }
}

function read(key: string): KeptSound {
  const unsaved = temporary.get(key)
  if (unsaved) return unsaved
  try {
    const text = window.localStorage.getItem(key)
    if (text === null) return DEFAULT
    const previous = cache.get(key)
    if (previous?.text === text) return previous.value
    const value = parse(text)
    cache.set(key, { text, value })
    return value
  } catch {
    return DEFAULT
  }
}

function subscribe(key: string, notify: () => void): () => void {
  const listeners = readers.get(key) ?? new Set()
  listeners.add(notify)
  readers.set(key, listeners)
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      temporary.delete(key)
      notify()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener('storage', onStorage)
    listeners.delete(notify)
    if (listeners.size === 0) readers.delete(key)
  }
}

/** Keeps the sound choice in local storage and synchronizes readers using the same key. Sound starts disabled. */
export function useKeptSound(storageKey: string): [KeptSound, (next: Partial<KeptSound>) => void] {
  const listen = useCallback((notify: () => void) => subscribe(storageKey, notify), [storageKey])
  const snapshot = useCallback(() => read(storageKey), [storageKey])
  const value = useSyncExternalStore(listen, snapshot, () => DEFAULT)
  const change = useCallback((next: Partial<KeptSound>) => {
    const updated = { ...read(storageKey), ...next }
    const text = JSON.stringify(updated)
    const value = parse(text)
    try {
      window.localStorage.setItem(storageKey, text)
      cache.set(storageKey, { text, value })
      temporary.delete(storageKey)
    } catch {
      temporary.set(storageKey, value)
    }
    for (const notify of readers.get(storageKey) ?? []) notify()
  }, [storageKey])
  return [value, change]
}

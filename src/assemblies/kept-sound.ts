// The sound preferences shared by the root listener and sound settings, kept under one storage key per app. Until the
// person has chosen, sound is what the app starts with: off, unless the app passes `defaultEnabled`.
import { useCallback, useSyncExternalStore } from 'react'
import { clampSoundVolume, DEFAULT_SOUND_VOLUME, INTERACTION_SOUND_CUES, type InteractionSoundCue, type InteractionSoundMap } from '../internal/interaction-sound'
import { isInteractionSoundName, type InteractionSoundName } from '../internal/interaction-sound-bank'

/** Automatic playback, output volume (0 to 1), and per-event sound overrides. */
export type KeptSound = {
  enabled: boolean
  volume: number
  sounds: InteractionSoundMap
}

/** What the sound is until the person has chosen. */
export type KeptSoundOptions = {
  /** Whether sound plays before the person has chosen. Default `false`: sound is off until it is turned on. */
  defaultEnabled?: boolean | undefined
}

const DEFAULT: KeptSound = { enabled: false, volume: DEFAULT_SOUND_VOLUME, sounds: {} }
const DEFAULT_ON: KeptSound = { ...DEFAULT, enabled: true }
const first = (defaultEnabled: boolean | undefined): KeptSound => (defaultEnabled === true ? DEFAULT_ON : DEFAULT)
// The last value read for a key and what the app starts with, and the text it came from, so the same text is the same
// object (`useSyncExternalStore`).
const cache = new Map<string, { text: string; value: KeptSound }>()
const temporary = new Map<string, KeptSound>()
const readers = new Map<string, Set<() => void>>()

function parse(text: string, fallback: KeptSound): KeptSound {
  try {
    const saved: unknown = JSON.parse(text)
    if (typeof saved !== 'object' || saved === null) return fallback
    const { enabled, volume, sounds } = saved as Partial<KeptSound>
    const overrides: Partial<Record<InteractionSoundCue, InteractionSoundName | null>> = {}
    if (typeof sounds === 'object' && sounds !== null) {
      for (const cue of INTERACTION_SOUND_CUES) {
        const sound = sounds[cue]
        if (sound === null || isInteractionSoundName(sound)) overrides[cue] = sound
      }
    }
    return { enabled: typeof enabled === 'boolean' ? enabled : fallback.enabled, volume: clampSoundVolume(volume), sounds: overrides }
  } catch {
    return fallback
  }
}

// What the app starts with is part of what a text means (a text without `enabled` takes it), so it is part of the
// cache's key: two hooks with different starts on one key never share a value.
const cached = (key: string, fallback: KeptSound) => `${key}|${fallback.enabled}`

function read(key: string, defaultEnabled: boolean | undefined): KeptSound {
  const unsaved = temporary.get(key)
  if (unsaved) return unsaved
  const fallback = first(defaultEnabled)
  try {
    const text = window.localStorage.getItem(key)
    if (text === null) return fallback
    const id = cached(key, fallback)
    const previous = cache.get(id)
    if (previous?.text === text) return previous.value
    const value = parse(text, fallback)
    cache.set(id, { text, value })
    return value
  } catch {
    return fallback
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

/**
 * Keeps the sound choice in local storage and synchronizes readers using the same key. Until the person has chosen
 * (nothing kept, a value that cannot be read, or one without `enabled`), sound is off, or on when the app passes
 * `defaultEnabled: true`; a choice the person made is kept either way. Pass the same option wherever the key is read
 * (the root's `InteractionSound`, the settings' `SoundSettings`): before a choice each reader shows its own start.
 */
export function useKeptSound(storageKey: string, options?: KeptSoundOptions): [KeptSound, (next: Partial<KeptSound>) => void] {
  const defaultEnabled = options?.defaultEnabled
  const listen = useCallback((notify: () => void) => subscribe(storageKey, notify), [storageKey])
  const snapshot = useCallback(() => read(storageKey, defaultEnabled), [storageKey, defaultEnabled])
  const server = useCallback(() => first(defaultEnabled), [defaultEnabled])
  const value = useSyncExternalStore(listen, snapshot, server)
  const change = useCallback((next: Partial<KeptSound>) => {
    const fallback = first(defaultEnabled)
    const updated = { ...read(storageKey, defaultEnabled), ...next }
    const text = JSON.stringify(updated)
    const value = parse(text, fallback)
    try {
      window.localStorage.setItem(storageKey, text)
      cache.set(cached(storageKey, fallback), { text, value })
      temporary.delete(storageKey)
    } catch {
      temporary.set(storageKey, value)
    }
    for (const notify of readers.get(storageKey) ?? []) notify()
  }, [storageKey, defaultEnabled])
  return [value, change]
}

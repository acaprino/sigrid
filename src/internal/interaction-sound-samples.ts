// Loads interaction samples once per URL, decodes them once per Web Audio context, and starts playback only on a
// running context.
type Sample = {
  buffer?: AudioBuffer
  whenReady?: (buffer: AudioBuffer) => void
  onFailure?: (() => void) | undefined
}

/** A sound that could not start within this delay is dropped: it would no longer read as feedback for its action. */
export const SOUND_LATE_MS = 300

/** A sample that failed to load or decode is not requested again within this delay. */
export const SAMPLE_RETRY_MS = 30_000

const bytesByUrl = new Map<string, Promise<ArrayBuffer>>()
const failedAt = new Map<string, number>()
const samplesByContext = new WeakMap<AudioContext, Map<string, Sample>>()

function failedRecently(url: string): boolean {
  const at = failedAt.get(url)
  if (at === undefined) return false
  const elapsed = Date.now() - at
  if (elapsed >= 0 && elapsed < SAMPLE_RETRY_MS) return true
  failedAt.delete(url)
  return false
}

function decodeDataUrl(url: string): ArrayBuffer | null {
  if (!url.startsWith('data:')) return null
  const match = /^data:[^;,]+(?:;[^;,]*)*;base64,([A-Za-z0-9+/=\s]+)$/i.exec(url)
  if (!match || typeof atob !== 'function') return null
  try {
    const binary = atob(match[1]!.replace(/\s+/g, ''))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return bytes.buffer
  } catch {
    return null
  }
}

function loadBytes(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    const decoded = decodeDataUrl(url)
    if (!decoded) {
      failedAt.set(url, Date.now())
      return Promise.reject(new Error('Interaction sample unavailable'))
    }
    return Promise.resolve(decoded)
  }
  let bytes = bytesByUrl.get(url)
  if (!bytes) {
    bytes = fetch(url).then((response) => {
      if (!response.ok) throw new Error('Interaction sample unavailable')
      return response.arrayBuffer()
    })
    bytesByUrl.set(url, bytes)
    bytes.catch(() => {
      bytesByUrl.delete(url)
      failedAt.set(url, Date.now())
    })
  }
  return bytes
}

/** Fetches samples ahead of their first playback. Needs no audio context, so it is safe before any user gesture. */
export function preloadSoundSamples(urls: readonly string[]): void {
  if (typeof fetch !== 'function') return
  for (const url of urls) {
    if (!url || url.startsWith('data:') || failedRecently(url)) continue
    try {
      void loadBytes(url).catch(() => {})
    } catch {
      // A fetch that throws synchronously is reported when playback is requested.
    }
  }
}

/**
 * Runs `play` now on a running context. Otherwise asks the context to resume and runs `play` once it does, unless
 * that takes longer than `SOUND_LATE_MS`: sounds requested on a blocked context never pile up to start together.
 * Returns `false` when the context is closed.
 */
export function whenContextRuns(context: AudioContext, play: () => boolean | void, onBlocked?: () => void): boolean {
  if (context.state === 'closed') return false
  if (context.state === 'running' || typeof context.resume !== 'function') {
    return play() !== false
  }
  const asked = Date.now()
  try {
    void Promise.resolve(context.resume()).then(() => {
      const waited = Date.now() - asked
      if (context.state === 'running' && waited >= 0 && waited < SOUND_LATE_MS) play()
    }, () => onBlocked?.())
    return true
  } catch {
    return false
  }
}

export function playSoundSample(
  context: AudioContext,
  url: string,
  volume: number,
  canPlay: () => boolean,
  onError: (() => void) | undefined,
): boolean {
  function start(buffer: AudioBuffer) {
    whenContextRuns(context, () => {
      if (!canPlay()) return
      try {
        const source = context.createBufferSource()
        const gain = context.createGain()
        source.buffer = buffer
        gain.gain.value = volume
        source.connect(gain)
        gain.connect(context.destination)
        source.onended = () => {
          source.disconnect()
          gain.disconnect()
        }
        source.start()
      } catch {
        onError?.()
      }
    }, onError)
  }

  if (!url || context.state === 'closed' || failedRecently(url)) return false
  const isDataUrl = url.startsWith('data:')
  if ((!isDataUrl && typeof fetch !== 'function') || (isDataUrl && typeof atob !== 'function')) return false
  try {
    // Resume synchronously inside the user-gesture stack so Safari/iOS autoplay does not drop the first sample.
    if (context.state === 'suspended' && typeof context.resume === 'function') {
      void Promise.resolve(context.resume()).catch(() => {})
    }
    let samples = samplesByContext.get(context)
    if (!samples) {
      samples = new Map()
      samplesByContext.set(context, samples)
    }
    const cached = samples.get(url)
    if (cached?.buffer) {
      start(cached.buffer)
      return true
    }
    if (cached) {
      cached.whenReady = start
      cached.onFailure = onError
      return true
    }
    const sample: Sample = { whenReady: start, onFailure: onError }
    samples.set(url, sample)
    void loadBytes(url)
      // Decoding detaches its input, and the bytes are shared between contexts.
      .then((bytes) => context.decodeAudioData(bytes.slice(0)))
      .then((buffer) => {
        const { whenReady } = sample
        samples.set(url, { buffer })
        whenReady?.(buffer)
      }, () => {
        samples.delete(url)
        failedAt.set(url, Date.now())
        sample.onFailure?.()
      })
    return true
  } catch {
    return false
  }
}

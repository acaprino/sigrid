// Loads and reuses decoded interaction samples for each Web Audio context.
type Sample = {
  buffer?: AudioBuffer
  whenReady?: (buffer: AudioBuffer) => void
  onFailure?: (() => void) | undefined
}

const samplesByContext = new WeakMap<AudioContext, Map<string, Sample>>()

export function playSoundSample(
  context: AudioContext,
  url: string,
  volume: number,
  canPlay: () => boolean,
  onError: (() => void) | undefined,
): boolean {
  function start(buffer: AudioBuffer) {
    if (context.state === 'closed' || !canPlay()) return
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
  }

  if (!url || typeof fetch !== 'function' || context.state === 'closed') return false
  try {
    if (context.state === 'suspended') void Promise.resolve(context.resume()).catch(() => onError?.())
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
    void fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error('Interaction sample unavailable')
        return response.arrayBuffer()
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .then((buffer) => {
        const { whenReady } = sample
        samples.set(url, { buffer })
        whenReady?.(buffer)
      }, () => {
        samples.delete(url)
        sample.onFailure?.()
      })
    return true
  } catch {
    return false
  }
}

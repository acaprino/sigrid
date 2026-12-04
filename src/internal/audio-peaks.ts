// The peaks of a recording, for the wave of a player: the file is read and decoded once with the Web Audio API and
// each share of it gives its loudest sample, from 0 to 1 against the loudest of the whole. Nothing here draws. A file
// that cannot be read (another origin without CORS, a format the browser does not decode, no Web Audio) gives null:
// the player then shows a resting line and still plays.

/** How many peaks a recording is reduced to: more than the bars of the widest player. */
export const PEAK_COUNT = 512

type AudioContextCtor = new () => AudioContext

/** The loudest sample of each share of a decoded sound, against the loudest of the whole. */
export function peaksOf(channels: readonly Float32Array[], count = PEAK_COUNT): number[] {
  const length = channels[0]?.length ?? 0
  if (length === 0 || count <= 0) return []
  const size = Math.max(1, Math.floor(length / count))
  // At most this many samples are read from each share: enough for a peak, and a long file stays quick.
  const stride = Math.max(1, Math.floor(size / 64))
  const peaks: number[] = []
  let top = 0
  for (let from = 0; from < length && peaks.length < count; from += size) {
    let peak = 0
    for (const channel of channels) {
      for (let i = from; i < from + size && i < length; i += stride) {
        const sample = Math.abs(channel[i]!)
        if (sample > peak) peak = sample
      }
    }
    peaks.push(peak)
    if (peak > top) top = peak
  }
  return top === 0 ? peaks : peaks.map((peak) => peak / top)
}

/** Read and decode the sound at `src`, and give its peaks; null where it cannot be done. */
export async function loadPeaks(src: string, signal: AbortSignal, count = PEAK_COUNT): Promise<number[] | null> {
  const scope = globalThis as typeof globalThis & { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor }
  const Ctor = scope.AudioContext ?? scope.webkitAudioContext
  if (Ctor === undefined || typeof fetch === 'undefined') return null
  let context: AudioContext | undefined
  try {
    const answer = await fetch(src, { signal })
    if (!answer.ok) return null
    const bytes = await answer.arrayBuffer()
    context = new Ctor()
    const sound = await context.decodeAudioData(bytes)
    return peaksOf(Array.from({ length: sound.numberOfChannels }, (_, at) => sound.getChannelData(at)), count)
  } catch {
    return null
  } finally {
    void context?.close().catch(() => {})
  }
}

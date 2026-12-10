// Pure helpers for `AgentTrail`: duration formatting and bounded substep windowing (folding >6 substeps to 5 around
// the active running substep so long traces stay scannable without scrolling a wall of micro-events).

export type TrailStepState = 'done' | 'running' | 'pending' | 'waiting' | 'failed' | 'declined'

export type TrailSubstepState = 'done' | 'running' | 'pending'

export type TrailSubstepBase = {
  readonly id?: string | undefined
  readonly title: string
  readonly state?: TrailSubstepState | undefined
  readonly detail?: string | undefined
}

export const TRAIL_SUBSTEP_FOLD_THRESHOLD = 6
export const TRAIL_SUBSTEP_WINDOW = 5

/** Format a trail step duration from milliseconds (`<1s`, `8s`, `1m 04s`, `1h 02m`, `3d 4h`) or pass through custom text. */
export function formatTrailDuration(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined
  if (typeof value === 'string') return value
  if (!Number.isFinite(value) || value < 0) return undefined
  if (value < 1000) return '<1s'
  const seconds = Math.floor(value / 1000)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60)
    const rest = seconds % 60
    return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`
  }
  const hours = Math.floor(seconds / 3600)
  if (hours < 24) {
    const minutes = Math.floor(seconds / 60) % 60
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
  }
  const days = Math.floor(hours / 24)
  const restHours = hours % 24
  return restHours === 0 ? `${days}d` : `${days}d ${restHours}h`
}

export type SubstepWindow<T extends TrailSubstepBase> = {
  readonly start: number
  readonly end: number
  readonly earlierCount: number
  readonly moreCount: number
  readonly visible: readonly T[]
  readonly foldable: boolean
}

/**
 * Window a substep list to at most `TRAIL_SUBSTEP_WINDOW` rows centered around the active running substep (or the tail
 * when nothing is running) whenever `substeps.length > TRAIL_SUBSTEP_FOLD_THRESHOLD`.
 */
export function windowSubsteps<T extends TrailSubstepBase>(
  substeps: readonly T[],
  showAll: boolean,
): SubstepWindow<T> {
  const total = substeps.length
  const foldable = total > TRAIL_SUBSTEP_FOLD_THRESHOLD
  if (!foldable || showAll) {
    return { start: 0, end: total, earlierCount: 0, moreCount: 0, visible: substeps, foldable }
  }
  const runningIndex = substeps.findIndex((item) => item.state === 'running')
  const anchor = runningIndex >= 0 ? runningIndex : total - 1
  const half = Math.floor(TRAIL_SUBSTEP_WINDOW / 2)
  let start = Math.max(0, anchor - half)
  let end = start + TRAIL_SUBSTEP_WINDOW
  if (end > total) {
    end = total
    start = Math.max(0, end - TRAIL_SUBSTEP_WINDOW)
  }
  return {
    start,
    end,
    earlierCount: start,
    moreCount: total - end,
    visible: substeps.slice(start, end),
    foldable,
  }
}

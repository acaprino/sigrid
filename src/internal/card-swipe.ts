// Gesture thresholds shared by card browsing and swipe decisions.
/** How far, in px, a card is dragged before letting go decides it. */
export const SWIPE_DISTANCE_PX = 96
/**
 * A quicker throw decides from nearer: at least this far, in px, and this fast, in px per millisecond, when the finger
 * left the card no later than `within` milliseconds after its last move (a card held still is not thrown).
 */
export const SWIPE_FLICK = { distance: 24, speed: 0.5, within: 100 } as const

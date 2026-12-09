// Optional recorded interaction sound samples for the Warm ambient (`@acaprino/sigrid/sounds-warm`).
import commit from '../sounds/ambients/warm/commit.wav'
import cue from '../sounds/ambients/warm/cue.wav'
import del from '../sounds/ambients/warm/delete.wav'
import detent from '../sounds/ambients/warm/detent.wav'
import reject from '../sounds/ambients/warm/reject.wav'
import toggle from '../sounds/ambients/warm/toggle.wav'
import undo from '../sounds/ambients/warm/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Warm ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const WARM_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

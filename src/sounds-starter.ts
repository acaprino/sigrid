// Optional recorded starter interaction sound samples (`@acaprino/sigrid/sounds-starter`).
import commit from '../sounds/starter/commit.wav'
import cue from '../sounds/starter/cue.wav'
import del from '../sounds/starter/delete.wav'
import detent from '../sounds/starter/detent.wav'
import reject from '../sounds/starter/reject.wav'
import toggle from '../sounds/starter/toggle.wav'
import undo from '../sounds/starter/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded starter interaction cues (48 kHz mono WAV). Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const STARTER_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

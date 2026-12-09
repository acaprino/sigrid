// Optional recorded interaction sound samples for the Desk ambient (`@acaprino/sigrid/sounds-desk`).
import commit from '../sounds/ambients/desk/commit.wav'
import cue from '../sounds/ambients/desk/cue.wav'
import del from '../sounds/ambients/desk/delete.wav'
import detent from '../sounds/ambients/desk/detent.wav'
import reject from '../sounds/ambients/desk/reject.wav'
import toggle from '../sounds/ambients/desk/toggle.wav'
import undo from '../sounds/ambients/desk/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Desk ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const DESK_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

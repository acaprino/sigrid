// Optional recorded interaction sound samples for the Editorial ambient (`@acaprino/sigrid/sounds-editorial`).
import commit from '../sounds/ambients/editorial/commit.wav'
import cue from '../sounds/ambients/editorial/cue.wav'
import del from '../sounds/ambients/editorial/delete.wav'
import detent from '../sounds/ambients/editorial/detent.wav'
import reject from '../sounds/ambients/editorial/reject.wav'
import toggle from '../sounds/ambients/editorial/toggle.wav'
import undo from '../sounds/ambients/editorial/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Editorial ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const EDITORIAL_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

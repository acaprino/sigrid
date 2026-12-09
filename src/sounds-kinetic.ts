// Optional recorded interaction sound samples for the Kinetic ambient (`@acaprino/sigrid/sounds-kinetic`).
import commit from '../sounds/ambients/kinetic/commit.wav'
import cue from '../sounds/ambients/kinetic/cue.wav'
import del from '../sounds/ambients/kinetic/delete.wav'
import detent from '../sounds/ambients/kinetic/detent.wav'
import reject from '../sounds/ambients/kinetic/reject.wav'
import toggle from '../sounds/ambients/kinetic/toggle.wav'
import undo from '../sounds/ambients/kinetic/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Kinetic ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const KINETIC_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

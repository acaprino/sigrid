// Optional recorded interaction sound samples for the Corporate ambient (`@acaprino/sigrid/sounds-corporate`).
import commit from '../sounds/ambients/corporate/commit.wav'
import cue from '../sounds/ambients/corporate/cue.wav'
import del from '../sounds/ambients/corporate/delete.wav'
import detent from '../sounds/ambients/corporate/detent.wav'
import reject from '../sounds/ambients/corporate/reject.wav'
import toggle from '../sounds/ambients/corporate/toggle.wav'
import undo from '../sounds/ambients/corporate/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Corporate ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const CORPORATE_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

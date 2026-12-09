// Optional recorded interaction sound samples for the Neo-Tokyo ambient (`@acaprino/sigrid/sounds-neotokyo`).
import commit from '../sounds/ambients/neotokyo/commit.wav'
import cue from '../sounds/ambients/neotokyo/cue.wav'
import del from '../sounds/ambients/neotokyo/delete.wav'
import detent from '../sounds/ambients/neotokyo/detent.wav'
import reject from '../sounds/ambients/neotokyo/reject.wav'
import toggle from '../sounds/ambients/neotokyo/toggle.wav'
import undo from '../sounds/ambients/neotokyo/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Neo-Tokyo ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const NEOTOKYO_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

// Optional recorded interaction sound samples for the Focus ambient (`@acaprino/sigrid/sounds-focus`).
import commit from '../sounds/ambients/focus/commit.wav'
import cue from '../sounds/ambients/focus/cue.wav'
import del from '../sounds/ambients/focus/delete.wav'
import detent from '../sounds/ambients/focus/detent.wav'
import reject from '../sounds/ambients/focus/reject.wav'
import toggle from '../sounds/ambients/focus/toggle.wav'
import undo from '../sounds/ambients/focus/undo.wav'
import type { InteractionSoundSamples } from './internal/interaction-sound'

/** Seven recorded interaction cues (48 kHz mono WAV) tailored for the Focus ambient. Pass to `InteractionSound` and `SoundSettings` as `samples`. */
export const FOCUS_SOUNDS: InteractionSoundSamples = { commit, toggle, delete: del, reject, undo, detent, cue }

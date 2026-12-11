// Profiles: named sensory presets for the dials a theme leaves to the app and the person (the tone of the colours,
// how much moves, how loud the sounds are). «Calm» is one of them: a position of those dials, not a separate theme.
// A theme names the profile it starts from; an app or a person may choose another without changing theme.
import { DEFAULT_SOUND_VOLUME } from './internal/interaction-sound'
import { DEFAULT_MOTION_SETTINGS, type MotionPresetName, type MotionSettings } from './internal/motion-registry'
import { presetTone, type ThemeTone, type TonePreset } from './theme-engine'

export const PROFILE_IDS = ['calm', 'balanced', 'vivid'] as const
export type ProfileId = (typeof PROFILE_IDS)[number]

/** One position of the dials: what each is set to. */
export interface ProfileDef {
  readonly id: ProfileId
  readonly label: string
  readonly description: string
  /** How vivid the accents, the marks and the charts are; the hues stay the theme's. */
  readonly tone: TonePreset
  /** The motion preset a person starts from (`MotionChoice` lets them change it). */
  readonly motion: MotionPresetName
  /** The volume the sounds start at, once the person turns them on (0 to 1). */
  readonly soundVolume: number
}

export const PROFILES: readonly ProfileDef[] = [
  { id: 'calm', label: 'Calm', description: 'Soft colours, only the essential movements, quiet sounds: long work and low noise', tone: 'calm', motion: 'quiet', soundVolume: DEFAULT_SOUND_VOLUME / 2 },
  { id: 'balanced', label: 'Balanced', description: 'The theme’s own colours, short flat movements, the default volume', tone: 'balanced', motion: 'calm', soundVolume: DEFAULT_SOUND_VOLUME },
  { id: 'vivid', label: 'Vivid', description: 'Vivid colours, full transitions with a subtle bounce, fuller sounds: short lively sessions', tone: 'vivid', motion: 'premium', soundVolume: Math.min(1, DEFAULT_SOUND_VOLUME * 1.5) },
]

export function isProfileId(value: unknown): value is ProfileId {
  return typeof value === 'string' && (PROFILE_IDS as readonly string[]).includes(value)
}

export function profileById(id: ProfileId): ProfileDef {
  return PROFILES.find((profile) => profile.id === id)!
}

/** The tone of a profile, ready for `applyTheme` and `applyKeptScheme` (`null` for Balanced, the theme's own). */
export function profileTone(id: ProfileId): ThemeTone | null {
  return presetTone(profileById(id).tone)
}

/** The motion settings a person starts from under a profile: give them to `useKeptMotion` as what is kept at first. */
export function profileMotion(id: ProfileId): MotionSettings {
  return { ...DEFAULT_MOTION_SETTINGS, preset: profileById(id).motion }
}

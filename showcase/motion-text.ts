// The words of the showcase's «Motion» choice (`MotionChoice`), in one place: the Look panel and the motion gallery draw
// the same choice with the same words. English placeholders, as every word of the toolkit (`WordsProvider` is for the rest).
import type { MotionChoiceText } from '../src/assemblies'

export const MOTION_TEXT: MotionChoiceText = {
  label: 'Motion',
  hint: 'How the interface moves after a gesture. Nothing moves with the system’s «reduce motion», whatever is chosen here.',
  enabled: { name: 'Animations', note: 'The interface moves after a press or a swipe, never on its own.' },
  presets: {
    premium: { name: 'Premium', note: 'Longer moments, a small bounce, rows one after the other' },
    calm: { name: 'Calm', note: 'Short and flat, nothing over 200 ms' },
    quiet: { name: 'Quiet', note: 'Only what answers a press' },
  },
  ease: {
    label: 'Curve',
    options: { fluent: 'Fluent (one per kind)', ease: 'ease', 'ease-in': 'ease-in', 'ease-out': 'ease-out', 'ease-in-out': 'ease-in-out' },
  },
  pace: { label: 'Pace', value: (pace) => `×${pace} of the toolkit’s times` },
  advanced: {
    label: 'Each movement',
    groups: { press: 'Press and colour', surfaces: 'Menus, windows and drawers', navigation: 'Tabs, pages and sidebars', lists: 'Lists and cards', feedback: 'Feedback', moments: 'Rare moments' },
    keyboard: 'Used from the keyboard many times a day: still until you turn it on.',
    quiet: 'The quiet preset keeps only what answers a press.',
  },
}

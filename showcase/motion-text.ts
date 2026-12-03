// The words of the showcase's «Motion» choice (`MotionChoice`), in one place: the Look panel and the motion gallery draw
// the same choice with the same words. English placeholders, as every word of the toolkit (`WordsProvider` is for the rest).
import type { MotionChoiceText } from '../src/assemblies'

export const MOTION_TEXT: MotionChoiceText = {
  label: 'Motion',
  hint: 'How the interface responds to gestures and visible changes. Your system’s reduced-motion preference takes priority.',
  enabled: { name: 'Animations', note: 'Show transitions when you act or when visible data changes.' },
  presets: {
    premium: { name: 'Premium', note: 'Longer moments, a small bounce, rows one after the other' },
    calm: { name: 'Calm', note: 'Short and flat, nothing over 200 ms' },
    quiet: { name: 'Quiet', note: 'Only what answers a press' },
  },
  effects: {
    label: 'Behaviours',
    items: {
      bounce: { name: 'Bounce', note: 'A thing turned on or finished lands a hair past its place and settles.' },
      stagger: { name: 'One after the other', note: 'Rows and chips added together arrive 40 ms apart.' },
      follow: { name: 'Follow-through', note: 'What is inside a drawer, a page or a fold settles a moment after it.' },
      swing: { name: 'Wide refusal', note: 'A refused action swings 8px instead of 3.' },
    },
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
    duration: (ms) => ms ? `${ms} ms` : 'Still',
    speed: { label: (movement) => `Speed of ${movement}`, options: { '0.5': 'Faster', '1': 'Its own', '1.5': 'Slower', '2': 'Slowest' } },
  },
}

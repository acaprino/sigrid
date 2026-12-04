// The settings every app has: how it sounds and how it moves, the person's choice, kept between visits. Light, dark
// and the system's look are not here: they are three commands of the palette, the same in every app.
import { Column, Icon, Section } from '@acaprino/sigrid/primitives'
import { MotionChoice, SoundSettings, useKeptMotion, useKeptSound, type MotionChoiceText } from '@acaprino/sigrid/assemblies'
import { MOTION, SOUND } from './look'

// The words are the app's: here in English, in the person's language in an app that has one.
const MOTION_TEXT: MotionChoiceText = {
  label: 'How the app moves',
  hint: 'How the interface responds to gestures and visible changes. Your system’s reduced-motion preference takes priority.',
  enabled: { name: 'Animations', note: 'Show transitions when you act or when visible data changes.' },
  presets: {
    premium: { name: 'Premium', note: 'Longer moments, a small bounce, rows one after the other.' },
    calm: { name: 'Calm', note: 'Short and flat, nothing over 200 ms.' },
    quiet: { name: 'Quiet', note: 'Only what answers a press.' },
  },
  effects: {
    label: 'Behaviours',
    items: {
      bounce: { name: 'Bounce', note: 'A thing turned on or finished lands a hair past its place and settles.' },
      stagger: { name: 'One after the other', note: 'Rows and chips added together arrive a moment apart.' },
      follow: { name: 'Follow-through', note: 'What is inside a drawer or a page settles a moment after it.' },
      swing: { name: 'Wide refusal', note: 'A refused action swings wider.' },
    },
  },
  ease: { label: 'Curve', options: { fluent: 'Fluent (one per kind)', 'ease-in-out': 'Ease in and out', ease: 'Ease', 'ease-out': 'Ease out', 'ease-in': 'Ease in' } },
  pace: { label: 'Pace', value: (pace) => `×${pace} of the toolkit's times` },
  advanced: {
    label: 'Each movement',
    groups: { press: 'Press and colour', surfaces: 'Menus, windows and drawers', navigation: 'Tabs, pages and sidebars', lists: 'Lists and rows', feedback: 'Feedback', moments: 'Rare moments' },
    keyboard: 'Used from the keyboard many times a day: still until you turn it on.',
    quiet: 'The quiet preset keeps only what answers a press.',
    duration: (ms) => (ms ? `${ms} ms` : 'Still'),
    speed: { label: (movement) => `Speed of ${movement}`, options: { '0.5': 'Faster', '1': 'Its own', '1.5': 'Slower', '2': 'Slowest' } },
  },
}

export function Settings() {
  // The same keys the root reads: a change here is heard and seen at once.
  const [sound, changeSound] = useKeptSound(SOUND)
  const [motion, changeMotion] = useKeptMotion(MOTION)
  return (
    <Column gap="lg" pad="lg" width="prose">
      <Section title="Sound" icon={<Icon name="notifications" />}>
        <SoundSettings value={sound} onChange={changeSound} />
      </Section>
      <Section title="Motion" icon={<Icon name="play" />}>
        <MotionChoice value={motion} onChange={changeMotion} text={MOTION_TEXT} />
      </Section>
    </Column>
  )
}

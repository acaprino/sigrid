// Source-linked UX flow studies for the showcase: 76 reviewed Stringers brand studies, 4 flagship Stringers
// teardown flows (Copilot, StepsApp, PDF Expert, Lovable), 3 guided flows and original product studies.
import { productStudies } from './product-studies'
import { exerciseStudies, type Exercise } from './scenarios/catalog'
import { answer, byChoice, resolvePlates, type Specimen, type SpecimenTemplate } from './flow-responses'
import { specimenStudies } from './flow-specimens-data'
import { studyPhotos, type FlowArchetype, type FlowBenchmark, type FlowLook, type FlowPlatform } from './flow-look'

export { studyPhotos, type FlowArchetype, type FlowBenchmark, type FlowLook, type FlowPlatform }

export type StudyScreen = {
  specimen?: Specimen
  title: string
  layout: 'tasks' | 'capture' | 'episodes' | 'player' | 'plans' | 'reader' | 'note' | 'specimen' | 'scenario'
  detail: string
  items?: string[]
  original?: string
  action?: string
}

export type FlowStudy = {
  origin: 'Sigrid example' | 'Guided study' | 'Stringers teardown' | 'Imported sequence' | 'Product documentation' | 'Sigrid scenario'
  exercise?: Exercise
  templates?: SpecimenTemplate[]
  category?: string
  platform: FlowPlatform
  flowType: FlowArchetype
  look: FlowLook
  benchmark?: FlowBenchmark
  id: string
  title: string
  reference: string
  source: string
  note: string
  screens: StudyScreen[]
}

const designSpecs = 'https://github.com/komako-workshop/stringers/blob/c43a644a4865fd52ee4da3d54de94d18b4e6ad80/design-md'

const rawFlagshipTeardowns: readonly Omit<FlowStudy, 'screens'>[] = [
  {
    origin: 'Stringers teardown',
    id: 'flow-copilot',
    category: 'Money',
    platform: 'mobile',
    flowType: 'Onboarding & permissions',
    title: 'Explore a live budget before signing up',
    reference: 'Copilot',
    source: 'https://stringers.io/flows/copilot/',
    benchmark: { mrr: '$796k/mo', backlashPct: 27.3, verdict: 'Demo-first onboarding · zero paid ads' },
    note: 'Stringers captures Copilot letting people step straight into a realistic demo budget before asking for bank credentials. Choose a monthly target and see “Free to spend” recalculate live.',
    look: { theme: 'kinetic', scheme: 'dark', color: '#4f6ef7', harmony: 'complementary', tone: 'vivid', soundPack: 'chrono', motion: 'premium' },
    templates: [
      { kind: 'cover', title: 'Let’s do money better', subtitle: 'Try with realistic demo data first — zero account required', cta: 'Enter demo mode', rows: [['DEMO BUDGET'], ['Zero-pressure preview', 'No bank login needed']], uxLaw: { law: 'Active User Preview', detail: 'Letting people operate a real sample budget builds trust before asking for sensitive credentials.' } },
      { kind: 'choice', title: 'Monthly spending target', subtitle: 'Adjusts your live “Free to spend” headroom', initial: { picked: 1 }, cta: 'Preview free-to-spend', rows: [['$2,400 / mo', 'Lean baseline'], ['$3,200 / mo', 'Balanced household'], ['$4,500 / mo', 'Flexible travel month']] },
      { kind: 'bars', title: 'Your spending mix', subtitle: answer(2, t => `Target: ${t}`), cta: 'Inspect transactions', rows: [['Dining', '420'], ['Groceries', '580'], ['Transit', '190'], ['Recurring', '810']] },
      { kind: 'pass', title: 'Free to spend', subtitle: 'Demo workspace active · Connect bank anytime', cta: 'Start with this target', rows: [[byChoice(2, '$400 left', '$1,200 left', '$2,500 left'), answer(2)], ['Spent so far', '$2,000 across 4 groups'], ['Recurring bills', '$0 left to pay']] },
    ],
  },
  {
    origin: 'Stringers teardown',
    id: 'flow-stepsapp',
    category: 'Health & focus',
    platform: 'mobile',
    flowType: 'Onboarding & permissions',
    title: 'Warm up motion permissions honestly',
    reference: 'StepsApp',
    source: 'https://stringers.io/flows/stepsapppedometer/',
    benchmark: { mrr: '$788k/mo', backlashPct: 9.8, verdict: 'Cleanest permission warm-up · 9.8% backlash' },
    note: 'StepsApp keeps App Store backlash under 10% by explaining exactly why Motion & Fitness access is needed before triggering the OS prompt, with a real “Not now” escape hatch.',
    look: { theme: 'kinetic', scheme: 'light', color: '#ea580c', harmony: 'analogous', tone: 'vivid', soundPack: 'chrono', motion: 'premium' },
    templates: [
      { kind: 'cover', title: 'Daily step counter', subtitle: 'Battery-light pedometer · Works offline', cta: 'Set up tracking', rows: [['STEPS / TODAY'], ['On-device motion sensor', 'No GPS battery drain']] },
      { kind: 'permission', title: 'Turn Motion Access on', subtitle: 'Pre-permission warm-up before the system prompt', cta: 'Allow Motion Access', secondaryCta: 'Not now', rows: [['Reads step count only', 'Uses the low-power motion chip on your phone'], ['Stays on your device', 'No location history or background GPS tracking'], ['Change anytime', 'Revoke in system Settings with one tap']], uxLaw: { law: 'Permission Warm-Up', detail: 'Explaining concrete user value and offering a calm “Not now” path cuts early drop-off and 1★ backlash.' } },
      { kind: 'choice', title: 'Daily step goal', subtitle: 'Pick a realistic baseline — change anytime', initial: { picked: 1 }, cta: 'Open today’s ring', rows: [['5,000 steps', 'Gentle start (~3.5 km)'], ['8,000 steps', 'Balanced daily walk (~5.8 km)'], ['10,000 steps', 'Active target (~7.4 km)']] },
      { kind: 'pass', title: 'Ready to walk', subtitle: answer(2, p => `Motion sensor: ${p}`), cta: 'Start counting steps', rows: [[answer(3), 'Daily target'], ['Sensor', answer(2)], ['First check-in', 'Evening digest · Off by default']] },
    ],
  },
  {
    origin: 'Stringers teardown',
    id: 'flow-pdfexpert',
    category: 'Plan & write',
    platform: 'desktop',
    flowType: 'Paywall & upgrade',
    title: 'Annotate a contract with an honest trial',
    reference: 'PDF Expert',
    source: 'https://stringers.io/flows/pdfexpert/',
    benchmark: { mrr: '$751k/mo', backlashPct: 24.7, verdict: 'Transparent 7-day trial · desktop & iOS' },
    note: 'Desktop document workflow grounded in Stringers’ PDF Expert teardown: inspect a real document first, verify annotations, then see a transparent trial offer with clear cancellation terms and a free reader path.',
    look: { theme: 'ashfall', scheme: 'light', color: '#c81e1e', harmony: 'monochromatic', tone: 'balanced', soundPack: 'precision', motion: 'calm' },
    templates: [
      { kind: 'list', title: 'Recent documents', subtitle: 'Select a PDF to review and sign', cta: 'Inspect annotations', rows: [['Studio lease renewal.pdf', '12 pages · Ready to sign'], ['Q4 vendor brief.pdf', '4 pages · 3 comments'], ['Invoice #412.pdf', '2 pages · Approved']] },
      { kind: 'check', title: 'Review edits before signing', subtitle: answer(1), initial: { checked: [0, 1] }, cta: 'Compare free vs Pro export', rows: [['Highlights & comments verified'], ['Signature placed on page 12'], ['Flatten form fields on export']] },
      { kind: 'paywall', title: 'Unlock Pro PDF editing', secondaryCta: 'Continue on free reader', secondaryPick: 2,
        offers: [
          { terms: 'Auto-renews at €79.99/year. Cancel 24 h before the 7-day trial ends.', action: 'Start 7-day free trial',
            timeline: ['Today · €0', 'Day 6 · cancellation deadline', 'Day 7 · €79.99 per year'] },
          { terms: '€12.99 today and monthly until canceled. No trial.', action: 'Subscribe monthly' },
          { terms: 'No payment or renewal. Basic forms, highlights and reading are free.', action: 'Continue on free reader' },
        ], rows: [['Yearly · €79.99/yr', '€6.66/mo · 7-day free trial'], ['Monthly · €12.99/mo', 'Cancel anytime · No trial'], ['Free reader', 'View, highlight, and sign basic forms at €0']], uxLaw: { law: 'Anti-Backlash Floor', detail: 'Shows recurring total, renewal timing, free-tier scope, and Restore Purchases — zero fake countdowns.' } },
      { kind: 'pass', title: 'Document ready', subtitle: answer(1), cta: 'Export signed PDF', rows: [['SIGNED', answer(1)], ['Plan selected', answer(3)], ['Undo available', 'Original copy preserved']] },
    ],
  },
  {
    origin: 'Stringers teardown',
    id: 'flow-lovable',
    category: 'Developer tools',
    platform: 'desktop',
    flowType: 'Onboarding & permissions',
    title: 'Tailor an AI workspace with clear consent',
    reference: 'Lovable',
    source: 'https://stringers.io/flows/lovable/',
    benchmark: { mrr: '$263k/mo', backlashPct: 12.2, verdict: 'Role-tailored AI onboarding · 12.2% backlash' },
    note: 'Grounded in Stringers’ Lovable teardown: short role-and-team tailoring with visible decision continuity, explicit AI data-processing consent, and immediate entry to the prompt studio.',
    look: { theme: 'neotokyo', scheme: 'dark', color: '#8b5cf6', harmony: 'complementary', tone: 'vivid', soundPack: 'telemetry', motion: 'premium' },
    templates: [
      { kind: 'choice', title: 'Which role fits you best?', subtitle: 'Shapes starter templates and code exports', cta: 'Choose team size', rows: [['Product designer', 'Design systems & interactive prototypes'], ['Full-stack engineer', 'Repo sync & clean TypeScript output'], ['Indie founder', 'End-to-end launch templates']] },
      { kind: 'choice', title: 'How many people work with you?', subtitle: answer(1), initial: { picked: 0 }, cta: 'Review AI data consent', rows: [['Just me', 'Personal sandbox'], ['2–10 people', 'Shared workspace'], ['11+ people', 'Role-based permissions']] },
      { kind: 'permission', title: 'AI provider data notice', subtitle: 'Explicit consent before sending prompts', cta: 'Continue with consent', secondaryCta: 'Use local-only templates', rows: [['Prompts sent to selected AI model', 'Used only to generate your project files'], ['No training on private repos', 'Workspace code stays isolated by default'], ['Microphone optional', 'Only requested when you press Dictate']], uxLaw: { law: 'Explicit Consent', detail: 'Data handling is stated plainly in three scannable rows before the first prompt is submitted.' } },
      { kind: 'editor', title: 'Got an idea to build?', subtitle: answer(1, r => `Workspace tuned for ${r}`), cta: 'Generate starter app', rows: [['Build a calm personal invoice tracker with light/dark mode and CSV export.']] },
    ],
  },
]

function interactive(study: Omit<FlowStudy, 'screens'>): FlowStudy {
  return {
    ...study,
    screens: resolvePlates(study.templates ?? []).map(specimen => ({
      title: specimen.title,
      layout: 'specimen',
      detail: specimen.subtitle ?? '',
      specimen,
    })),
  }
}

const guidedStudies: FlowStudy[] = [
  {
    origin: 'Guided study',
    id: 'flow-task',
    category: 'Plan & write',
    platform: 'mobile',
    flowType: 'Capture & create',
    title: 'Capture a task',
    reference: 'Things 3',
    source: designSpecs + '/things-3/DESIGN.md',
    note: 'The Things 3 study pairs a calm Today list with a single-field capture composer. Add a task and verify it lands immediately in the same list with Undo.',
    look: { theme: 'ashfall', scheme: 'light', color: '#2563eb', harmony: 'monochromatic', tone: 'calm', soundPack: 'felt', motion: 'premium' },
    screens: [
      { title: 'Today', layout: 'tasks', detail: 'Wednesday, 14 May', items: ['Review the first sketches', 'Send the reading list'], action: 'Add a task' },
      { title: 'New task', layout: 'capture', detail: 'Capture it now. The details can wait.', action: 'Save to Today' },
      { title: 'Today', layout: 'tasks', detail: 'Your updated list', items: ['Review the first sketches', 'Send the reading list'] },
    ],
  },
  {
    origin: 'Guided study',
    id: 'flow-listen',
    category: 'Watch & listen',
    platform: 'mobile',
    flowType: 'Browse & decide',
    title: 'Resume an episode',
    reference: 'Pocket Casts',
    source: designSpecs + '/pocket-casts/DESIGN.md',
    note: 'The queue and player share the exact episode artwork, identity, and playback position. Scrub the player and return to see the queue stay in sync.',
    look: { theme: 'kinetic', scheme: 'dark', color: '#f43f5e', harmony: 'monochromatic', tone: 'vivid', soundPack: 'warm', motion: 'premium' },
    screens: [
      { title: 'Up next', layout: 'episodes', detail: 'Field recordings', items: ['The quiet coast', 'Between two islands'], action: 'Open episode' },
      { title: 'The quiet coast', layout: 'player', detail: 'Field recordings · Episode 12', action: 'Back to queue' },
      { title: 'Listening queue', layout: 'episodes', detail: 'Ready to resume', items: ['The quiet coast', 'Between two islands'] },
    ],
  },
  {
    origin: 'Guided study',
    id: 'flow-reading',
    category: 'Read & learn',
    platform: 'mobile',
    flowType: 'Paywall & upgrade',
    title: 'Explore a reading plan',
    reference: 'Bookly',
    source: 'https://stringers.io/en/flows/bookly/',
    benchmark: { mrr: '$259k/mo', backlashPct: 20.6, verdict: 'Honest exit offer · free library always reachable' },
    note: 'Grounded in Stringers’ Bookly flow teardown: transparent plan comparison, a respectful exit reminder stating what stays free, and direct return to your reading log.',
    look: { theme: 'dreamdiver', scheme: 'light', color: '#0d9488', harmony: 'analogous', tone: 'balanced', ground: '#f7f4ed', soundPack: 'warm', motion: 'calm' },
    screens: [
      { title: 'Reading insights', layout: 'plans', detail: 'Choose a plan to explore your reading history, or keep tracking for free.', items: ['Monthly', 'Yearly'], action: 'Continue without a plan' },
      { title: 'Keep your reading log', layout: 'reader', detail: 'Your saved books and reading timer remain available on the free plan. You can upgrade anytime from Profile.', action: 'Return to my library' },
      { title: 'My library', layout: 'reader', detail: 'Currently reading', items: ['The Open Water', 'Chapter 4 · 68 of 210 pages'] },
    ],
  },
]

const brandStudies = specimenStudies.map(study => interactive({
  origin: 'Sigrid example',
  id: 'flow-study-' + study.slug,
  title: study.title,
  reference: study.reference,
  category: study.category,
  platform: study.platform,
  flowType: study.flowType,
  look: study.look,
  source: designSpecs + '/' + study.slug + '/DESIGN.md',
  note: study.note,
  templates: study.plates,
}))

const references: FlowStudy[] = [
  ...rawFlagshipTeardowns.map(interactive),
  ...brandStudies,
  ...guidedStudies,
  ...productStudies.map(study => interactive({ ...study, origin: 'Product documentation' })),
]

export const studies = [...references, ...exerciseStudies(references)]

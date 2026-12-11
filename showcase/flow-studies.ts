// Source-linked UX studies for the showcase. Screen copy and example content are original to Sigrid.
import { resolvePlates, type Specimen, type SpecimenTemplate } from './flow-responses'
import { specimenStudies } from './flow-specimens-data'

export const studyPhotos = { hebrides: 'photos/hebrides.jpg', faroe: 'photos/faroe.jpg' }

export type SpecimenStyle = { paper: string; ink: string; accent: string }
export type SpecimenStudy = {
  slug: string
  reference: string
  category: string
  title: string
  note: string
  style: SpecimenStyle
  plates: SpecimenTemplate[]
}

export type StudyScreen = {
  specimen?: Specimen
  title: string
  layout: 'tasks' | 'capture' | 'episodes' | 'player' | 'plans' | 'reader' | 'note' | 'specimen'
  detail: string
  items?: string[]
  original?: string
  action?: string
}

export type FlowStudy = {
  origin: 'Sigrid example' | 'Guided study' | 'Imported sequence'
  templates?: SpecimenTemplate[]
  category?: string
  style?: SpecimenStyle
  id: string
  title: string
  reference: string
  source: string
  note: string
  screens: StudyScreen[]
}

const designSpecs = 'https://github.com/komako-workshop/stringers/blob/c43a644a4865fd52ee4da3d54de94d18b4e6ad80/design-md'

const guidedStudies: FlowStudy[] = [
  {
    origin: 'Guided study', id: 'flow-task', category: 'Plan & write', title: 'Capture a task', reference: 'Things 3',
    source: designSpecs + '/things-3/DESIGN.md',
    note: 'The Things study describes a quiet Today list and an expanded capture composer. Try saving a task and finding it in the same list.',
    screens: [
      { title: 'Today', layout: 'tasks', detail: 'Wednesday, 14 May', items: ['Review the first sketches', 'Send the reading list'], action: 'Add a task' },
      { title: 'New task', layout: 'capture', detail: 'Capture it now. The details can wait.', action: 'Save to Today' },
      { title: 'Today', layout: 'tasks', detail: 'Your updated list', items: ['Review the first sketches', 'Send the reading list'] },
    ],
  },
  {
    origin: 'Guided study', id: 'flow-listen', category: 'Watch & listen', title: 'Resume an episode', reference: 'Pocket Casts',
    source: designSpecs + '/pocket-casts/DESIGN.md',
    note: 'The queue and player use the same episode identity and listening position. Follow an episode from its row into the player and back to the queue.',
    screens: [
      { title: 'Up next', layout: 'episodes', detail: 'Field recordings', items: ['The quiet coast', 'Between two islands'], action: 'Open episode' },
      { title: 'The quiet coast', layout: 'player', detail: 'Field recordings · Episode 12', action: 'Back to queue' },
      { title: 'Listening queue', layout: 'episodes', detail: 'Ready to resume', items: ['The quiet coast', 'Between two islands'] },
    ],
  },
  {
    origin: 'Guided study', id: 'flow-reading', category: 'Read & learn', title: 'Explore a reading plan', reference: 'Bookly',
    source: 'https://stringers.io/en/flows/bookly/',
    note: 'Stringers documents a paywall and an exit offer for Bookly. This study rebuilds the decision to leave an offer and continue reading. Plans and wording are illustrative.',
    screens: [
      { title: 'Reading insights', layout: 'plans', detail: 'Choose a plan to explore your reading history.', items: ['Monthly', 'Yearly'], action: 'Continue without a plan' },
      { title: 'Keep your reading log', layout: 'reader', detail: 'Your saved books and reading timer are available on the free plan.', action: 'Return to my library' },
      { title: 'My library', layout: 'reader', detail: 'Currently reading', items: ['The Open Water', 'Chapter 4 · 68 of 210 pages'] },
    ],
  },
]

const brandStudies: FlowStudy[] = specimenStudies.map(study => ({
  origin: 'Sigrid example',
  id: 'flow-study-' + study.slug,
  title: study.title,
  reference: study.reference,
  category: study.category,
  style: study.style,
  source: designSpecs + '/' + study.slug + '/DESIGN.md',
  note: study.note,
  templates: study.plates,
  screens: resolvePlates(study.plates).map(specimen => ({ title: specimen.title, layout: 'specimen', detail: '', specimen })),
}))

export const studies = [...brandStudies, ...guidedStudies]

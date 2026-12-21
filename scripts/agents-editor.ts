// What scripts/agents.mjs takes from Sigrid Canvas: the apps it starts with, each as the source its code
// export writes. A file of its own so the script can bundle the editor's TypeScript and run it.
import { appSource } from '../showcase/editor/codegen'
import { STARTERS } from '../showcase/editor/model'
import { ADHD_FLOWS, THEME_CHAPTERS, TUTORIAL_CHAPTERS, VIEWS } from '../showcase/catalog'
import { discovery } from '../showcase/discovery'

// The apps only: a layout to start from (no sidebar, little in it) is not an example of a whole app.
export const apps = STARTERS.filter((starter) => starter.kind === 'app').map((starter) => ({ id: starter.id, name: starter.name, about: starter.about, source: appSource(starter.make()) }))

// Keep the installed search independent of React, the showcase bundle and any browser storage.
const { demos, flows } = discovery()
export const searchEntries = [
  { kind: 'lesson', view: 'agents', id: 'agents-canvas', title: 'Sigrid Canvas · Antidraw layouts and agent handoff',
    keywords: 'sigrid-canvas MCP app builder visual editor frame selection compare screens comments proposta testo importa layout schermate confronto commenti' },
  ...flows.map(({ flow, related, keywords, labels }) => ({
    kind: flow.exercise ? 'scenario' : 'flow', view: 'ux-flows', id: flow.id, title: flow.title,
    app: flow.exercise ? flows.find(f => f.flow.id === flow.exercise?.parent)?.flow.reference : flow.reference,
    source: flow.source || undefined, relatedStudy: flow.exercise?.parent,
    scenarios: flow.exercise ? undefined : flows.filter(f => f.flow.exercise?.parent === flow.id).map(f => f.flow.id),
    flowType: flow.flowType, patterns: labels, demos: related.map(d => d.id), screens: flow.screens.map(s => s.title), keywords,
  })),
  ...demos.map(({ demo: d, flows, keywords }) => ({
    kind: 'demo', view: d.view, id: d.id, title: d.title, importSnippet: d.importSnippet,
    apps: flows.filter(f => !f.exercise).map(f => f.reference),
    scenarios: flows.filter(f => f.exercise).map(f => f.id), keywords,
  })),
  ...VIEWS.map(v => {
    const theme = THEME_CHAPTERS.find(t => t.id === v.id)
    return { kind: 'chapter', view: v.id, id: '', title: v.label, app: theme?.appName, keywords: [v.description, theme?.origin].join(' ').trim() }
  }),
  ...TUTORIAL_CHAPTERS.map(t => ({ kind: 'lesson', view: 'tutorial', id: t.id, title: t.title, keywords: t.shortLabel + ' ' + t.summary })),
  ...ADHD_FLOWS.map(f => ({ kind: 'adhd', view: 'adhd-flows', id: f.id, title: f.title, keywords: [f.shortLabel, f.summary, f.keywords].join(' ') })),
]

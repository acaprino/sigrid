// The search index and diagram book use plain data. No showcase components are loaded.
import { ADHD_FLOWS, THEME_CHAPTERS, TUTORIAL_CHAPTERS, VIEWS } from '../showcase/catalog'
import { discovery } from '../showcase/discovery'
import { samples } from '../showcase/diagram-examples'
import { exampleSource, readings, walkthrough } from '../showcase/diagram-guide'

// Build the installed example book from the same models people copy in the showcase.
export const diagramExamples = [
  '# Checkout in 21 diagrams',
  'Pick a question. Copy the whole fence into a Markdown reader with `diagramPlugin`. For React, pass the JSON as props to `Diagram`. See the [usage guide](../docs/diagrams.md) for imports, editing and export.',
  'These examples describe a fictional shop. Check the code and configuration of your own app before reusing a connection.',
  ['| Question | View |', '|---|---|', ...walkthrough.map(type =>
    `| [${readings[type][0]}](#${type}) | ${samples[type].title} |`)].join('\n'),
  ...walkthrough.flatMap(type => [
    `## ${type}`, `**${readings[type][0]}** ${readings[type][1]}`, exampleSource(type).markdown, readings[type][2],
  ]),
].join('\n\n') + '\n'

// Keep the installed search independent of React, the showcase bundle and any browser storage.
const { demos, flows } = discovery()
export const searchEntries = [
  { kind: 'lesson', view: 'agents', id: 'agents-canvas', title: 'Sigrid Canvas · Antidraw layouts and agent handoff',
    keywords: 'sigrid-canvas MCP frame review inspect element pin compare screens comments test apps UX flows theme scheme importa layout schermate confronto commenti ispeziona elemento flussi app di prova tema' },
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
  { kind: 'lesson', view: 'agents', id: 'agents-diagrams', title: 'sigrid-diagrams · Document a repository',
    keywords: 'Codex C4 UML DAG DFD architecture diagrams source dependencies levels context container component code diagrammi architettura dipendenze sorgenti repository' },
  ...VIEWS.map(v => {
    const theme = THEME_CHAPTERS.find(t => t.id === v.id)
    return { kind: 'chapter', view: v.id, id: '', title: v.label, app: theme?.appName, keywords: [v.description, theme?.origin].join(' ').trim() }
  }),
  ...TUTORIAL_CHAPTERS.map(t => ({ kind: 'lesson', view: 'tutorial', id: t.id, title: t.title, keywords: t.shortLabel + ' ' + t.summary })),
  ...ADHD_FLOWS.map(f => ({ kind: 'adhd', view: 'adhd-flows', id: f.id, title: f.title, keywords: [f.shortLabel, f.summary, f.keywords].join(' ') })),
]

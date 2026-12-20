// Connect the gallery's source-linked studies and the demos for related interactions in both directions.
// Only built-in studies go into the package. User imports stay in the browser that owns them.
import { searchText } from '../bin/discovery.mjs'
import { DEMOS, findDemo, type DemoEntry, type DemoId } from './catalog'
import { studies, type FlowStudy, type StudyScreen } from './flow-studies'
import { interactions, patterns, scenarioTerms, topics } from './search-terms'

const flowTerms: Record<FlowStudy['flowType'], string> = {
  'Sign-in & identity': 'accesso identità account',
  'Settings & alerts': 'impostazioni avvisi notifiche',
  'Onboarding & permissions': 'primo accesso autorizzazioni permessi',
  'Surveys & feedback': 'sondaggi questionari risposte',
  'Setup & migration': 'configurazione migrazione importazione',
  'Transfer & checkout': 'trasferimento pagamento acquisto',
  'Triage & review': 'smistamento revisione verifica',
  'Capture & create': 'acquisizione creazione',
  'Schedule & track': 'pianificazione monitoraggio',
  'Browse & decide': 'esplora scelta confronto',
  'Read & annotate': 'lettura annotazioni',
  'Paywall & upgrade': 'abbonamento cambio piano',
}

export function studyInfo(flow: FlowStudy) {
  if (flow.exercise) {
    const { pattern, family, italian, demo, goal } = flow.exercise
    const part = findDemo(demo)!
    const labels = [pattern, ...(flow.exercise.also ?? [])]
    const synonyms = labels.map(label => scenarioTerms[label] ?? interactions.find(tag => tag.label === label)?.terms).join(' ')
    return {
      related: [part], labels,
      keywords: [italian, ...labels, synonyms, family, goal, flow.id, 'caso ' + flow.exercise.id, 'scenario scenari', flow.flowType, flowTerms[flow.flowType], flow.category,
        flow.platform, flow.origin, flow.look.theme, flow.look.scheme, demo, part.title, patterns[demo]].join(' '),
    }
  }
  const [task, ...ids] = topics[flow.id] ?? ['']
  const related = ids.map(id => findDemo(id)!)
  const tags = interactions.filter(tag => tag.studies.includes(flow.id))
  const keywords = [
    task, flow.flowType, ...tags.map(tag => tag.label + ' ' + tag.terms), flowTerms[flow.flowType], flow.category, flow.platform, flow.origin,
    flow.look.theme, flow.look.scheme, flow.look.design?.name,
    ...related.map(d => d.id.replace(/-/g, ' ') + ' ' + d.title),
  ].join(' ')
  return { related, keywords, labels: tags.map(tag => tag.label) }
}

export function screenText(screen: StudyScreen) {
  const s = screen.specimen
  return searchText([screen.title, screen.detail, screen.action, s?.kind, s?.subtitle, s?.cta,
    ...(s?.rows.flat() ?? screen.items ?? [])].join(' '))
}

function demoInfo(demo: DemoEntry, flows: FlowStudy[]) {
  // The command palette ranks an earlier phrase higher. Lead with the pattern itself, ahead of incidental mentions.
  const keywords = [
    patterns[demo.id], demo.id, demo.group, demo.description, demo.keywords,
    ...interactions.filter(tag => tag.demos.includes(demo.id)).map(tag => tag.label + ' ' + tag.terms),
    ...flows.map(flow => [flow.reference, flow.title, flow.flowType, topics[flow.id]?.[0], flow.exercise?.italian].join(' ')),
  ].join(' ')
  return { demo, flows, keywords, text: searchText(demo.title + ' ' + keywords) }
}

function buildIndex() {
  const byDemo = new Map<DemoId, FlowStudy[]>()
  const flows = studies.map(flow => {
    const { related, keywords, labels } = studyInfo(flow)
    for (const demo of related) {
      const group = byDemo.get(demo.id) ?? []
      group.push(flow)
      byDemo.set(demo.id, group)
    }
    const paletteTerms = [keywords, ...flow.screens.map(s => s.title)].join(' ')
    return { flow, related, keywords, labels, paletteTerms }
  })
  const demos = DEMOS.map(d => demoInfo(d, byDemo.get(d.id) ?? []))
  return { flows, demos, byId: new Map(demos.map(entry => [entry.demo.id, entry])) }
}

let builtIn: ReturnType<typeof buildIndex> | undefined
export function discovery() {
  return builtIn ??= buildIndex()
}

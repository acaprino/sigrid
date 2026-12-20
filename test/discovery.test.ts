// @vitest-environment node
/// <reference types="vite/client" />
// Every built-in app reference must lead to a real showcase route and be reachable from its related demos.
import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'
import { DEMOS, destination } from '../showcase/catalog'
import { discovery, studyInfo } from '../showcase/discovery'
import { interactions, patterns, topics } from '../showcase/search-terms'
import { resolvePlates } from '../showcase/flow-responses'
import { productStudies } from '../showcase/product-studies'
import { studies } from '../showcase/flow-studies'
import { root } from './helpers'

test('study and demo links cover the catalogue, never invent a reference for an import', () => {
  const { demos, flows } = discovery()
  expect(Object.keys(patterns).sort()).toEqual(DEMOS.map(d => d.id).sort())
  expect(Object.keys(topics).sort()).toEqual(studies.filter(f => !f.exercise).map(f => f.id).sort())
  for (const { flow, related } of flows) {
    if (!flow.exercise) expect(flow.source).toMatch(/^https:\/\//)
    expect(related.length).toBeGreaterThan(0)
    expect(new Set(related).size).toBe(related.length)
    for (const demo of related) {
      expect(destination(demo.view, demo.id)).toEqual({ view: demo.view, id: demo.id })
      const entry = demos.find(row => row.demo.id === demo.id)!
      expect(entry.flows).toContain(flow)
      expect(entry.keywords).toContain(flow.reference)
    }
  }
  expect(studyInfo({ ...studies[0]!, id: 'flow-local-example', origin: 'Imported sequence' }).related).toEqual([])
})

test('patterns identify actual studies and leave unrelated flows out', () => {
  const { flows } = discovery()
  expect(flows.filter(f => !f.labels.length).map(f => f.flow.id)).toEqual([])
  for (const tag of interactions) {
    expect(flows.filter(f => !f.flow.exercise && f.labels.includes(tag.label)).map(f => f.flow.id).sort()).toEqual([...tag.studies].sort())
  }
  const surveys = flows.filter(f => f.labels.includes('Surveys')).map(f => f.flow.reference)
  expect(surveys).toContain('Google Forms')
  expect(surveys).not.toContain('Duolingo')
  expect(surveys).not.toContain('StepsApp')
})

test('all 120 scenarios have a unique route, a pattern and a live demo, with a related study only where applicable', () => {
  const { flows } = discovery()
  const cases = flows.filter(({ flow }) => flow.exercise)
  expect(cases.map(({ flow }) => flow.id)).toEqual(Array.from({ length: 120 }, (_, i) => 'case-' + String(i + 1).padStart(3, '0')))
  expect(cases.filter(({ flow }) => flow.exercise?.parent)).toHaveLength(59)
  for (const { flow, labels, keywords, related } of cases) {
    const example = flow.exercise!
    expect(destination(null, flow.id)).toEqual({ view: 'ux-flows', id: flow.id })
    expect(labels).toContain(example.pattern)
    expect(keywords).toContain(example.italian)
    expect(keywords).toContain(example.family)
    expect(flow.category).toBe(example.area)
    expect(related.map(d => d.id)).toContain(example.demo)
    if (example.parent) expect(flows.some(f => f.flow.id === example.parent && !f.flow.exercise)).toBe(true)
  }
})

test('each product example carries a changed answer to the review', () => {
  for (const { id, templates } of productStudies) {
    const defaults = resolvePlates(templates)
    const edited = resolvePlates(templates, { 0: { picked: 1 } })
    expect(edited.at(-1)?.rows, id).not.toEqual(defaults.at(-1)?.rows)
    expect(edited.at(-1)?.kind).toBe('pass')
  }
})

test('the installed CLI returns ranked results with usable sources, routes and imports', () => {
  const run = (...args: string[]) => spawnSync(process.execPath, [root + 'bin/sigrid-catalog.mjs', '--search', ...args], { encoding: 'utf8' })
  expect(JSON.parse(run('pagamento fallito', 'Stripe', '--json').stdout)[0]).toMatchObject({
    kind: 'scenario', id: 'case-071', app: 'Stripe', relatedStudy: 'flow-study-stripe', href: '?view=ux-flows#case-071',
  })
  const results = JSON.parse(run('Airbnb', 'prenotazione', '--json').stdout)
  expect(results[0]).toMatchObject({
    kind: 'flow', app: 'Airbnb', href: '?view=ux-flows#flow-study-airbnb',
    source: expect.stringContaining('/airbnb/DESIGN.md'), demos: expect.arrayContaining(['date']),
  })
  expect(results).toContainEqual(expect.objectContaining({ id: 'date', importSnippet: expect.stringContaining('DateRangeField') }))
  const stripe = JSON.parse(run('Stripe', '--json').stdout)
  expect(stripe).toContainEqual(expect.objectContaining({ id: 'flow-study-stripe', scenarios: expect.arrayContaining(['case-071']) }))
  expect(stripe).toContainEqual(expect.objectContaining({ id: 'note', scenarios: expect.arrayContaining(['case-071']) }))
  expect(run('attivita', 'Todoist').stdout).toContain('flow-study-todoist')
  for (const [query, id] of [
    ['surveys', 'flow-google-forms'], ['on boardings', 'flow-slack'], ['questionari NPS', 'flow-surveymonkey'],
    ['caso 071', 'case-071'], ['Stripe data console pagamento fallito', 'case-071'], ['scansione documenti', 'case-041'], ['onboardings Lovable', 'case-016'],
    ['sondaggi', 'flow-telegram'], ['wizards', 'flow-firefox'], ['procedure guidate', 'flow-wordpress'],
  ] as const) expect(run(query).stdout).toContain('#' + id)
  expect(run('menu a schermo intero').stdout).toContain('#fullscreen-menu')
  expect(run('bottom-sheet').stdout.split('\n')[0]).toContain('?view=primitives#sheet')
  for (const [name, id] of [
    ['drag select', 'data-table'], ['value bubble', 'slider'], ['map peek', 'composition-panes'], ['filter chips', 'media-grid'],
  ] as const) expect(run(name).stdout.split('\n')[0]).toContain('#' + id)
  expect(run('luminance distribution').stdout).toContain('Darkroom')
  expect(run('zzznosuchstudy', '--json')).toMatchObject({ status: 1, stdout: '[]\n' })
  expect(run('   ').status).toBe(2)
  expect(run('--icons').status).toBe(2)
})

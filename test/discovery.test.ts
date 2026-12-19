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
  expect(Object.keys(topics).sort()).toEqual(studies.map(f => f.id).sort())
  for (const { flow, related } of flows) {
    expect(flow.source).toMatch(/^https:\/\//)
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
    expect(flows.filter(f => f.labels.includes(tag.label)).map(f => f.flow.id).sort()).toEqual([...tag.studies].sort())
  }
  const surveys = flows.filter(f => f.labels.includes('Surveys')).map(f => f.flow.reference)
  expect(surveys).toContain('Google Forms')
  expect(surveys).not.toContain('Duolingo')
  expect(surveys).not.toContain('StepsApp')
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
  const results = JSON.parse(run('Airbnb', 'prenotazione', '--json').stdout)
  expect(results[0]).toMatchObject({
    kind: 'flow', app: 'Airbnb', href: '?view=ux-flows#flow-study-airbnb',
    source: expect.stringContaining('/airbnb/DESIGN.md'), demos: expect.arrayContaining(['date']),
  })
  expect(results).toContainEqual(expect.objectContaining({ id: 'date', importSnippet: expect.stringContaining('DateRangeField') }))
  expect(run('attivita', 'Todoist').stdout).toContain('flow-study-todoist')
  for (const [query, id] of [
    ['surveys', 'flow-google-forms'], ['on boardings', 'flow-slack'], ['questionari NPS', 'flow-surveymonkey'],
    ['sondaggi', 'flow-telegram'], ['wizards', 'flow-firefox'], ['procedure guidate', 'flow-wordpress'],
  ] as const) expect(run(query).stdout).toContain('#' + id)
  expect(run('bottom-sheet').stdout.split('\n')[0]).toContain('?view=primitives#sheet')
  expect(run('luminance distribution').stdout).toContain('Darkroom')
  expect(run('zzznosuchstudy', '--json')).toMatchObject({ status: 1, stdout: '[]\n' })
  expect(run('   ').status).toBe(2)
  expect(run('--icons').status).toBe(2)
})

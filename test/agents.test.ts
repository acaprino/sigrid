// @vitest-environment node
// The catalogue tracks the source, and the published examples and the starter (agents/starter, what `sigrid-new`
// writes) pass the same check as an app.
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { root } from './helpers'

test('the published agent catalogue matches the source and finds icons by meaning', () => {
  execFileSync(process.execPath, [`${root}scripts/agents.mjs`, '--check'], { stdio: 'pipe' })
  const pkg = JSON.parse(readFileSync(`${root}package.json`, 'utf8'))
  const catalog = JSON.parse(readFileSync(`${root}agents/catalog.json`, 'utf8'))
  const typed = Object.keys(pkg.exports).filter((key) => pkg.exports[key].types).flatMap(key => {
    if (key !== './icon-variants/*') return [key]
    return catalog.iconPacks.flatMap(({ id, variants, corners, grids = [] }: { id: string; variants: string[]; corners: string[]; grids?: string[] }) =>
      (corners.length ? corners : ['']).flatMap((corner, i) =>
        variants.flatMap((style, sIdx) => {
          const gridList = grids.length && style !== 'filled' && style !== 'bold' ? grids : ['']
          return gridList.flatMap((grid, gIdx) => {
            if (i === 0 && gIdx === 0 && sIdx === 0) return []
            return [key.replace('*', [id, i ? corner : '', gIdx ? grid : '', style].filter(Boolean).join('-'))]
          })
        })))
  })
  expect(catalog.entries.map((entry: { import: string }) => entry.import).sort())
    .toEqual(typed.map((key) => pkg.name + key.slice(1)).sort())
  const lookup = execFileSync(process.execPath, [
    `${root}bin/sigrid-catalog.mjs`, 'auditPage', 'AuditOptions', 'AuditRule', 'RULES', 'DockviewApi',
    'SIGRID_GENERATIVE', 'parseGenerativeProgram', 'GenerativeSurface', 'GenerativeActions', 'Combobox', 'AvatarGroup', 'AvatarGroupProps', 'AvatarPicker', 'Conversation', 'DecisionInbox', 'Heatmap',
  ], { encoding: 'utf8' })
  expect(lookup).toContain("import { parseGenerativeProgram } from '@acaprino/sigrid/generative/core'")
  expect(lookup).toContain("import { GenerativeSurface } from '@acaprino/sigrid/generative'")
  expect(lookup).toContain(".prompt({ mode: 'fenced' })")
  expect(lookup).toContain('Map intent names to GenerativeActionRule')
  expect(lookup).toContain("import { Combobox } from '@acaprino/sigrid/primitives'")
  expect(lookup).toContain("import { AvatarGroup } from '@acaprino/sigrid/components'")
  expect(lookup).toContain("import type { AvatarGroupProps } from '@acaprino/sigrid/components'")
  expect(lookup).toContain("import { AvatarPicker } from '@acaprino/sigrid/avatar-picker'")
  expect(lookup).toContain("import { Conversation } from '@acaprino/sigrid/components'")
  expect(lookup).toContain("import { DecisionInbox } from '@acaprino/sigrid/assemblies'")
  expect(lookup).toContain("import { Heatmap } from '@acaprino/sigrid/chart'")
  expect(lookup).toContain("import { auditPage } from '@acaprino/sigrid/page-audit'")
  expect(lookup).toContain("import type { AuditOptions } from '@acaprino/sigrid/page-audit'")
  expect(lookup).toContain("import type { AuditRule } from '@acaprino/sigrid/page-audit'")
  expect(lookup).toContain("import { RULES } from '@acaprino/sigrid/page-audit'")
  expect(lookup).toContain("import type { DockviewApi } from '@acaprino/sigrid/dock'")
  const search = (query: string) => spawnSync(process.execPath, [`${root}bin/sigrid-catalog.mjs`, '--search-icons', query, '--json'], { encoding: 'utf8' })
  const meanings = {
    'camera da letto': 'bed', 'proof of payment': 'receipt', borsellino: 'wallet', spiccioli: 'coins',
    'una cosa per mettere da parte i soldi': 'piggyBank', 'fare i conti': 'calculator', regina: 'crown',
    lampadina: 'lightbulb', 'freccia a sinistra': 'moveLeft', 'a place to sleep': 'bed',
    'icona per archiviare un documento': 'archive',
    salva: 'save', fornitore: 'delivery', 'in calo': 'trendDown', 'zoom avanti': 'zoomIn', 'ospite verificato': 'verifiedUser', 'barre continue': 'timeline', priorità: 'flag', commento: 'comment',
    upcoming: 'calendarDays', alba: 'sunrise', 'prossima settimana': 'calendarRange', sveglia: 'alarm', rimanda: 'snooze', fatto: 'checkCircle', 'nota adesiva': 'stickyNote', pomodoro: 'timer', 'nuovo progetto': 'listPlus', ricorrenza: 'repeat', comprimi: 'chevronUp', progetto: 'clipboardList',
    divano: 'sofa', gatto: 'cat', cane: 'dog', razzo: 'rocket', chitarra: 'guitar', martello: 'hammer', forbici: 'scissors', tenda: 'tent', pizza: 'pizza', caffè: 'coffee',
    'disattiva audio': 'mute', 'grafico a candele': 'candlestick', processore: 'cpu', 'coda di messaggi': 'queue', funzionalità: 'feature', eye: 'show', 'pagina precedente': 'back',
    // The words of a management app: money, a stay and its plurals.
    'prezzi giornalieri': 'tag', price: 'tag', tariffe: 'tag', fattura: 'receipt', costi: 'banknote', euro: 'banknote',
    ricavi: 'trendUp', contabilità: 'calculator', 'tassa di soggiorno': 'bank', prenotazione: 'date', ospiti: 'contacts',
    camere: 'bed', arrivi: 'door', notti: 'moon', recensioni: 'favorite', notifiche: 'notifications', hotel: 'building',
    lavanderia: 'shirt', magazzino: 'package',
  }
  for (const [query, name] of Object.entries(meanings)) {
    const result = search(query)
    expect(result.status, result.stderr).toBe(0)
    expect(JSON.parse(result.stdout)[0], query).toMatchObject({ name, kind: 'icon' })
  }
  const missing = search('xyzzynonexistent')
  expect(missing.status).toBe(1)
  expect(JSON.parse(missing.stdout)).toEqual([])
}, 60_000)

test('the published examples and the starter pass sigrid-check, the starter with every class of its own forbidden', () => {
  const run = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, 'agents/examples'], {
    cwd: root,
    encoding: 'utf8',
  })
  expect(run.status, run.stdout + run.stderr).toBe(0)
  // From its own folder, as an app runs it: its `sigrid-check.config.json` turns `own-class` on.
  const starter = spawnSync(process.execPath, [`${root}bin/sigrid-check.mjs`, '--json'], { cwd: `${root}agents/starter`, encoding: 'utf8' })
  expect(starter.status, starter.stdout + starter.stderr).toBe(0)
  expect(JSON.parse(starter.stdout).coverage.checked.join(' ')).toContain('own-class')
})

test('Antidraw discovery links to the agent handoff in the showcase', () => {
  const result = execFileSync(process.execPath, [`${root}bin/sigrid-catalog.mjs`, '--search', 'Antidraw', '--json'], { encoding: 'utf8' })
  expect(JSON.parse(result)[0]).toMatchObject({ href: '?view=agents#agents-canvas' })
})

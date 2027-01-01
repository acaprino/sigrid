// Run a workspace in a target environment. Only the explicit Run action records a result.
import { useState } from 'react'
import { Button, Column, Icon, Text } from '../src/primitives'
import { ActionKeys, ActionMatrix, type ActionKey, type ActionPair } from '../src/components'
import { ActionLauncher } from '../src/assemblies'

const targets: ActionKey[] = [
  { id: 'linux', label: 'Linux', digit: 1, icon: <Icon name="terminal" /> },
  { id: 'windows', label: 'Windows', digit: 2, icon: <Icon name="device" /> },
  { id: 'remote', label: 'Remote', digit: 3, icon: <Icon name="globe" />, disabled: true },
  { id: 'mac', label: 'macOS', digit: 4, icon: <Icon name="laptop" /> },
  { id: 'vm', label: 'VM', digit: 5, icon: <Icon name="layers" /> },
]
const projects = ['Studio', 'Library', 'Tools'].map(id => ({
  id, label: id, icon: <Icon name="folder" />, description: '/projects/' + id.toLowerCase(),
}))
const first = { row: 'Studio', column: 'linux' }
const title = (pair: ActionPair) => pair.row + ' · ' + targets.find(item => item.id === pair.column)?.label
function cell({ row, column }: ActionPair) {
  if (column === 'remote') return { label: 'Offline', content: <Icon name="offline" /> }
  if (row === 'Studio' && column === 'linux') return { label: 'Built 3 minutes ago', content: '3 min' }
  return { label: 'New build', content: <Icon name="plus" /> }
}

export function KeysExample() {
  const [value, choose] = useState('linux')
  return <ActionKeys aria-label="Build target" items={targets} value={value} onValueChange={choose} />
}

export function MatrixExample() {
  const [value, choose] = useState(first)
  const [result, setResult] = useState('')
  return (
    <Column gap="sm">
      <ActionMatrix aria-label="Build matrix" rowLabel="Project" rows={projects} columns={targets} cell={cell}
        value={value} onValueChange={choose} onActivate={pair => setResult('Opened ' + title(pair))} />
      <Text>{title(value)}</Text>
      <Button variant="outline" onClick={() => setResult('Opened ' + title(value))}>Open details</Button>
      <Text role="status">{result}</Text>
    </Column>
  )
}

export function LauncherExample() {
  const [query, search] = useState('')
  const [selected, choose] = useState(first)
  const [result, report] = useState('')
  const rows = projects.filter(item => item.label.toLowerCase().includes(query.toLowerCase()))
  const row = rows.find(item => item.id === selected.row) ?? rows[0]
  const value = { row: row?.id ?? '', column: selected.column }
  const run = (pair: ActionPair) => report('Built ' + title(pair))
  return (
    <ActionLauncher aria-label="Build workspace" rowLabel="Find a project" columnLabel="Build target" placeholder="Find a project"
      rows={rows} columns={targets} cell={cell} value={value} onValueChange={choose} query={query} onQueryChange={search}
      empty="No matching project" detail={<Text role="status">{result || 'Choose a project and target.'}</Text>}
      preview={<Text mono>{row ? title(value) : 'Choose a project'}</Text>} onActivate={run}
      primary={<Button disabled={!row} onClick={() => run(value)}>Run build</Button>}
      presets={[{ key: 'F2', label: 'Library on macOS', onSelect: () => { search(''); choose({ row: 'Library', column: 'mac' }) } }]}
      commands={[
        { id: 'inspect', label: 'Check target', disabled: !row, onSelect: () => report('Checked ' + title(value)) },
        { id: 'reset', label: 'Reset selection', onSelect: () => { search(''); choose(first) } },
      ]}
      renderPreview={command => title(command.id === 'reset' ? first : value)}
      renderActions={(_, close) => <Button variant="outline" onClick={close}>Return to picker</Button>}
    />
  )
}

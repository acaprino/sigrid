// Runnable examples of a searchable picker, a contact preview, and a desktop menubar.
import { useState } from 'react'
import { CopyButton, FormField, HoverCard, SearchableSelect } from '../src/components'
import { Menubar } from '../src/layout'
import { Avatar, Button, Card, Cluster, Column, DropdownMenuItem, Icon, Text } from '../src/primitives'
import { Section } from './parts'

const PROJECTS = [
  { value: 'atlas', label: 'Atlas research' },
  { value: 'field', label: 'Field notes' },
  { value: 'harbor', label: 'Harbor archive' },
  { value: 'north', label: 'North library' },
  { value: 'orbit', label: 'Orbit planning' },
  { value: 'studio', label: 'Studio review' },
]

export function ProjectPicker({ animated }: { animated?: boolean | undefined }) {
  const [project, setProject] = useState<string | null>('field')
  return (
    <FormField label="Project" help="Search by project name." className="w-72 max-w-full">
      <SearchableSelect options={PROJECTS} value={project} onValueChange={setProject} searchLabel="Search projects" animated={animated} />
    </FormField>
  )
}

export function ContactPreview({ animated }: { animated?: boolean | undefined }) {
  return (
    <HoverCard label="Contact details for Ada Moretti" align="start" animated={animated} trigger={
      <Button variant="outline">
        <Avatar name="Ada Moretti" size="xs" decorative />
        Ada Moretti
      </Button>
    }>
      <Column gap="sm">
        <Text variant="strong">Ada Moretti</Text>
        <Text variant="soft">Research coordinator</Text>
        <Cluster gap="sm">
          <Text variant="note">ada@example.com</Text>
          <CopyButton value="ada@example.com" label="Copy email address" />
        </Cluster>
      </Column>
    </HoverCard>
  )
}

export function DocumentMenus({ animated }: { animated?: boolean | undefined }) {
  const [name, setName] = useState('Field notes')
  const [details, setDetails] = useState(false)
  return (
    <Card pad="sm" gap="sm">
      <Menubar aria-label="Document commands" animated={animated} menus={[
        { id: 'file', label: 'File', icon: 'file', items: (
          <DropdownMenuItem onSelect={() => setName('Untitled draft')}>
            <Icon name="plus" /> New draft
          </DropdownMenuItem>
        ) },
        { id: 'edit', label: 'Edit', icon: 'rename', items: (
          <DropdownMenuItem onSelect={() => setName('Field notes')}>
            <Icon name="undo" /> Restore title
          </DropdownMenuItem>
        ) },
        { id: 'view', label: 'View', icon: 'layout', items: (
          <DropdownMenuItem onSelect={() => setDetails(!details)}>
            <Icon name="info" /> {details ? 'Hide details' : 'Show details'}
          </DropdownMenuItem>
        ) },
      ]} />
      <Text variant="strong" role="status">{name}</Text>
      {details ? <Text variant="note">Personal workspace</Text> : null}
    </Card>
  )
}

export function SearchableSelectExample({ animated }: { animated: boolean }) {
  return <Section id="searchable-select" title="SearchableSelect" icon="search" note="Choose a project from a searchable list." example={<ProjectPicker animated={animated} />} />
}

export function HoverCardExample({ animated }: { animated: boolean }) {
  return <Section id="hover-card" title="HoverCard" icon="info" note="Preview a contact by hovering, clicking, or pressing Enter on their name." example={<ContactPreview animated={animated} />} />
}

export function MenubarExample({ animated }: { animated: boolean }) {
  return <Section id="menubar" title="Menubar" icon="layout" unframed note="Open File, Edit or View. Use the horizontal arrows to move between menus." example={<DocumentMenus animated={animated} />} />
}

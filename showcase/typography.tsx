// The Font System in use across titles, controls, prose and code.
import { useState } from 'react'
import { FormField, ItemList, ItemRow, Prose } from '../src/components'
import { NavItem, NavList } from '../src/layout'
import { Column, Grid, Icon, Input, Section, Text } from '../src/primitives'
import { Section as ShowcaseSection } from './parts'

export function Typography() {
  const [place, setPlace] = useState<'overview' | 'settings'>('overview')
  return (
    <ShowcaseSection id="typography" title="Typography" icon="file" note="Instrument Sans is the default for interface text, titles and prose. Code uses a monospace font.">
      <Grid min="md" gap="xl">
        <Section title="Interface" icon={<Icon name="layout" />} gap="md">
          <Column gap="xs">
            <NavList aria-label="Icon and label pairing">
              <NavItem current={place === 'overview'} icon={<Icon name="layout" />} onClick={() => setPlace('overview')}>
                Overview
              </NavItem>
              <NavItem current={place === 'settings'} icon={<Icon name="settings" />} onClick={() => setPlace('settings')}>
                Settings
              </NavItem>
            </NavList>
            <Text variant="muted">The selected label is 14px at weight 500. Both icons are 16px with a 1.5px stroke.</Text>
          </Column>
          <ItemList aria-label="Project files">
            <ItemRow title="Release notes" description="Updated today" leading={<Icon name="file" />} />
          </ItemList>
          <FormField label="Project name">
            <Input defaultValue="Field notes" />
          </FormField>
        </Section>
        <Column gap="md" width="prose">
          <Prose>
            <h2>Reading</h2>
            <p>Keep the project’s shared plans and decisions in <em>Release notes</em>. Use <code>notes.md</code> for the detailed record.</p>
          </Prose>
          <Text variant="note" mono>git diff notes.md</Text>
        </Column>
      </Grid>
    </ShowcaseSection>
  )
}

// The Font System in use across titles, controls, prose and code.
import { useState } from 'react'
import { FormField, ItemList, ItemRow, Prose } from '../src/components'
import { DEFAULT_FONT, applyFont, type FontId } from '../src/index'
import { NavItem, NavList } from '../src/layout'
import { Column, Grid, Icon, Input, Section, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Section as ShowcaseSection } from './parts'

export function Typography() {
  const [place, setPlace] = useState<'overview' | 'settings'>('overview')
  const [font, setFont] = useState<FontId>(DEFAULT_FONT)
  const [stroke, setStroke] = useState('1.5')
  return (
    <ShowcaseSection id="typography" title="Typography" icon="file" note="Instrument Sans is the default for interface text, titles and prose. Code uses a monospace font.">
      <Grid min="md" gap="xl">
        <Section title="Interface" icon={<Icon name="layout" />} gap="md">
          <Column gap="sm">
            <Column gap="xs" align="start">
              <Text variant="strong">Preview font</Text>
              <ToggleGroup aria-label="Preview font" value={font} onValueChange={setFont} data-typography-font-choice="">
                <ToggleGroupItem value="instrument">Instrument Sans</ToggleGroupItem>
                <ToggleGroupItem value="plex">IBM Plex Sans</ToggleGroupItem>
                <ToggleGroupItem value="inter">Inter</ToggleGroupItem>
              </ToggleGroup>
            </Column>
            <Column gap="xs" align="start">
              <Text variant="strong">Icon stroke</Text>
              <ToggleGroup aria-label="Icon stroke" value={stroke} onValueChange={setStroke}>
                <ToggleGroupItem value="1.25">1.25 px</ToggleGroupItem>
                <ToggleGroupItem value="1.5">1.5 px</ToggleGroupItem>
                <ToggleGroupItem value="2">2 px</ToggleGroupItem>
              </ToggleGroup>
            </Column>
            <div ref={(node) => { if (node) applyFont(node, font, { iconStroke: Number(stroke) }) }}>
              <NavList aria-label="Icon and label pairing">
                <NavItem current={place === 'overview'} icon={<Icon name="layout" />} onClick={() => setPlace('overview')}>
                  Overview
                </NavItem>
                <NavItem current={place === 'settings'} icon={<Icon name="settings" />} onClick={() => setPlace('settings')}>
                  Settings
                </NavItem>
              </NavList>
            </div>
            <Text variant="muted">These settings apply to the navigation preview. Its 14 px labels use weight 500 when selected and 400 otherwise. Icons are 16 px with a {stroke} px stroke.</Text>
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

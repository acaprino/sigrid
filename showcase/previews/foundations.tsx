// Static thumbnails for the theme, token and motion reference demos.
import type { CSSProperties, ReactNode } from 'react'
import { DENSITIES, colorPalette, hueScale, namedTheme } from '../../src/index'
import { ChoicePreview, DensityChoice, LOOK_TEXT_BY_LANGUAGE, PaletteStrip, ThemeGallery } from '../../src/assemblies'
import { Disclosure, ItemList, ItemRow, SettingRow } from '../../src/components'
import { NavItem, NavList, ToolbarTab, ToolbarTabs } from '../../src/layout'
import {
  Badge, Button, Checkbox, Cluster, Column, Count, Heading, Icon, Input, Kbd,
  Switch, Text, ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'

const noop = () => {}
const blue = namedTheme({ id: 'preview-blue', label: 'Royal Blue', accent: 'blue' })
// design-check-ignore-next-line color-value: preview thumbnail seed colour
const redline = colorPalette({ id: 'preview-redline', label: 'Redline', color: '#e61e32', sidebar: 'scura', harmony: 'complementary' })
const teal = namedTheme({ id: 'preview-teal', label: 'Teal', accent: 'teal' })
const previewThemes = [redline, blue] as const
const scale = hueScale('blue', 'vivid', 'light')

export const foundationPreviews = {
  'themes-colors': (
    <div className="w-full">
      <Column gap="sm">
        <ThemeGallery themes={previewThemes} scheme="light" harmony="complementary" material="glass" label="Themes" selected={redline.id} onTheme={noop} />
        <div className="grid grid-cols-12 items-center py-0.5">
          {scale.steps.map((color, index) => (
            <span
              key={index}
              className={`block h-4 bg-(--sw) ${index === 8 ? 'z-10 scale-115 rounded-sm shadow-sm ring-1 ring-paper' : index === 0 ? 'rounded-s-sm' : index === 11 ? 'rounded-e-sm' : ''}`}
              style={{ '--sw': color } as CSSProperties}
            />
          ))}
        </div>
      </Column>
    </div>
  ),
  palettes: (
    <div className="w-full">
      <ChoicePreview kind="palette"><PaletteStrip pick={{ theme: blue, scheme: 'light' }} /></ChoicePreview>
      <ChoicePreview kind="palette"><PaletteStrip pick={{ theme: teal, scheme: 'dark' }} /></ChoicePreview>
    </div>
  ),
  tokens: (
    <Column gap="sm">
      <Heading size="small">Surface and ink</Heading>
      <Cluster gap="sm">
        <Badge variant="secondary">Selected</Badge>
        <Button size="xs">Save</Button>
      </Cluster>
      <Input aria-label="Field border" placeholder="Field border" />
    </Column>
  ),
  typography: (
    <Column gap="sm">
      <Heading size="section">Release notes</Heading>
      <Text variant="soft">Shared plans and decisions in one place.</Text>
      <Text variant="note" mono>notes.md</Text>
    </Column>
  ),
  'hue-scales': (
    <div className="w-full">
      <Column gap="sm">
        <Text variant="strong">Blue</Text>
        <div className="flex h-12 overflow-hidden rounded-md">
          {/* The scale itself is the content. The theme engine supplies all twelve steps. */}
          {scale.steps.map((color, index) => <span key={index} className="flex-1 bg-(--sw)" style={{ '--sw': color } as CSSProperties} />)}
        </div>
        <Cluster justify="between"><Text variant="note">Background</Text><Text variant="note">Ink</Text></Cluster>
      </Column>
    </div>
  ),
  'theme-hooks': (
    <Column gap="sm">
      <Cluster gap="sm">
        <Text variant="note">Default</Text>
        <Kbd>Ctrl</Kbd><Kbd>K</Kbd>
      </Cluster>
      <div data-keys="boxed" data-controls="strong">
        <Cluster gap="sm">
          <Text variant="note">Boxed</Text>
          <Kbd>Ctrl</Kbd><Kbd>K</Kbd>
        </Cluster>
      </div>
    </Column>
  ),
  'look-settings': (
    <div className="w-full">
      <DensityChoice densities={DENSITIES.slice(0, 2)} chosen="normal" onDensity={noop} text={LOOK_TEXT_BY_LANGUAGE.en.density} />
    </div>
  ),
  'motion-navigation': (
    <div className="w-full overflow-hidden rounded-lg bg-paper">
      <ToolbarTabs aria-label="Mailboxes" value="inbox" onValueChange={noop} scrollTopOnReselect={false}>
        <ToolbarTab value="inbox" icon={<Icon name="inbox" />}>Inbox</ToolbarTab>
        <ToolbarTab value="archive" icon={<Icon name="archive" />}>Archive</ToolbarTab>
      </ToolbarTabs>
      <Column pad="sm"><Text variant="note">Latest messages</Text></Column>
    </div>
  ),
  'sound-sets': (
    <div className="w-full">
      <Column gap="sm">
        <Cluster gap="sm"><Badge variant="secondary">Warm</Badge><Badge variant="outline">48 kHz WAV</Badge></Cluster>
        <SettingRow label="Action completed" control={<Button variant="outline" size="sm" tabIndex={-1}><Icon name="play" /> Listen</Button>} />
      </Column>
    </div>
  ),
  'motion-settings': (
    <div className="w-full">
      <Column gap="sm">
        <SettingRow label="Motion" control={<Switch checked aria-label="Motion" animated={false} />} />
        <ToggleGroup aria-label="Motion preset" value="calm" onValueChange={noop} animated={false}>
          <ToggleGroupItem value="calm">Calm</ToggleGroupItem>
          <ToggleGroupItem value="quiet">Quiet</ToggleGroupItem>
        </ToggleGroup>
      </Column>
    </div>
  ),
  'motion-feel': (
    <div className="w-full">
      <Column gap="md">
        <Cluster gap="sm"><Badge variant="secondary">Fluent</Badge><Badge variant="outline">1×</Badge></Cluster>
        <div className="flex justify-between rounded-md bg-paper-2 p-2">
          <span className="size-6 rounded-sm border border-input" />
          <span className="size-6 rounded-sm bg-primary" />
        </div>
      </Column>
    </div>
  ),
  'motion-open': (
    <div className="w-full">
      <Disclosure label="Advanced" defaultOpen animated={false}>
        <Column pad="sm"><Checkbox label="Remember this choice" defaultChecked animated={false} /></Column>
      </Disclosure>
    </div>
  ),
  'motion-surfaces': (
    <Column gap="sm">
      <Heading size="small">Rename folder</Heading>
      <Input aria-label="Folder name" defaultValue="Project notes" />
      <Cluster justify="end">
        <Button variant="ghost" size="xs">Cancel</Button>
        <Button size="xs">Save</Button>
      </Cluster>
    </Column>
  ),
  'motion-choices': (
    <Column gap="sm">
      <ToggleGroup aria-label="View" value="list" onValueChange={noop} animated={false}>
        <ToggleGroupItem value="list">List</ToggleGroupItem>
        <ToggleGroupItem value="board">Board</ToggleGroupItem>
      </ToggleGroup>
      <Checkbox label="Show completed" defaultChecked animated={false} />
    </Column>
  ),
  hover: (
    <div className="w-full">
      <NavList aria-label="Mail folders">
        <NavItem data-force="hover" icon={<Icon name="inbox" />}>Inbox</NavItem>
        <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
      </NavList>
    </div>
  ),
  'motion-pieces': (
    <div className="w-full">
      <ItemList aria-label="Inbox">
        <ItemRow title="Project update" leading={<Icon name="mail" />} end={<Count value={4} />} />
        <ItemRow title="Team notes" leading={<Icon name="mail" />} />
      </ItemList>
    </div>
  ),
} as const satisfies Record<string, ReactNode>

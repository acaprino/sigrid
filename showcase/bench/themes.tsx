// Isolated bench for all built-in Sigrid ThemePresets (`dreamdiver`, `neotokyo`, `margin`, `kinetic`, `ashfall`, `meridian`,
// `brera`, `andante`, `velina`, `lume`, `office-pro`) + `base`: exercises real tokens, fonts, radii, surfaces, and live state preservation.
import * as React from 'react'
import {
  Badge, Button, Card, Cluster, Column, Heading, Icon, Input, Select, Switch, Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Text,
} from '../../src/primitives'
import { CopyButton, Disclosure, FormField } from '../../src/components'
import { NavItem, NavList } from '../../src/layout'

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
]

export default function ThemesBench() {
  const [activeNav, setActiveNav] = React.useState('overview')
  const [activeTab, setActiveTab] = React.useState('summary')
  const [title, setTitle] = React.useState('Quarterly review')
  const [priority, setPriority] = React.useState<string>('normal')
  const [notify, setNotify] = React.useState(true)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Theme matrix specimen</Heading>
        <Text variant="muted" data-testid="themes-telemetry">
          nav:{activeNav} tab:{activeTab} priority:{priority} notify:{String(notify)}
        </Text>
      </Column>

      <NavList aria-label="Specimen sections">
        <NavItem icon={<Icon name="home" />} current={activeNav === 'overview'} onClick={() => setActiveNav('overview')}>
          Overview
        </NavItem>
        <NavItem actions={<CopyButton value="Inbox" label="Copy inbox name" />} icon={<Icon name="inbox" />} current={activeNav === 'inbox'} onClick={() => setActiveNav('inbox')}>
          Inbox
        </NavItem>
        <NavItem contextualActions={false} actions={<CopyButton value="Settings" label="Copy settings name" />} icon={<Icon name="settings" />} current={activeNav === 'settings'} onClick={() => setActiveNav('settings')}>
          Settings
        </NavItem>
      </NavList>

      <Disclosure label="Delivery" summary="Daily" defaultOpen>
        <Text>Every morning at nine</Text>
      </Disclosure>
      <Disclosure label="Archive" summary="30 days" summaryWhen="always" defaultOpen>
        <Text>Keep the latest month</Text>
      </Disclosure>

      <Card title="Project card" description="Representative surface for every theme preset." data-testid="theme-card">
        <Column gap="md">
          <Cluster gap="sm" wrap align="center">
            <Button data-testid="theme-primary-btn">Publish</Button>
            <Button variant="outline">Preview</Button>
            <Button variant="secondary">Duplicate</Button>
            <Badge tone="info">Active</Badge>
            <Badge tone="spot">Today</Badge>
          </Cluster>

          <FormField label="Project title">
            <Input
              aria-label="Project title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>

          <Cluster gap="md" wrap align="center">
            <Select
              aria-label="Priority"
              options={PRIORITIES}
              value={priority}
              onValueChange={setPriority}
            />
            <Switch checked={notify} onCheckedChange={setNotify}>
              Email alerts
            </Switch>
          </Cluster>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList aria-label="Specimen views">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="metrics">Metrics</TabsTrigger>
            </TabsList>
            <TabsContent value="summary">
              <Text>Summary view stays readable across every built-in theme and colour scheme.</Text>
            </TabsContent>
            <TabsContent value="metrics">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    <TableHead>Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>Completion</TableCell>
                    <TableCell>94%</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Response</TableCell>
                    <TableCell>142 ms</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </Column>
      </Card>
    </Column>
  )
}

// Compact visual examples for the primitives chapter of the showcase.
import type { ReactNode } from 'react'
import { MediaSample } from '../demos/media'
import { COLORS, usePhone } from '../../src'
import { FormField } from '../../src/components'
import {
  Avatar, Badge, Button, Card, Cell, Checkbox, Cluster, Column, Combobox, Dot, DropdownMenuShortcut, Heading, Icon,
  Input, Kbd, Loading, Logo, NumberField, PinInput, PopoverDescription, PopoverHeader, Progress, RadioGroup, RadioGroupItem,
  Select, Separator, Shortcut, Skeleton, Slider, SlideToConfirm, Sparkbars, Sparkline, Split, Swatches, Switch, Table,
  TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Text, Textarea,
  ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'

const keepSample = () => {}

function ShortcutPreview() {
  const phone = usePhone()
  return (
    <Card pad="sm" gap="sm">
      {phone ? <Text variant="soft" dir="auto">On desktop, Ctrl + K opens the command palette.</Text> : (
        <>
          <Split><Text>Find in page</Text><Shortcut keys={['Ctrl', 'F']} /></Split>
          <Split><Text>Command palette</Text><Shortcut keys={['Ctrl', 'K']} /></Split>
          <Split><Text>Close</Text><Kbd>Esc</Kbd></Split>
        </>
      )}
    </Card>
  )
}

/** One colour from each stretch of the palette, so the five read apart. */
const swatchColors = COLORS.filter((_, index) => index % 4 === 0)

export const primitivePreviews = {
  combobox: <Combobox aria-label="Assignee" options={[{ value: 'ada', label: 'Ada Lovelace' }]} value="ada" onValueChange={keepSample} />,
  sparkline: (
    <Cluster gap="md">
      <Sparkline values={[8, 14, 12, 21, 17, 26, 34]} label="Orders rose from 8 to 34" height={36} width={88} highlightLast />
      <Sparkbars values={[5, -3, 8, -2, 11, 14]} label="Net flow rose to 14" tone="success" negativeTone="danger" height={36} width={72} highlightLast />
    </Cluster>
  ),
  'rotary-dial': <MediaSample id="rotary-dial" preview />,
  'ruler-slider': <MediaSample id="ruler-slider" preview />,
  'wheel-picker': <MediaSample id="wheel-picker" preview />,
  'rating': <MediaSample id="rating" preview />,
  'motion-text': <MediaSample id="motion-text" preview />,
  'dot-matrix': <MediaSample id="dot-matrix" preview />,
  'milestone': <MediaSample id="milestone" preview />,
  'material-surface': <MediaSample id="material-surface" preview />,
  'voice-orb': <MediaSample id="voice-orb" preview />,
  'silk-stage': <MediaSample id="silk-stage" preview />,
  swatches: <Swatches label="Project colour" colors={swatchColors} value={swatchColors[0]!} onChange={keepSample} />,
  'number-field': <NumberField aria-label="Guests" min={1} max={12} value={2} onValueChange={keepSample} />,
  'pin-input': <PinInput label="Code" length={4} value="49" animated={false} onValueChange={keepSample} />,
  'slide-to-confirm': <div className="w-full"><SlideToConfirm label="Slide to confirm" animated={false} onConfirm={keepSample} /></div>,
  'frame-surface': (
    <Card pad="sm" gap="sm">
      <Heading size="card" level={3} icon={<Icon name="device" />}>Remote view</Heading>
      <Column gap="xs">
        <Skeleton width="70%" />
        <Skeleton width="95%" />
        <Skeleton width="90%" />
      </Column>
    </Card>
  ),
  button: (
    <Cluster justify="center">
      <Button size="sm"><Icon name="check" />Save changes</Button>
      <Button size="sm" variant="outline">Cancel</Button>
    </Cluster>
  ),
  'toggle-group': (
    <Cluster justify="center">
      <ToggleGroup aria-label="View" value="list" onValueChange={keepSample} animated={false}>
        <ToggleGroupItem value="list">List</ToggleGroupItem>
        <ToggleGroupItem value="board">Board</ToggleGroupItem>
        <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
      </ToggleGroup>
    </Cluster>
  ),
  checkbox: (
    <Column gap="xs" align="start">
      <Checkbox label="Include attachments" defaultChecked animated={false} />
      <Checkbox label="Send me a copy" animated={false} />
    </Column>
  ),
  switch: (
    <Column gap="md" align="start">
      <Switch defaultChecked animated={false}>Reminders</Switch>
      <Switch animated={false}>Daily summary</Switch>
    </Column>
  ),
  tabs: (
    <Tabs value="overview" onValueChange={keepSample} animated={false}>
      <TabsList aria-label="Project details">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <Text as="p" variant="soft" dir="auto">3 tasks are due this week.</Text>
      </TabsContent>
    </Tabs>
  ),
  input: (
    <Column gap="sm" width="prose">
      <FormField label="Project name">
        <Input defaultValue="Studio notes" readOnly />
      </FormField>
      <FormField label="Description">
        <Textarea defaultValue="Ideas for the next release." readOnly maxRows={2} />
      </FormField>
    </Column>
  ),
  select: (
    <Column gap="sm">
      <Text variant="note">Sort by</Text>
      <Select
        aria-label="Sort by"
        size="sm"
        options={[
          { value: 'latest', label: 'Most recent' },
          { value: 'oldest', label: 'Oldest first' },
        ]}
        value="latest"
        onValueChange={keepSample}
        animated={false}
      />
    </Column>
  ),
  radio: (
    <RadioGroup aria-label="File format" defaultValue="pdf" orientation="vertical">
      <RadioGroupItem value="pdf">PDF document</RadioGroupItem>
      <RadioGroupItem value="text">Plain text</RadioGroupItem>
    </RadioGroup>
  ),
  slider: (
    <Column gap="sm" width="prose">
      <Split>
        <Text variant="strong">Playback volume</Text>
        <Text mono>40%</Text>
      </Split>
      <Slider aria-label="Playback volume" min={0} max={100} value={40} formatValue={value => `${value}%`} onValueChange={keepSample} />
    </Column>
  ),
  menu: (
    <Card pad="sm" gap="sm">
      <Text variant="note">File actions</Text>
      <Split>
        <Cluster wrap={false}><Icon name="rename" /><Text>Rename</Text></Cluster>
        <DropdownMenuShortcut>F2</DropdownMenuShortcut>
      </Split>
      <Separator decorative />
      <Split>
        <Cluster wrap={false}><Icon name="copy" /><Text>Duplicate</Text></Cluster>
        <DropdownMenuShortcut>Ctrl+D</DropdownMenuShortcut>
      </Split>
    </Card>
  ),
  popover: (
    <Card pad="md" gap="sm">
      <PopoverHeader>
        <Heading size="small">Share link</Heading>
        <PopoverDescription>Anyone with the link can view.</PopoverDescription>
      </PopoverHeader>
      <Cluster><Button size="xs" variant="outline"><Icon name="copy" />Copy link</Button></Cluster>
    </Card>
  ),
  sheet: (
    <Cluster gap="sm" wrap={false} justify="end">
      <Column gap="xs" align="start">
        <Skeleton width={36} height={8} />
        <Skeleton width={24} height={8} />
        <Skeleton width={32} height={8} />
      </Column>
      <Card pad="sm" gap="sm">
        <Split><Heading size="small">Details</Heading><Icon name="close" /></Split>
        <Separator decorative />
        <Text variant="note">Project status</Text>
        <Cluster><Badge tone="success">Ready</Badge></Cluster>
      </Card>
    </Cluster>
  ),
  badge: (
    <Cluster justify="center">
      <Badge tone="success">Ready</Badge>
      <Badge tone="warning">Review</Badge>
      <Badge tone="spot">Due today</Badge>
    </Cluster>
  ),
  kbd: <ShortcutPreview />,
  progress: (
    <Column width="prose">
      <Card pad="lg" gap="md">
        <Split><Text variant="strong">Site survey.mov</Text><Text mono>40%</Text></Split>
        <Progress aria-label="Upload" value={40} />
        <Text variant="caption"><bdi>85 of 212 MB</bdi></Text>
      </Card>
    </Column>
  ),
  skeleton: (
    <Column width="prose">
      <Loading label="Loading conversation" immediate>
        <Column gap="md">
          <Cluster wrap={false}>
            <Skeleton shape="round" width={32} />
            <Cell grow>
              <Column gap="xs">
                <Skeleton width="70%" />
                <Skeleton width="46%" height={8} />
              </Column>
            </Cell>
          </Cluster>
          <Skeleton width="90%" height={8} />
          <Skeleton width="62%" height={8} />
        </Column>
      </Loading>
    </Column>
  ),
  composition: (
    <Card pad="md" gap="sm">
      <Heading size="small" icon={<Icon name="folder" />}>Project files</Heading>
      <Separator decorative />
      <Cluster gap="xs">
        <Dot tone="success" />
        <Text variant="note">Synced just now</Text>
      </Cluster>
    </Card>
  ),
  avatar: (
    <Cluster gap="lg" justify="center">
      <Avatar size="md" name="Ada Lovelace" />
    </Cluster>
  ),
  logo: (
    <Cluster justify="center">
      <Logo src="data:," icon="package" size="lg" name="Package registry" />
      <Column gap="xs">
        <Text variant="strong">Package registry</Text>
        <Text variant="note">Connected service</Text>
      </Column>
    </Cluster>
  ),
  layout: (
    <Column gap="sm" width="prose">
      <Split>
        <Heading size="small" icon={<Icon name="folder" />}>Workspace</Heading>
        <Badge><bdi>2 files</bdi></Badge>
      </Split>
      <Separator decorative />
      <Cluster wrap={false}>
        <Cell grow><Card pad="sm" gap="xs"><Icon name="file" /><Text variant="note">Brief</Text></Card></Cell>
        <Cell grow><Card pad="sm" gap="xs"><Icon name="file" /><Text variant="note">Notes</Text></Card></Cell>
      </Cluster>
    </Column>
  ),
  table: (
    <Table aria-label="Files">
      <TableHeader>
        <TableRow><TableHead>File</TableHead><TableHead align="end">Size</TableHead></TableRow>
      </TableHeader>
      <TableBody animated={false}>
        <TableRow key="brief"><TableCell>Brief.pdf</TableCell><TableCell align="end"><bdi>28 KB</bdi></TableCell></TableRow>
        <TableRow key="notes"><TableCell>Notes.md</TableCell><TableCell align="end"><bdi>4 KB</bdi></TableCell></TableRow>
      </TableBody>
    </Table>
  ),
} satisfies Record<string, ReactNode>

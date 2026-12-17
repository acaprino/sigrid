// Isolated bench for `DropdownMenu*` and `ContextMenu` (click & keyboard navigation skipping disabled items,
// header/label/separator/shortcut, checkbox & radio groups, nested submenu, Escape & outside-click dismissal,
// opt-in `animated` popup surface motion + viewport-edge flip, right-click & Shift+F10 context menu).
import * as React from 'react'
import {
  Avatar,
  Button,
  Card,
  Cluster,
  Column,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuHeader,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Heading,
  Icon,
  Separator,
  Split,
  Text,
} from '../../src/primitives'
import { ContextMenu, type ContextMenuEntry } from '../../src/components'

export default function DropdownMenuBench() {
  const [lastAction, setLastAction] = React.useState('none')
  const [showGrid, setShowGrid] = React.useState(false)
  const [showGuides, setShowGuides] = React.useState(true)
  const [sortBy, setSortBy] = React.useState('updated')
  const [contextAction, setContextAction] = React.useState('none')
  const [animatedAction, setAnimatedAction] = React.useState('none')

  const contextItems = React.useMemo<readonly ContextMenuEntry[]>(
    () => [
      { heading: 'Document' },
      { label: 'Rename file', icon: 'rename', shortcut: 'F2', onSelect: () => setContextAction('rename-file') },
      { label: 'Lock version', icon: 'lock', disabled: true, onSelect: () => setContextAction('lock-version') },
      {
        label: 'Move to',
        icon: 'move',
        items: [
          { label: 'Inbox', icon: 'inbox', onSelect: () => setContextAction('move-inbox') },
          { label: 'Shared folder', icon: 'folder', onSelect: () => setContextAction('move-shared') },
        ],
      },
      'separator',
      { label: 'Delete file', icon: 'delete', shortcut: 'Del', destructive: true, onSelect: () => setContextAction('delete-file') },
    ],
    [],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Dropdown menu bench</Heading>
        <Text variant="muted" data-testid="dropdown-menu-telemetry">
          action:{lastAction} grid:{String(showGrid)} guides:{String(showGuides)} sort:{sortBy} context:{contextAction} animated:{animatedAction}
        </Text>
      </Column>

      {/* Primary DropdownMenu covering header, labels, shortcuts, disabled item, checkboxes, radio group, submenu and destructive item */}
      <Column gap="sm">
        <Heading level={2}>Workspace menu</Heading>
        <Cluster gap="md" wrap>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Workspace menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuHeader
                leading={<Avatar name="Ada Lovelace" size="sm" decorative />}
                title="Ada Lovelace"
                lines={['@ada', 'ada@sigrid.test']}
              />
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem value="rename" onSelect={() => setLastAction('rename')}>
                  <Icon name="rename" />
                  Rename
                  <DropdownMenuShortcut>F2</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem value="archive" disabled onSelect={() => setLastAction('archive')}>
                  <Icon name="archive" />
                  Archive
                </DropdownMenuItem>
                <DropdownMenuItem value="duplicate" onSelect={() => setLastAction('duplicate')}>
                  <Icon name="copy" />
                  Duplicate
                  <DropdownMenuShortcut>Ctrl D</DropdownMenuShortcut>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>View</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                value="grid"
                checked={showGrid}
                onCheckedChange={(checked) => setShowGrid(Boolean(checked))}
                closeOnSelect={false}
              >
                <Icon name="layout" />
                Show grid
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                value="guides"
                checked={showGuides}
                onCheckedChange={(checked) => setShowGuides(Boolean(checked))}
                closeOnSelect={false}
              >
                <Icon name="column" />
                Show guides
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={sortBy} onValueChange={setSortBy}>
                <DropdownMenuRadioItem value="updated"><Icon name="history" />Last updated</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name"><Icon name="font" />Name</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="size"><Icon name="data" />File size</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Icon name="download" />
                  Export as
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem value="export-pdf" onSelect={() => setLastAction('export-pdf')}>
                    PDF document
                  </DropdownMenuItem>
                  <DropdownMenuItem value="export-csv" onSelect={() => setLastAction('export-csv')}>
                    CSV table
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem value="delete" variant="destructive" onSelect={() => setLastAction('delete')}>
                <Icon name="delete" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild hint="Quick actions">
              <Button variant="outline" size="icon" aria-label="Quick actions">
                <Icon name="more" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem value="quick-pin" onSelect={() => setLastAction('quick-pin')}>
                <Icon name="pin" />
                Pin workspace
              </DropdownMenuItem>
              <DropdownMenuItem value="quick-share" onSelect={() => setLastAction('quick-share')}>
                <Icon name="share" />
                Share workspace
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* ContextMenu around a card with actions, disabled entry, submenu, heading, separator and keyboard fallback */}
      <Column gap="sm">
        <Heading level={2}>Context menu</Heading>
        <ContextMenu label="Document actions" items={contextItems}>
          <Card pad="lg" gap="sm" data-testid="context-menu-target">
            <Split gap="md">
              <Column gap="xs">
                <Heading level={3}>Quarterly report</Heading>
                <Text variant="muted">
                  Right-click anywhere on this card or press Shift+F10 while focused inside to open document actions.
                </Text>
              </Column>
              <Button variant="outline" size="sm" onClick={() => setContextAction('direct-open')}>
                Inspect file
              </Button>
            </Split>
          </Card>
        </ContextMenu>
      </Column>

      <Separator decorative />

      {/* Animated popup surface motion and bottom/trailing viewport-edge collision flipping */}
      <Column gap="sm">
        <Heading level={2}>Animated popup and edge collision</Heading>
        <Text variant="muted">
          Opens below when room allows and flips above when placed near the bottom edge of the viewport.
        </Text>
        <Split gap="md">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Animated actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent animated align="start">
              <DropdownMenuItem value="anim-pin" onSelect={() => setAnimatedAction('pin')}>
                <Icon name="pin" />
                Pin item
              </DropdownMenuItem>
              <DropdownMenuItem value="anim-share" onSelect={() => setAnimatedAction('share')}>
                <Icon name="share" />
                Share link
              </DropdownMenuItem>
              <DropdownMenuItem value="anim-copy" onSelect={() => setAnimatedAction('copy')}>
                <Icon name="copy" />
                Copy reference
              </DropdownMenuItem>
              <DropdownMenuItem value="anim-archive" onSelect={() => setAnimatedAction('archive')}>
                <Icon name="archive" />
                Archive item
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Edge menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent animated align="end">
              <DropdownMenuItem value="edge-details" onSelect={() => setAnimatedAction('edge-details')}>
                Open details panel
              </DropdownMenuItem>
              <DropdownMenuItem value="edge-copy" onSelect={() => setAnimatedAction('edge-copy')}>
                Copy full workspace link
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Split>
      </Column>
    </Column>
  )
}

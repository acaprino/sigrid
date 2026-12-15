// Isolated bench for `SpeedDial` and `HoverCard` (Quick add up-fanning dial parity with `test/interaction.test.tsx`,
// secondary down-fanning dial with disabled + destructive items, animated motion opt-in, RTL end-alignment, HoverCard
// hover/grace-period/active/keyboard/Escape/interactive controls, and edge viewport positioning).
import * as React from 'react'
import { Avatar, Button, Cluster, Column, Heading, Separator, Split, Text } from '../../src/primitives'
import { HoverCard, SpeedDial, type SpeedDialItem } from '../../src/components'

export default function SpeedDialBench() {
  const [dialPicked, setDialPicked] = React.useState<string[]>([])
  const [downPicked, setDownPicked] = React.useState<string[]>([])
  const [hoverActions, setHoverActions] = React.useState<string[]>([])
  const [edgeClicks, setEdgeClicks] = React.useState(0)
  const [radial, setRadial] = React.useState(false)

  const recordQuick = React.useCallback((id: string) => {
    setDialPicked((prev) => [...prev, id])
  }, [])

  const recordDown = React.useCallback((id: string) => {
    setDownPicked((prev) => [...prev, id])
  }, [])

  const recordHover = React.useCallback((action: string) => {
    setHoverActions((prev) => [...prev, action])
  }, [])

  const quickItems = React.useMemo<readonly SpeedDialItem[]>(
    () => [
      { id: 'write', label: 'Write', icon: 'penTool', onSelect: () => recordQuick('write') },
      { id: 'voice', label: 'Voice note', icon: 'mic', onSelect: () => recordQuick('voice') },
    ],
    [recordQuick],
  )

  const downItems = React.useMemo<readonly SpeedDialItem[]>(
    () => [
      { id: 'note', label: 'New note', icon: 'file', onSelect: () => recordDown('note') },
      { id: 'locked', label: 'Locked item', icon: 'lock', disabled: true, onSelect: () => recordDown('locked') },
      { id: 'share', label: 'Share link', icon: 'share', onSelect: () => recordDown('share') },
      { id: 'delete', label: 'Delete draft', icon: 'delete', tone: 'destructive', onSelect: () => recordDown('delete') },
    ],
    [recordDown],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>SpeedDial and HoverCard bench</Heading>
        <Text variant="muted" data-testid="speed-dial-telemetry">
          quick:{dialPicked.join(',') || 'none'} down:{downPicked.join(',') || 'none'} hover:{hoverActions.join(',') || 'none'} edge:{edgeClicks}
        </Text>
      </Column>

      {/* Section 1: Primary up-fanning SpeedDial (exact parity with `test/interaction.test.tsx`).
          Placed at the trailing end via `Cluster justify="end"` so the `end-0` menu always opens inward in LTR and RTL,
          with only heading/text above so opening never overlaps sibling buttons. */}
      <Column gap="md">
        <Heading level={2}>Quick add speed dial</Heading>
        <Text variant="muted">
          Fans upward with animated spring motion and keeps its menu inside the stage at every width and writing direction.
        </Text>
        <Cluster justify="end" data-testid="quick-add-dial">
          <SpeedDial label="Quick add" animated items={quickItems} />
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Section 2: HoverCard (standard start-aligned contact preview + trailing edge-positioned preview). */}
      <Column gap="md">
        <Heading level={2}>Hover cards</Heading>
        <Split gap="md">
          <Cluster gap="md" wrap>
            <HoverCard
              label="Contact details"
              animated
              trigger={
                <Button variant="outline" size="sm">
                  Elena Vance
                </Button>
              }
            >
              <Column gap="sm">
                <Cluster gap="sm" wrap={false}>
                  <Avatar name="Elena Vance" size="sm" decorative />
                  <Column gap="xs">
                    <Text variant="strong">Elena Vance</Text>
                    <Text variant="muted">Design Systems Lead</Text>
                  </Column>
                </Cluster>
                <Text variant="muted">
                  Maintains tokens, overlays, and accessibility contracts across desktop and mobile.
                </Text>
                <Cluster gap="md" wrap>
                  <Button variant="outline" size="sm" onClick={() => recordHover('message')}>
                    Send message
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <a
                      href="#profile-elena"
                      onClick={(event) => {
                        event.preventDefault()
                        recordHover('profile')
                      }}
                    >
                      View profile
                    </a>
                  </Button>
                </Cluster>
              </Column>
            </HoverCard>
            <Button variant="ghost" size="sm" data-testid="outside-target">
              Outside focus target
            </Button>
          </Cluster>

          <HoverCard
            label="Edge preview"
            side="right"
            align="end"
            animated
            trigger={
              <Button variant="outline" size="sm">
                Edge card
              </Button>
            }
          >
            <Column gap="sm">
              <Text variant="strong">Anchored at the edge</Text>
              <Text variant="muted">
                Flips and clamps inside the viewport at desktop, narrow, mobile and RTL widths.
              </Text>
              <Cluster gap="md" wrap>
                <Button variant="outline" size="sm" onClick={() => setEdgeClicks((n) => n + 1)}>
                  Open summary
                </Button>
              </Cluster>
            </Column>
          </HoverCard>
        </Split>
      </Column>

      <Separator decorative />

      {/* Section 3: Secondary down-fanning SpeedDial (outline variant to obey R3 one-primary, includes disabled & destructive). */}
      <Column gap="md">
        <Heading level={2}>Downward and radial options</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={radial}
            onClick={() => setRadial((v) => !v)}
          >
            Radial layout
          </Button>
        </Cluster>
        <Cluster justify="end" data-testid="down-dial">
          <SpeedDial
            label="More actions"
            closeLabel="Close more actions"
            direction="down"
            radial={radial}
            variant="outline"
            animated
            items={downItems}
          />
        </Cluster>
      </Column>
    </Column>
  )
}

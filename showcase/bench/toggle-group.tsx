// Isolated bench for `ToggleGroup` and `ToggleGroupItem` (controlled single-choice non-deselectable group,
// `animated` sliding pill, `fill` equal-width row that auto-stacks to vertical orientation on narrow widths,
// icons + labels, disabled item, compact inline `FieldRow` wiring, and wide `data-fit="scroll"` overflow).
import * as React from 'react'
import {
  Button,
  Cluster,
  Column,
  Heading,
  Icon,
  Separator,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '../../src/primitives'
import { FieldGroup, FieldRow } from '../../src/components'

type Period = 'day' | 'week' | 'year'
type ViewMode = 'backlog' | 'kanban' | 'locked' | 'schedule'
type Priority = 'low' | 'med' | 'high'
type Milestone = 'overview' | 'timeline' | 'milestones' | 'deliverables' | 'archive'

export default function ToggleGroupBench() {
  const [period, setPeriod] = React.useState<Period>('week')
  const [periodChanges, setPeriodChanges] = React.useState(0)

  const [view, setView] = React.useState<ViewMode>('backlog')
  const [viewChanges, setViewChanges] = React.useState(0)

  const [priority, setPriority] = React.useState<Priority>('med')

  const [showScrollGroup, setShowScrollGroup] = React.useState(false)
  const [milestone, setMilestone] = React.useState<Milestone>('overview')

  const handlePeriodChange = React.useCallback((next: Period) => {
    setPeriod(next)
    setPeriodChanges((n) => n + 1)
  }, [])

  const handleViewChange = React.useCallback((next: ViewMode) => {
    setView(next)
    setViewChanges((n) => n + 1)
  }, [])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Toggle group bench</Heading>
        <Text variant="muted" data-testid="toggle-group-telemetry">
          period:{period} periodChanges:{periodChanges} view:{view} viewChanges:{viewChanges} priority:{priority} milestone:{milestone}
        </Text>
      </Column>

      {/* Default fit-content single-choice ToggleGroup with sliding highlight and external reset. */}
      <Column as="section" gap="md" data-testid="period-section">
        <Heading level={2}>Period</Heading>
        <ToggleGroup
          aria-label="Reporting period"
          value={period}
          onValueChange={handlePeriodChange}
          animated
        >
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
          <ToggleGroupItem value="year">Year</ToggleGroupItem>
        </ToggleGroup>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setPeriod('week')}>
            Reset period
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showScrollGroup}
            onClick={() => setShowScrollGroup((v) => !v)}
          >
            Wide scroll group
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Full-width `fill` group with icons, labels, and a disabled option: stacks vertically on narrow containers. */}
      <Column as="section" gap="md" data-testid="view-section">
        <Heading level={2}>Workspace view</Heading>
        <ToggleGroup
          aria-label="Workspace view"
          value={view}
          onValueChange={handleViewChange}
          fill
          animated
        >
          <ToggleGroupItem value="backlog">
            <Icon name="tasks" />
            Backlog
          </ToggleGroupItem>
          <ToggleGroupItem value="kanban">
            <Icon name="column" />
            Kanban
          </ToggleGroupItem>
          <ToggleGroupItem value="locked" disabled>
            <Icon name="lock" />
            Locked
          </ToggleGroupItem>
          <ToggleGroupItem value="schedule">
            <Icon name="calendarDays" />
            Schedule
          </ToggleGroupItem>
        </ToggleGroup>
      </Column>

      <Separator decorative />

      {/* Every item disabled: the group leaves the Tab order instead of being a stop with nothing to move to. */}
      <Column as="section" gap="md" data-testid="locked-section">
        <Heading level={2}>Locked scope</Heading>
        <ToggleGroup aria-label="Locked scope" value="team" onValueChange={() => {}}>
          <ToggleGroupItem value="team" disabled>Team</ToggleGroupItem>
          <ToggleGroupItem value="org" disabled>Organisation</ToggleGroupItem>
        </ToggleGroup>
      </Column>

      {/* Compact inline ToggleGroup inside FieldGroup / FieldRow with accessible help description. */}
      <Column as="section" gap="md" data-testid="field-row-section">
        <Heading level={2}>Inline field row</Heading>
        <FieldGroup label="Triage">
          <FieldRow label="Priority" help="Sets default triage urgency.">
            <ToggleGroup aria-label="Priority" value={priority} onValueChange={setPriority}>
              <ToggleGroupItem value="low">Low</ToggleGroupItem>
              <ToggleGroupItem value="med">Med</ToggleGroupItem>
              <ToggleGroupItem value="high">High</ToggleGroupItem>
            </ToggleGroup>
          </FieldRow>
        </FieldGroup>
      </Column>

      {showScrollGroup ? (
        <>
          <Separator decorative />
          <Column as="section" gap="md" data-testid="wide-scroll-section">
            <Heading level={2}>Wide scrolling group</Heading>
            <ToggleGroup
              aria-label="Project milestone"
              value={milestone}
              onValueChange={setMilestone}
              animated
            >
              <ToggleGroupItem value="overview">Overview</ToggleGroupItem>
              <ToggleGroupItem value="timeline">Timeline</ToggleGroupItem>
              <ToggleGroupItem value="milestones">Milestones</ToggleGroupItem>
              <ToggleGroupItem value="deliverables">Deliverables</ToggleGroupItem>
              <ToggleGroupItem value="archive">Archive</ToggleGroupItem>
            </ToggleGroup>
            <Cluster gap="sm" wrap>
              <Button variant="outline" size="sm" onClick={() => setMilestone('archive')}>
                Select Archive
              </Button>
            </Cluster>
          </Column>
        </>
      ) : null}
    </Column>
  )
}

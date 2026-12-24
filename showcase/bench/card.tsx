// Isolated bench for `Card`, `Picture`, `Thumbnail`, `DescriptionList`, `SettingRow`, `Badge`, `Avatar`, `Logo`,
// `Separator`, `Dot`, `Count`, `Metric`, `FocusCard`, and `PreviewCard`
// (covers every UI assertion from `test/card.test.tsx`, `Metric` formatted+interpolate, `Count showZero`,
// narrow-container wrapping, RTL, light/dark schemes, and mobile touch targets).
import * as React from 'react'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Count,
  Dot,
  Grid,
  Heading,
  Icon,
  Logo,
  Picture,
  Separator,
  Switch,
  Text,
  Thumbnail,
} from '../../src/primitives'
import { DescriptionList, FocusCard, ItemList, ItemRow, Metric, PreviewCard, SettingRow } from '../../src/components'
import { ToolbarSeparator } from '../../src/layout'

type PictureMode = 'placeholder' | 'valid' | 'unsafe'

const DISH_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#d8e3dc"/><circle cx="160" cy="120" r="64" fill="#6b8f71"/></svg>',
  )

const LOGO_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#2b4a80"/><circle cx="32" cy="32" r="16" fill="#ffffff"/></svg>',
  )

const LOGO_BROKEN_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#5b565e"/><rect x="20" y="20" width="24" height="24" fill="#ffffff"/></svg>',
  )

// Valid 1x1 PNG data URL accepted by `safeThumbnail` (`data:image/png;base64,...`).
const SAFE_THUMBNAIL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

export default function CardBench() {
  const [lunchClicks, setLunchClicks] = React.useState(0)
  const [expanded, setExpanded] = React.useState(false)
  const [expandChanges, setExpandChanges] = React.useState(0)
  const [taskDoneCount, setTaskDoneCount] = React.useState(0)

  const [pictureMode, setPictureMode] = React.useState<PictureMode>('placeholder')
  const pictureHostRef = React.useRef<HTMLDivElement>(null)
  const brokenLogoHostRef = React.useRef<HTMLSpanElement>(null)

  const [autoSave, setAutoSave] = React.useState(false)
  const [exportCount, setExportCount] = React.useState(0)
  const [advancedClicks, setAdvancedClicks] = React.useState(0)

  const [countVal, setCountVal] = React.useState(0)
  const [revenue, setRevenue] = React.useState(1000)

  const [focusRunning, setFocusRunning] = React.useState(false)
  const [focusSkips, setFocusSkips] = React.useState(0)
  const [previewOpens, setPreviewOpens] = React.useState(0)

  const pictureSrc =
    pictureMode === 'valid'
      ? DISH_SVG
      : pictureMode === 'unsafe'
        ? 'javascript:alert(1)'
        : null

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Card and surface bench</Heading>
        <Text variant="muted" data-testid="card-telemetry">
          lunch:{lunchClicks} expanded:{String(expanded)} expandChanges:{expandChanges} taskDone:{taskDoneCount} autoSave:{String(autoSave)} exports:{exportCount} advanced:{advancedClicks} count:{countVal} revenue:{revenue} focus:{focusRunning ? 'running' : 'idle'} skips:{focusSkips} preview:{previewOpens}
        </Text>
      </Column>

      {/* 1. Card variants & anatomy: plain, headed, clickable, linked, media top/start, expandable + spotlight. */}
      <Column gap="md" data-testid="cards-section">
        <Heading level={2}>Card anatomy and variants</Heading>

        <Card data-testid="card-plain">Kitchen renovation</Card>

        <Card
          data-testid="card-headed"
          title="Breakfast"
          level={2}
          description="Pancakes and yogurt"
          end="499 kcal"
        >
          Body
        </Card>

        {/* An end wider than the head goes under the title: the title is never squeezed to a letter per line. */}
        <div data-testid="card-wide-end-box" className="w-full max-w-60">
          <Card
            data-testid="card-wide-end"
            title="Vault"
            end={<Cluster gap="xs"><Button variant="outline" size="sm">Export archive</Button><Button variant="outline" size="sm">Share vault</Button></Cluster>}
          >
            Body
          </Card>
        </div>

        <Grid min="sm" gap="md" data-testid="cards-interactive">
          <Card
            data-testid="card-clickable"
            title="Lunch"
            end="420 kcal"
            onClick={() => setLunchClicks((n) => n + 1)}
          >
            Pasta
          </Card>
          {/* Earlier callers supplied the trailing chevron in the end slot. */}
          <Card data-testid="card-linked" title="Dinner" href="#dinner" end={<Icon name="chevron" />}>
            Salmon
          </Card>
        </Grid>

        <Grid min="sm" gap="md" data-testid="cards-media">
          <Card
            data-testid="card-media-top"
            media={<Picture src={DISH_SVG} alt="" />}
            title="Top"
          >
            Body
          </Card>
          <Card
            data-testid="card-media-start"
            media={<Picture src={DISH_SVG} alt="" />}
            mediaSide="start"
            title="Start"
          >
            Body
          </Card>
        </Grid>

        <Card
          data-testid="card-expandable"
          title="Mobile redesign"
          spotlight
          animated
          onExpandedChange={(next) => {
            setExpanded(next)
            setExpandChanges((n) => n + 1)
          }}
          expandable={
            <Cluster gap="md" align="center" wrap>
              <Button variant="outline" onClick={() => setTaskDoneCount((n) => n + 1)}>
                Mark task done
              </Button>
              <Text variant="note" data-testid="expandable-done-status">
                Completed: {taskDoneCount}
              </Text>
            </Cluster>
          }
        >
          Summary
        </Card>
      </Column>

      <Separator decorative />

      {/* 2. Picture & Thumbnail: placeholder, valid SVG with fit/focus, deterministic error fallback, unsafe URL guard. */}
      <Column gap="md" data-testid="media-section">
        <Heading level={2}>Picture and thumbnail</Heading>

        <Cluster gap="md" align="center" wrap>
          <div ref={pictureHostRef} data-testid="picture-host">
            <Picture
              src={pictureSrc}
              alt={pictureMode === 'unsafe' ? '' : 'The dish'}
              size="lg"
              fit={pictureMode === 'valid' ? 'contain' : 'cover'}
              focus={pictureMode === 'valid' ? [-1, 72] : undefined}
            />
          </div>
          <Cluster gap="md" wrap>
            <Button
              variant="outline"
              aria-pressed={pictureMode === 'placeholder'}
              onClick={() => setPictureMode('placeholder')}
            >
              Picture empty
            </Button>
            <Button
              variant="outline"
              aria-pressed={pictureMode === 'valid'}
              onClick={() => setPictureMode('valid')}
            >
              Picture valid
            </Button>
            <Button
              variant="outline"
              disabled={pictureMode !== 'valid'}
              onClick={() => {
                pictureHostRef.current?.querySelector('img')?.dispatchEvent(new Event('error'))
              }}
            >
              Simulate image error
            </Button>
            <Button
              variant="outline"
              aria-pressed={pictureMode === 'unsafe'}
              onClick={() => setPictureMode('unsafe')}
            >
              Picture unsafe
            </Button>
          </Cluster>
        </Cluster>

        <Cluster gap="md" align="center" wrap data-testid="thumbnail-row">
          <Cluster gap="xs" align="center" wrap={false} data-testid="thumbnail-safe">
            <Thumbnail src={SAFE_THUMBNAIL_PNG} kind="file" size="sheet" label="Invoice preview" />
            <Text variant="note">Safe PNG</Text>
          </Cluster>
          <Cluster gap="xs" align="center" wrap={false} data-testid="thumbnail-placeholder">
            <Thumbnail src={null} kind="email" size="row" label="Missing preview" />
            <Text variant="note">Null fallback</Text>
          </Cluster>
          <Cluster gap="xs" align="center" wrap={false} data-testid="thumbnail-unsafe">
            <Thumbnail src="javascript:alert(1)" kind="link" size="row" label="Unsafe preview" />
            <Text variant="note">Unsafe fallback</Text>
          </Cluster>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. DescriptionList (values="start" vs "end", data-selectable matrix) & Column/Text selectable propagation. */}
      <Column gap="md" data-testid="description-section">
        <Heading level={2}>Description list and selection</Heading>

        <Column gap="xs" data-testid="dl-start">
          <DescriptionList
            aria-label="Item facts"
            items={[
              { name: 'Level', value: 'High' },
              { name: 'Path', value: '/usr/local/bin', code: true },
              { name: 'Note', value: 'Copyable', selectable: true },
              { name: 'Tag', value: 'v1', code: true, selectable: false },
            ]}
          />
        </Column>

        <Column gap="xs" data-testid="dl-end">
          <DescriptionList
            aria-label="Nutrition facts"
            values="end"
            items={[
              { name: 'Banana', value: '100 g', note: '89 kcal' },
              { name: 'Rolled oats', value: '60 g', note: '228 kcal' },
            ]}
          />
        </Column>

        <Column selectable gap="xs" data-testid="selectable-column">
          <Text>Plain</Text>
          <Text selectable>Copyable</Text>
          <Text selectable={false}>Locked</Text>
          <Text mono>/etc/hosts</Text>
          <Text mono selectable={false}>LABEL</Text>
          <Column selectable={false} data-testid="locked-column">
            <Text>Inner locked</Text>
          </Column>
        </Column>
      </Column>

      <Separator decorative />

      {/* 4. SettingRow: Switch control, outline Button control (narrow wrap), and clickable navigation row. */}
      <Column gap="xs" data-testid="setting-row-section">
        <Heading level={2}>Setting rows</Heading>
        <SettingRow
          label="Auto-save drafts"
          description="Keep unfinished notes synced across sessions and narrow windows"
          control={
            <Switch
              aria-label="Auto-save drafts"
              checked={autoSave}
              onCheckedChange={setAutoSave}
            />
          }
        />
        <SettingRow
          label="Export workspace archive"
          description="Generate a portable JSON snapshot of every card, label and saved note"
          control={
            <Button variant="outline" onClick={() => setExportCount((n) => n + 1)}>
              Export now
            </Button>
          }
        />
        <SettingRow
          label="Advanced storage options"
          details={{ label: 'Cache use', summary: '32 MB', children: '12 files available offline' }}
          description="Inspect local cache limits and offline retention"
          onClick={() => setAdvancedClicks((n) => n + 1)}
        />
      </Column>

      <Separator decorative />

      {/* 5. Badge, Avatar, Logo, Separator, Dot, Count, and Metric (never nested inside a Card — R4). */}
      <Column gap="md" data-testid="displays-section">
        <Heading level={2}>Badges, identity, separators, dots, count and metric</Heading>

        <Cluster gap="sm" wrap data-testid="badges-group">
          <Badge>Neutral</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge tone="success">Active</Badge>
          <Badge tone="warning">Pending</Badge>
          <Badge tone="danger">Failed</Badge>
          <Badge tone="info">Beta</Badge>
          <Badge tone="spot">New</Badge>
        </Cluster>

        <Cluster gap="md" align="center" wrap data-testid="avatars-group">
          <Avatar name="Ada Lovelace" size="md" />
          <Avatar name="Grace Hopper" size="sm" />
          <Avatar name="Alan" size="xs" />
        </Cluster>

        <Cluster gap="md" align="center" wrap data-testid="logos-group">
          <Logo src={LOGO_SVG} name="Acme Cloud Small" size="sm" icon="package" />
          <Logo src={LOGO_SVG} name="Acme Cloud Medium" size="md" icon="package" />
          <Logo src={LOGO_SVG} name="Acme Cloud Large" size="lg" icon="package" />
          <span ref={brokenLogoHostRef} data-testid="logo-fallback-host">
            <Logo src={LOGO_BROKEN_SVG} name="Offline service" size="md" icon="globe" />
          </span>
          <Button
            variant="outline"
            onClick={() => {
              brokenLogoHostRef.current?.querySelector('img')?.dispatchEvent(new Event('error'))
            }}
          >
            Break logo
          </Button>
        </Cluster>

        <Column gap="sm" data-testid="separators-group">
          <Separator />
          <Separator decorative />
          <Separator label="Today" />
          <Separator label="Details" align="start" />
          <Cluster gap="sm" align="center" data-testid="vertical-separator-row">
            <Text variant="note">Alpha</Text>
            <ToolbarSeparator />
            <Text variant="note">Beta</Text>
          </Cluster>
        </Column>

        <Cluster gap="md" wrap data-testid="dots-group">
          <Cluster gap="xs" wrap={false}>
            <Dot tone="neutral" />
            <Text variant="note">Idle</Text>
          </Cluster>
          <Cluster gap="xs" wrap={false}>
            <Dot tone="accent" />
            <Text variant="note">Focused</Text>
          </Cluster>
          <Cluster gap="xs" wrap={false}>
            <Dot tone="success" />
            <Text variant="note">Healthy</Text>
          </Cluster>
          <Cluster gap="xs" wrap={false}>
            <Dot tone="warning" />
            <Text variant="note">Queued</Text>
          </Cluster>
          <Cluster gap="xs" wrap={false}>
            <Dot tone="danger" />
            <Text variant="note">Blocked</Text>
          </Cluster>
          <Cluster gap="xs" wrap={false}>
            <Dot tone="spot" />
            <Text variant="note">Updated</Text>
          </Cluster>
        </Cluster>

        <Cluster gap="md" align="center" wrap data-testid="count-group">
          <Cluster gap="xs" align="center" wrap={false} data-testid="count-show-zero">
            <Text variant="note">Inbox:</Text>
            <Count value={countVal} showZero label={(n) => (n === 1 ? 'item' : 'items')} />
          </Cluster>
          <Cluster gap="xs" align="center" wrap={false} data-testid="count-hide-zero">
            <Text variant="note">Hidden zero:</Text>
            <Count value={0} />
          </Cluster>
          <Button variant="outline" onClick={() => setCountVal((n) => n + 1)}>
            Increment count
          </Button>
          <Button variant="outline" onClick={() => setCountVal(0)}>
            Reset count
          </Button>
        </Cluster>

        <Column gap="sm" data-testid="metric-group">
          <Metric
            label="Revenue"
            value={revenue}
            rolling
            interpolate
            format={(n) => `€${Math.round(n)}`}
            delta={{ value: revenue === 1000 ? '+12%' : '+25%', direction: 'up' }}
            caption="vs last month"
          />
          <Cluster gap="md" wrap>
            <Button variant="outline" onClick={() => setRevenue(2500)}>
              Bump revenue
            </Button>
            <Button variant="outline" onClick={() => setRevenue(1000)}>
              Reset revenue
            </Button>
          </Cluster>
        </Column>
      </Column>

      <Separator decorative />

      {/* 6. FocusCard & PreviewCard outside any outer Card (R4) — FocusCard holds the ONLY solid button on the page (R3). */}
      <Column gap="md" data-testid="featured-cards-section">
        <Heading level={2}>Focus card and preview cards</Heading>

        <FocusCard
          aria-label="Current focus task"
          tone="soft"
          silk
          eyebrow="Up next"
          badge={focusRunning ? '24:59' : '25:00'}
          title="Finalize release notes for spring milestone"
          subtitle="Workspace · 25 min block · Quiet mode"
          actions={[
            {
              id: 'start',
              label: focusRunning ? 'Pause focus' : 'Start focus',
              icon: <Icon name={focusRunning ? 'pause' : 'play'} />,
              primary: true,
              pressed: focusRunning,
              onClick: () => setFocusRunning((v) => !v),
            },
            {
              id: 'skip',
              label: 'Skip',
              icon: <Icon name="skip" />,
              variant: 'outline',
              onClick: () => setFocusSkips((n) => n + 1),
            },
          ]}
        />

        <Grid min="sm" gap="md" data-testid="preview-cards-grid">
          <PreviewCard
            data-testid="preview-card-button"
            title="Journal layout"
            description="Daily entries with calm margins and quick capture"
            preview={<Badge tone="info">Template preview</Badge>}
            onClick={() => setPreviewOpens((n) => n + 1)}
          />
          <PreviewCard
            data-testid="preview-card-link"
            title="Release board"
            description="Structured milestones with timeline checkpoints"
            preview={<Badge tone="success">Board preview</Badge>}
            href="#preview-board"
          />
        </Grid>
      </Column>

      {/* 7. The one thing to do now as a row with its own controls (`ItemRow lead`), and a last action drawn as its icon alone. */}
      <Column gap="md" data-testid="lead-card-section">
        <Heading level={2}>Focus card with a lead row</Heading>
        <FocusCard
          aria-label="Now"
          silk
          eyebrow="Now"
          actions={[
            { id: 'later', label: 'Later', icon: null, onClick: () => setFocusSkips((n) => n + 1) },
            { id: 'timer', label: 'Start the timer', icon: <Icon name="focus" />, iconOnly: true, onClick: () => setFocusRunning((v) => !v) },
          ]}
        >
          <ItemList aria-label="Now">
            <ItemRow
              lead
              title="Send the quarterly report draft to the team before the meeting"
              facts={[{ text: '45 min' }, { text: 'Quarterly report', color: 'emerald' }, { text: '1 of 3 steps' }]}
              control={<Checkbox aria-label="Complete the report" />}
              onClick={() => setLunchClicks((n) => n + 1)}
            />
          </ItemList>
        </FocusCard>
      </Column>
    </Column>
  )
}

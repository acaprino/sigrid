// Isolated bench for `Ribbon` and `ToolRail` (multi-tab ribbon with tool groups, toggles, menus, disabled tab,
// direct Tab-into-tools path, end action & wrap toggle, dynamic tab fallback; vertical ToolRail with active tools,
// toggles, closed menus crossed smoothly by Up/Down arrows, submenu selection, Escape focus return, disabled skipping,
// narrow `[720, 360, 240]` scrolling/folding/wrapping, RTL and mobile touch).
import * as React from 'react'
import {
  Badge,
  Button,
  Card,
  Cell,
  Cluster,
  Column,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  Heading,
  Icon,
  Separator,
  Text,
} from '../../src/primitives'
import {
  Ribbon,
  ToolRail,
  ToolbarButton,
  ToolbarGroup,
  ToolbarMenu,
  ToolbarSeparator,
  type RibbonTab,
} from '../../src/layout'

type Mark = 'bold' | 'italic' | 'underline'

export default function RibbonToolRailBench() {
  // Ribbon state
  const [ribbonTab, setRibbonTab] = React.useState('home')
  const [marks, setMarks] = React.useState<readonly Mark[]>(['bold'])
  const [lastRibbonAction, setLastRibbonAction] = React.useState('none')
  const [trackChanges, setTrackChanges] = React.useState(false)
  const [wrapRibbon, setWrapRibbon] = React.useState(false)
  const [showEndAction, setShowEndAction] = React.useState(false)
  const [showReviewTab, setShowReviewTab] = React.useState(true)

  // ToolRail state
  const [activeTool, setActiveTool] = React.useState<'pen' | 'crop'>('pen')
  const [snapGrid, setSnapGrid] = React.useState(false)
  const [showLayers, setShowLayers] = React.useState(true)
  const [brushPreset, setBrushPreset] = React.useState('fine')
  const [layerPreset, setLayerPreset] = React.useState('flat')
  const [disabledHits, setDisabledHits] = React.useState(0)

  const toggleMark = React.useCallback((mark: Mark) => {
    setMarks((prev) => (prev.includes(mark) ? prev.filter((item) => item !== mark) : [...prev, mark]))
    setLastRibbonAction(`toggle-${mark}`)
  }, [])

  const resetRibbon = React.useCallback(() => {
    setMarks([])
    setTrackChanges(false)
    setLastRibbonAction('reset')
  }, [])

  const ribbonTabs: readonly RibbonTab[] = [
    {
      id: 'home',
      label: 'Home',
      tools: (
        <>
          <ToolbarGroup aria-label="Text formatting">
            <ToolbarButton
              label="Bold"
              icon={<Icon name="bold" />}
              pressed={marks.includes('bold')}
              onClick={() => toggleMark('bold')}
            />
            <ToolbarButton
              label="Italic"
              icon={<Icon name="italic" />}
              pressed={marks.includes('italic')}
              onClick={() => toggleMark('italic')}
            />
            <ToolbarButton
              label="Underline"
              icon={<Icon name="underline" />}
              pressed={marks.includes('underline')}
              onClick={() => toggleMark('underline')}
            />
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarGroup aria-label="Clipboard">
            <ToolbarButton
              label="Copy"
              icon={<Icon name="copy" />}
              onClick={() => setLastRibbonAction('copy')}
            >
              Copy
            </ToolbarButton>
            <ToolbarButton
              label="Cut"
              icon={<Icon name="scissors" />}
              onClick={() => setLastRibbonAction('cut')}
            >
              Cut
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarMenu label="Text preset" icon={<Icon name="layout" />} iconOnly>
            <DropdownMenuItem
              onSelect={() => {
                setMarks([])
                setLastRibbonAction('preset-plain')
              }}
            >
              Plain text
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                setMarks(['bold', 'italic'])
                setLastRibbonAction('preset-emphasis')
              }}
            >
              Emphasis
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                setMarks(['italic'])
                setLastRibbonAction('preset-quote')
              }}
            >
              Quote
            </DropdownMenuItem>
          </ToolbarMenu>
        </>
      ),
    },
    {
      id: 'insert',
      label: 'Insert',
      tools: (
        <>
          <ToolbarGroup aria-label="Insert elements">
            <ToolbarButton
              label="Insert link"
              icon={<Icon name="link" />}
              onClick={() => setLastRibbonAction('insert-link')}
            >
              Link
            </ToolbarButton>
            <ToolbarButton
              label="Insert image"
              icon={<Icon name="image" />}
              onClick={() => setLastRibbonAction('insert-image')}
            >
              Image
            </ToolbarButton>
            <ToolbarButton
              label="Insert note"
              icon={<Icon name="stickyNote" />}
              onClick={() => setLastRibbonAction('insert-note')}
            >
              Note
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarMenu label="Insert block" icon={<Icon name="plus" />} iconOnly>
            <DropdownMenuItem onSelect={() => setLastRibbonAction('block-callout')}>Callout</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setLastRibbonAction('block-code')}>Code block</DropdownMenuItem>
          </ToolbarMenu>
        </>
      ),
    },
    ...(showReviewTab
      ? [
          {
            id: 'review',
            label: 'Review',
            tools: (
              <ToolbarGroup aria-label="Review actions">
                <ToolbarButton
                  label="Add comment"
                  icon={<Icon name="comment" />}
                  onClick={() => setLastRibbonAction('add-comment')}
                >
                  Comment
                </ToolbarButton>
                <ToolbarButton
                  label="Track changes"
                  icon={<Icon name="flag" />}
                  pressed={trackChanges}
                  onClick={() => {
                    setTrackChanges((v) => !v)
                    setLastRibbonAction('toggle-track')
                  }}
                >
                  Track
                </ToolbarButton>
                <ToolbarButton
                  label="Approve draft"
                  icon={<Icon name="checkCircle" />}
                  onClick={() => setLastRibbonAction('approve')}
                >
                  Approve
                </ToolbarButton>
              </ToolbarGroup>
            ),
          } satisfies RibbonTab,
        ]
      : []),
    {
      id: 'lock',
      label: 'Lock',
      disabled: true,
      tools: (
        <ToolbarButton
          label="Unlock"
          icon={<Icon name="lock" />}
          onClick={() => setDisabledHits((n) => n + 1)}
        />
      ),
    },
  ]

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Ribbon and tool rail bench</Heading>
        <Text variant="muted" data-testid="ribbon-tool-rail-telemetry">
          {`tab:${ribbonTab} marks:${marks.length ? marks.join(',') : 'none'} ribbonAction:${lastRibbonAction} track:${String(trackChanges)} tool:${activeTool} snap:${String(snapGrid)} layers:${String(showLayers)} brush:${brushPreset} layerPreset:${layerPreset} disabledHits:${disabledHits}`}
        </Text>
      </Column>

      {/* 1. Ribbon: multi-tab toolbar with groups, menus, disabled tab, wrap & optional end action (zero solid buttons per R3). */}
      <Column as="section" gap="md" data-testid="ribbon-section">
        <Heading level={2}>Ribbon</Heading>
        <Ribbon
          aria-label="Document ribbon"
          tabs={ribbonTabs}
          value={ribbonTab}
          onValueChange={setRibbonTab}
          wrap={wrapRibbon}
          end={
            showEndAction ? (
              <Button variant="ghost" size="sm" onClick={resetRibbon}>
                Reset ribbon
              </Button>
            ) : undefined
          }
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={wrapRibbon}
            onClick={() => setWrapRibbon((v) => !v)}
          >
            Wrap tools
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showEndAction}
            onClick={() => setShowEndAction((v) => !v)}
          >
            Show end action
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={!showReviewTab}
            onClick={() => setShowReviewTab((v) => !v)}
          >
            {showReviewTab ? 'Hide review tab' : 'Show review tab'}
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 2. ToolRail: vertical action palette mixing menus (with submenu), active tools, toggles, and disabled items. */}
      <Column as="section" gap="md" data-testid="tool-rail-section">
        <Heading level={2}>Tool rail</Heading>
        <Cluster gap="md" align="start" wrap={false}>
          <ToolRail aria-label="Canvas tools">
            <ToolbarMenu label="Brush style" icon={<Icon name="paintbrush" />} iconOnly>
              <DropdownMenuItem onSelect={() => setBrushPreset('fine')}>Fine pen</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setBrushPreset('marker')}>Marker</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>Paper grain</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onSelect={() => setBrushPreset('smooth')}>Smooth grain</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setBrushPreset('rough')}>Rough grain</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </ToolbarMenu>
            <ToolbarButton
              label="Pen tool"
              icon={<Icon name="penTool" />}
              pressed={activeTool === 'pen'}
              onClick={() => setActiveTool('pen')}
            />
            <ToolbarButton
              label="Crop tool"
              icon={<Icon name="crop" />}
              pressed={activeTool === 'crop'}
              onClick={() => setActiveTool('crop')}
            />
            <ToolbarButton
              label="Snap grid"
              icon={<Icon name="layout" />}
              pressed={snapGrid}
              onClick={() => setSnapGrid((v) => !v)}
            />
            <ToolbarButton
              label="Show layers"
              icon={<Icon name="layers" />}
              pressed={showLayers}
              onClick={() => setShowLayers((v) => !v)}
            />
            <ToolbarMenu label="Locked presets" icon={<Icon name="lock" />} iconOnly disabled>
              <DropdownMenuItem onSelect={() => setDisabledHits((n) => n + 1)}>Locked preset</DropdownMenuItem>
            </ToolbarMenu>
            <ToolbarButton
              label="Disabled ruler"
              icon={<Icon name="sliders" />}
              disabled
              onClick={() => setDisabledHits((n) => n + 1)}
            />
            <ToolbarMenu label="Layer presets" icon={<Icon name="more" />} iconOnly>
              <DropdownMenuItem onSelect={() => setLayerPreset('flat')}>Flat view</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setLayerPreset('stacked')}>Stacked view</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setLayerPreset('outline')}>Outline view</DropdownMenuItem>
            </ToolbarMenu>
          </ToolRail>
          <Cell grow>
            <Card title="Canvas state" description="Active tool, toggles and menu selections from the vertical rail.">
              <Cluster gap="sm" wrap>
                <Badge variant="secondary">{`Tool: ${activeTool}`}</Badge>
                <Badge variant="outline">{`Brush: ${brushPreset}`}</Badge>
                <Badge variant="outline">{`View: ${layerPreset}`}</Badge>
              </Cluster>
              <Text variant="note">
                {`Snap grid: ${snapGrid ? 'on' : 'off'} · Layers: ${showLayers ? 'on' : 'off'}`}
              </Text>
            </Card>
          </Cell>
        </Cluster>
      </Column>
    </Column>
  )
}

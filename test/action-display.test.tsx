// ActionDisplay preference, theme dial, per-button overrides, R3 destructive verb protection, persistence and palette
// commands: `Button`, `CopyButton`, `ToolbarButton`, `ToolRail`, `ActionDisplayChoice`, `applyKeptActionDisplay`,
// `useKeptActionDisplay` and `useActionDisplayCommands`.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import {
  ACTION_DISPLAY_ATTR,
  ActionDisplayProvider,
  DEFAULT_ACTION_DISPLAY,
  ITALIAN_WORDS,
  WordsProvider,
  applyActionDisplay,
  applyTheme,
  applyThemePreset,
  colorPalette,
  extendTheme,
  isActionDisplay,
  resolveActionDisplay,
  type ActionDisplay,
} from '../src'
import { Button, Icon, Kbd } from '../src/primitives'
import { CopyButton } from '../src/components'
import { ToolRail, Toolbar, ToolbarButton } from '../src/layout'
import {
  ActionDisplayChoice,
  CommandPalette,
  CommandsProvider,
  applyKeptActionDisplay,
  useActionDisplayCommands,
  useKeptActionDisplay,
} from '../src/assemblies'
import { flush } from './helpers'

const root = document.documentElement
const storageKey = () => `action-display:${expect.getState().currentTestName ?? ''}`

afterEach(() => {
  cleanup()
  localStorage.clear()
  applyActionDisplay(root, null)
  applyThemePreset(root, null)
  for (const attr of ['data-theme', 'data-scheme', ACTION_DISPLAY_ATTR, 'style']) root.removeAttribute(attr)
})

test('resolveActionDisplay applies per-button override, R3 protection and default icons mode', () => {
  expect(DEFAULT_ACTION_DISPLAY).toBe('icons')
  expect(isActionDisplay('icons')).toBe(true)
  expect(isActionDisplay('both')).toBe(true)
  expect(isActionDisplay('labels')).toBe(true)
  expect(isActionDisplay('unknown')).toBe(false)

  expect(resolveActionDisplay(undefined, 'icons')).toBe('icons')
  expect(resolveActionDisplay(undefined, 'both')).toBe('both')
  expect(resolveActionDisplay(undefined, 'labels')).toBe('labels')

  // R3 protection keeps verb visible under inherited 'icons', while still respecting 'labels' and explicit overrides.
  expect(resolveActionDisplay(undefined, 'icons', { protectLabel: true })).toBe('both')
  expect(resolveActionDisplay(undefined, 'both', { protectLabel: true })).toBe('both')
  expect(resolveActionDisplay(undefined, 'labels', { protectLabel: true })).toBe('labels')
  expect(resolveActionDisplay('icons', 'both', { protectLabel: true })).toBe('icons')
  expect(resolveActionDisplay('labels', 'icons')).toBe('labels')
})

test('Button with semantic icon defaults to square icon with aria-label and adapts across modes and per-button overrides', () => {
  const view = render(
    <ActionDisplayProvider value="icons">
      <Button variant="ghost" size="xs" icon={<Icon name="check" />}>Done</Button>
      <Button variant="ghost" size="xs" icon={<Icon name="close" />}>Remove</Button>
      <Button variant="ghost" size="xs" icon={<Icon name="check" />} actionDisplay="both">Always both</Button>
      <Button variant="destructive" size="sm" icon={<Icon name="delete" />}>Delete file</Button>
      <Button variant="destructive" size="sm" icon={<Icon name="delete" />} actionDisplay="icons">Force icon delete</Button>
      <Button variant="outline" size="sm" hold icon={<Icon name="send" />}>Hold to send</Button>
      <Button variant="outline" size="sm">Plain text</Button>
    </ActionDisplayProvider>,
  )

  const done = screen.getByRole('button', { name: 'Done' })
  expect(done.getAttribute('data-action-display')).toBe('icons')
  expect(done.getAttribute('data-size')).toBe('icon-xs')
  expect(done.textContent?.trim()).toBe('')
  expect(done.querySelector('svg')).not.toBeNull()

  const remove = screen.getByRole('button', { name: 'Remove' })
  expect(remove.getAttribute('data-action-display')).toBe('icons')
  expect(remove.getAttribute('data-size')).toBe('icon-xs')

  // Per-button override wins over inherited 'icons'.
  const pinned = screen.getByRole('button', { name: 'Always both' })
  expect(pinned.getAttribute('data-action-display')).toBe('both')
  expect(pinned.getAttribute('data-size')).toBe('xs')
  expect(pinned.textContent).toContain('Always both')
  expect(pinned.querySelector('svg')).not.toBeNull()

  // Destructive and hold buttons keep their verb label under inherited 'icons' (R3).
  const del = screen.getByRole('button', { name: 'Delete file' })
  expect(del.getAttribute('data-action-display')).toBe('both')
  expect(del.textContent).toContain('Delete file')
  expect(del.querySelector('svg')).not.toBeNull()

  const hold = screen.getByRole('button', { name: 'Hold to send' })
  expect(hold.getAttribute('data-action-display')).toBe('both')
  expect(hold.textContent).toContain('Hold to send')

  // Explicit per-button override still works on destructive buttons.
  const forceDel = screen.getByRole('button', { name: 'Force icon delete' })
  expect(forceDel.getAttribute('data-action-display')).toBe('icons')
  expect(forceDel.getAttribute('data-size')).toBe('icon-sm')
  expect(forceDel.textContent?.trim()).toBe('')

  // Plain buttons without semantic `icon` stay unchanged.
  const plain = screen.getByRole('button', { name: 'Plain text' })
  expect(plain.getAttribute('data-action-display')).toBeNull()
  expect(plain.textContent).toBe('Plain text')

  // Switch provider to 'both' and 'labels'.
  view.rerender(
    <ActionDisplayProvider value="both">
      <Button variant="ghost" size="xs" icon={<Icon name="check" />}>Done</Button>
      <Button variant="ghost" size="xs" icon={<Icon name="close" />} actionDisplay="labels">Remove</Button>
    </ActionDisplayProvider>,
  )
  const doneBoth = screen.getByRole('button', { name: 'Done' })
  expect(doneBoth.getAttribute('data-action-display')).toBe('both')
  expect(doneBoth.getAttribute('data-icon-side')).toBe('start')
  expect(doneBoth.textContent).toContain('Done')
  expect(doneBoth.querySelector('svg')).not.toBeNull()

  const removeLabels = screen.getByRole('button', { name: 'Remove' })
  expect(removeLabels.getAttribute('data-action-display')).toBe('labels')
  expect(removeLabels.textContent).toContain('Remove')
  expect(removeLabels.querySelector('svg')).toBeNull()

  view.rerender(
    <ActionDisplayProvider value="labels">
      <Button variant="ghost" size="xs" icon={<Icon name="check" />}>Done</Button>
      <Button variant="destructive" size="sm" icon={<Icon name="delete" />}>Delete file</Button>
    </ActionDisplayProvider>,
  )
  const doneLabels = screen.getByRole('button', { name: 'Done' })
  expect(doneLabels.getAttribute('data-action-display')).toBe('labels')
  expect(doneLabels.textContent).toBe('Done')
  expect(doneLabels.querySelector('svg')).toBeNull()

  const delLabels = screen.getByRole('button', { name: 'Delete file' })
  expect(delLabels.getAttribute('data-action-display')).toBe('labels')
  expect(delLabels.textContent).toBe('Delete file')
  expect(delLabels.querySelector('svg')).toBeNull()
})

test('Button with semantic icon and Kbd extracts clean accessible label without key hint text', () => {
  render(
    <ActionDisplayProvider value="icons">
      <Button variant="ghost" size="sm" icon={<Icon name="check" />}>
        Done <Kbd>D</Kbd>
      </Button>
    </ActionDisplayProvider>,
  )
  const btn = screen.getByRole('button', { name: 'Done' })
  expect(btn.getAttribute('aria-label')).toBe('Done')
  expect(btn.getAttribute('data-action-display')).toBe('icons')
})

test('CopyButton and ToolbarButton follow ActionDisplay while respecting local overrides and ToolRail defaults', () => {
  const view = render(
    <ActionDisplayProvider value="icons">
      <CopyButton value="abc" label="Copy token" />
      <CopyButton value="abc" label="Copy pinned" showLabel />
      <Toolbar aria-label="Tools">
        <ToolbarButton label="Bold" icon={<Icon name="bold" />} />
        <ToolbarButton variant="quiet" label="Search" icon={<Icon name="search" />}>Search</ToolbarButton>
      </Toolbar>
      <ToolRail aria-label="Canvas tools">
        <ToolbarButton label="Crop" icon={<Icon name="crop" />} />
      </ToolRail>
    </ActionDisplayProvider>,
  )

  expect(screen.getByRole('button', { name: 'Copy token' }).getAttribute('data-action-display')).toBe('icons')
  expect(screen.getByRole('button', { name: 'Copy token' }).textContent?.trim()).toBe('')
  expect(screen.getByRole('button', { name: 'Copy pinned' }).getAttribute('data-action-display')).toBe('both')
  expect(screen.getByRole('button', { name: 'Copy pinned' }).textContent).toContain('Copy pinned')

  expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('data-action-display')).toBe('icons')
  expect(screen.getByRole('button', { name: 'Search' }).getAttribute('data-action-display')).toBe('both')
  expect(screen.getByRole('button', { name: 'Crop' }).getAttribute('data-action-display')).toBe('icons')

  view.rerender(
    <ActionDisplayProvider value="labels">
      <CopyButton value="abc" label="Copy token" />
      <CopyButton value="abc" label="Copy icon" actionDisplay="icons" />
      <Toolbar aria-label="Tools">
        <ToolbarButton label="Bold" icon={<Icon name="bold" />} />
      </Toolbar>
      <ToolRail aria-label="Canvas tools">
        <ToolbarButton label="Crop" icon={<Icon name="crop" />} />
        <ToolbarButton label="Crop labelled" icon={<Icon name="crop" />} actionDisplay="labels" />
      </ToolRail>
    </ActionDisplayProvider>,
  )

  const copyLabels = screen.getByRole('button', { name: 'Copy token' })
  expect(copyLabels.getAttribute('data-action-display')).toBe('labels')
  expect(copyLabels.textContent).toContain('Copy token')
  expect(copyLabels.querySelector('svg')).toBeNull()

  const copyIcon = screen.getByRole('button', { name: 'Copy icon' })
  expect(copyIcon.getAttribute('data-action-display')).toBe('icons')
  expect(copyIcon.querySelector('svg')).not.toBeNull()

  const boldLabels = screen.getByRole('button', { name: 'Bold' })
  expect(boldLabels.getAttribute('data-action-display')).toBe('labels')
  expect(boldLabels.textContent).toContain('Bold')
  expect(boldLabels.querySelector('svg')).toBeNull()

  // ToolRail keeps icons by default while allowing per-button override.
  expect(screen.getByRole('button', { name: 'Crop' }).getAttribute('data-action-display')).toBe('icons')
  expect(screen.getByRole('button', { name: 'Crop labelled' }).getAttribute('data-action-display')).toBe('labels')
})

test('theme look.actionDisplay sets the default without clobbering an explicit user preference', () => {
  const themeBoth = extendTheme('ashfall', { look: { actionDisplay: 'both' } })
  applyThemePreset(root, themeBoth, { scheme: 'light' })
  expect(root.getAttribute(ACTION_DISPLAY_ATTR)).toBe('both')

  render(<Button variant="ghost" size="xs" icon={<Icon name="check" />}>Done</Button>)
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('both')

  // User sets explicit 'labels': switching to a different theme must preserve the user's preference.
  act(() => applyActionDisplay(root, 'labels'))
  expect(root.getAttribute(ACTION_DISPLAY_ATTR)).toBe('labels')
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('labels')

  const paletteIcons = colorPalette({ id: 'own', label: 'Own', color: '#006398', actionDisplay: 'icons' })
  act(() => applyTheme(root, { theme: paletteIcons, scheme: 'light' }))
  expect(root.getAttribute(ACTION_DISPLAY_ATTR)).toBe('labels')
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('labels')

  // Clearing the user override falls back to the active theme default.
  act(() => applyActionDisplay(root, null))
  expect(root.getAttribute(ACTION_DISPLAY_ATTR)).toBeNull()
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('icons')
})

test('useKeptActionDisplay, ActionDisplayChoice and useActionDisplayCommands persist and update live controls in EN and IT', async () => {
  const key = storageKey()
  localStorage.setItem(key, 'both')
  expect(applyKeptActionDisplay({ storageKey: key })).toBe('both')
  expect(root.getAttribute(ACTION_DISPLAY_ATTR)).toBe('both')

  function Harness() {
    const [mode, setMode] = useKeptActionDisplay({ storageKey: key })
    useActionDisplayCommands({ storageKey: key })
    return (
      <>
        <ActionDisplayChoice value={mode} onChange={(next: ActionDisplay) => setMode(next)} />
        <Button variant="ghost" size="xs" icon={<Icon name="check" />}>Done</Button>
      </>
    )
  }

  render(
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider>
        <Harness />
        <CommandPalette />
      </CommandsProvider>
    </WordsProvider>,
  )

  // Initial choice loaded from storage ('both') and Italian choice cards rendered.
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('both')
  const labelsCard = screen.getByRole('radio', { name: /Solo testo/i })
  fireEvent.click(labelsCard)
  expect(localStorage.getItem(key)).toBe('labels')
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('labels')

  // CommandPalette switches back to icons-only and persists.
  fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })
  await flush()
  fireEvent.click(screen.getByRole('option', { name: 'Tasti solo icone' }))
  await flush()
  expect(localStorage.getItem(key)).toBe('icons')
  expect(screen.getByRole('button', { name: 'Done' }).getAttribute('data-action-display')).toBe('icons')
})

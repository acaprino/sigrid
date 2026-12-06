// Multi-icon pack contract: `SIGRID_ICONS` is the default, `LUCIDE_ICONS` (`@acaprino/sigrid/icons-lucide`) is an
// optional 24px outline pack selected at the app root via `IconProvider`. Both `<Icon name="…" />` and every built-in
// control's chrome (chevrons, checks, magnifiers, item kinds) switch together while preserving `data-glyph` stroke
// hooks, `Button` optical padding (`isGlyph`), empty-slot fallback and accessible semantics.
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { CHROME_GLYPH_NAMES, IconProvider, SIGRID_ICONS, kindIcon, useIconPack } from '../src/index'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { isGlyph } from '../src/internal/glyph'
import { Button, ICON_NAMES, Icon, ProgressRing, Select } from '../src/primitives'
import { SearchField } from '../src/components'
import { settle } from './helpers'

function PackBadge() {
  const pack = useIconPack()
  return <output>{pack.id}</output>
}

function FileKindSample() {
  const Glyph = kindIcon('file')
  return <Glyph aria-label="file kind" />
}

describe('icon packs and IconProvider', () => {
  test('SIGRID_ICONS and LUCIDE_ICONS map every meaning and chrome glyph, switch Icon and preserve Button optical padding', () => {
    for (const pack of [SIGRID_ICONS, LUCIDE_ICONS]) {
      expect(Object.keys(pack.icons).sort()).toEqual([...ICON_NAMES].sort())
      expect(Object.keys(pack.chrome).sort()).toEqual([...CHROME_GLYPH_NAMES].sort())
      for (const name of ICON_NAMES) expect(isGlyph(pack.icons[name]), `${pack.id}.${name}`).toBe(true)
      for (const key of CHROME_GLYPH_NAMES) expect(isGlyph(pack.chrome[key]), `${pack.id}.chrome.${key}`).toBe(true)
    }

    const { rerender } = render(
      <>
        <PackBadge />
        <Button>
          <Icon name="settings" />
          Settings
        </Button>
        <Button>
          <Icon name="not-a-real-icon" />
          Fallback
        </Button>
      </>,
    )

    expect(screen.getByRole('status').textContent).toBe('sigrid')
    const sigridBtn = screen.getByRole('button', { name: 'Settings' })
    expect(sigridBtn.getAttribute('data-icon-side')).toBe('start')
    const sigridMarkup = sigridBtn.innerHTML
    expect(sigridBtn.innerHTML).toContain('data-glyph=""')
    expect(screen.getByRole('button', { name: 'Fallback' }).innerHTML).toContain('data-icon-empty=""')

    rerender(
      <IconProvider pack={LUCIDE_ICONS}>
        <PackBadge />
        <Button>
          <Icon name="settings" />
          Settings
        </Button>
        <IconProvider pack={SIGRID_ICONS}>
          <Button>
            <Icon name="settings" />
            Nested Sigrid
          </Button>
        </IconProvider>
      </IconProvider>,
    )

    expect(screen.getByRole('status').textContent).toBe('lucide')
    const lucideBtn = screen.getByRole('button', { name: 'Settings' })
    expect(lucideBtn.getAttribute('data-icon-side')).toBe('start')
    expect(lucideBtn.innerHTML).toContain('data-glyph=""')
    expect(lucideBtn.innerHTML).not.toBe(sigridMarkup)
    expect(screen.getByRole('button', { name: 'Nested Sigrid' }).innerHTML).toBe(sigridMarkup.replace('Settings', 'Nested Sigrid'))
  })

  test('internal toolkit controls (Select, SearchField, ProgressRing, kindIcon) follow IconProvider', () => {
    const view = (
      <>
        <Select aria-label="View" options={[{ value: 'a', label: 'Alpha' }]} value="a" onValueChange={() => {}} />
        <SearchField aria-label="Filter items" value="" onValueChange={() => {}} />
        <ProgressRing aria-label="Upload" value={100} />
        <FileKindSample />
      </>
    )

    const { rerender } = render(view)
    const sigridSelect = screen.getByRole('combobox', { name: 'View' }).innerHTML
    const sigridSearch = screen.getByRole('searchbox', { name: 'Filter items' }).parentElement!.innerHTML
    const sigridRing = screen.getByRole('progressbar', { name: 'Upload' }).innerHTML
    const sigridKind = screen.getByLabelText('file kind').innerHTML

    rerender(<IconProvider pack={LUCIDE_ICONS}>{view}</IconProvider>)
    const lucideSelect = screen.getByRole('combobox', { name: 'View' }).innerHTML
    const lucideSearch = screen.getByRole('searchbox', { name: 'Filter items' }).parentElement!.innerHTML
    const lucideRing = screen.getByRole('progressbar', { name: 'Upload' }).innerHTML
    const lucideKind = screen.getByLabelText('file kind').innerHTML

    expect(lucideSearch).not.toBe(sigridSearch)
    expect(lucideRing).not.toBe(sigridRing)
    expect(lucideKind).not.toBe(sigridKind)
    expect(lucideSelect).toContain('data-glyph=""')
    expect(lucideRing).toContain('data-glyph=""')
    // Both SigridIcons and Lucide draw ChevronDown as `m6 9 6 6 6-6`; confirm Select's trigger still reads from context.
    rerender(
      <IconProvider pack={{ ...LUCIDE_ICONS, chrome: { ...LUCIDE_ICONS.chrome, chevronDown: LUCIDE_ICONS.chrome.chevronUp } }}>
        {view}
      </IconProvider>,
    )
    expect(screen.getByRole('combobox', { name: 'View' }).innerHTML).not.toBe(sigridSelect)
  })

  test('portaled Select options inherit IconProvider and keep selection behavior', async () => {
    let selected = 'a'
    const { rerender } = render(
      <IconProvider pack={LUCIDE_ICONS}>
        <Select
          aria-label="Choose pack item"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
          value={selected}
          onValueChange={(next) => {
            selected = next
          }}
        />
      </IconProvider>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Choose pack item' })
    fireEvent.click(trigger)
    await settle()

    const alphaOption = screen.getByRole('option', { name: 'Alpha' })
    expect(alphaOption.innerHTML).toContain('data-icon="check"')
    // Lucide check uses `M20 6 9 17l-5-5`, distinct from SigridIcons' curved check path.
    expect(alphaOption.innerHTML).toContain('M20 6 9 17l-5-5')

    fireEvent.click(screen.getByRole('option', { name: 'Beta' }))
    await settle()
    expect(selected).toBe('b')

    rerender(
      <IconProvider pack={SIGRID_ICONS}>
        <Select
          aria-label="Choose pack item"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
          value="b"
          onValueChange={() => {}}
        />
      </IconProvider>,
    )
    expect(screen.getByRole('combobox', { name: 'Choose pack item' }).textContent).toContain('Beta')
  })
})

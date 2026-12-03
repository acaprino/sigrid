// Standalone navigation form components (`Rail`, `Drawer`, `DrawerButton always`, `BottomTabs`, `BottomTab`):
// roles, states, selection, search filtering, keyboard navigation and narrow/wide independence.
// How they look and move is checked in a browser.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { AppShell, BottomTab, BottomTabs, Drawer, DrawerButton, NavItem, Rail, SidebarGroup, TitleBar, Toolbar } from '../src/layout'
import { flush } from './helpers'

afterEach(() => vi.unstubAllGlobals())

describe('Rail', () => {
  test('renders named navigation rows with aria-current, header, footer, and hides end counts on the rail', () => {
    const onSelect = vi.fn()
    render(
      <Rail aria-label="Main rail" header={<span>Logo</span>} footer={<span>Account</span>}>
        <NavItem icon={<svg />} current end={<span>5</span>} description="Unread" onClick={() => onSelect('inbox')}>
          Inbox
        </NavItem>
        <NavItem icon={<svg />} onClick={() => onSelect('tasks')}>
          Tasks
        </NavItem>
      </Rail>,
    )
    const nav = screen.getByRole('navigation', { name: 'Main rail' })
    expect(within(nav).getByRole('button', { name: 'Inbox' }).getAttribute('aria-current')).toBe('page')
    // End counts and descriptions are not rendered in rail form, keeping accessible names clean.
    expect(within(nav).getByRole('button', { name: 'Inbox' }).textContent).toBe('Inbox')
    expect(screen.queryByText('Unread')).toBeNull()
    expect(screen.getByText('Logo')).toBeTruthy()
    expect(screen.getByText('Account')).toBeTruthy()
    fireEvent.click(within(nav).getByRole('button', { name: 'Tasks' }))
    expect(onSelect).toHaveBeenLastCalledWith('tasks')
  })

  test('stays an inline rail even on narrow viewports where Sidebar would become a drawer', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(width < 860px)', media: query, addEventListener() {}, removeEventListener() {} }))
    render(
      <Rail aria-label="Compact rail">
        <NavItem icon={<svg />} current>
          Inbox
        </NavItem>
      </Rail>,
    )
    expect(screen.getByRole('navigation', { name: 'Compact rail' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('is included in AppShell F6 region cycling', () => {
    render(
      <AppShell
        contentLabel="Work"
        titleBar={
          <TitleBar>
            <Toolbar aria-label="Bar">
              <button type="button">Action</button>
            </Toolbar>
          </TitleBar>
        }
        sidebar={
          <Rail aria-label="Places">
            <NavItem icon={<svg />} current>
              Inbox
            </NavItem>
          </Rail>
        }
      >
        <button type="button">Content button</button>
      </AppShell>,
    )
    const action = screen.getByRole('button', { name: 'Action' })
    action.focus()
    fireEvent.keyDown(action, { key: 'F6' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Inbox' }))
  })
})

describe('Drawer', () => {
  function DrawerHarness({ initialOpen = false }: { initialOpen?: boolean }) {
    const [open, setOpen] = useState(initialOpen)
    const [place, setPlace] = useState('inbox')
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Trigger
        </button>
        <p data-testid="place">{place}</p>
        <Drawer aria-label="App places" open={open} onOpenChange={setOpen} search header={<p>Workspace</p>} footer={<p>Ada</p>}>
          <SidebarGroup label="Main">
            <NavItem icon={<svg />} current={place === 'inbox'} onClick={() => setPlace('inbox')}>
              Inbox
            </NavItem>
            <NavItem icon={<svg />} current={place === 'tasks'} onClick={() => setPlace('tasks')}>
              Tasks
            </NavItem>
          </SidebarGroup>
          <SidebarGroup label="Archive" collapsible defaultOpen={false}>
            <NavItem icon={<svg />} current={place === 'old'} onClick={() => setPlace('old')}>
              Old mail
            </NavItem>
            <NavItem icon={<svg />} disabled onClick={() => setPlace('locked')}>
              Locked
            </NavItem>
          </SidebarGroup>
        </Drawer>
      </>
    )
  }

  test('stays closed until opened, renders as a dialog at any width, and closes when a place is chosen', async () => {
    render(<DrawerHarness />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Trigger' }))
    await flush()
    const dialog = screen.getByRole('dialog', { name: 'App places' })
    expect(within(dialog).getByRole('navigation', { name: 'App places' })).toBeTruthy()
    expect(within(dialog).getByText('Workspace')).toBeTruthy()
    expect(within(dialog).getByText('Ada')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tasks' }))
    await flush()
    expect(screen.getByTestId('place').textContent).toBe('tasks')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('filters rows with search, expands collapsed matches, and announces empty results', async () => {
    render(<DrawerHarness initialOpen />)
    await flush()
    const dialog = screen.getByRole('dialog', { name: 'App places' })
    const search = within(dialog).getByRole('searchbox', { name: 'Search the menu' })
    fireEvent.change(search, { target: { value: 'OLD' } })
    const visibleItems = () =>
      within(dialog)
        .queryAllByRole('button')
        .filter((b) => b.getAttribute('data-slot') === 'nav-item' && !b.closest('[hidden]'))
        .map((b) => b.textContent)
    expect(visibleItems()).toEqual(['Old mail'])
    fireEvent.change(search, { target: { value: 'zzzz' } })
    expect(visibleItems()).toEqual([])
    expect(within(dialog).getByRole('status').textContent).toBe('No results')
  })

  test('resets search query when closed and reopened, ignores disabled rows, and closes on Escape', async () => {
    render(<DrawerHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Trigger' }))
    let dialog = await screen.findByRole('dialog', { name: 'App places' })
    await flush()
    const search = within(dialog).getByRole('searchbox', { name: 'Search the menu' }) as HTMLInputElement
    fireEvent.change(search, { target: { value: 'Locked' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Locked' }))
    await flush()
    // Clicking a disabled row keeps the drawer open and does not change place.
    expect(screen.getByRole('dialog', { name: 'App places' })).toBeTruthy()
    expect(screen.getByTestId('place').textContent).toBe('inbox')

    // Escape closes the drawer.
    fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    // Reopening starts with a cleared search box so all places are visible again.
    fireEvent.click(screen.getByRole('button', { name: 'Trigger' }))
    dialog = await screen.findByRole('dialog', { name: 'App places' })
    await flush()
    expect((within(dialog).getByRole('searchbox', { name: 'Search the menu' }) as HTMLInputElement).value).toBe('')
    expect(within(dialog).getByRole('button', { name: 'Inbox' })).toBeTruthy()
    expect(within(dialog).getByRole('button', { name: 'Tasks' })).toBeTruthy()
  })

  test('DrawerButton with always renders at wide widths and invokes onOpen', () => {
    const onOpen = vi.fn()
    render(
      <AppShell
        contentLabel="Work"
        titleBar={
          <TitleBar>
            <Toolbar aria-label="Bar">
              <DrawerButton onOpen={onOpen} label="Narrow only" />
              <DrawerButton always onOpen={onOpen} label="Always open" />
            </Toolbar>
          </TitleBar>
        }
      >
        <p>Body</p>
      </AppShell>,
    )
    expect(screen.queryByRole('button', { name: 'Narrow only' })).toBeNull()
    const alwaysBtn = screen.getByRole('button', { name: 'Always open' })
    fireEvent.click(alwaysBtn)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})

describe('BottomTabs', () => {
  function BottomHarness() {
    const [value, setValue] = useState('home')
    return (
      <>
        <p data-testid="current">{value}</p>
        <BottomTabs aria-label="Primary places" value={value} onValueChange={setValue}>
          <BottomTab value="home" icon={<svg />}>
            Home
          </BottomTab>
          <BottomTab value="orders" icon={<svg />}>
            Orders
          </BottomTab>
          <BottomTab value="locked" icon={<svg />} disabled>
            Locked
          </BottomTab>
        </BottomTabs>
      </>
    )
  }

  test('marks the active tab with aria-current, exposes a single navigation landmark, switches on click, and ignores disabled tabs', () => {
    render(<BottomHarness />)
    const nav = screen.getByRole('navigation', { name: 'Primary places' })
    expect(within(nav).queryByRole('toolbar')).toBeNull()
    expect(within(nav).queryByRole('group')).toBeNull()
    const home = within(nav).getByRole('button', { name: 'Home' })
    const orders = within(nav).getByRole('button', { name: 'Orders' })
    const locked = within(nav).getByRole('button', { name: 'Locked' })
    expect(home.getAttribute('aria-current')).toBe('page')
    expect(orders.getAttribute('aria-current')).toBeNull()
    expect(locked.getAttribute('aria-disabled')).toBe('true')

    fireEvent.click(locked)
    expect(screen.getByTestId('current').textContent).toBe('home')

    fireEvent.click(orders)
    expect(screen.getByTestId('current').textContent).toBe('orders')
    expect(orders.getAttribute('aria-current')).toBe('page')
    expect(home.getAttribute('aria-current')).toBeNull()
  })

  test('supports single-Tab-stop roving arrow, Home and End keyboard navigation', () => {
    render(<BottomHarness />)
    const nav = screen.getByRole('navigation', { name: 'Primary places' })
    const home = within(nav).getByRole('button', { name: 'Home' })
    const orders = within(nav).getByRole('button', { name: 'Orders' })
    const locked = within(nav).getByRole('button', { name: 'Locked' })

    home.focus()
    fireEvent.keyDown(home, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(orders)
    fireEvent.keyDown(orders, { key: 'End' })
    expect(document.activeElement).toBe(locked)
    fireEvent.keyDown(locked, { key: 'Home' })
    expect(document.activeElement).toBe(home)
  })

  test('tapping the active tab fires onReselect and scrolls AppShell content back to top', () => {
    const onReselect = vi.fn()
    const scrollTo = vi.fn()
    render(
      <AppShell
        contentLabel="Work"
        bottomBar={
          <BottomTabs aria-label="Primary places" value="home" onValueChange={() => {}} onReselect={onReselect}>
            <BottomTab value="home" icon={<svg />}>
              Home
            </BottomTab>
            <BottomTab value="orders" icon={<svg />}>
              Orders
            </BottomTab>
          </BottomTabs>
        }
      >
        <p>Long list</p>
      </AppShell>,
    )
    const content = document.querySelector<HTMLElement>('[data-slot="app-shell-content"]')!
    Object.defineProperty(content, 'scrollTop', { value: 240, configurable: true })
    content.scrollTo = scrollTo

    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    expect(onReselect).toHaveBeenCalledWith('home')
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
  })
})

import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../src/icons"
import { PillBar } from "../src/layout/pill-bar"

afterEach(() => {
  vi.useRealTimers()
})

const ITEMS = [
  { value: "capture", label: "Capture", count: 3 },
  { value: "today", label: "Today", count: 5 },
  { value: "all", label: "All" },
] as const

describe("PillBar primaryAction", () => {
  it("runs primaryAction.onClick on a short tap without opening the secondary menu", () => {
    const onPrimary = vi.fn()
    const onWrite = vi.fn()
    render(
      <PillBar
        aria-label="Steps"
        items={ITEMS}
        value="today"
        onValueChange={() => {}}
        primaryAction={{
          label: "Dictate",
          icon: <Icon name="mic" />,
          onClick: onPrimary,
          menu: [{ id: "write", label: "Write task", onSelect: onWrite }],
        }}
      />,
    )

    const button = screen.getByRole("button", { name: "Dictate" })
    fireEvent.pointerDown(button, { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerUp(button)
    fireEvent.click(button)

    expect(onPrimary).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("menu")).toBeNull()
    expect(onWrite).not.toHaveBeenCalled()
  })

  it("opens the floating secondary menu on long-press and suppresses the trailing click", () => {
    vi.useFakeTimers()
    const onPrimary = vi.fn()
    const onWrite = vi.fn()
    const onNote = vi.fn()
    render(
      <PillBar
        aria-label="Steps"
        items={ITEMS}
        value="today"
        onValueChange={() => {}}
        primaryAction={{
          label: "Dictate",
          closeLabel: "Close actions",
          icon: <Icon name="mic" />,
          onClick: onPrimary,
          holdMs: 350,
          menuLabel: "Quick capture",
          menu: [
            { id: "write", label: "Write task", onSelect: onWrite },
            { id: "note", label: "New note", onSelect: onNote },
          ],
        }}
      />,
    )

    const button = screen.getByRole("button", { name: "Dictate" })
    fireEvent.pointerDown(button, { button: 0, clientX: 20, clientY: 20 })
    act(() => {
      vi.advanceTimersByTime(360)
    })
    fireEvent.pointerUp(button)
    fireEvent.click(button)

    expect(onPrimary).not.toHaveBeenCalled()
    expect(screen.getByRole("menu", { name: "Quick capture" })).toBeTruthy()
    fireEvent.click(screen.getByRole("menuitem", { name: "Write task" }))
    expect(onWrite).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("menu")).toBeNull()
  })

  it("opens on contextmenu or keyboard ArrowUp and closes on Escape", () => {
    const onPrimary = vi.fn()
    render(
      <PillBar
        aria-label="Steps"
        items={ITEMS}
        value="today"
        onValueChange={() => {}}
        primaryAction={{
          label: "Dictate",
          icon: <Icon name="mic" />,
          onClick: onPrimary,
          menu: [{ id: "write", label: "Write task", onSelect: () => {} }],
        }}
      />,
    )

    const button = screen.getByRole("button", { name: "Dictate" })
    fireEvent.contextMenu(button)
    expect(screen.getByRole("menu")).toBeTruthy()

    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).toBeNull()
    expect(document.activeElement).toBe(button)
  })

  it("keeps the secondary menu open when native contextmenu fires right after long-press and lets the viewport backdrop close it", () => {
    vi.useFakeTimers()
    const onPrimary = vi.fn()
    render(
      <PillBar
        aria-label="Steps"
        items={ITEMS}
        value="today"
        onValueChange={() => {}}
        primaryAction={{
          label: "Dictate",
          icon: <Icon name="mic" />,
          onClick: onPrimary,
          holdMs: 380,
          menuLabel: "Quick capture",
          menu: [{ id: "write", label: "Write task", onSelect: () => {} }],
        }}
      />,
    )

    const button = screen.getByRole("button", { name: "Dictate" })
    fireEvent.pointerDown(button, { button: 0, clientX: 16, clientY: 16 })
    act(() => {
      vi.advanceTimersByTime(380)
    })
    // Android Chrome / WebView fires a native contextmenu ~500ms into a hold; it must not toggle the menu back shut.
    fireEvent.contextMenu(button)
    fireEvent.pointerUp(button)
    fireEvent.click(button)

    expect(onPrimary).not.toHaveBeenCalled()
    expect(screen.getByRole("menu", { name: "Quick capture" })).toBeTruthy()
    const backdrop = document.querySelector<HTMLElement>('[data-slot="pill-bar-menu-backdrop"]')!
    expect(backdrop.className.split(" ")).toEqual(expect.arrayContaining(["fixed", "inset-0"]))
    fireEvent.click(backdrop)
    expect(screen.queryByRole("menu")).toBeNull()
  })

  it("recovers from a cancelled long-press without swallowing the next tap", () => {
    vi.useFakeTimers()
    const onPrimary = vi.fn()
    render(
      <PillBar
        aria-label="Steps"
        items={ITEMS}
        value="today"
        onValueChange={() => {}}
        primaryAction={{
          label: "Dictate",
          icon: <Icon name="mic" />,
          onClick: onPrimary,
          holdMs: 380,
          menu: [{ id: "write", label: "Write task", onSelect: () => {} }],
        }}
      />,
    )

    const button = screen.getByRole("button", { name: "Dictate" })
    fireEvent.pointerDown(button, { button: 0, clientX: 16, clientY: 16 })
    act(() => {
      vi.advanceTimersByTime(380)
    })
    fireEvent.pointerCancel(button)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("menu")).toBeNull()

    fireEvent.click(button)
    expect(onPrimary).toHaveBeenCalledTimes(1)
  })

  it("supports ArrowUp/ArrowDown/Home/End keyboard navigation skipping disabled items, Tab close, and soft active step tint", () => {
    vi.useFakeTimers()
    const onWrite = vi.fn()
    const onFile = vi.fn()
    render(
      <PillBar
        aria-label="Steps"
        items={ITEMS}
        value="today"
        onValueChange={() => {}}
        primaryAction={{
          label: "Dictate",
          icon: <Icon name="mic" />,
          onClick: () => {},
          menu: [
            { id: "write", label: "Write task", onSelect: onWrite },
            { id: "blocked", label: "Unavailable", onSelect: () => {}, disabled: true },
            { id: "file", label: "Photo or file", onSelect: onFile },
          ],
        }}
      />,
    )

    const nav = screen.getByRole("navigation", { name: "Steps" })
    expect(nav.hasAttribute("data-has-primary")).toBe(true)
    const activeStep = screen.getByRole("button", { name: /^Today/ })
    expect(activeStep.getAttribute("aria-current")).toBe("page")
    expect(activeStep.className.split(" ")).toContain("text-selected-ink")

    const button = screen.getByRole("button", { name: "Dictate" })
    button.focus()
    fireEvent.keyDown(button, { key: "ArrowUp" })
    act(() => {
      vi.advanceTimersByTime(32)
    })
    const writeItem = screen.getByRole("menuitem", { name: "Write task" })
    const fileItem = screen.getByRole("menuitem", { name: "Photo or file" })
    expect(document.activeElement).toBe(fileItem)

    fireEvent.keyDown(fileItem, { key: "ArrowUp" })
    expect(document.activeElement).toBe(writeItem)
    fireEvent.keyDown(writeItem, { key: "End" })
    expect(document.activeElement).toBe(fileItem)
    fireEvent.keyDown(fileItem, { key: "Home" })
    expect(document.activeElement).toBe(writeItem)

    fireEvent.keyDown(writeItem, { key: "Tab" })
    expect(screen.queryByRole("menu")).toBeNull()

    fireEvent.keyDown(button, { key: "ArrowDown" })
    act(() => {
      vi.advanceTimersByTime(32)
    })
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Write task" }))
  })
})

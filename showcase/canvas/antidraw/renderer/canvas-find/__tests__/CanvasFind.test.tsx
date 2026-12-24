// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ReactFlowProvider } from "@xyflow/react";
import { CommandsProvider } from "@acaprino/sigrid/assemblies";
import type { FindableFrame } from "../ComponentSearch";

// ⌘F (Ctrl+F here: jsdom isn't a Mac) opens the find, from the canvas. Typing
// and ↓ / ↑ only move the highlight; ↵ (or a click) selects it and goes to it,
// as a jump, not a flight. Esc, Close, or a click outside it, closes it and the
// query is kept.

const focus = vi.fn();
vi.mock("@/renderer/canvas/Canvas", () => ({ useFocusComponent: () => focus }));
const select = vi.fn();
const focusFrame = vi.fn();
vi.mock("@/renderer/canvas-edit/frame-focus", () => ({
  selectFrames: (_: unknown, names: string[]) => select(names),
  focusFrame: (_: unknown, name: string | null) => focusFrame(name),
}));

const { CanvasFind } = await import("../CanvasFind");

const COMPONENTS = ["PricingCard", "HeroSection", "ProfileCard", "CheckoutForm"].map((name) => ({ name }));

let root: Root;
let host: HTMLElement;

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Element.prototype.scrollIntoView = () => {};
  vi.useFakeTimers();
  for (const mock of [focus, select, focusFrame]) mock.mockClear();
  document.body.innerHTML = `<div id="root" class="react-flow" tabindex="-1"></div>`;
  host = document.getElementById("root")!;
  root = createRoot(host);
  await render(COMPONENTS);
});

const render = (components: FindableFrame[], keysOff = false) =>
  act(async () =>
    root.render(
      <CommandsProvider>
        <ReactFlowProvider>
          <CanvasFind components={components} keysOff={keysOff} />
        </ReactFlowProvider>
      </CommandsProvider>,
    ),
  );

afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
});

const input = () => host.querySelector("input");
const key = (target: EventTarget, init: KeyboardEventInit) =>
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
  });
const ctrlF = (init: KeyboardEventInit = {}) => key(host, { code: "KeyF", key: "f", ctrlKey: true, ...init });
const type = (text: string) =>
  act(() => {
    const el = input()!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
const rows = () => [...host.querySelectorAll("[data-find-name]")].map((b) => b.textContent);
const details = () => [...host.querySelectorAll("[data-i]")].map((b) => b.querySelector("[data-find-detail]")?.textContent ?? null);
const wentTo = () => focus.mock.calls.map(([name, opts]) => `${name} ${JSON.stringify(opts)}`);

const highlighted = () => host.querySelector('[data-i][aria-selected="true"]')?.textContent;
const bright = () => [...host.querySelectorAll("[data-i] mark")].map((s) => s.textContent);

it("opens with the focus in the field and its text selected", () => {
  ctrlF();
  type("card");
  key(input()!, { key: "Escape" });
  ctrlF();
  expect(document.activeElement).toBe(input());
  expect([input()!.selectionStart, input()!.selectionEnd]).toEqual([0, 4]);
});

it("opens on Ctrl+F, moves the highlight with the arrows, and goes only on Enter or a click", () => {
  expect(input()).toBeNull();
  ctrlF();
  expect(input()).not.toBeNull();

  type("card");
  expect(rows()).toEqual(["PricingCard", "ProfileCard"]);
  act(() => vi.advanceTimersByTime(1000));
  expect(highlighted()).toBe("PricingCard");

  key(input()!, { key: "ArrowDown" });
  expect(highlighted()).toBe("ProfileCard");
  key(input()!, { key: "ArrowDown" });
  expect(highlighted()).toBe("PricingCard");
  key(input()!, { key: "ArrowUp" });
  expect(highlighted()).toBe("ProfileCard");
  expect(focus).not.toHaveBeenCalled();

  key(input()!, { key: "Enter" });
  act(() => host.querySelector<HTMLElement>('[data-i="0"]')!.click());
  expect(wentTo()).toEqual(['ProfileCard {"duration":0}', 'PricingCard {"duration":0}']);
});

it("closes on Escape and opens again with the last query", () => {
  ctrlF();
  type("chf");
  expect(rows()).toEqual(["CheckoutForm"]);

  key(input()!, { key: "Escape" });
  expect(input()).toBeNull();

  ctrlF();
  expect(input()!.value).toBe("chf");
  expect(rows()).toEqual(["CheckoutForm"]);
});

it("closes on a click outside it, not inside, and keeps the query", () => {
  const outside = document.body.appendChild(document.createElement("div"));
  const down = (target: Element) =>
    act(() => {
      target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    });
  ctrlF();
  type("card");

  down(input()!);
  down(host.querySelector("[data-i]")!);
  expect(input()).not.toBeNull();

  down(outside);
  expect(input()).toBeNull();

  ctrlF();
  expect(input()!.value).toBe("card");
});

it("closes on a click into a frame, which only shows as the window's blur", () => {
  const frame = document.body.appendChild(document.createElement("iframe"));
  ctrlF();

  act(() => {
    window.dispatchEvent(new Event("blur"));
    vi.runAllTimers();
  });
  expect(input()).not.toBeNull(); // the window left for another app: stays

  act(() => {
    frame.focus();
    window.dispatchEvent(new Event("blur"));
    vi.runAllTimers();
  });
  expect(input()).toBeNull();
});

it("on Ctrl+F while open, puts the focus back in the field with its text selected", () => {
  ctrlF();
  type("card");
  // From its own field, from its button, and from the canvas.
  for (const from of [input()!, closeButton(), host]) {
    from.focus();
    input()!.setSelectionRange(0, 0);
    key(from, { code: "KeyF", key: "f", ctrlKey: true });
    expect(document.activeElement).toBe(input());
    expect([input()!.selectionStart, input()!.selectionEnd]).toEqual([0, 4]);
  }
});

it("opens on Ctrl+F on the canvas only: not from the page, not with Shift or Alt, not on Meta off a Mac, not with its keys off", async () => {
  key(document.body, { code: "KeyF", key: "f", ctrlKey: true });
  ctrlF({ shiftKey: true });
  ctrlF({ altKey: true });
  key(host, { code: "KeyF", key: "f", metaKey: true });
  key(host, { code: "KeyF", key: "f" });
  expect(input()).toBeNull();

  await render(COMPONENTS, true);
  ctrlF();
  expect(input()).toBeNull();
});

const closeButton = () => [...host.querySelectorAll("button")].find((b) => b.textContent === "Close")!;
it("closes on its button and opens again with the last query", () => {
  ctrlF();
  type("card");
  act(() => closeButton().click());
  expect(input()).toBeNull();

  ctrlF();
  expect(input()!.value).toBe("card");
});

it("keeps the focus in the field through a press on a row, so its keys stay its own", () => {
  ctrlF();
  type("card");
  const row = host.querySelector("[data-i]")!;
  const press = (target: Element) => {
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    act(() => {
      target.dispatchEvent(down);
    });
    return down.defaultPrevented;
  };
  expect(press(row)).toBe(true); // the press doesn't move the focus
  expect(press(input()!)).toBe(false); // a press in the field still places the caret
});

it("leaves an Escape a popover already took, and an IME's Enter, alone", () => {
  ctrlF();
  type("card");
  const popover = (e: KeyboardEvent) => e.key === "Escape" && e.preventDefault();
  document.addEventListener("keydown", popover, true);
  key(input()!, { key: "Escape" });
  document.removeEventListener("keydown", popover, true);
  expect(input()).not.toBeNull();

  key(input()!, { key: "Enter", isComposing: true });
  expect(focus).not.toHaveBeenCalled();
});

it("keeps the highlight on the same component while the list changes under it", async () => {
  ctrlF();
  type("card");
  key(input()!, { key: "ArrowDown" });
  expect(highlighted()).toBe("ProfileCard");

  // A new match that sorts first: the highlight stays on ProfileCard.
  await render([{ name: "Card" }, ...COMPONENTS]);
  expect(rows()).toEqual(["Card", "PricingCard", "ProfileCard"]);
  expect(highlighted()).toBe("ProfileCard");

  // ProfileCard deleted: the first match, and Enter goes to it.
  await render(COMPONENTS.filter((c) => c.name !== "ProfileCard"));
  expect(highlighted()).toBe("PricingCard");
  key(input()!, { key: "Enter" });
  expect(wentTo()).toEqual(['PricingCard {"duration":0}']);
});

it("ranks substrings first, by where they start, and ignores spaces in the query and the name", async () => {
  await render(["CxaxrxD", "PricingCard", "Card", "ShowHeroSection", "Hero Section", "🔥Card"].map((name) => ({ name })));
  ctrlF();

  type("card");
  expect(rows()).toEqual(["Card", "🔥Card", "PricingCard", "CxaxrxD"]);
  expect(bright().slice(0, 2)).toEqual(["Card", "Card"]);

  await render(["X".repeat(120) + "Card", "CxxxAxxxRxxxD", "İkonButton"].map((name) => ({ name })));
  type("card");
  expect(rows()).toEqual(["X".repeat(120) + "Card", "CxxxAxxxRxxxD"]); // a substring first, however far in
  type("ikon");
  expect(rows()).toEqual(["İkonButton"]);
  expect(bright()).toEqual(["İkon"]);

  await render(["CxaxrxD", "PricingCard", "Card", "ShowHeroSection", "Hero Section", "🔥Card"].map((name) => ({ name })));
  type("hero section");
  expect(rows()).toEqual(["Hero Section", "ShowHeroSection"]);
  expect(bright().slice(0, 1)).toEqual(["Hero"]);
});

it("closes when its keys go off (no frames left), keeping the query", async () => {
  ctrlF();
  type("card");
  await render(COMPONENTS, true);
  expect(input()).toBeNull();
  await render(COMPONENTS);
  ctrlF();
  expect(input()!.value).toBe("card");

  // Closed already when they go off: the query it closed with stays.
  type("hero");
  key(input()!, { key: "Escape" });
  await render(COMPONENTS, true);
  await render(COMPONENTS);
  ctrlF();
  expect(input()!.value).toBe("hero");
});

const FRAMES: FindableFrame[] = [
  { name: "frame-1", label: "Today", detail: "Default · System · 390 × 844" },
  { name: "frame-2", label: "Today", detail: "Brera · Dark · 390 × 844" },
  { name: "frame-3", label: "Week", detail: "Brera · Light · 1280 × 800" },
  { name: "frame-4", label: "Today", detail: "Brera · Dark · 390 × 844" },
];

it("finds a frame by its screen, theme, scheme and size, together too, and tells frames of one screen apart", async () => {
  await render(FRAMES);
  ctrlF();
  const found = (q: string) => {
    type(q);
    return rows().map((name, i) => `${name}: ${details()[i]}`);
  };
  expect([found("today"), found("dark"), found("390x844").length, found("1280 × 800"), found("today brera"), found("week dark")]).toEqual([
    [
      "Today: Default · System · 390 × 844",
      // Alike in every word: their place on the board, from 1.
      "Today: Brera · Dark · 390 × 844 · #2",
      "Today: Brera · Dark · 390 × 844 · #4",
    ],
    ["Today: Brera · Dark · 390 × 844 · #2", "Today: Brera · Dark · 390 × 844 · #4"],
    3,
    ["Week: Brera · Light · 1280 × 800"],
    ["Today: Brera · Dark · 390 × 844 · #2", "Today: Brera · Dark · 390 × 844 · #4"],
    [],
  ]);
  expect(host.querySelector('[role="status"]')!.textContent).toBe("No frame matches.");
});

it("selects the frame it goes to by its id, and gives it the keyboard as it closes", async () => {
  await render(FRAMES);
  ctrlF();
  type("today");
  key(input()!, { key: "ArrowDown" });
  key(input()!, { key: "Enter" });
  key(input()!, { key: "Escape" });
  expect([select.mock.calls, wentTo(), focusFrame.mock.calls]).toEqual([[[["frame-2"]]], ['frame-2 {"duration":0}'], [["frame-2"]]]);
});

it("gives the keyboard back to what had it, when it went nowhere", async () => {
  const button = host.parentElement!.appendChild(document.createElement("button"));
  button.className = "react-flow";
  button.focus();
  key(button, { code: "KeyF", key: "f", ctrlKey: true });
  expect(document.activeElement).toBe(input());
  act(() => closeButton().click());
  expect([document.activeElement === button, focusFrame.mock.calls.length]).toEqual([true, 0]);
});

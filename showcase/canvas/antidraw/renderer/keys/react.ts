import { useEffect, useRef } from "react";
import { useCommand as useToolkitCommand } from "@acaprino/sigrid/assemblies";
import { readContext } from "./context";
import { isFromFrame } from "./dispatcher";
import {
  COMMANDS,
  KEYMAP,
  type Binding,
  type BoardContext,
  type ClipboardBinding,
  type ClipboardCommandId,
  type KeyBinding,
  type KeyCommandId,
} from "./keymap";

// Sigrid: upstream's keymap over the toolkit's commands, in place of its own
// dispatcher. A command here is one of the page's CommandsProvider, so the
// palette, a Button's `command` and KeyHints know it too.
//
// The toolkit takes a key before it runs the command and can't give it back,
// so what decides whether the key is ours is worked out at the press: `keys`
// is read then, and a binding that doesn't apply has none for that one press.
// `when` stays what a button and the palette need: whether it can be done now.

const mac = () => /mac|iphone|ipad/i.test(navigator.platform);

const pressedAs = (hotkey: string, e: KeyboardEvent) => {
  const mods = hotkey.split("+");
  const key = mods.pop()!.toLowerCase();
  const typed = e.key.toLowerCase();
  // A letter by its place, where the layout writes another sign there.
  const byPlace = !/^[a-z0-9]$/.test(typed) && key.length === 1 && e.code === `Key${key.toUpperCase()}`;
  return (
    (typed === key || byPlace) &&
    (mac() ? e.metaKey : e.ctrlKey) === mods.includes("Ctrl") &&
    e.altKey === mods.includes("Alt") &&
    e.shiftKey === mods.includes("Shift")
  );
};

// The canvas itself or a frame on it, not a control that stands there (a
// frame's toolbar, the find card).
const CANVAS_ITSELF =
  ".react-flow, .react-flow__pane, .react-flow__node, .iframe-node-container, .react-flow__nodesselection-rect";
export const isCanvasItself = (target: EventTarget | null): target is HTMLElement =>
  target instanceof HTMLElement && target.matches(CANVAS_ITSELF);

// Sigrid: a bar of canvas tools (data-canvas-keys) counts as the canvas.
const contextOf = (e: Event): BoardContext => {
  const fromFrame = isFromFrame(e);
  const at = e instanceof KeyboardEvent ? e.target : document.activeElement;
  const focus =
    fromFrame || (at instanceof Element && at.closest(".react-flow, [data-canvas-keys]"))
      ? "canvas"
      : at instanceof Element && at !== document.body && at !== document.documentElement
        ? "elsewhere"
        : "nothing";
  return { ...readContext(e, fromFrame), focus };
};

// Open over the page, wherever the focus is. A dialog that isn't modal keeps
// only the keys pressed in it (readContext's inOverlay), as a search does.
const OPEN_LAYER = '[aria-modal="true"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]';

const applies = (b: Binding, e: Event): boolean => {
  const c = contextOf(e);
  if (c.fromFrame && !b.fromFrames) return false;
  if (c.typing || c.inOverlay || c.controlOwnsKey) return false;
  if (!c.fromFrame && document.activeElement?.closest('[role="search"]')) return false;
  if (document.querySelector(OPEN_LAYER)) return false;
  return !b.when || b.when(c);
};

// The key being pressed, while the page is being told of it.
let press: KeyboardEvent | null = null;
const notePress = (e: KeyboardEvent) => {
  press = e;
};
const pressing = () => (press && press.eventPhase !== Event.NONE ? press : null);
let watching = 0;
const watchPresses = () => {
  if (watching++ === 0) window.addEventListener("keydown", notePress, true);
  return () => {
    if (--watching === 0) window.removeEventListener("keydown", notePress, true);
  };
};

const keysOf = (id: KeyCommandId) =>
  KEYMAP.filter((b): b is KeyBinding => "key" in b && b.command === id && !(b.notOnMac && mac()));

// A command this component handles while it's mounted. The handler can change
// every render: the latest one runs. `when` says whether it can be done now;
// draw the component again when that changes, for the palette and the buttons.
export const useCommand = (id: KeyCommandId, run: () => unknown, when: () => boolean = () => true) => {
  const bindings = keysOf(id);
  const first = bindings[0]!;
  const runOnce = () => (first.once && pressing()?.repeat ? undefined : run());
  useToolkitCommand({
    id,
    ...COMMANDS[id],
    get keys() {
      const e = pressing();
      return e && pressedAs(first.key, e) && !applies(first, e) ? undefined : first.key;
    },
    get when() {
      return when();
    },
    run: runOnce,
  });

  const latest = useRef({ run: runOnce, when });
  latest.current = { run: runOnce, when };
  useEffect(() => {
    const stop = watchPresses();
    // What a toolkit command can't have: a second key, and one it leaves to
    // the controls (KeyBinding's onFrames).
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const b = keysOf(id).find((b, i) => (i > 0 || (b.onFrames && isCanvasItself(e.target))) && pressedAs(b.key, e));
      if (!b || !applies(b, e) || !latest.current.when()) return;
      e.preventDefault();
      latest.current.run();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      stop();
    };
  }, [id]);
};

// Text selected inside a field, a read-only one too: a copy is of it.
const fieldHasSelection = () => {
  const field = document.activeElement;
  return (
    (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && field.selectionStart !== field.selectionEnd
  );
};

// The page's copy, cut or paste, while the binding applies. A run that returns
// false leaves the event to the page.
export const useClipboardCommand = (id: ClipboardCommandId, run: (e: ClipboardEvent) => unknown) => {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    const binding = KEYMAP.find((b): b is ClipboardBinding => "clipboard" in b && b.command === id)!;
    const onEvent = (e: ClipboardEvent) => {
      if (e.defaultPrevented || fieldHasSelection() || !applies(binding, e)) return;
      // The page's own copy would put the selected text over what the command wrote.
      if (latest.current(e) !== false) e.preventDefault();
    };
    document.addEventListener(binding.clipboard, onEvent);
    return () => document.removeEventListener(binding.clipboard, onEvent);
  }, [id]);
};

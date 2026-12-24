// @vitest-environment jsdom
import { act, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ReactFlowProvider } from "@xyflow/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { CommandsProvider } from "@acaprino/sigrid/assemblies";
import { Button } from "@acaprino/sigrid/primitives";
import { useStoreApi } from "@/renderer/canvas/flow-store";
import { markFromFrame } from "@/renderer/keys/dispatcher";
import { useCanvasToolStore } from "@/renderer/store/canvas-tool";
import { revise, type BoardFrame, type Change, type History } from "../../../../layout";
import { boardFrames, layoutOf } from "../board-frames";

// The canvas's editing over the real canvas and the board's real history, in
// jsdom: what the clipboard and the keys ask of the board, how many entries of
// its history that is, and where the frames land.

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  (globalThis as { DOMMatrixReadOnly?: unknown }).DOMMatrixReadOnly = class {
    m22 = 1;
  };
  Element.prototype.scrollIntoView = () => {};
});

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
});

const TODAY: BoardFrame = {
  id: "frame-1", screen: "today", x: 10, y: 20, width: 390, height: 400, theme: "brera", scheme: "dark",
  comments: [{ id: "note-1", text: "Too tall" }],
};
const WEEK: BoardFrame = { id: "frame-2", screen: "week", x: 600, y: 20, width: 390, height: 400, comments: [] };

// The board as Sigrid's host has it: its history, and the canvas drawn from it.
async function renderEditing({
  frames = [TODAY, WEEK],
  source = "tasks",
  children,
}: { frames?: BoardFrame[]; source?: string; children?: ReactNode } = {}) {
  const { Canvas } = await import("@/renderer/canvas/Canvas");
  const { CanvasEditing } = await import("../CanvasEditing");
  const { CanvasFind } = await import("@/renderer/canvas-find/CanvasFind");
  let history: History = { current: { frames, selected: frames[0]!.id }, past: [], future: [] };
  const listeners = new Set<() => void>();
  const dispatch = (change: Change) => {
    history = revise(history, change);
    for (const listener of listeners) listener();
  };
  const notices: string[] = [];
  const board = boardFrames({
    source,
    sourceName: source === "tasks" ? "Tasks" : "Mail",
    history: () => history,
    dispatch,
    label: (f) => (f.screen === "today" ? "Today" : "Week"),
    notice: (message) => notices.push(message),
  });
  // React Flow's own state, for a test that sets what a held key would.
  const flow: { store?: ReturnType<typeof useStoreApi> } = {};
  const CatchStore = () => {
    flow.store = useStoreApi();
    return null;
  };
  const Host = () => {
    const { current } = useSyncExternalStore(
      (listener) => (listeners.add(listener), () => listeners.delete(listener)),
      () => history,
    );
    const layouts = useMemo(() => current.frames.map(layoutOf), [current.frames]);
    const components = useMemo(() => current.frames.map((f) => ({ name: f.id, label: f.screen, detail: `${f.width} × ${f.height}` })), [current.frames]);
    return (
      <Canvas
        components={components}
        savedLayouts={layouts}
        frameUrl={(id) => `https://site.test/preview?frame=${id}`}
        onLayoutsCommit={(moved) => {
          const to = new Map(moved.map((l) => [l.componentName, l]));
          dispatch({
            frames: history.current.frames.map((f) => {
              const l = to.get(f.id);
              return l ? { ...f, x: l.x, y: l.y, width: l.width, height: l.height } : f;
            }),
          });
        }}
        onFullscreen={() => {}}
      >
        <CanvasEditing board={board} layouts={layouts} />
        <CanvasFind components={components} />
        <CatchStore />
        <button id="on-canvas">A control on the canvas</button>
      </Canvas>
    );
  };
  const container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  await act(async () =>
    root!.render(
      <CommandsProvider>
        <textarea id="note" defaultValue="A note" />
        <button id="elsewhere">Elsewhere</button>
        {children}
        <ReactFlowProvider>
          <div style={{ width: 1200, height: 800 }}>
            <Host />
          </div>
        </ReactFlowProvider>
      </CommandsProvider>,
    ),
  );
  return {
    flow,
    notices,
    dispatch: (change: Change) => act(async () => dispatch(change)),
    frames: () => history.current.frames,
    ids: () => history.current.frames.map((f) => f.id),
    // How many changes Undo could take back.
    entries: () => history.past.length,
  };
}

const $ = (id: string) => document.getElementById(id)!;
const node = (id: string) => document.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)!;
const pane = () => document.querySelector<HTMLElement>(".react-flow")!;
const positions = () =>
  Object.fromEntries(
    [...document.querySelectorAll<HTMLElement>(".react-flow__node")].map((n) => [
      n.dataset.id,
      n.style.transform.match(/-?[\d.]+/g)!.map(Number).join(),
    ]),
  );
const selected = () => [...document.querySelectorAll<HTMLElement>(".react-flow__node.selected")].map((n) => n.dataset.id);

// A press on the frame, and Enter, which selects it.
const pick = (id: string) =>
  act(async () => {
    node(id).dispatchEvent(new Event("pointerdown", { bubbles: true }));
    node(id).focus();
    node(id).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });

// Gives back whether the page still has the key.
const press = async (key: string, init: KeyboardEventInit = {}, target: EventTarget = document.activeElement ?? document) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  await act(async () => {
    target.dispatchEvent(event);
  });
  return !event.defaultPrevented;
};
const keys = (key: string, init: KeyboardEventInit, times: number, target: EventTarget = document.body) =>
  act(async () => {
    for (let i = 0; i < times; i++) {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
    }
  });
const ctrl = { ctrlKey: true };

// jsdom has no DataTransfer: the clipboard's, as a page sees it.
const clipboard = () => {
  const data = new Map<string, string>();
  return {
    data,
    getData: (type: string) => data.get(type) ?? "",
    setData: (type: string, value: string) => void data.set(type, value),
    get types() {
      return [...data.keys()];
    },
  };
};
// A change made, and drawn. Each turn its own act: what one draws, the next
// goes on from.
const settle = async () => {
  for (let i = 0; i < 6; i++) await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
};
const clipboardEvent = async (type: "copy" | "cut" | "paste", clipboardData: ReturnType<typeof clipboard>) => {
  await act(async () => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: clipboardData });
    document.dispatchEvent(event);
  });
  await settle();
};
const over = (clientX: number, clientY: number) =>
  act(async () => {
    pane().dispatchEvent(Object.assign(new Event("pointermove", { bubbles: true }), { clientX, clientY }));
  });

it("copies the selected frame and pastes it beside it, as a new frame, selected, in one entry", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  const data = clipboard();
  await clipboardEvent("copy", data);
  await clipboardEvent("paste", data);
  expect({
    // Its id, which a paste knows it by, and its names, for a paste elsewhere.
    clipboard: { ...Object.fromEntries(data.data), "application/x-antidraw-frames": data.getData("application/x-antidraw-frames").length },
    // What it shows, and not the notes written on the one it's a copy of.
    made: canvas.frames()[2],
    at: positions()["frame-3"],
    selected: selected(),
    focused: document.activeElement === node("frame-3"),
    entries: canvas.entries(),
  }).toEqual({
    clipboard: { "application/x-antidraw-frames": 36, "text/plain": "Today" },
    made: { id: "frame-3", screen: "today", theme: "brera", scheme: "dark", x: 50, y: 60, width: 390, height: 400, comments: [] },
    at: "50,60",
    selected: ["frame-3"],
    focused: true,
    entries: 1,
  });
});

it("leaves the page's clipboard be with nothing selected, and text copied since", async () => {
  const canvas = await renderEditing();
  const none = clipboard();
  await clipboardEvent("copy", none);
  await pick("frame-1");
  await clipboardEvent("copy", clipboard());
  const text = clipboard();
  text.setData("text/plain", "some text");
  await clipboardEvent("paste", text);
  expect({ none: none.types, ids: canvas.ids() }).toEqual({ none: [], ids: ["frame-1", "frame-2"] });
});

it("refuses to paste into another source, and says which one the frames are of", async () => {
  await renderEditing();
  await pick("frame-1");
  const data = clipboard();
  await clipboardEvent("copy", data);
  act(() => root!.unmount());
  const mail = await renderEditing({ source: "mail" });
  await clipboardEvent("paste", data);
  expect({ ids: mail.ids(), entries: mail.entries(), notices: mail.notices }).toEqual({
    ids: ["frame-1", "frame-2"],
    entries: 0,
    notices: ["These frames come from Tasks. Frames paste only into the source they were copied from."],
  });
});

it("deletes the selected frame, and undo puts it back where it was, notes and all, under its id", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await press("Delete");
  await settle();
  const afterDelete = Object.keys(positions());
  // Sigrid: the keyboard goes on from the frame that's left, not from the canvas around it.
  const focused = document.activeElement?.closest<HTMLElement>(".react-flow__node")?.dataset.id;
  await press("z", ctrl);
  await settle();
  expect({ afterDelete, focused, at: positions()["frame-1"], frames: canvas.frames(), selected: selected() }).toEqual({
    afterDelete: ["frame-2"],
    focused: "frame-2",
    at: "10,20",
    frames: [TODAY, WEEK],
    selected: ["frame-1"],
  });
});

it("undoes and redoes a paste as one step", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await press("a", ctrl);
  const data = clipboard();
  await clipboardEvent("copy", data);
  await clipboardEvent("paste", data);
  const pasted = [canvas.ids(), canvas.entries()];
  await press("z", ctrl);
  await settle();
  const undone = Object.keys(positions());
  await press("z", { ctrlKey: true, shiftKey: true }, document.body);
  await settle();
  expect({ pasted, undone, redone: Object.keys(positions()), selected: selected() }).toEqual({
    pasted: [["frame-1", "frame-2", "frame-3", "frame-4"], 1],
    undone: ["frame-1", "frame-2"],
    redone: ["frame-1", "frame-2", "frame-3", "frame-4"],
    selected: ["frame-3", "frame-4"],
  });
});

it("moves the selected frames with Alt and the arrows, one entry a run, and undoes it before it has settled", async () => {
  const canvas = await renderEditing();
  await pick("frame-2");
  await press("ArrowRight", { altKey: true });
  await press("ArrowRight", { altKey: true });
  await press("ArrowUp", { altKey: true, shiftKey: true });
  const moved = [positions()["frame-2"], canvas.entries()];
  await press("z", ctrl);
  await settle();
  const undone = [positions()["frame-2"], canvas.entries()];
  await press("y", ctrl);
  await settle();
  expect({ moved, undone, redone: positions()["frame-2"], entries: canvas.entries(), other: positions()["frame-1"] }).toEqual({
    moved: ["632,19", 0],
    undone: ["600,20", 0],
    redone: "632,19",
    entries: 1,
    other: "10,20",
  });
});

it("goes from frame to frame with the arrows alone, and never moves one with them", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  const seen = [];
  for (const [key, init] of [["ArrowRight"], ["ArrowLeft"], ["ArrowDown"], ["ArrowRight", { shiftKey: true }], ["ArrowRight", ctrl]] as const) {
    await press(key, init);
    seen.push([selected(), document.activeElement === node(selected()[0]!)]);
  }
  await act(async () => new Promise((resolve) => setTimeout(resolve, 350)));
  expect({ seen, positions: positions(), entries: canvas.entries() }).toEqual({
    seen: [
      [["frame-2"], true],
      [["frame-1"], true],
      // No row below: the frame stays.
      [["frame-1"], true],
      [["frame-1"], true],
      [["frame-1"], true],
    ],
    positions: { "frame-1": "10,20", "frame-2": "600,20" },
    entries: 0,
  });
});

it("waits with the arrows while a frame is being dragged", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  const drag = (dragging: boolean, x: number) =>
    act(async () => canvas.flow.store!.getState().triggerNodeChanges([{ id: "frame-1", type: "position", position: { x, y: 20 }, dragging }]));
  await drag(true, 30);
  await press("ArrowRight");
  await press("ArrowRight", { altKey: true });
  const during = [selected(), positions()["frame-1"]];
  await drag(false, 30);
  await press("ArrowRight");
  expect({ during, after: selected() }).toEqual({ during: [["frame-1"], "30,20"], after: ["frame-2"] });
});

it("leaves Tab to the page, on a frame and off it", async () => {
  await renderEditing();
  await pick("frame-1");
  expect([await press("Tab"), await press("Tab", { shiftKey: true }), await press("Tab", {}, document.body), selected()]).toEqual([
    true, true, true, ["frame-1"],
  ]);
});

it("leaves every key and the clipboard to a text field being typed in", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await press("d", ctrl);
  await settle();
  const before = canvas.ids();
  $("note").focus();
  const kept = [];
  for (const [key, init] of [["Delete"], ["a", ctrl], ["d", ctrl], ["z", ctrl], ["y", ctrl], ["f", ctrl], ["ArrowRight"], ["ArrowRight", { altKey: true }], ["Escape"]] as const) {
    kept.push(await press(key, init));
  }
  const data = clipboard();
  await clipboardEvent("copy", data);
  await clipboardEvent("cut", data);
  await settle();
  expect({ kept, copied: data.types, ids: canvas.ids(), selected: selected() }).toEqual({
    kept: Array(9).fill(true),
    copied: [],
    ids: before,
    selected: ["frame-3"],
  });
});

it("leaves the keys to an open dialog or menu, wherever the focus is", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await press("d", ctrl);
  await settle();
  const before = canvas.ids();
  const layer = document.body.appendChild(document.createElement("div"));
  layer.dataset.state = "open";
  const results = [];
  for (const open of [{ role: "dialog", "aria-modal": "true" }, { role: "menu" }]) {
    for (const [name, value] of Object.entries(open)) layer.setAttribute(name, value);
    const data = clipboard();
    results.push([await press("Delete"), await press("z", ctrl), await press("d", ctrl), await press("a", ctrl)]);
    await clipboardEvent("copy", data);
    results.push(data.types);
    layer.removeAttribute("aria-modal");
  }
  layer.dataset.state = "closed";
  await settle();
  const ids = canvas.ids();
  await press("Delete");
  await settle();
  expect({ results, ids, closed: canvas.ids() }).toEqual({
    results: [[true, true, true, true], [], [true, true, true, true], []],
    ids: before,
    closed: before.filter((id) => id !== "frame-3"),
  });
});

it("leaves a control its own keys, and the rest of the page its Delete, Escape and Ctrl+A", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  $("on-canvas").focus();
  const control = [await press("Delete"), await press("ArrowRight"), await press("ArrowRight", { altKey: true })];
  $("elsewhere").focus();
  const elsewhere = [await press("Delete"), await press("a", ctrl), await press("Escape"), await press("f", ctrl), await press("ArrowRight")];
  await settle();
  // An Undo pressed there is still the board's, as from its toolbar's button.
  await press("d", ctrl);
  await settle();
  const duplicated = canvas.ids().length;
  $("elsewhere").focus();
  await press("z", ctrl);
  await settle();
  expect({ control, elsewhere, duplicated, undone: canvas.ids(), focused: document.activeElement?.id }).toEqual({
    control: [true, true, true],
    elsewhere: [true, true, true, true, true],
    duplicated: 3,
    undone: ["frame-1", "frame-2"],
    focused: "elsewhere",
  });
});

it("acts on the canvas with the focus on nothing, not only from a frame", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await act(async () => (document.activeElement as HTMLElement | null)?.blur());
  await press("d", ctrl, document.body);
  await settle();
  await act(async () => (document.activeElement as HTMLElement | null)?.blur());
  await press("Delete", {}, document.body);
  await settle();
  expect([canvas.entries(), canvas.ids()]).toEqual([2, ["frame-1", "frame-2"]]);
});

it("selects all and clears the selection, and leaves both keys to the page when there's nothing to clear", async () => {
  await renderEditing();
  await press("a", ctrl, document.body);
  const all = selected();
  await press("Escape", {}, document.body);
  expect({ all, none: selected(), escape: await press("Escape", {}, document.body) }).toEqual({
    all: ["frame-1", "frame-2"],
    none: [],
    escape: true,
  });
});

it("keeps the last frame of the board, and says so", async () => {
  const canvas = await renderEditing();
  await press("a", ctrl, document.body);
  await press("Delete", {}, document.body);
  const data = clipboard();
  await clipboardEvent("cut", data);
  await press("Escape", {}, document.body);
  // Two deletes, the second before the first has gone.
  await pick("frame-1");
  await keys("Delete", {}, 1, document.activeElement!);
  await settle();
  await pick("frame-2");
  await press("Delete");
  await settle();
  expect({ ids: canvas.ids(), cut: data.types, entries: canvas.entries(), notices: canvas.notices }).toEqual({
    ids: ["frame-2"],
    cut: [],
    entries: 1,
    notices: Array(3).fill("A board keeps at least one frame, so nothing was removed."),
  });
});

it("cuts a frame and pastes it back, again further on, with one undo each", async () => {
  const canvas = await renderEditing();
  // The canvas's size on screen: the place the frame left is in view.
  pane().getBoundingClientRect = () => new DOMRect(0, 0, 1200, 800);
  await pick("frame-1");
  const data = clipboard();
  await clipboardEvent("cut", data);
  const afterCut = Object.keys(positions());
  await clipboardEvent("paste", data);
  const pasted = positions();
  await clipboardEvent("paste", data);
  const again = positions();
  for (let i = 0; i < 3; i++) {
    await press("z", ctrl);
    await settle();
  }
  expect({ afterCut, pasted, again, undone: positions(), entries: canvas.entries() }).toEqual({
    afterCut: ["frame-2"],
    pasted: { "frame-2": "600,20", "frame-3": "10,20" },
    again: { "frame-2": "600,20", "frame-3": "10,20", "frame-4": "50,60" },
    undone: { "frame-1": "10,20", "frame-2": "600,20" },
    entries: 0,
  });
});

it("duplicates beside the frame, moves the later ones of its row along, and undoes both at once", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await press("d", ctrl);
  await settle();
  const made = [positions(), selected(), canvas.entries()];
  await press("z", ctrl);
  await settle();
  expect({ made, undone: positions(), selected: selected() }).toEqual({
    made: [{ "frame-1": "10,20", "frame-2": "918,20", "frame-3": "464,20" }, ["frame-3"], 1],
    undone: { "frame-1": "10,20", "frame-2": "600,20" },
    // The board's own selection then.
    selected: ["frame-1"],
  });
});

it("makes the second of two duplicates of the first's copy, and one of a key held down", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  // The second before the first is drawn.
  await keys("d", ctrl, 2, document.activeElement!);
  await keys("d", { ctrlKey: true, repeat: true }, 5);
  await settle();
  expect({ ids: canvas.ids(), xs: canvas.frames().map((f) => f.x), selected: selected() }).toEqual({
    ids: ["frame-1", "frame-3", "frame-4", "frame-2"],
    xs: [10, 464, 918, 1372],
    selected: ["frame-4"],
  });
});

it("selects a duplicate alone, though the key that made it is still down", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  // Cmd, held through Cmd+D, is React Flow's key for adding to a selection.
  await act(async () => canvas.flow.store!.setState({ multiSelectionActive: true }));
  await press("d", ctrl);
  await settle();
  expect(selected()).toEqual(["frame-3"]);
});

it("says why a full board takes no more frames, and changes nothing", async () => {
  const many = Array.from({ length: 199 }, (_, i): BoardFrame => ({ ...WEEK, id: `frame-${i + 1}`, x: i * 500, comments: [] }));
  const canvas = await renderEditing({ frames: many });
  await act(async () => {
    canvas.flow.store!.getState().addSelectedNodes(["frame-1", "frame-2"]);
  });
  const data = clipboard();
  await clipboardEvent("copy", data);
  await clipboardEvent("paste", data);
  await press("d", ctrl, document.body);
  await settle();
  expect([canvas.ids().length, canvas.entries(), canvas.notices]).toEqual([
    199, 0, Array(2).fill("A board holds up to 200 frames. Remove one to add another."),
  ]);
});

it("undoes a delete and the move before it, pressed one after the other, back to where the frame began", async () => {
  await renderEditing();
  await pick("frame-2");
  await press("ArrowRight", { altKey: true });
  await press("Delete");
  await settle();
  const deleted = Object.keys(positions());
  // The second undo before the first has its frame back on the canvas.
  await keys("z", ctrl, 2);
  await settle();
  const undone = positions()["frame-2"];
  await press("z", { ctrlKey: true, shiftKey: true }, document.body);
  await settle();
  expect({ deleted, undone, redone: positions()["frame-2"] }).toEqual({ deleted: ["frame-1"], undone: "600,20", redone: "616,20" });
});

it("puts the frames where the board has them when it changes by itself, and leaves the selection", async () => {
  const canvas = await renderEditing();
  await pick("frame-2");
  await canvas.dispatch({ frames: canvas.frames().map((f) => ({ ...f, x: f.x + 100, width: 500 })) });
  expect({ positions: positions(), width: node("frame-1").style.width, selected: selected(), entries: canvas.entries() }).toEqual({
    positions: { "frame-1": "110,20", "frame-2": "700,20" },
    width: "500px",
    selected: ["frame-2"],
    entries: 1,
  });
});

it("keeps the keyboard when the frame that has it is taken off the board by someone else", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  await canvas.dispatch({ frames: [WEEK], selected: "frame-2" });
  await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
  const focused = document.activeElement === pane();
  await press("ArrowRight");
  expect({ focused, selected: selected() }).toEqual({ focused: true, selected: ["frame-2"] });
});

it("leaves Escape to the Inspect tool while it's on, and the frames' own keys to the tools", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  // Off the frame: React Flow has a focused frame's Escape itself.
  await act(async () => (document.activeElement as HTMLElement).blur());
  useCanvasToolStore.setState({ tool: "inspect" });
  try {
    await press("Escape", {}, document.body);
    // As the inspector's bridge replays a key pressed in a frame.
    for (const [key, init] of [["Delete"], ["d", ctrl], ["ArrowRight"], ["a", ctrl]] as const) {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
      markFromFrame(event);
      await act(async () => void pane().dispatchEvent(event));
    }
    await settle();
    const inspecting = [selected(), canvas.ids().length];
    useCanvasToolStore.setState({ tool: "pointer" });
    await press("Escape", {}, document.body);
    expect({ inspecting, after: selected() }).toEqual({ inspecting: [["frame-1"], 2], after: [] });
  } finally {
    useCanvasToolStore.setState({ tool: "pointer" });
  }
});

it("deletes a frame once, though Delete is pressed again before it's gone", async () => {
  const canvas = await renderEditing({ frames: [TODAY, WEEK, { ...WEEK, id: "frame-3", x: 1200 }] });
  await pick("frame-1");
  await keys("Delete", {}, 2, document.activeElement!);
  await settle();
  expect([canvas.ids(), canvas.entries()]).toEqual([["frame-2", "frame-3"], 1]);
});

it("keeps a cut's frames to paste, though it's cut again before it's gone", async () => {
  const canvas = await renderEditing();
  await pick("frame-1");
  const first = clipboard();
  const second = clipboard();
  await act(async () => {
    for (const data of [first, second]) {
      const event = new Event("cut", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clipboardData", { value: data });
      document.dispatchEvent(event);
    }
  });
  await settle();
  await clipboardEvent("paste", first);
  // The second cut was of nothing: the page's own.
  expect({ second: second.types, ids: canvas.ids() }).toEqual({ second: [], ids: ["frame-2", "frame-3"] });
});

it("copies the frame, not text left selected elsewhere in the window, and the text when it's selected since", async () => {
  await renderEditing();
  await pick("frame-1");
  // A note's text, selected, and still selected at the press on the frame:
  // Chromium keeps it through one. (jsdom drops it on focus, so the press
  // here is only the press.)
  const message = document.body.appendChild(document.createElement("p"));
  message.textContent = "a note";
  const range = document.createRange();
  range.selectNodeContents(message);
  document.getSelection()!.removeAllRanges();
  document.getSelection()!.addRange(range);
  const text = clipboard();
  await clipboardEvent("copy", text);
  await act(async () => {
    node("frame-1").dispatchEvent(new Event("pointerdown", { bubbles: true }));
  });
  const data = clipboard();
  await clipboardEvent("copy", data);
  expect({ text: text.types, after: document.getSelection()!.toString(), copied: data.getData("text/plain") }).toEqual({
    text: [],
    after: "",
    copied: "Today",
  });
});

it("copies the text selected in a read-only field, not the frames", async () => {
  await renderEditing();
  await pick("frame-1");
  const field = document.body.appendChild(document.createElement("input"));
  field.readOnly = true;
  field.value = "canvas.html?source=tasks";
  field.focus();
  field.select();
  const data = clipboard();
  await clipboardEvent("copy", data);
  expect(data.types).toEqual([]);
});

it("pastes again under a pointer that hasn't moved further on, not on top", async () => {
  await renderEditing();
  await pick("frame-1");
  const data = clipboard();
  await clipboardEvent("copy", data);
  await over(400, 300);
  await clipboardEvent("paste", data);
  await clipboardEvent("paste", data);
  const at = (id: string) => positions()[id]!.split(",").map(Number);
  const [first, second] = [at("frame-3"), at("frame-4")];
  expect([first, second[0]! - first[0]!, second[1]! - first[1]!]).toEqual([[205, 100], 40, 40]);
});

it("runs from a button too, with its state, and keeps the keyboard where it was pressed", async () => {
  const canvas = await renderEditing({
    children: (
      <>
        <Button command="canvas.duplicate">Duplicate</Button>
        <Button command="canvas.undo">Undo</Button>
      </>
    ),
  });
  const button = (name: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === name)!;
  const off = (name: string) => button(name).disabled || button(name).getAttribute("aria-disabled") === "true";
  const before = [off("Duplicate"), off("Undo")];
  await pick("frame-1");
  const picked = off("Duplicate");
  await act(async () => {
    button("Duplicate").focus();
    button("Duplicate").click();
  });
  await settle();
  expect({ before, picked, ids: canvas.ids().length, undo: off("Undo"), focused: document.activeElement === button("Duplicate") }).toEqual({
    before: [true, true],
    picked: false,
    ids: 3,
    undo: false,
    focused: true,
  });
});

// The find (⌘F) over the canvas: every key typed in it is its own, and none of
// its buttons is a way to the frames' keys.
it("opens the find from the canvas only, and leaves the find's keys to it", async () => {
  const canvas = await renderEditing();
  const fromPage = await press("f", ctrl, document.body);
  await pick("frame-1");
  await press("f", ctrl);
  const field = document.querySelector<HTMLInputElement>('[role="search"] input')!;
  const focused = document.activeElement === field;
  const tab = await press("Tab", {}, field);
  const close = [...document.querySelectorAll<HTMLElement>('[role="search"] button')].find((b) => b.textContent === "Close")!;
  const kept = [];
  for (const target of [field, close]) {
    target.focus();
    kept.push([await press("Delete"), await press("d", ctrl), await press("a", ctrl)]);
  }
  await press("Escape", {}, close);
  await settle();
  expect({
    fromPage, focused, tab, kept,
    ids: canvas.ids(),
    open: !!document.querySelector('[role="search"]'),
    selected: selected(),
    back: document.activeElement === node("frame-1"),
  }).toEqual({
    fromPage: true, focused: true, tab: true,
    kept: [[true, true, true], [true, true, true]],
    ids: ["frame-1", "frame-2"], open: false, selected: ["frame-1"], back: true,
  });
});

it("goes on from the frame the find went to", async () => {
  await renderEditing();
  await pick("frame-1");
  await press("f", ctrl);
  const field = document.querySelector<HTMLInputElement>('[role="search"] input')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "week");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press("Enter", {}, field);
  await press("Escape", {}, field);
  expect({ selected: selected(), focused: document.activeElement === node("frame-2") }).toEqual({ selected: ["frame-2"], focused: true });
});

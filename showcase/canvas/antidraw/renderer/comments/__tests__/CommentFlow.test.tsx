// @vitest-environment jsdom
import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { ElementContext, ElementInfo, ElementRef, Rect } from "@/agent/protocol";
import { MAX_NOTE, type BoardFrame } from "@/renderer/lib/api";
import { useWorkspaceStore } from "@/renderer/store/workspace";
import { getCanvasTool, setCanvasTool } from "@/renderer/store/canvas-tool";
import { addNote, closeNote, reopenNote, type Note } from "../../../../layout";
import { beside, BOX, commentOnElement } from "../pieces";
import { openNote, useCommentStore } from "../store";

// The Comment tool over a board: the box, the open comment, where the focus
// goes, and a pin whose element is gone. The frames are the bridge's word
// only: their clicks, their elements' places and what they say of them.

type Click = (at: { x: number; y: number }, info: ElementInfo | null) => void;
const frame = vi.hoisted(() => ({
  clicks: new Map<string, unknown>(),
  tracked: new Map<string, unknown>(),
  seen: null as unknown,
}));
vi.mock("@/renderer/inspector/bridge", () => ({
  markElement: () => {},
  frameUrl: () => null,
  onCommentClick: (id: string, on: unknown) => {
    frame.clicks.set(id, on);
    return () => frame.clicks.delete(id);
  },
  trackElements: (id: string, refs: ElementRef[], on: (rects: (Rect | null)[]) => void) => {
    frame.tracked.set(id, { refs, on });
    return () => frame.tracked.delete(id);
  },
  getElementContext: async () => [frame.seen],
}));
const focused = vi.hoisted(() => [] as string[]);
vi.mock("@/renderer/canvas/Canvas", () => ({ frameNodeId: (id: string) => id, useFocusComponent: () => (id: string) => void focused.push(id) }));
const { CommentFlow, renderFrameComments } = await import("../CommentFlow");

const info: ElementInfo = {
  ref: { loc: "showcase/written/tasks.tsx:70:11", index: 0, path: [0, 1], tag: "button" },
  callsite: null, tag: "button", id: "", classes: [], text: "Save",
  rect: { x: 100, y: 200, width: 100, height: 40 },
  margin: [0, 0, 0, 0], border: [0, 0, 0, 0], padding: [0, 0, 0, 0],
};
const board = (id: string, x: number, comments: Note[] = []): BoardFrame => ({ id, screen: "today", x, y: 0, width: 390, height: 844, comments });
const pinned = (id: number, more: Partial<Note> = {}): Note => ({ id: `note-${id}`, text: `Text ${id}`, pin: { x: 150, y: 220 }, element: info, ...more });

let frames: BoardFrame[];
let drafts: Record<string, string>;
let refuse = false;
let set: (next: BoardFrame[]) => void;

// The board, as far as the comments go: its notes, their ids and the drafts.
const Host = ({ first }: { first: BoardFrame[] }) => {
  const [now, setNow] = useState(first);
  const [typed, setTyped] = useState<Record<string, string>>({});
  frames = now;
  drafts = typed;
  set = setNow;
  const change = (at: string, note: string, to: (n: Note) => Note | null) =>
    setNow(now.map((f) => (f.id === at ? { ...f, comments: f.comments.flatMap((n) => (n.id === note ? (to(n) ?? []) : [n])) } : f)));
  return (
    <ReactFlowProvider>
      <button type="button">Row in the inspector</button>
      <ReactFlow nodes={now.map(({ id, x, y, width, height }) => ({ id, position: { x, y }, data: {}, measured: { width, height } }))} width={1200} height={800}>
        <CommentFlow
          frames={now}
          drafts={typed}
          actions={{
            add: (at, text, on) => {
              if (refuse) return null;
              const note = addNote(now, text, undefined, on);
              setNow(now.map((f) => (f.id === at ? { ...f, comments: [...f.comments, note] } : f)));
              return note.id;
            },
            edit: (at, note, text) => change(at, note, (n) => ({ ...n, text })),
            resolve: (at, note) => change(at, note, (n) => closeNote(n)),
            reopen: (at, note) => change(at, note, reopenNote),
            remove: (at, note) => change(at, note, () => null),
            setDraft: (at, text) => setTyped((was) => ({ ...was, [at]: text })),
          }}
        />
        {now.map((f) => <div key={f.id}>{renderFrameComments({ componentName: f.id })}</div>)}
      </ReactFlow>
    </ReactFlowProvider>
  );
};

const show = async (first: BoardFrame[]) => {
  render(<Host first={first} />);
  await act(async () => setCanvasTool("comment"));
};
const click = (id = "frame-1", at = { x: 150, y: 220 }, on: ElementInfo | null = info) =>
  act(async () => (frame.clicks.get(id) as Click)(at, on));
const say = (id: string, rects: (Rect | null)[]) => act(() => (frame.tracked.get(id) as { on: (r: (Rect | null)[]) => void }).on(rects));
const key = (name: string, more: object = {}) => fireEvent.keyDown(document.activeElement!, { key: name, ...more });
const type = (text: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const pin = (n: number) => screen.queryByRole("button", { name: new RegExp(`^Comment ${n}:`) });
const card = () => screen.queryByRole("dialog");
const node = (id: string) => document.querySelector(`.react-flow__node[data-id="${id}"]`);
const notes = () => frames.flatMap((f) => f.comments);

beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  (globalThis as { DOMMatrixReadOnly?: unknown }).DOMMatrixReadOnly = class { m22 = 1; };
});
beforeEach(() => {
  refuse = false;
  frame.seen = null;
  focused.length = 0;
});
afterEach(() => {
  act(() => {
    setCanvasTool("pointer");
    useWorkspaceStore.getState().setActiveWorkspaceId(null);
    useCommentStore.setState({ box: null, opened: null, lit: null, edits: {} });
  });
});

it("adds a comment on the element clicked, with what an agent reads about it, and leaves the focus on its pin", async () => {
  frame.seen = { viewport: [390, 844], element: "button", html: "<button>", text: "Save", within: null, path: [], repeat: [], sibling: null, size: [100, 40], margin: [0, 0, 0, 0], border: [0, 0, 0, 0], padding: [0, 0, 0, 0] } satisfies ElementContext;
  await show([board("frame-1", 0), board("frame-2", 500)]);
  await click("frame-2");
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Comment" }));
  key("Enter"); // Nothing written yet: nothing to add.
  expect(card()).not.toBeNull();
  type("Make it wider");
  expect(key("Enter", { shiftKey: true })).toBe(true); // The line break is the field's.
  key("Enter", { keyCode: 229 }); // The end of a composed character.
  expect(notes()).toEqual([]);
  key("Enter");
  expect(frames[1]!.comments).toMatchObject([{ id: "note-1", text: "Make it wider", pin: { x: 150, y: 220 }, element: { tag: "button", context: expect.stringContaining("<element>") } }]);
  expect(card()).toBeNull();
  expect(drafts["frame-2"]).toBe("");
  expect(document.activeElement).toBe(pin(1));
});

it("keeps what was typed when Escape, a click away or a refusal ends the box, and goes back to the frame", async () => {
  await show([board("frame-1", 0)]);
  await click();
  type("Half a tho");
  key("Escape");
  expect(card()).toBeNull();
  expect(document.activeElement).toBe(node("frame-1"));
  expect(getCanvasTool()).toBe("comment");
  await click("frame-1", { x: 10, y: 10 });
  expect(screen.getByRole("textbox")).toHaveProperty("value", "Half a tho");
  type("Half a thought");
  fireEvent.pointerDown(document.body);
  expect(card()).toBeNull();
  await click();
  refuse = true;
  press("Add comment");
  expect(screen.getByRole("textbox")).toHaveProperty("value", "Half a thought");
  expect(notes()).toEqual([]);
});

it("takes no more text than a note may hold, and says why a full frame takes no comment", async () => {
  await show([board("frame-1", 0), board("frame-2", 500, Array.from({ length: 200 }, (_, i) => ({ id: `note-${i + 1}`, text: "x" })))]);
  await click();
  expect(screen.getByRole("textbox").getAttribute("maxlength")).toBe(String(MAX_NOTE));
  type("x".repeat(MAX_NOTE - 1));
  screen.getByText("1 character left");
  await click(); // Closes it.
  await click("frame-2");
  type("One more");
  key("Enter");
  expect(frames[1]!.comments).toHaveLength(200);
  expect(card()!.textContent).toContain("A frame holds up to 200 comments");
});

it("draws a pin for open notes that have one, and opens it by its number", async () => {
  await show([board("frame-1", 0, [pinned(3), { id: "note-4", text: "About the frame" }, pinned(5, { resolved: true })])]);
  expect([pin(3), pin(4), pin(5)].map(Boolean)).toEqual([true, false, false]);
  pin(3)!.focus();
  fireEvent.click(pin(3)!);
  expect(document.activeElement).toBe(card());
  key("Escape");
  expect(card()).toBeNull();
  expect(document.activeElement).toBe(pin(3));
});

it("saves an edit with Enter, drops it with Cancel and keeps it through Escape", async () => {
  await show([board("frame-1", 0, [pinned(1)])]);
  fireEvent.click(pin(1)!);
  press("Edit");
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Edit comment" }));
  type("Text 1, longer");
  key("Escape");
  expect(notes()[0]!.text).toBe("Text 1");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Continue editing" }));
  press("Continue editing");
  expect(screen.getByRole("textbox")).toHaveProperty("value", "Text 1, longer");
  type("   ");
  key("Enter"); // Blank is not a comment.
  expect(notes()[0]!.text).toBe("Text 1");
  type("Text 1, longer");
  key("Enter");
  expect(notes()[0]).toEqual({ ...pinned(1), text: "Text 1, longer" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit" }));
  press("Edit");
  type("Not this");
  press("Cancel");
  expect(notes()[0]!.text).toBe("Text 1, longer");
  screen.getByRole("button", { name: "Edit" });
});

it("moves the focus to the next pin of the frame after Resolve and Delete, and then to the frame", async () => {
  await show([board("frame-1", 0, [pinned(1), pinned(2), pinned(3)]), board("frame-2", 500, [pinned(4)])]);
  fireEvent.click(pin(2)!);
  press("Resolve");
  expect(frames[0]!.comments[1]).toMatchObject({ id: "note-2", resolved: true, pin: { x: 150, y: 220 } });
  expect(pin(2)).toBeNull();
  expect(document.activeElement).toBe(pin(3));
  fireEvent.click(pin(3)!);
  press("Delete");
  expect(notes().map((n) => n.id)).toEqual(["note-1", "note-2", "note-4"]);
  expect(document.activeElement).toBe(pin(1));
  fireEvent.click(pin(1)!);
  press("Resolve");
  expect(document.activeElement).toBe(node("frame-1"));
});

it("opens a closed comment from the inspector, with the agent's words, reopens it and gives the focus back", async () => {
  await show([board("frame-1", 0, [pinned(1, { resolved: true, state: "dismissed", reply: "It is a token." }), pinned(2, { resolved: true })])]);
  act(() => setCanvasTool("pointer"));
  const row = screen.getByRole("button", { name: "Row in the inspector" });
  row.focus();
  await act(async () => openNote("note-1"));
  expect(getCanvasTool()).toBe("comment");
  expect(card()!.textContent).toContain("Dismissed by the agent");
  expect(card()!.textContent).toContain("Agent: It is a token.");
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  press("Reopen");
  expect(notes()[0]).toEqual(pinned(1));
  expect(document.activeElement).toBe(card());
  key("Escape");
  expect(document.activeElement).toBe(row);
  await act(async () => openNote("note-2"));
  expect(card()!.textContent).toContain("Resolved");
  expect(card()!.textContent).not.toContain("agent");
});

it("follows its element, and stays where it was dropped, saying so, once the element is gone", async () => {
  await show([board("frame-1", 0, [pinned(1)])]);
  const place = () => [pin(1)!.style.left, pin(1)!.style.top].map(parseFloat);
  const [x, y] = place() as [number, number];
  say("frame-1", [{ ...info.rect, x: 50, y: 230 }]);
  expect(place()).toEqual([x - 50, y + 30]);
  // Scrolled out of its frame: at the frame's edge, not over what's above it.
  say("frame-1", [{ ...info.rect, y: -900 }]);
  expect(place()).toEqual([x, y - 220]);
  fireEvent.click(pin(1)!);
  expect(card()!.textContent).not.toContain("not on the screen");
  say("frame-1", [null]);
  expect(place()).toEqual([x, y]);
  expect(card()!.textContent).toContain("Its element is not on the screen now.");
  expect(pin(1)!.getAttribute("aria-label")).toContain("its element is not on the screen");
  say("frame-1", [info.rect]);
  expect(card()!.textContent).not.toContain("not on the screen");
  say("frame-1", [{ x: 0, y: 0, width: 0, height: 0 }]); // Hidden, not removed.
  expect(place()).toEqual([x, y]);
  expect(card()!.textContent).toContain("not on the screen");
});

it("closes a comment that goes away elsewhere, and doesn't leave the focus on nothing", async () => {
  await show([board("frame-1", 0, [pinned(1)])]);
  fireEvent.click(pin(1)!);
  await act(async () => set([board("frame-1", 0)]));
  expect(card()).toBeNull();
  expect(useCommentStore.getState().opened).toBeNull();
  expect(document.activeElement).toBe(node("frame-1"));
});

it("leaves an Escape alone that isn't its own: outside the canvas, or with nothing open", async () => {
  await show([board("frame-1", 0, [pinned(1)])]);
  pin(1)!.focus();
  expect(key("Escape")).toBe(true);
  fireEvent.click(pin(1)!);
  screen.getByRole("button", { name: "Row in the inspector" }).focus();
  expect(key("Escape")).toBe(true);
  expect(card()).not.toBeNull();
  // One a frame passes on (inspector/bridge) comes on the canvas itself.
  expect(fireEvent.keyDown(document.querySelector(".react-flow")!, { key: "Escape" })).toBe(false);
  expect(card()).toBeNull();
});

it("drops the pins, what is open and unsaved edits with the source", async () => {
  act(() => useWorkspaceStore.getState().setActiveWorkspaceId("tasks"));
  await show([board("frame-1", 0, [pinned(1)])]);
  say("frame-1", [{ ...info.rect, x: 0 }]);
  const moved = pin(1)!.style.left;
  fireEvent.click(pin(1)!);
  press("Edit");
  type("Meant for tasks");
  await act(async () => useWorkspaceStore.getState().setActiveWorkspaceId("mail"));
  expect(card()).toBeNull();
  expect(pin(1)!.style.left).not.toBe(moved);
  fireEvent.click(pin(1)!);
  screen.getByRole("button", { name: "Edit" });
});

it("comments on an element picked with the keys, at its middle", async () => {
  await show([board("frame-1", 0)]);
  await act(async () => commentOnElement("frame-1", info));
  expect(useCommentStore.getState().box).toMatchObject({ frame: "frame-1", pos: { x: 150, y: 220 }, element: info });
});

it("goes to the frame of a comment opened out of view", async () => {
  await show([board("frame-1", 0, [pinned(1)]), board("frame-2", 9000, [pinned(2)])]);
  await act(async () => useCommentStore.setState({ opened: { id: 2, edit: false } }));
  expect(focused).toEqual(["frame-2"]);
});

// A phone, a laptop, and pins at the edges and out of view: the box is whole on the screen and off its pin.
it.each([[390, 700], [1440, 900]])("keeps the box on a %i × %i canvas", (w, h) => {
  for (const x of [-200, 0, 60, w / 2, w - 5, w + 300])
    for (const y of [-200, 0, 30, h / 2, h / 2 + 1, h - 5, h + 300]) {
      const { style } = beside(x, y, w, h);
      const { left, top, bottom, maxHeight } = style as { left: number; top?: number; bottom?: number; maxHeight: number };
      expect(left).toBeGreaterThanOrEqual(8);
      expect(left + BOX).toBeLessThanOrEqual(w - 8);
      expect((top ?? bottom)!).toBeGreaterThanOrEqual(8);
      expect((top ?? bottom)! + maxHeight).toBeLessThanOrEqual(h - 8);
      const inside = x >= 0 && x <= w && y >= 24 && y <= h;
      const overlaps = left < x + 24 && left + BOX > x && (top !== undefined ? top < y : h - bottom! > y - 24);
      if (inside) expect(overlaps).toBe(false);
    }
});

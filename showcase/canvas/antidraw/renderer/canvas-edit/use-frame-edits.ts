import { useMemo, useRef } from "react";
import { useReactFlow } from "@xyflow/react";
import { frameLayoutOf, frameNodeId, FRAME_PADDING, useCanvasControls, type FrameLayout, type FrameNode } from "@/renderer/canvas/Canvas";
import { useStoreApi } from "@/renderer/canvas/flow-store";
import type { FrameBoard, FrameContent, ListedFrame, Made } from "./board-frames";
import { canvasHoldsFocus, focusFrame, inSight, selectFrames } from "./frame-focus";
import { centredOn, frameTowards, offsetBy, PASTE_OFFSET, type StepKey } from "./frames";

// The canvas's own changes to its frames: copy, cut, paste, duplicate and
// delete, and the selection.
//
// Sigrid: a frame is an entry of the board, not a file, and the board
// (board-frames.ts) keeps the one history: each change here is one entry of
// it. The canvas draws the change from the board, a render later, so a change
// waits for the one before it to be on the canvas.

// A frame as copied: what it showed then, and where it was.
export type ClipFrame = { id: string; content: FrameContent; layout: FrameLayout };

// What the clipboard holds, when it's frames. The system clipboard gets its
// id (and its names, as text): a paste is of these frames only if the
// clipboard still has them, and not text copied since.
type Clip = {
  id: string;
  source: string;
  sourceName: string;
  text: string;
  frames: ClipFrame[];
  // The frames its pastes have made.
  made: string[];
  // How many times it's been pasted beside its frames: each lands further on.
  pastes: number;
  // Where it was last pasted under the pointer, and how many times running:
  // a paste under a pointer that hasn't moved lands further on too.
  under?: { x: number; y: number; times: number };
};

export const CLIP_TYPE = "application/x-antidraw-frames";

// One for the app: the clipboard outlives a switch of source.
let clip: Clip | null = null;

// How long a change waits for the canvas to show it before going on. It
// shows within a frame or two; a canvas that's down never does.
const SHOWN_MS = 1000;

// How many screen frames a new frame has to be measured in, for the focus.
const FOCUS_TRIES = 30;

// How long after its last key a move by the arrows is still being made: the
// canvas tells the board of it then (Canvas's MOVE_SETTLE_MS).
const NUDGE_MS = 300;

const LAST_FRAME = "A board keeps at least one frame, so nothing was removed.";

const count = (n: number) => (n === 1 ? "1 frame" : `${n} frames`);

// As Canvas's own: it flies only while the page has motion on.
const flight = () =>
  document.documentElement.hasAttribute("data-motion") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : 0;

const NUDGE: Record<StepKey, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
export const isStepKey = (key: string): key is StepKey => Object.hasOwn(NUDGE, key);

export const useFrameEdits = (board: FrameBoard) => {
  const reactFlow = useReactFlow<FrameNode>();
  const store = useStoreApi<FrameNode>();
  const controls = useCanvasControls();
  // The board as of each press: a host may give a new one at every render.
  const boardRef = useRef(board);
  boardRef.current = board;

  return useMemo(() => {
    const nodes = () => reactFlow.getNodes();
    const selected = () => nodes().filter((n) => n.selected);

    // One change at a time, in the order they were asked for.
    let turn = Promise.resolve();
    const perform = (change: () => Promise<void>) => {
      turn = turn.then(change).catch((error: unknown) => {
        console.error("[canvas-edit]", error);
        boardRef.current.notice("The board could not be changed.");
      });
    };

    // Once the canvas shows a change (frames on it, off it, or selected):
    // the next, an undo's or a second duplicate's, finds the canvas as this
    // one left it.
    const until = (there: () => boolean) =>
      new Promise<void>((resolve) => {
        if (there()) return resolve();
        const done = () => {
          clearTimeout(timer);
          stop();
          resolve();
        };
        const stop = store.subscribe(() => there() && done());
        const timer = setTimeout(done, SHOWN_MS);
      });
    const shown = (names: string[], present: boolean) => {
      const ids = names.map(frameNodeId);
      return until(() => ids.every((id) => store.getState().nodeLookup.has(id) === present));
    };

    const select = (names: string[]) => until(selectFrames(store, names));

    // Sigrid: read out to a screen reader, by React Flow's own live region.
    const say = (message: string) => store.setState({ ariaLiveMessage: message });

    // Sigrid: the keyboard goes along, while the canvas has it.
    const focus = async (name: string | null) => {
      for (let tries = 0; tries < FOCUS_TRIES && canvasHoldsFocus(store); tries++) {
        if (focusFrame(store, name)) return;
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    };

    // Frames a delete or a cut is taking, still on the canvas until it has:
    // a second press meanwhile isn't of them.
    const leaving = new Set<string>();
    const staying = () => selected().filter((n) => !leaving.has(n.data.componentName));
    // From the press, until they've gone (or couldn't).
    const leave = (names: string[]) => {
      for (const name of names) leaving.add(name);
      return () => names.forEach((name) => leaving.delete(name));
    };
    // Sigrid: a board is never empty.
    const mayLeave = (names: string[]) => {
      if (boardRef.current.list().some((f) => !leaving.has(f.id) && !names.includes(f.id))) return true;
      boardRef.current.notice(LAST_FRAME);
      return false;
    };

    // The selected frames the board has, as they are now.
    const copiesOf = (frames: FrameNode[]) => {
      const listed = new Map(boardRef.current.list().map((f) => [f.id, f]));
      return frames.flatMap((n) => {
        const f = listed.get(n.data.componentName);
        return f ? [{ id: f.id, label: f.label, content: f.content, layout: frameLayoutOf(n) }] : [];
      });
    };
    const clipOf = (frames: ReturnType<typeof copiesOf>): Clip => ({
      id: crypto.randomUUID(),
      source: boardRef.current.source,
      sourceName: boardRef.current.sourceName,
      text: frames.map((f) => f.label).join("\n"),
      frames: frames.map(({ id, content, layout }) => ({ id, content, layout })),
      made: [],
      pastes: 0,
    });

    // New frames, selected once they're on the canvas. None: the board said why.
    const arrive = async (board: FrameBoard, made: Made) => {
      if ("refused" in made) {
        board.notice(made.refused);
        return [];
      }
      await shown(made.ids, true);
      await select(made.ids);
      if (made.ids.length === 1) await focus(made.ids[0]!);
      return made.ids;
    };

    // The focus goes with a frame that has it: the canvas keeps it.
    const depart = (names: string[]) => {
      const focused = document.activeElement?.closest<HTMLElement>(".react-flow__node")?.dataset.id;
      if (focused && names.some((name) => frameNodeId(name) === focused)) void focus(null);
      return shown(names, false);
    };

    const deleteFrames = (names: string[], said: string) => {
      const board = boardRef.current;
      controls.flush();
      const left = leave(names);
      perform(async () => {
        try {
          board.remove(names);
          await depart(names);
          // Sigrid: the board has selected another frame: the keyboard and the view go to it.
          const next = board.selected();
          await focus(next);
          bringBack([next]);
          say(`${said} ${count(names.length)}.`);
        } finally {
          left();
        }
      });
    };

    // The view's middle, and whether a box is in the view, on the canvas.
    const view = () => {
      const rect = store.getState().domNode?.getBoundingClientRect();
      if (!rect) return null;
      const topLeft = reactFlow.screenToFlowPosition({ x: rect.left, y: rect.top });
      const bottomRight = reactFlow.screenToFlowPosition({ x: rect.right, y: rect.bottom });
      return {
        middle: { x: (topLeft.x + bottomRight.x) / 2, y: (topLeft.y + bottomRight.y) / 2 },
        shows: (l: FrameLayout) =>
          l.x < bottomRight.x && l.x + l.width > topLeft.x && l.y < bottomRight.y && l.y + l.height > topLeft.y,
        showsWhole: (l: FrameLayout) =>
          l.x >= topLeft.x && l.y >= topLeft.y && l.x + l.width <= bottomRight.x && l.y + l.height <= bottomRight.y,
      };
    };
    // Sigrid: brought into view if they aren't in it whole, with room for their
    // names, and no closer than the view is now.
    const reveal = (names: string[]) => {
      const layouts = nodes().filter((n) => names.includes(n.data.componentName)).map(frameLayoutOf);
      const seen = view();
      if (!seen || layouts.length === 0 || layouts.every(seen.showsWhole)) return;
      void reactFlow.fitView({
        nodes: names.map((name) => ({ id: frameNodeId(name) })),
        padding: FRAME_PADDING,
        maxZoom: reactFlow.getZoom(),
        duration: flight(),
      });
    };

    // Sigrid: only when nothing of them can be seen: a change where they stand
    // doesn't move the view.
    const bringBack = (names: string[]) => {
      const layouts = nodes().filter((n) => names.includes(n.data.componentName)).map(frameLayoutOf);
      if (layouts.length > 0 && !inSight(store, layouts)) reveal(names);
    };

    // Sigrid: an undo or a redo is the board's. What it brought back is
    // selected, or what it changed, or else what it moved: a frame that only
    // made room for a changed one isn't picked. When it only took frames away,
    // the frame the board has selected then.
    const travel = (direction: "undo" | "redo") => {
      const board = boardRef.current;
      nudgedAt = -Infinity;
      controls.flush();
      perform(async () => {
        const before = new Map(board.list().map((f) => [f.id, f]));
        board[direction]();
        const after = board.list();
        const here = new Set(after.map((f) => f.id));
        const back = after.filter((f) => !before.has(f.id));
        const gone = [...before.keys()].filter((id) => !here.has(id));
        const face = ({ content, layout }: ListedFrame) => JSON.stringify([content, layout]);
        const changed = after.filter((f) => before.has(f.id) && face(before.get(f.id)!) !== face(f));
        const own = ({ content, layout: { width, height } }: ListedFrame) => JSON.stringify([content, width, height]);
        const edited = changed.filter((f) => own(before.get(f.id)!) !== own(f));
        const touched = edited.length > 0 ? edited : changed;
        await depart(gone);
        await shown(back.map((f) => f.id), true);
        const picked =
          back.length > 0 && back.length < after.length ? back.map((f) => f.id)
          : back.length > 0 || gone.length > 0 || (touched.length > 1 && touched.length === after.length) ? [board.selected()]
          : touched.map((f) => f.id);
        await select(picked);
        if (picked.length === 1) await focus(picked[0]!);
        bringBack(picked);
        say(direction === "undo" ? "Undone." : "Redone.");
      });
    };

    let nudgedAt = -Infinity;
    const nudging = () => performance.now() - nudgedAt < NUDGE_MS;

    return {
      // The selected frames, onto the clipboard: what they show now. Null:
      // none selected, so the clipboard's the page's.
      copy() {
        const frames = copiesOf(staying());
        if (frames.length === 0) return null;
        clip = clipOf(frames);
        say(`Copied ${count(frames.length)}.`);
        return clip;
      },

      // Copied, then deleted: undone, they're back.
      cut() {
        const frames = copiesOf(staying());
        const names = frames.map((f) => f.id);
        if (frames.length === 0 || !mayLeave(names)) return null;
        clip = clipOf(frames);
        deleteFrames(names, "Cut");
        return clip;
      },

      // Whether the system clipboard's frames are the ones copied here last.
      // Its text alone will do when that's all it kept (the menu's Copy).
      holdsClip(data: DataTransfer | null) {
        if (!clip || !data) return false;
        const id = data.getData(CLIP_TYPE);
        return id ? id === clip.id : data.getData("text/plain") === clip.text;
      },

      // The clipboard's frames as new ones, under the pointer (a point on
      // screen) if it's on the canvas. Else beside the ones copied, each
      // paste further on, or, with those gone (a cut) and out of view, in
      // the middle of it.
      paste(at: { x: number; y: number } | null) {
        const board = boardRef.current;
        const pasting = clip;
        if (!pasting) return;
        if (pasting.source !== board.source) {
          board.notice(`These frames come from ${pasting.sourceName}. Frames paste only into the source they were copied from.`);
          return;
        }
        const still = at && pasting.under && pasting.under.x === at.x && pasting.under.y === at.y;
        pasting.under = at ? { ...at, times: still ? pasting.under!.times + 1 : 0 } : undefined;
        const further = (pasting.under?.times ?? 0) * PASTE_OFFSET;
        controls.flush();
        perform(async () => {
          const { frames } = pasting;
          const here = new Set(board.list().map((f) => f.id));
          // Sigrid: a pasted frame has an id of its own, so a cut's frames are
          // "present" as the ones an earlier paste made of them.
          const present = [...frames.map((f) => f.id), ...pasting.made].some((id) => here.has(id));
          const was = frames.map((f) => f.layout);
          const shown = view();
          const under = at && reactFlow.screenToFlowPosition(at);
          const layouts = under
            ? centredOn(was, { x: under.x + further, y: under.y + further })
            : present
              ? offsetBy(was, ++pasting.pastes)
              : !shown || was.some(shown.shows)
                ? was
                : centredOn(was, shown.middle);
          const made = await arrive(board, board.create(frames.map(({ content }, i) => ({ content, layout: layouts[i]! }))));
          pasting.made.push(...made);
          if (!under) reveal(made);
        });
      },

      // Copies of the selected frames, beside them. The clipboard is left be.
      duplicate() {
        const board = boardRef.current;
        if (selected().length === 0) return;
        controls.flush();
        perform(async () => {
          // The frames selected when its turn comes: after a duplicate still
          // being made, that one's copies, so each lands further on.
          const names = selected().map((n) => n.data.componentName);
          if (names.length > 0) reveal(await arrive(board, board.duplicate(names)));
        });
      },

      deleteSelected() {
        const names = staying().map((n) => n.data.componentName);
        if (names.length > 0 && mayLeave(names)) deleteFrames(names, "Removed");
      },

      // Before each change, flush: a run of arrow keys still settling is a
      // move made before it, to undo after it.
      undo: () => travel("undo"),
      redo: () => travel("redo"),
      canUndo: () => boardRef.current.canUndo() || nudging(),
      canRedo: () => boardRef.current.canRedo(),

      selectAll: () => store.getState().addSelectedNodes(nodes().map((n) => n.id)),

      // The canvas keeps the focus, which React Flow takes off a frame cleared
      // by Escape.
      clearSelection() {
        store.getState().unselectNodesAndEdges();
        void focus(null);
      },

      // Sigrid: whether a drag or a resize is under way: the arrows wait.
      busy: () => nodes().some((n) => n.dragging || n.resizing),

      // Sigrid: the selected frames, a step of `by` pixels. React Flow's own
      // changes, so the canvas tells the board once, when the run ends.
      nudge(key: StepKey, by: number) {
        const { nodeLookup, triggerNodeChanges } = store.getState();
        const moved = [...nodeLookup.values()]
          .filter((n) => n.selected)
          .map((n) => ({ id: n.id, position: { x: n.position.x + NUDGE[key].x * by, y: n.position.y + NUDGE[key].y * by } }));
        if (moved.length === 0) return;
        nudgedAt = performance.now();
        triggerNodeChanges(moved.map((n) => ({ ...n, type: "position" as const })));
        const { x: left, y: top } = moved[0]!.position;
        say(`Moved ${moved.length === 1 ? "" : `${count(moved.length)} `}${key.slice(5).toLowerCase()}. ${moved.length === 1 ? "Now" : "The first is now"} at ${Math.round(left)}, ${Math.round(top)}.`);
        // The view goes along when a frame that was in it whole would leave it.
        const seen = view();
        const [one] = selected();
        if (!seen || !one || !seen.showsWhole(frameLayoutOf(one))) return;
        const layout = { ...frameLayoutOf(one), ...moved.find((n) => n.id === one.id)!.position };
        if (seen.showsWhole(layout)) return;
        const { transform: [x, y, zoom] } = store.getState();
        void reactFlow.setViewport({ x: x - NUDGE[key].x * by * zoom, y: y - NUDGE[key].y * by * zoom, zoom });
      },

      // The frame that way, selected, and brought into view if it isn't.
      step(key: StepKey) {
        controls.flush();
        const next = frameTowards(nodes().map(frameLayoutOf), new Set(selected().map((n) => n.data.componentName)), key);
        if (!next) return;
        void select([next.componentName]);
        void focus(next.componentName);
        reveal([next.componentName]);
      },
    };
  }, [reactFlow, store, controls]);
};

export type FrameEdits = ReturnType<typeof useFrameEdits>;

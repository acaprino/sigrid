import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { frameNodeId, useFocusComponent } from "@/renderer/canvas/Canvas";
import { useStore, useStoreApi } from "@/renderer/canvas/flow-store";
import { useWorkspaceStore } from "@/renderer/store/workspace";
import { commentId, listComments, noteId, noteLimit, type BoardFrame, type NoteElement, type NotePin } from "@/renderer/lib/api";
import { CommentBoxAt, FrameCommentTarget, useCloseOnClickAway } from "./pieces";
import { CommentCard, PlacementContext, Pins, useBeside, type Placement } from "./placed";
import { useAnchoredFlow } from "./anchors";
import { findIn, toFlow, type Actions } from "./model";
import { useCommentStore, type Pos } from "./store";
import { useCanvasTool } from "@/renderer/store/canvas-tool";

// Comments for an agent, on the canvas, with the Comment tool on (design:
// CommentFlow, variation A — the box by the pin; the list is the board's
// inspector).
//  - Click a frame to drop a pin there, on the element under it; the box
//    opens by it. ↵ adds a comment to the frame's notes.
//  - Clicking a comment — its row in the inspector or its pin — opens it on
//    the canvas. Edit is an explicit action there; only open comments can be
//    edited.
//  - A comment is resolved by the person here, or by the agent through the
//    board's file, with its words. Either can be reopened.
// Sigrid: the notes and what can be done with them are the board's, which has
// the one history. Nothing here keeps a comment.

export type NoteActions = {
  // A new note on `frame`, at its pin. Returns its id (`note-3`), or null where it couldn't be added: the box stays.
  add: (frame: string, text: string, on: { pin: NotePin; element?: NoteElement }) => string | null;
  edit: (frame: string, note: string, text: string) => void;
  resolve: (frame: string, note: string) => void;
  reopen: (frame: string, note: string) => void;
  remove: (frame: string, note: string) => void;
  // What is typed in the box, on each change: the frame's unfinished comment. Empty once it is added.
  setDraft: (frame: string, text: string) => void;
};
export type CommentFlowProps = {
  frames: readonly BoardFrame[];
  // The unfinished comment of each frame, by its id.
  drafts: Readonly<Record<string, string>>;
  actions: NoteActions;
};

/* ── Pieces ────────────────────────────────────────────────────────────── */

// Where a point in a frame is on screen, by the canvas's pan and zoom.
const CanvasPlacement = ({ children }: { children: ReactNode }) => {
  const flow = useStoreApi();
  // Each a change in where frames are on screen.
  const nodes = useStore((s) => s.nodes);
  const transform = useStore((s) => s.transform);
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const value = useMemo<Placement>(
    () => ({
      width,
      height,
      at: (frame, pos) => {
        const node = flow.getState().nodeLookup.get(frameNodeId(frame));
        if (!node) return null;
        const at = node.internals.positionAbsolute;
        const [tx, ty, k] = transform;
        // Sigrid: at its frame's edge when its element is scrolled out of it, not over another frame.
        const within = (n: number, size: number | undefined) => Math.max(0, size === undefined ? n : Math.min(n, size));
        return {
          x: (at.x + within(pos.x, node.measured?.width)) * k + tx,
          y: (at.y + within(pos.y, node.measured?.height)) * k + ty,
        };
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `nodes` is when they move.
    [flow, nodes, transform, width, height],
  );
  return <PlacementContext.Provider value={value}>{children}</PlacementContext.Provider>;
};

const CommentBox = ({ frame, pos, ...rest }: { frame: string; pos: Pos; add: (t: string) => void; preset?: string; onType: (t: string) => void; limit: string | null }) => {
  const at = useBeside(frame, pos);
  return at && <CommentBoxAt at={at} {...rest} />;
};


/* ── On the canvas ─────────────────────────────────────────────────────── */

export const renderFrameComments = ({ componentName }: { componentName: string }) => (
  <FrameCommentTarget frame={componentName} />
);

// The pins, the box and the open comment, over the canvas. Mounted
// inside React Flow, for the frames' places on screen.
// Sigrid: anew for each source: note-1 is another note there.
export const CommentFlow = (props: CommentFlowProps) => {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  return <Comments key={workspaceId} {...props} />;
};

const Comments = ({ frames, drafts, actions }: CommentFlowProps) => {
  const active = useCanvasTool() === "comment";
  const box = useCommentStore((s) => s.box);
  const opened = useCommentStore((s) => s.opened);
  const lit = useCommentStore((s) => s.lit);
  const { setBox, setOpened, setEdit } = useCommentStore.getState();
  const listed = useMemo(() => toFlow(listComments(frames)), [frames]);
  // Pins on their elements, while they're showing.
  const f = useAnchoredFlow(listed, () => active);

  // An opened comment whose pin is off screen: the canvas goes to its frame,
  // as the component list's View does. A comment opened from the list is the
  // usual case.
  const flow = useStoreApi();
  const focusComponent = useFocusComponent();
  const reveal = (id: number) => {
    const c = findIn(f, id);
    if (!c) return;
    const { nodeLookup, transform, width, height } = flow.getState();
    const at = nodeLookup.get(frameNodeId(c.frame))?.internals.positionAbsolute;
    if (!at) return;
    const [tx, ty, k] = transform;
    const x = (at.x + c.pos.x) * k + tx;
    const y = (at.y + c.pos.y) * k + ty;
    if (x < 0 || y < 0 || x > width || y > height) focusComponent(c.frame);
  };
  const openedId = opened?.id;
  const revealRef = useRef(reveal);
  revealRef.current = reveal;
  useEffect(() => {
    if (openedId !== undefined) revealRef.current(openedId);
  }, [openedId]);

  useCloseOnClickAway();

  // Sigrid: the focus after an action, once what the action changed is drawn:
  // the first of these that's still there, or else the frame.
  const layer = useRef<HTMLDivElement>(null);
  const next = useRef<{ to: (HTMLElement | number | null | undefined)[]; frame: string } | null>(null);
  useEffect(() => {
    if (!next.current) return;
    const { to, frame } = next.current;
    next.current = null;
    const found = to
      .map((x) => (typeof x === "number" ? layer.current?.querySelector<HTMLElement>(`[data-comment-pin="${x}"]`) : x))
      .find((x) => x?.isConnected);
    (found ?? flow.getState().domNode?.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(frameNodeId(frame))}"]`))?.focus({ preventScroll: true });
  });

  // What had the focus when the comment opened (its row, its pin) has it back
  // when it closes. In a layout effect: the card takes it in an effect.
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const had = document.activeElement;
    opener.current = openedId !== undefined && had instanceof HTMLElement && had !== document.body && !(had instanceof HTMLIFrameElement) ? had : null;
  }, [openedId]);

  // An opened comment that's gone (Undo, another tab): its card goes, and the focus it had goes to its frame.
  const shown = findIn(f, openedId);
  const lastFrame = useRef("");
  if (shown) lastFrame.current = shown.frame;
  const missing = opened !== null && !shown;
  useEffect(() => {
    if (!missing) return;
    if (document.activeElement === document.body) next.current = { to: [], frame: lastFrame.current };
    useCommentStore.getState().setOpened(null);
  }, [missing]);

  // The comment beside this one, for the focus when it loses its pin: the next on its frame, or the one before.
  const nextPin = (c: { id: number; frame: string }) => {
    const pins = f.draft.filter((x) => x.frame === c.frame);
    const i = pins.findIndex((x) => x.id === c.id);
    return (pins[i + 1] ?? pins[i - 1])?.id;
  };
  const act = (id: number, on: (c: { id: number; frame: string }) => void) => {
    const c = findIn(f, id);
    if (c) on(c);
  };
  const a: Actions = {
    add: (text) => {
      if (!box) return;
      const { frame, pos, element, context } = box;
      const id = actions.add(frame, text, { pin: pos, ...(element ? { element: { ...element, ...(context ? { context } : {}) } } : {}) });
      if (id === null) return;
      actions.setDraft(frame, "");
      next.current = { to: [commentId(id)], frame };
      setBox(null);
    },
    edit: (id, text) => act(id, (c) => actions.edit(c.frame, noteId(id), text)),
    resolve: (id) =>
      act(id, (c) => {
        next.current = { to: [nextPin(c)], frame: c.frame };
        setOpened(null);
        actions.resolve(c.frame, noteId(id));
      }),
    reopen: (id) => act(id, (c) => actions.reopen(c.frame, noteId(id))),
    remove: (id) =>
      act(id, (c) => {
        next.current = { to: [nextPin(c)], frame: c.frame };
        setOpened(null);
        setEdit(id, null);
        actions.remove(c.frame, noteId(id));
      }),
    open: (id, edit = false) => {
      setBox(null);
      setOpened({ id, edit });
    },
    opened: openedId ?? null,
  };

  // Sigrid: Escape goes back one step, before the board's own Escape (leaving
  // the tool): an edit to its comment, then the comment or the box closed.
  // On the window first, for the Escape a frame passes on (inspector/bridge)
  // as for one pressed in the box. Not one pressed outside the canvas.
  const back = (): boolean => {
    if (opened) {
      if (opened.edit && shown?.state === "draft") setOpened({ id: opened.id, edit: false });
      else {
        next.current = { to: [opener.current, opened.id], frame: shown?.frame ?? "" };
        setOpened(null);
      }
      return true;
    }
    if (!box) return false;
    next.current = { to: [], frame: box.frame };
    setBox(null);
    return true;
  };
  const backRef = useRef(back);
  backRef.current = back;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing || e.keyCode === 229) return;
      if (e.target instanceof Element && e.target !== document.body && !flow.getState().domNode?.contains(e.target)) return;
      if (!backRef.current()) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, flow]);

  // Pins, the box and the open comment are the Comment tool's. The list is
  // the inspector's.
  const boxFrame = box && frames.find((x) => x.id === box.frame);
  return (
    <CanvasPlacement>
      <div ref={layer} className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {active && <Pins f={f} lit={lit} a={a} />}
        {active && box && boxFrame && (
          <CommentBox
            key={`${box.frame},${box.pos.x},${box.pos.y}`}
            frame={box.frame}
            pos={box.pos}
            add={a.add}
            preset={drafts[box.frame]}
            onType={(t) => actions.setDraft(box.frame, t)}
            limit={noteLimit(boxFrame)}
          />
        )}
        {active && opened && <CommentCard key={opened.id} f={f} id={opened.id} editing={opened.edit} a={a} />}
      </div>
    </CanvasPlacement>
  );
};

import {
  ReactFlow,
  useKeyPress,
  useReactFlow,
  type Node,
  type NodeTypes,
  type NodeProps,
  type NodeChange,
  type FitViewOptions,
  NodeResizer,
  SelectionMode,
  MiniMap,
} from "@xyflow/react";
import { applyNodeChanges, useNodesState, useStore, useStoreApi } from "./flow-store";
import "@xyflow/react/dist/style.css";
import "./canvas.css";
import {
  createContext,
  memo,
  useContext,
  useMemo,
  useState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Button, Skeleton } from "@acaprino/sigrid/primitives";
import { ESCAPE_MESSAGE } from "../../../layout";
import { cn } from "@/renderer/lib/utils";
import { useMountEffect } from "@/renderer/hooks/use-mount-effect";
import { PrioritySemaphore } from "./semaphore";
import { PillToggleToolbar } from "./PillToggleToolbar";
import { MAX_SIZE, MIN_SIZE, clampSize, type FrameSize } from "./frame-size";

// The canvas is shared by the shell and the published viewer, so nothing in
// this folder reaches for the shell's API, stores or Electron: whatever differs
// between the two comes in through props.

export type FrameLayout = {
  componentName: string;
  x: number;
  y: number;
  width: number;
  height: number;
  // Its size was set in its toolbar's size menu: what its component reports
  // of its own size no longer changes it. Absent: false.
  sized?: boolean;
  // Its height hugs its component's content (the menu's Auto), as the frame
  // reports it (component-content-size). Absent: false.
  autoHeight?: boolean;
};

// The React Flow node that holds a component's frame.
// Sigrid: componentName is the board's frame id (frame-3), and so is the node's.
export const frameNodeId = (componentName: string) => componentName;

// A move the user made, of one frame.
export type FrameMove = {
  componentName: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
};

// For a host that edits the canvas (the shell's copy, paste and undo), from
// inside it: useCanvasControls in the canvas's children.
export type CanvasControls = {
  // Puts frames where they're told and saves it, without telling the move
  // listeners: an undo's own move isn't one to undo.
  moveFrames: (positions: { componentName: string; x: number; y: number }[]) => void;
  // Tells the move listeners of a move still being made (a run of arrow keys)
  // now, before an undo, which comes after it.
  flushMoves: () => void;
  // Each move the user makes, once it ends. Gives back an unsubscribe.
  onFramesMoved: (listener: (moves: FrameMove[]) => void) => () => void;
  // Sigrid: puts frames where the board's history says, place and size, and
  // tells no one: not the move listeners, onLayoutsCommit or onLayoutsChange.
  placeFrames: (layouts: FrameLayout[]) => void;
  // Sigrid: tells the move listeners and onLayoutsCommit of a change still
  // being made now, before an undo or a change of board, which come after it.
  flush: () => void;
};

const CanvasControlsContext = createContext<CanvasControls | null>(null);

export const useCanvasControls = () => {
  const controls = useContext(CanvasControlsContext);
  if (!controls) throw new Error("useCanvasControls must be used inside the Canvas");
  return controls;
};

// How long after its last arrow key a move by the keys ends.
const MOVE_SETTLE_MS = 300;

// Pans and zooms the canvas to one component's frame. For the host's own
// controls (a component list, a "View" button): call it inside the same
// ReactFlowProvider as the canvas.
// It flies there; `{ duration: 0 }` jumps.
// Sigrid: it flies only while the page has motion on, and jumps otherwise.
// React Flow 13 reads a number as pixels, where upstream's 0.3 was a share.
// Room for the frames' names above them, and never larger than life.
export const FRAME_PADDING = { top: "64px", bottom: "24px", x: "24px" } as const;
const FIT: FitViewOptions = { padding: FRAME_PADDING, maxZoom: 1 };
const flies = () =>
  document.documentElement.hasAttribute("data-motion") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const flight = () => (flies() ? 300 : 0);
export const useFocusComponent = () => {
  const reactFlow = useReactFlow();
  return useCallback(
    (componentName: string, { duration = flight() }: { duration?: number } = {}) => {
      reactFlow.fitView({
        nodes: [{ id: frameNodeId(componentName) }],
        duration,
        padding: FRAME_PADDING,
        maxZoom: 1,
      });
    },
    [reactFlow],
  );
};

// Touch screens (a phone opening a published canvas) have no wheel or middle
// button to pan with, so a drag on the background pans instead of drawing a
// selection box.
const coarsePointer = window.matchMedia("(pointer: coarse)");
const useCoarsePointer = () =>
  useSyncExternalStore(
    (onChange) => {
      coarsePointer.addEventListener("change", onChange);
      return () => coarsePointer.removeEventListener("change", onChange);
    },
    () => coarsePointer.matches,
  );

// Sigrid: whether the last press was a finger's, on a laptop with a touch
// screen as on a phone. A finger on a frame pans the view, and moves the frame
// only by its name (useNameDrag); a mouse drags the whole frame.
const useFinger = () => {
  const coarse = useCoarsePointer();
  const [last, setLast] = useState<boolean | null>(null);
  const onPress = useCallback((e: React.PointerEvent) => {
    if (e.pointerType) setLast(e.pointerType === "touch");
  }, []);
  // The arrow keys move what a mouse could drag, whatever pressed last.
  const onKey = useCallback((e: React.KeyboardEvent) => {
    if (e.key.startsWith("Arrow")) setLast(false);
  }, []);
  return { finger: last ?? coarse, onPress, onKey };
};

// Per-frame actions reach the node renderers through context rather than node
// data, so nodeTypes can stay module-level (see below).
type FrameActions = {
  onFullscreen: (url: string) => void;
  // Without it, frames have no size menu.
  onFrameSize?: (id: string, update: (size: FrameSize) => FrameSize) => void;
  // Rendered in the size menu while it's open (CanvasProps' sizeMenu).
  MenuCovers?: ComponentType;
  onSeeCode?: (componentName: string) => void;
  onRefresh?: () => void;
  frameLayer?: FrameLayer;
  framesTakePointer?: boolean;
  onFrameActivity?: () => void;
  readOnly?: boolean;
  // Sigrid: the frame in use, and the frames that may be loaded (null: all).
  interactive: string | null;
  setInteractive: (componentName: string | null) => void;
  live: ReadonlySet<string> | null;
  // Sigrid: Space is held: a drag pans, over a frame and its name too.
  panning: boolean;
};

// Drawn over a frame's preview, for a host's own tools (the shell's
// inspector). It gets the iframe once there is one.
export type FrameLayer = (frame: {
  componentName: string;
  iframe: HTMLIFrameElement | null;
}) => ReactNode;

const FrameActionsContext = createContext<FrameActions>({
  onFullscreen: () => {},
  interactive: null,
  setInteractive: () => {},
  live: null,
  panning: false,
});

// The frames' toolbars share one layer over the canvas. A pan moves the
// layer: one style write. A zoom writes each toolbar's place (its frame's
// corner, at the new zoom) straight to its element. Neither renders a
// toolbar: one renders with its frame's node, which a pan or zoom doesn't
// render. React Flow's NodeToolbar renders, and writes its place, for every
// toolbar on every step of a move.
const ToolbarLayerContext = createContext<HTMLDivElement | null>(null);

// Above the frame's top left corner (x, y on the canvas), 8px clear of it at
// any zoom. Not a CSS variable for the zoom: changing one restyles every
// element under the layer, toolbars' insides included.
const toolbarTransform = (x: number, y: number, zoom: number) =>
  `translate(${x * zoom}px, ${y * zoom}px) translateY(calc(-100% - 8px))`;

// A frame's name takes no more than its frame's width on screen (the rest cut
// with an ellipsis, canvas.css), so zoomed out, names don't run over each
// other. Under this, a letter and an ellipsis at most would show, which say
// nothing: the name is hidden.
const MIN_TOOLBAR_WIDTH = 24;
const toolbarWidth = (width: number, zoom: number) => width * zoom;
const toolbarHidden = (px: number) => (px < MIN_TOOLBAR_WIDTH ? "hidden" : "");

// Sigrid: a selected frame's too, so it covers no other frame's name. Its size
// and buttons are beside the name while the frame is wide enough on screen;
// under the first width only the size is, with the rest in its menu, and under
// the second only the name, which would keep too few letters.
const WIDE_TOOLBAR = 384;
const NARROW_TOOLBAR = 144;
// What the count of open comments and the failure mark take from the name.
const NOTES_WIDTH = 40;
const FAILED_WIDTH = 22;

// Sizes a frame's toolbar to its frame on screen or, with no width, lets it
// take what it needs. The one writer of its width and visibility, for its
// render and for the layer's zoom alike: a style prop would leave them as the
// zoom last wrote them, React comparing with its own last render, not them.
const sizeToolbar = (toolbar: HTMLElement, width: number | undefined, zoom: number) => {
  if (width === undefined) {
    toolbar.style.width = "";
    toolbar.style.visibility = "";
    return;
  }
  const px = toolbarWidth(width, zoom);
  toolbar.style.width = `${px}px`;
  toolbar.style.visibility = toolbarHidden(px);
};

const FrameToolbar = ({
  id,
  x,
  y,
  width,
  zIndex,
  children,
}: {
  id: string;
  x: number;
  y: number;
  // The frame's width on the canvas; none until it's known.
  width: number | undefined;
  zIndex: number;
  children: ReactNode;
}) => {
  const layer = useContext(ToolbarLayerContext);
  const { panning } = useContext(FrameActionsContext);
  const store = useStoreApi();
  const ref = useRef<HTMLDivElement>(null);
  // Before the paint, and only when its width changes (a resize, a select):
  // a zoom resizes it in the layer, without a render.
  useLayoutEffect(() => {
    if (ref.current) sizeToolbar(ref.current, width, store.getState().transform[2]);
  }, [layer, width, store]);
  if (!layer) return null;
  // nokey: keys pressed in it (arrows through its menus, Enter, Escape) are
  // its own, not React Flow's for its frame's node, which they reach through
  // the portal.
  return createPortal(
    <div
      ref={ref}
      className={cn("react-flow__node-toolbar canvas-frame-toolbar nodrag nokey", !panning && "nopan")}
      data-id={id}
      // For the layer, which places and sizes it again when the zoom changes.
      data-x={x}
      data-y={y}
      data-w={width}
      style={{
        transform: toolbarTransform(x, y, store.getState().transform[2]),
        zIndex: zIndex + 1,
      }}
    >
      {children}
    </div>,
    layer,
  );
};

// The window's own element that had the focus last (the chat's box, a
// panel's field), outside the frames: where a frame that takes the focus by
// itself gives it back, so what the user was typing keeps going there. None
// once the focus left it for the page itself (a press on the canvas): then
// the window has it, and the canvas's keys.
let shellFocus: HTMLElement | null = null;
let trackingShellFocus = false;
const trackShellFocus = () => {
  if (trackingShellFocus) return;
  trackingShellFocus = true;
  document.addEventListener(
    "focusin",
    (e) => {
      if (e.target instanceof HTMLElement && !(e.target instanceof HTMLIFrameElement)) shellFocus = e.target;
    },
    true,
  );
  document.addEventListener(
    "focusout",
    (e) => {
      const left = e.target;
      // Into a frame, it's still the one to give back to; settled after this event.
      setTimeout(() => {
        if (shellFocus === left && document.activeElement === document.body) shellFocus = null;
      });
    },
    true,
  );
};

// The focus out of a frame: to the window's element that had it before, when
// it's still there to take it, or else to the window.
const takeFocusFrom = (iframe: HTMLIFrameElement) => {
  iframe.blur();
  const to = shellFocus;
  if (to?.isConnected) to.focus({ preventScroll: true });
  if (!to || document.activeElement !== to) window.focus();
};

// Sigrid: what a frame's screen has said of itself: nothing yet, nothing for
// too long, that it has drawn (component-size) or that it can't. Asleep: it
// isn't loaded, the host having others nearer to the view (maxLive).
type FrameState = "asleep" | "waiting" | "late" | "drawn" | "failed";

type IframeNodeProps = {
  componentName: string;
  title: string;
  url: string | undefined;
  selected: boolean;
  state: FrameState;
  onLoad?: () => void;
  onReload: () => void;
};

const IframeNode = memo(({ componentName, title, url, selected, state, onLoad, onReload }: IframeNodeProps) => {
  const [, setIsResizing] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframe, setIframe] = useState<HTMLIFrameElement | null>(null);
  const { frameLayer, framesTakePointer, readOnly, interactive, setInteractive } = useContext(FrameActionsContext);
  // Sigrid: the host says which frame is in use (Canvas's interactive).
  const interactionMode = interactive === componentName;
  const setIframeRef = useCallback((el: HTMLIFrameElement | null) => {
    iframeRef.current = el;
    setIframe(el);
  }, []);

  // Exit interaction mode when node is deselected
  const wasSelected = useRef(selected);
  useEffect(() => {
    if (wasSelected.current && !selected && interactionMode) {
      setInteractive(null);
    }
    wasSelected.current = selected;
  }, [selected, interactionMode, setInteractive]);

  // A frame's page can take the focus by itself (an input that autofocuses as
  // it loads), and the keys would go to it: none of the window's shortcuts
  // would work until a click took the focus back. Only a frame in use (in
  // interaction mode, or under the inspector) keeps it; any other gives it
  // back to where it was taken from (see shellFocus).
  const inUse = interactionMode || !!framesTakePointer;
  const inUseRef = useRef(inUse);
  inUseRef.current = inUse;
  useEffect(() => {
    if (!iframe) return;
    trackShellFocus();
    const giveBack = () => {
      if (inUseRef.current || document.activeElement !== iframe) return;
      takeFocusFrom(iframe);
    };
    // The window's blur is the focus going into a frame (or to another app,
    // when nothing here has it): after it, it's settled where it went.
    const onBlur = () => setTimeout(giveBack);
    const onLoad = () => setTimeout(giveBack);
    window.addEventListener("blur", onBlur);
    iframe.addEventListener("load", onLoad);
    giveBack();
    return () => {
      window.removeEventListener("blur", onBlur);
      iframe.removeEventListener("load", onLoad);
    };
  }, [iframe]);
  // Leaving interaction mode, the frame gives the focus back too: to the
  // window, as the user was on the canvas, not to a field they left before.
  useEffect(() => {
    if (!inUse && iframe && document.activeElement === iframe) {
      shellFocus = null;
      takeFocusFrom(iframe);
      // Sigrid: to the frame, so the keyboard goes on from where it was.
      iframe.closest<HTMLElement>(".react-flow__node")?.focus({ preventScroll: true });
    }
  }, [inUse, iframe]);

  // Sigrid: in use, the screen has the keyboard, and its page says when an
  // Escape was not its own (showcase/canvas/preview.tsx).
  useEffect(() => {
    if (!interactionMode || !iframe) return;
    iframe.focus({ preventScroll: true });
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === ESCAPE_MESSAGE && e.source === iframe.contentWindow) setInteractive(null);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [interactionMode, iframe, setInteractive]);

  const handleDoubleClick = useCallback(() => {
    setInteractive(componentName);
  }, [componentName, setInteractive]);

  // Use a class-based approach for resizing to avoid re-renders
  const handleResizeStart = useCallback(() => {
    setIsResizing(true);
    iframeRef.current?.classList.add("resizing");
  }, []);

  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);
    iframeRef.current?.classList.remove("resizing");
  }, []);

  return (
    <div
      className="iframe-node-container h-full w-full bg-paper shadow-lg"
      // Sigrid: no tabIndex. Its node has the focus, from Tab and from a press, with the frame's name.
      // Its Escape, while interactive, is its own: a host's keys (the shell's
      // keymap) leave a key a focused element names here to it.
      data-owns-keys={interactionMode ? "Escape" : undefined}
      data-frame-state={state}
      aria-busy={state === "waiting" || undefined}
    >
      <NodeResizer
        isVisible={selected && !readOnly}
        minWidth={MIN_SIZE}
        minHeight={MIN_SIZE}
        maxWidth={MAX_SIZE}
        maxHeight={MAX_SIZE}
        onResizeStart={handleResizeStart}
        onResizeEnd={handleResizeEnd}
      />

      {/* Iframe wrapper with overflow-hidden to clip iframe content */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Sigrid: a new address is a new iframe, so the browser's Back isn't
            a step back in one frame. No sandbox: the screens are the page's
            own origin, where one that lets scripts run isolates nothing, and
            it would block their forms and dialogs. */}
        {url && (
          <iframe
            key={url}
            ref={setIframeRef}
            src={url}
            title={title}
            // Tab passes it by, and its page's fields, until it's in use.
            tabIndex={interactionMode ? 0 : -1}
            className="iframe-content h-full w-full border-0"
            onLoad={onLoad}
          />
        )}
        {/* Asleep, its words are in its toolbar, at a size that reads at any zoom. */}
        {state === "asleep" ? <div className="absolute inset-0 bg-paper" /> : (!url || state === "waiting") && (
          <div data-frame-loading="" className="absolute inset-0 flex flex-col gap-4 bg-paper p-6">
            <Skeleton width="40%" height={24} />
            <Skeleton width="80%" />
            <Skeleton width="60%" />
          </div>
        )}
      </div>

      {/* Overlay on top of iframe - blocks events when not in interaction mode */}
      {!interactionMode && !framesTakePointer && (
        <div
          className={cn("absolute inset-0 z-10", readOnly ? "cursor-default" : "cursor-grab")}
          onDoubleClick={handleDoubleClick}
        />
      )}

      {(state === "failed" || state === "late") && (
        <div
          role="status"
          className="nodrag nopan absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-raised p-3 text-sm text-ink shadow-lg"
        >
          <span>{/* What went wrong is on the screen itself (showcase/canvas/preview.tsx). */}
            {state === "failed" ? "Fix the cause, then reload this screen." : "This screen is taking long to draw."}</span>
          <Button size="sm" variant="outline" onClick={onReload}>Reload</Button>
        </div>
      )}

      {frameLayer?.({ componentName, iframe })}
    </div>
  );
});

// Node data type for iframe nodes
type IframeNodeData = {
  url: string;
  componentName: string;
  // As in CanvasComponent.
  label?: string;
  detail?: string;
  notes?: number;
  // As in FrameLayout.
  sized?: boolean;
  autoHeight?: boolean;
};

// Define node type alias for better type inference
type IframeReactFlowNode = Node<IframeNodeData, "iframe">;

// A frame's node, for a host reading the canvas's (useReactFlow).
export type FrameNode = IframeReactFlowNode;

// How many frames load at once. The frames nearest the middle of the view
// go first, and a frame in view holds its place until its component has
// rendered (its first component-size message) or failed to (component-failed),
// not just until its page has loaded: the page's load comes before the
// component's own code is fetched and run, which is most of the work.
const frameLoads = new PrioritySemaphore(10);
// Each loading frame's release, for the message that says it rendered or failed.
const frameRendered = new Map<string, () => void>();
// A frame that sends neither (its component's code never arrives, or its
// runtime is from before component-failed) gives its place up this long after
// its page loads.
const RENDER_TIMEOUT_MS = 4000;
// Sigrid: where each frame hears that its screen has drawn or failed to.
const frameReports = new Map<string, (state: FrameState) => void>();
// Sigrid: how long a frame in view waits for that word before it says it's
// late, with a way to load it again.
const LATE_MS = 15000;

// How far a frame's middle is from the view's, in screen pixels.
const distanceFromView = (
  state: { nodeLookup: Map<string, { internals: { positionAbsolute: { x: number; y: number } }; measured?: { width?: number; height?: number } }>; transform: [number, number, number]; width: number; height: number },
  id: string,
) => {
  const node = state.nodeLookup.get(id);
  if (!node) return Infinity;
  const [tx, ty, zoom] = state.transform;
  const x = (node.internals.positionAbsolute.x + (node.measured?.width ?? 0) / 2) * zoom + tx;
  const y = (node.internals.positionAbsolute.y + (node.measured?.height ?? 0) / 2) * zoom + ty;
  return Math.hypot(x - state.width / 2, y - state.height / 2);
};

// Whether any of a frame is in the view. One that isn't doesn't render until
// it is (Chromium holds back frames out of view), so waiting for it to would
// hold its place for nothing.
const inView = (
  state: Parameters<typeof distanceFromView>[0],
  id: string,
) => {
  const node = state.nodeLookup.get(id);
  if (!node) return false;
  const [tx, ty, zoom] = state.transform;
  const left = node.internals.positionAbsolute.x * zoom + tx;
  const top = node.internals.positionAbsolute.y * zoom + ty;
  const right = left + (node.measured?.width ?? 0) * zoom;
  const bottom = top + (node.measured?.height ?? 0) * zoom;
  return right > 0 && bottom > 0 && left < state.width && top < state.height;
};

// Sigrid: the frames that may be loaded when the host caps them (maxLive): that
// many in all, the one in use and the one selected first, then the nearest to the
// middle of the view, chosen again once the view settles. null: all of them.
const useLiveFrames = (max: number | undefined, interactive: string | null) => {
  const store = useStoreApi();
  const [live, setLive] = useState<ReadonlySet<string> | null>(max === undefined ? null : new Set<string>());
  useEffect(() => {
    if (max === undefined) {
      setLive(null);
      return;
    }
    const settle = () => {
      const state = store.getState();
      const selected = state.nodes.filter((n) => n.selected);
      const pinned = new Set([interactive, selected.length === 1 ? selected[0]!.id : null]);
      const rank = (id: string) => (pinned.has(id) ? -1 : distanceFromView(state, id));
      const ids = state.nodes.map((n) => ({ id: n.id, rank: rank(n.id) })).sort((a, b) => a.rank - b.rank);
      const next = new Set(ids.filter((n, i) => i < max || n.rank < 0).map((n) => n.id));
      setLive((was) => (was?.size === next.size && [...next].every((id) => was.has(id)) ? was : next));
    };
    let timer = setTimeout(settle, MOVE_SETTLE_MS);
    const stop = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(settle, MOVE_SETTLE_MS);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [max, interactive, store]);
  return live;
};

// Sigrid: a frame moves by its name too, the only way a finger moves it. The
// frames selected with it go along, as in React Flow's own drag, whose changes
// these are.
const useNameDrag = (id: string) => {
  const store = useStoreApi();
  return useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !e.isPrimary) return;
      const handle = e.currentTarget;
      const { pointerId, clientX, clientY } = e;
      const { nodeLookup, domNode } = store.getState();
      const together = !!nodeLookup.get(id)?.selected;
      const from = [...nodeLookup.values()]
        .filter((n) => (together ? n.selected : n.id === id))
        .map((n) => ({ id: n.id, ...n.position }));
      let dragged = false;
      const tell = (to: PointerEvent, dragging: boolean) => {
        const { transform, triggerNodeChanges } = store.getState();
        const x = (to.clientX - clientX) / transform[2];
        const y = (to.clientY - clientY) / transform[2];
        triggerNodeChanges(
          from.map((n) => ({ id: n.id, type: "position", position: { x: n.x + x, y: n.y + y }, dragging })),
        );
      };
      const onMove = (to: PointerEvent) => {
        if (to.pointerId !== pointerId) return;
        // A press that slips a little is still a press.
        dragged ||= Math.hypot(to.clientX - clientX, to.clientY - clientY) > 4;
        if (dragged) tell(to, true);
      };
      const onEnd = (to: PointerEvent) => {
        if (to.pointerId !== pointerId) return;
        // The click a drag ends with isn't one on the frame (onNodeClick).
        const drop = (click: Event) => click.stopPropagation();
        if (dragged) {
          handle.addEventListener("click", drop);
          setTimeout(() => handle.removeEventListener("click", drop));
        }
        // As a press on the frame itself gives it the keyboard.
        domNode?.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onEnd);
        handle.removeEventListener("pointercancel", onEnd);
        if (dragged) tell(to, false);
      };
      handle.setPointerCapture?.(pointerId);
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onEnd);
      handle.addEventListener("pointercancel", onEnd);
    },
    [id, store],
  );
};

// Wrapper component that React Flow renders - defined OUTSIDE component to prevent recreation
const IframeNodeRenderer = ({
  id,
  data,
  selected,
  positionAbsoluteX,
  positionAbsoluteY,
  width,
  zIndex,
}: NodeProps<IframeReactFlowNode>) => {
  const [url, setUrl] = useState<string | undefined>(undefined);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const releaseRef = useRef<(() => void) | null>(null);
  // Only a selected node asks: each of them counting every node on each
  // store change (every step of a zoom) is frames × frames.
  const multiSelected = useStore((s) => selected && s.nodes.filter((n) => n.selected).length > 1);
  // The one frame selected: its toolbar opens, its whole name and its buttons.
  const solo = selected && !multiSelected;
  const { onFullscreen, onSeeCode, onRefresh, onFrameActivity, onFrameSize, MenuCovers, readOnly, live, panning } = useContext(FrameActionsContext);
  const asleep = !!live && !live.has(id);
  const [state, setState] = useState<FrameState>("waiting");
  // Sigrid: what its toolbar has room for. A zoom renders it only as this changes.
  const room = useStore((s) => {
    const node = solo && (s.nodeLookup.get(id) as IframeReactFlowNode | undefined);
    const px = node ? toolbarWidth(frameWidth(node), s.transform[2]) : 0;
    const marks = (data.notes ? NOTES_WIDTH : 0) + (state === "failed" ? FAILED_WIDTH : 0);
    return px >= WIDE_TOOLBAR ? "all" : px >= NARROW_TOOLBAR + marks ? "size" : "name";
  });
  const shownUrlRef = useRef(url);
  shownUrlRef.current = url;

  const store = useStoreApi();
  useEffect(() => {
    if (asleep) {
      setUrl(undefined);
      return;
    }
    let cancelled = false;

    frameLoads
      .acquire(() => distanceFromView(store.getState(), id))
      .then((release) => {
        if (cancelled) {
          release();
          return;
        }
        // Sigrid: back at the address it shows (a theme, and its undo): nothing
        // loads, so nothing would give the place up.
        if (shownUrlRef.current === data.url) {
          release();
          return;
        }
        releaseRef.current = release;
        frameRendered.set(data.componentName, release);
        setUrl(data.url);
      });

    return () => {
      cancelled = true;
      releaseRef.current?.();
      releaseRef.current = null;
      frameRendered.delete(data.componentName);
    };
  }, [data.url, data.componentName, id, store, asleep]);

  const handleLoad = useCallback(() => {
    const release = releaseRef.current;
    if (release) {
      if (inView(store.getState(), id)) setTimeout(release, RENDER_TIMEOUT_MS);
      else release();
    }
    onFrameActivity?.();
  }, [onFrameActivity, store, id]);

  const handleRefresh = useCallback(() => {
    onRefresh?.();
    setRefreshCounter((c) => c + 1);
  }, [onRefresh]);

  // The frame's own URL, not the runtime's ?fullscreen=true: that drops the
  // component's preview marker and keeps the frame agent out, and the
  // window's Comment tool needs both.
  const handleFullscreen = useCallback(() => onFullscreen(data.url), [data.url, onFullscreen]);

  const handleSeeCode = useMemo(
    () => (onSeeCode ? () => onSeeCode(data.componentName) : undefined),
    [onSeeCode, data.componentName],
  );

  // The frame's size, for its toolbar's size menu, as "w h": a string, so
  // the node renders only when it changes. Only a selected frame shows the
  // menu, so only it asks.
  const shownSize = useStore((s) => {
    if (!onFrameSize || !selected) return "";
    const node = s.nodeLookup.get(id) as IframeReactFlowNode | undefined;
    return node ? `${Math.round(frameWidth(node))} ${Math.round(frameHeight(node))}` : "";
  });
  const autoHeight = !!data.autoHeight;
  const size = useMemo(() => {
    if (!onFrameSize || !shownSize) return undefined;
    const [w, h] = shownSize.split(" ").map(Number);
    return {
      value: { w: w!, h: autoHeight ? null : h! },
      onChange: (update: (size: FrameSize) => FrameSize) => onFrameSize(id, update),
      huggedHeight: () => clampSize(h!),
      Covers: MenuCovers,
    };
  }, [onFrameSize, shownSize, autoHeight, id, MenuCovers]);

  const iframeUrl = useMemo(() => {
    if (!url) return undefined;
    if (refreshCounter === 0) return url;
    const parsed = new URL(url);
    parsed.searchParams.set("_r", String(refreshCounter));
    return parsed.toString();
  }, [url, refreshCounter]);

  // Sigrid: what its screen says of itself, from the start at each address.
  useLayoutEffect(() => {
    setState("waiting");
    frameReports.set(data.componentName, setState);
    return () => void frameReports.delete(data.componentName);
  }, [iframeUrl, data.componentName]);
  useEffect(() => {
    if (!iframeUrl || state !== "waiting") return;
    const timer = setInterval(() => {
      if (inView(store.getState(), id)) setState("late");
    }, LATE_MS);
    return () => clearInterval(timer);
  }, [iframeUrl, state, store, id]);

  const name = data.label ?? data.componentName;
  const shown = asleep && live.size > 0 ? "asleep" : state;
  const onNamePointerDown = useNameDrag(id);

  return (
    <>
      <FrameToolbar
        id={id}
        x={positionAbsoluteX}
        y={positionAbsoluteY}
        width={width}
        zIndex={zIndex}
      >
        <PillToggleToolbar
          componentName={name}
          detail={data.detail}
          notes={data.notes}
          failed={state === "failed"}
          onNamePointerDown={readOnly || panning ? undefined : onNamePointerDown}
          nodeId={id}
          selected={solo}
          room={room}
          onRefresh={handleRefresh}
          onFullscreen={handleFullscreen}
          onSeeCode={handleSeeCode}
          size={size}
        />
        {shown === "asleep" && (
          <p className="absolute inset-x-0 top-full mt-4 px-1 text-center text-xs text-ink-mute">Select to load this screen</p>
        )}
      </FrameToolbar>
      <IframeNode
        componentName={data.componentName}
        title={`${name} preview`}
        url={iframeUrl}
        selected={selected}
        state={shown}
        onLoad={handleLoad}
        onReload={handleRefresh}
      />
    </>
  );
};

// Define nodeTypes at module level - this is critical for React Flow performance
const nodeTypes: NodeTypes = {
  iframe: IframeNodeRenderer,
};

// The minimap's frames: stronger when selected, like their selection outline.
// Sigrid: tokens, which follow the scheme by themselves.
const miniMapNodeColor = (node: Node) => (node.selected ? "var(--color-accent-mark)" : "var(--color-control-edge)");

const miniMapStyle = {
  width: 180,
  height: 120,
  borderRadius: "var(--radius-lg)",
  overflow: "hidden",
  boxShadow: "var(--shadow-float)",
};

export type CanvasComponent = {
  // The frame's id: what every callback and layout calls componentName.
  name: string;
  // Sigrid: what people read instead of the id, a short text beside it (its
  // size, theme and scheme) and how many notes are open on it.
  label?: string;
  detail?: string;
  notes?: number;
};

const frameData = (component: CanvasComponent, frameUrl: (componentName: string) => string) => ({
  url: frameUrl(component.name),
  componentName: component.name,
  label: component.label,
  detail: component.detail,
  notes: component.notes,
});
// For the frame's node, the group a screen reader lands on.
const frameLabel = ({ name, label, detail, notes }: CanvasComponent) =>
  [label ?? name, detail, notes ? `${notes} open ${notes === 1 ? "comment" : "comments"}` : ""].filter(Boolean).join(", ");

// Zero-area nodes match every selection box (xyflow's containment check is
// overlappingArea >= width * height, trivially true when the area is 0), so
// dimensions must never collapse to 0. Matches NodeResizer's default minimum.
const MIN_NODE_SIZE = 10;

const clampNodeSize = (size: number) => Math.max(size, MIN_NODE_SIZE);

// What a component reports of its own size (component-size, and its content's
// height for an Auto height) sizes its frame no bigger than this on either
// side: a page tens of thousands of pixels long slows the whole canvas down.
// A size the user sets, by hand or in the size menu, isn't held to it.
const MAX_REPORTED_SIZE = 3840;
const clampReportedSize = (size: number) => Math.min(clampNodeSize(size), MAX_REPORTED_SIZE);

// A frame's size until its component reports its own.
const NEW_FRAME_SIZE = { width: 400, height: 300 };

// The space between frames the canvas places itself.
const FRAME_GAP = 100;

// A resize (by hand, or a component-size message) sets width and height;
// style keeps the size the frame was created with.
const frameWidth = (n: IframeReactFlowNode) =>
  n.width ?? (typeof n.style?.width === "number" ? n.style.width : NEW_FRAME_SIZE.width);
const frameHeight = (n: IframeReactFlowNode) =>
  n.height ?? (typeof n.style?.height === "number" ? n.style.height : NEW_FRAME_SIZE.height);

// Where a frame is, as the host saves it.
export const frameLayoutOf = (n: IframeReactFlowNode): FrameLayout => ({
  componentName: n.data.componentName,
  x: n.position.x,
  y: n.position.y,
  width: frameWidth(n),
  height: frameHeight(n),
  ...(n.data.sized && { sized: true }),
  ...(n.data.autoHeight && { autoHeight: true }),
});

// A frame where it was saved.
const placedFrame = (
  component: CanvasComponent,
  layout: FrameLayout,
  frameUrl: (componentName: string) => string,
): IframeReactFlowNode => ({
  id: frameNodeId(component.name),
  type: "iframe" as const,
  position: { x: layout.x, y: layout.y },
  style: {
    width: clampNodeSize(layout.width),
    height: clampNodeSize(layout.height),
  },
  ariaLabel: frameLabel(component),
  data: {
    ...frameData(component, frameUrl),
    ...(layout.sized && { sized: true }),
    ...(layout.autoHeight && { autoHeight: true }),
  },
});

const newFrame = (
  component: CanvasComponent,
  frameUrl: (componentName: string) => string,
): IframeReactFlowNode => ({
  id: frameNodeId(component.name),
  type: "iframe" as const,
  // Set by lineUp.
  position: { x: 0, y: 0 },
  style: { ...NEW_FRAME_SIZE },
  ariaLabel: frameLabel(component),
  data: frameData(component, frameUrl),
});

// Puts the frames the canvas placed (settling, in the order placed) in a row
// after the rest, a gap apart and level with the rightmost of the rest.
const lineUp = (nodes: IframeReactFlowNode[], settling: string[]) => {
  if (settling.length === 0) return nodes;
  const rightEdge = (n: IframeReactFlowNode) => n.position.x + frameWidth(n);
  const rightmost = nodes
    .filter((n) => !settling.includes(n.id))
    .reduce<IframeReactFlowNode | null>(
      (acc, n) => (!acc || rightEdge(n) > rightEdge(acc) ? n : acc),
      null,
    );
  let x = rightmost ? rightEdge(rightmost) + FRAME_GAP : 100;
  const y = rightmost ? rightmost.position.y : 100;

  const positions = new Map<string, { x: number; y: number }>();
  for (const id of settling) {
    const node = nodes.find((n) => n.id === id);
    if (!node) continue;
    positions.set(id, { x, y });
    x += frameWidth(node) + FRAME_GAP;
  }
  return nodes.map((n) => {
    const position = positions.get(n.id);
    return position && (position.x !== n.position.x || position.y !== n.position.y)
      ? { ...n, position }
      : n;
  });
};

type CanvasProps = {
  components: CanvasComponent[];
  // Where each frame goes: as the canvas opens, and a component that arrives
  // later (a host's paste gives its place here before its file is written).
  // One without a place is lined up after the rest.
  savedLayouts: FrameLayout[] | undefined;
  // The URL a frame loads to preview the component.
  frameUrl: (componentName: string) => string;
  // Called (debounced) after frames are moved or resized. Without it, changes
  // last only as long as the page.
  onLayoutsChange?: (layouts: FrameLayout[]) => void;
  // Sigrid: the frames a gesture of the user's moved or resized, once each time
  // one ends: a drag, a run of arrow keys, a resize, a size from the menu. In
  // whole pixels. Never for what the host places itself (CanvasControls).
  onLayoutsCommit?: (layouts: FrameLayout[]) => void;
  // Sigrid: the frame in use (its screen has the pointer and the keyboard) and
  // the canvas's word that it changes. A frame is used on its own: it's
  // selected, and leaves use when it's deselected. Without `interactive`, the
  // canvas keeps it itself.
  interactive?: string | null;
  onInteractiveChange?: (componentName: string | null) => void;
  // Sigrid: how many screens are loaded at once at most: the one in use, the
  // one selected, then the nearest to the view. Without it, all.
  maxLive?: number;
  // Sigrid: how the frames are brought into view as the canvas opens.
  fitViewOptions?: FitViewOptions;
  // A frame loaded or reported its size, for a host that waits for the
  // frames to settle (the shell's thumbnail).
  onFrameActivity?: () => void;
  onFullscreen: (url: string) => void;
  // Without it, frames have no See Code button.
  onSeeCode?: (componentName: string) => void;
  // Frames have a size menu in their toolbar, for a host whose frames report
  // their content's height (component-content-size: the shell's frame
  // agent), which an Auto height follows. Its Covers, if any, is rendered in
  // the menu while it's open: a host that captures the canvas (the shell's
  // thumbnail) waits while something is drawn over it. Pass a stable object.
  sizeMenu?: boolean | { Covers?: ComponentType };
  // A frame's Refresh button was pressed, for a host that counts it.
  onRefresh?: () => void;
  frameLayer?: FrameLayer;
  // The frames have the pointer, for a host's tool that picks in them
  // (the shell's inspector): no layer over them takes it.
  framesTakePointer?: boolean;
  // Out of sight (under the shell's dashboard): React Flow's keys, which it
  // listens for on the whole document, are off. Space would be taken from
  // what's on screen.
  keysOff?: boolean;
  // To look at, not to arrange (the shell's view of a published site): the
  // frames can't be moved, resized or deleted. They're still selected, for
  // their toolbar, and used on a double click.
  readOnly?: boolean;
  className?: string;
  // Rendered inside React Flow, for hosts that drive the viewport (useReactFlow).
  children?: ReactNode;
};

// Must be rendered inside a ReactFlowProvider.
export const Canvas = ({
  components,
  savedLayouts,
  frameUrl,
  onLayoutsChange,
  onLayoutsCommit,
  interactive: interactiveProp,
  onInteractiveChange,
  maxLive,
  fitViewOptions = FIT,
  onFrameActivity,
  onFullscreen,
  onSeeCode,
  sizeMenu,
  onRefresh,
  frameLayer,
  framesTakePointer,
  keysOff = false,
  readOnly = false,
  className,
  children,
}: CanvasProps) => {
  // Create initial nodes once on mount, merging saved layouts with defaults
  const initial = useMemo(() => {
    const layoutMap = new Map(
      (savedLayouts ?? []).map((l) => [l.componentName, l]),
    );

    const withLayout: IframeReactFlowNode[] = [];
    const withoutLayout: CanvasComponent[] = [];

    for (const component of components) {
      const saved = layoutMap.get(component.name);
      if (saved) {
        withLayout.push(placedFrame(component, saved, frameUrl));
      } else {
        withoutLayout.push(component);
      }
    }

    // New components continue the row of the rightmost saved frame.
    const settling = withoutLayout.map((component) => frameNodeId(component.name));
    return {
      nodes: lineUp(
        [...withLayout, ...withoutLayout.map((c) => newFrame(c, frameUrl))],
        settling,
      ),
      settling,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);

  // The frames the canvas placed, in order, until the user picks a frame.
  // Each grows to its component once loaded, so they're lined up again then
  // to keep them from covering each other.
  const settlingRef = useRef(initial.settling);

  // Ref to always hold latest nodes for debounced save
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const onLayoutsChangeRef = useRef(onLayoutsChange);
  onLayoutsChangeRef.current = onLayoutsChange;

  const scheduleSave = useCallback(() => {
    // The callback as of the change, not as of the save: a host that swaps it
    // (the shell, for another workspace) must not get the old one's layout.
    const onLayoutsChange = onLayoutsChangeRef.current;
    if (!onLayoutsChange) return;
    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      onLayoutsChange(nodesRef.current.map(frameLayoutOf));
    }, 500);
  }, []);

  // The user's moves (a drag, or the arrow keys on a focused frame), each
  // told to the host once, when it ends, from where its frames were before it.
  // A drag ends as it's dropped; a run of arrow keys a moment after the last.
  // Where each frame is now comes from the changes themselves: the nodes
  // aren't rendered with a change until after it's told.
  const moveStartRef = useRef(new Map<string, { x: number; y: number }>());
  const moveEndRef = useRef(new Map<string, { x: number; y: number }>());
  const draggingRef = useRef(false);
  const moveTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const moveListenersRef = useRef(new Set<(moves: FrameMove[]) => void>());

  const flushMoves = useCallback(() => {
    clearTimeout(moveTimerRef.current);
    const started = moveStartRef.current;
    const ended = moveEndRef.current;
    if (started.size === 0) return;
    moveStartRef.current = new Map();
    moveEndRef.current = new Map();
    const moves: FrameMove[] = [];
    for (const [id, from] of started) {
      const node = nodesRef.current.find((n) => n.id === id);
      const to = ended.get(id);
      if (!node || !to || (to.x === from.x && to.y === from.y)) continue;
      moves.push({ componentName: node.data.componentName, from, to });
    }
    if (moves.length > 0) for (const listener of moveListenersRef.current) listener(moves);
  }, []);

  // Sigrid: the frames the gesture being made has touched, as they were before
  // it, for onLayoutsCommit. Beside the moves above, which know no sizes.
  const gestureRef = useRef(new Map<string, FrameLayout>());
  const gestureTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onLayoutsCommitRef = useRef(onLayoutsCommit);
  onLayoutsCommitRef.current = onLayoutsCommit;

  const commitGesture = useCallback(() => {
    clearTimeout(gestureTimerRef.current);
    const before = gestureRef.current;
    if (before.size === 0) return;
    gestureRef.current = new Map();
    const changed = nodesRef.current.flatMap((n) => {
      const was = before.get(n.id);
      if (!was) return [];
      const now = frameLayoutOf(n);
      const layout = { ...now, x: Math.round(now.x), y: Math.round(now.y), width: Math.round(now.width), height: Math.round(now.height) };
      return (["x", "y", "width", "height"] as const).some((k) => layout[k] !== Math.round(was[k])) ? [layout] : [];
    });
    if (changed.length > 0) onLayoutsCommitRef.current?.(changed);
  }, []);

  const flush = useCallback(() => {
    flushMoves();
    commitGesture();
  }, [flushMoves, commitGesture]);

  const touchFrame = useCallback((id: string) => {
    if (gestureRef.current.has(id)) return;
    const node = nodesRef.current.find((n) => n.id === id);
    if (node) gestureRef.current.set(id, frameLayoutOf(node));
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      clearTimeout(saveTimeoutRef.current);
      clearTimeout(moveTimerRef.current);
      clearTimeout(gestureTimerRef.current);
    };
  }, []);

  // Each frame's content height as it last reported it, for when its
  // height turns Auto.
  const contentHeightsRef = useRef(new Map<string, number>());

  // Each frame being resized by hand, and its height as the resize began.
  // NodeResizer sends both sides on every move of a resize, and on a drag of
  // a side edge the height is the one the resize began with, whatever the
  // height is now (an Auto height follows the content the new width reflows).
  const resizeStartsRef = useRef(new Map<string, number>());

  const trackMoves = useCallback(
    (changes: NodeChange<IframeReactFlowNode>[]) => {
      // A resize from the top or left edge moves its frame too: that's a resize.
      if (changes.some((c) => c.type === "dimensions" && c.resizing)) return;
      const moves = changes.flatMap((c) => (c.type === "position" && c.position ? [{ ...c, position: c.position }] : []));
      if (moves.length === 0) return;
      const dragging = moves.some((c) => c.dragging);
      // A drag begun while the move before it is still settling: that one
      // ends first, as its own.
      if (dragging && !draggingRef.current) flushMoves();
      for (const c of moves) {
        if (!moveStartRef.current.has(c.id)) {
          // The nodes as last rendered: before this change.
          const node = nodesRef.current.find((n) => n.id === c.id);
          if (node) moveStartRef.current.set(c.id, { ...node.position });
        }
        moveEndRef.current.set(c.id, { ...c.position });
      }
      clearTimeout(moveTimerRef.current);
      if (dragging) {
        draggingRef.current = true;
      } else if (draggingRef.current) {
        draggingRef.current = false;
        flushMoves();
      } else {
        moveTimerRef.current = setTimeout(flushMoves, MOVE_SETTLE_MS);
      }
    },
    [flushMoves],
  );

  const handleNodesChange = useCallback(
    (changes: NodeChange<IframeReactFlowNode>[]) => {
      const wasDragging = draggingRef.current;
      trackMoves(changes);
      // A height set by hand (NodeResizer's changes say whether it's resizing:
      // the canvas's own don't) isn't Auto any more. A resize of the width
      // only keeps an Auto height, at its content's height.
      const handSized = new Set<string>();
      const resized = changes.map((c) => {
        if (c.type !== "dimensions" || c.resizing === undefined || !c.dimensions) return c;
        const node = nodesRef.current.find((n) => n.id === c.id);
        if (!node) return c;
        const starts = resizeStartsRef.current;
        const start = starts.get(c.id) ?? Math.round(frameHeight(node));
        if (c.resizing) starts.set(c.id, start);
        else starts.delete(c.id);
        if (!node.data.autoHeight) return c;
        if (Math.round(c.dimensions.height) !== start) {
          handSized.add(c.id);
          return c;
        }
        const content = contentHeightsRef.current.get(node.data.componentName);
        return content === undefined
          ? c
          : { ...c, dimensions: { ...c.dimensions, height: clampReportedSize(content) } };
      });
      onNodesChange(resized);
      // Sigrid: the gesture, told once it ends. Its frames are as the changes
      // leave them now, ahead of the render that shows them.
      const byHand = changes.filter(
        (c) => (c.type === "position" && c.position) || (c.type === "dimensions" && c.resizing !== undefined),
      );
      if (byHand.length > 0) {
        // A drag or a resize begun while a run of arrow keys settles: that one ends first.
        const starts = changes.some((c) => (c.type === "position" && c.dragging && !wasDragging) || (c.type === "dimensions" && c.resizing));
        if (starts && gestureTimerRef.current !== undefined) commitGesture();
        clearTimeout(gestureTimerRef.current);
        gestureTimerRef.current = undefined;
        for (const c of byHand) if ("id" in c) touchFrame(c.id);
        nodesRef.current = applyNodeChanges(resized, nodesRef.current);
        const resizing = resizeStartsRef.current.size > 0;
        const ended = (wasDragging && !draggingRef.current) || (!resizing && changes.some((c) => c.type === "dimensions" && c.resizing === false));
        if (ended) commitGesture();
        else if (!resizing && !draggingRef.current) gestureTimerRef.current = setTimeout(commitGesture, MOVE_SETTLE_MS);
      }
      if (handSized.size > 0) {
        setNodes((nodes) =>
          nodes.map((n) => (handSized.has(n.id) ? { ...n, data: { ...n.data, autoHeight: false } } : n)),
        );
      }

      // Once the user picks a frame (to move it, resize it or use it), it stays
      // put, and so do the rest from then on.
      if (changes.some((c) => c.type === "position" || (c.type === "select" && c.selected))) {
        settlingRef.current = [];
      }

      const hasLayoutChange = changes.some(
        (c) => c.type === "position" || c.type === "dimensions",
      );
      if (hasLayoutChange) {
        scheduleSave();
      }
    },
    [onNodesChange, setNodes, scheduleSave, trackMoves, commitGesture, touchFrame],
  );

  // The size menu's change to a frame's size. Its size is the one set from
  // then on: the component's own report of its size doesn't change it.
  const resizeFrame = useCallback(
    (id: string, update: (size: FrameSize) => FrameSize) => {
      // Sigrid: what was still being made ends first, and this is a gesture of its own.
      flush();
      touchFrame(id);
      const resize = (nodes: IframeReactFlowNode[]) =>
        nodes.map((n) => {
          if (n.id !== id) return n;
          const next = update({
            w: Math.round(frameWidth(n)),
            h: n.data.autoHeight ? null : Math.round(frameHeight(n)),
          });
          const autoHeight = next.h === null;
          const height =
            next.h === null
              ? clampReportedSize(contentHeightsRef.current.get(n.data.componentName) ?? frameHeight(n))
              : clampSize(next.h);
          return { ...n, width: clampSize(next.w), height, data: { ...n.data, sized: true, autoHeight } };
        });
      nodesRef.current = resize(nodesRef.current);
      setNodes(resize);
      commitGesture();
      scheduleSave();
    },
    [setNodes, scheduleSave, flush, touchFrame, commitGesture],
  );

  const placeFrames = useCallback(
    (layouts: FrameLayout[]) => {
      flush();
      const places = new Map(layouts.map((l) => [frameNodeId(l.componentName), l]));
      settlingRef.current = [];
      const place = (nodes: IframeReactFlowNode[]) =>
        nodes.map((n) => {
          const to = places.get(n.id);
          if (!to) return n;
          if (n.position.x === to.x && n.position.y === to.y && frameWidth(n) === to.width && frameHeight(n) === to.height) return n;
          return {
            ...n,
            position: { x: to.x, y: to.y },
            width: clampNodeSize(to.width),
            height: clampNodeSize(to.height),
            data: { ...n.data, sized: !!to.sized, autoHeight: !!to.autoHeight },
          };
        });
      nodesRef.current = place(nodesRef.current);
      setNodes(place);
    },
    [flush, setNodes],
  );

  const controls = useMemo<CanvasControls>(
    () => ({
      moveFrames: (positions) => {
        flush();
        const ids = new Set(nodesRef.current.map((n) => n.id));
        const changes: NodeChange<IframeReactFlowNode>[] = positions
          .map((p) => ({ id: frameNodeId(p.componentName), type: "position" as const, position: { x: p.x, y: p.y } }))
          .filter((c) => ids.has(c.id));
        if (changes.length === 0) return;
        settlingRef.current = [];
        onNodesChange(changes);
        scheduleSave();
      },
      flushMoves,
      placeFrames,
      flush,
      onFramesMoved: (listener) => {
        moveListenersRef.current.add(listener);
        return () => moveListenersRef.current.delete(listener);
      },
    }),
    [flushMoves, onNodesChange, scheduleSave, placeFrames, flush],
  );

  // Sigrid: the frame in use, the host's to say or, without one, kept here.
  const [ownInteractive, setOwnInteractive] = useState<string | null>(null);
  const interactive = interactiveProp === undefined ? ownInteractive : interactiveProp;
  const onInteractiveChangeRef = useRef(onInteractiveChange);
  onInteractiveChangeRef.current = onInteractiveChange;
  const setInteractive = useCallback((componentName: string | null) => {
    setOwnInteractive(componentName);
    onInteractiveChangeRef.current?.(componentName);
  }, []);
  const selectOnly = useCallback(
    (id: string) =>
      setNodes((nodes) =>
        nodes.some((n) => n.id === id) && nodes.some((n) => !!n.selected !== (n.id === id))
          ? nodes.map((n) => (!!n.selected === (n.id === id) ? n : { ...n, selected: n.id === id }))
          : nodes,
      ),
    [setNodes],
  );
  useEffect(() => {
    if (!interactive) return;
    selectOnly(frameNodeId(interactive));
    // Escape ends it wherever the focus is, unless something open took the key
    // first. On the document: ahead of the page's own keys, on the window.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      setInteractive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [interactive, setInteractive, selectOnly]);

  const { finger, onPress, onKey: onArrowKey } = useFinger();
  // Keys on a frame itself, before React Flow's own: Enter on the frame
  // selected uses its screen, and the Escape that ends that leaves the frame
  // selected (React Flow's would deselect it).
  const handleFrameKeys = useCallback(
    (e: React.KeyboardEvent) => {
      onArrowKey(e);
      const target = e.target as HTMLElement;
      if (!target.matches(".react-flow__node, .iframe-node-container")) return;
      const id = target.closest<HTMLElement>(".react-flow__node")?.dataset.id;
      const selected = nodesRef.current.filter((n) => n.selected);
      // Sigrid: with a tool on, the frame that has the focus, selected or not.
      const node = framesTakePointer ? nodesRef.current.find((n) => n.id === id)
        : selected.length === 1 && selected[0]!.id === id ? selected[0] : undefined;
      if (e.key === "Escape" && interactive) setInteractive(null);
      else if (e.key === "Enter" && !interactive && node) setInteractive(node.data.componentName);
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
    [interactive, setInteractive, onArrowKey, framesTakePointer],
  );

  const handleNodesChangeRef = useRef(handleNodesChange);
  handleNodesChangeRef.current = handleNodesChange;

  const onFrameActivityRef = useRef(onFrameActivity);
  onFrameActivityRef.current = onFrameActivity;

  useMountEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const type = event.data?.type;
      if (type !== "component-size" && type !== "component-failed" && type !== "component-content-size") return;
      const { componentName, width, height } = event.data;

      const node = nodesRef.current.find(
        (n) => n.data.componentName === componentName,
      );
      // Only the frames' own origin may size them: on the web the canvas sits
      // on a page any other window can post to.
      if (!node || event.origin !== new URL(node.data.url).origin) return;
      // Its content's height, as it changes: an Auto height follows it.
      if (type === "component-content-size") {
        if (!Number.isFinite(height)) return;
        // The content's height went with the frame's own (min-h-screen under
        // a header, h-[50vh]): an Auto height would follow it with no end,
        // to the cap or down to nothing. The frame keeps the height it has,
        // and isn't Auto any more.
        if (event.data.followsViewport === true) {
          if (node.data.autoHeight) {
            setNodes((nodes) =>
              nodes.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, autoHeight: false } } : n)),
            );
            scheduleSave();
          }
          return;
        }
        contentHeightsRef.current.set(componentName, height);
        if (node.data.autoHeight && Math.round(clampReportedSize(height)) !== Math.round(frameHeight(node))) {
          handleNodesChangeRef.current([
            {
              id: node.id,
              type: "dimensions",
              dimensions: { width: frameWidth(node), height: clampReportedSize(height) },
              setAttributes: true,
            },
          ]);
        }
        return;
      }
      // Rendered, or never will be: its place in the loading queue is free.
      frameRendered.get(componentName)?.();
      frameReports.get(componentName)?.(type === "component-failed" ? "failed" : "drawn");
      if (type === "component-failed") return;
      // A size set in the size menu stays: only an Auto height takes the
      // component's.
      if (!node.data.sized || node.data.autoHeight) {
        handleNodesChangeRef.current([
          {
            id: node.id,
            type: "dimensions",
            dimensions: {
              width: node.data.sized ? frameWidth(node) : clampReportedSize(width),
              height: clampReportedSize(height),
            },
            setAttributes: true,
          },
        ]);
      }
      if (settlingRef.current.length > 0) {
        setNodes((nodes) => lineUp(nodes, settlingRef.current));
      }
      onFrameActivityRef.current?.();
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  });

  const savedLayoutsRef = useRef(savedLayouts);
  savedLayoutsRef.current = savedLayouts;

  const reactFlow = useReactFlow();

  // Sync nodes with the component list when it changes: a frame for each new
  // component, where it's saved to go (savedLayouts, as they are now) or else
  // lined up after the rest, and none for one that's gone (its file deleted).
  // React Flow's selection is a flag on the node and a frame's load slot is
  // freed as it unmounts, so only settlingRef has to forget it. (The host
  // drops its own selection in a deleted frame.)
  useEffect(() => {
    const layoutMap = new Map((savedLayoutsRef.current ?? []).map((l) => [l.componentName, l]));
    const shown = new Set(nodesRef.current.map((n) => n.data.componentName));
    const arriving = components.filter((c) => !shown.has(c.name));

    setNodes((currentNodes) => {
      const componentNames = new Set(components.map((c) => c.name));
      const existingComponentNames = new Set(
        currentNodes.map((n) => n.data.componentName)
      );
      const newComponents = components.filter(
        (c) => !existingComponentNames.has(c.name)
      );
      // Sigrid: a frame that stays takes its address and its texts as they are
      // now: a new theme is a new address.
      const byName = new Map(components.map((c) => [c.name, c]));
      const keptNodes = currentNodes
        .filter((n) => componentNames.has(n.data.componentName))
        .map((n) => {
          const component = byName.get(n.data.componentName)!;
          const data = frameData(component, frameUrl);
          return (["url", "label", "detail", "notes"] as const).every((k) => data[k] === n.data[k])
            ? n
            : { ...n, ariaLabel: frameLabel(component), data: { ...n.data, ...data } };
        });

      if (
        newComponents.length === 0 &&
        keptNodes.length === currentNodes.length &&
        keptNodes.every((n, i) => n === currentNodes[i])
      ) {
        return currentNodes;
      }

      const placed = newComponents.filter((c) => layoutMap.has(c.name));
      const unplaced = newComponents.filter((c) => !layoutMap.has(c.name));

      // Recomputed from the nodes, not appended to, as StrictMode runs this
      // updater twice. A frame given its place is the user's doing (a paste),
      // like picking a frame: the rest stay put.
      const keptIds = new Set(keptNodes.map((n) => n.id));
      settlingRef.current = [
        ...new Set([
          ...(placed.length > 0 ? [] : settlingRef.current.filter((id) => keptIds.has(id))),
          ...unplaced.map((component) => frameNodeId(component.name)),
        ]),
      ];
      return lineUp(
        [
          ...keptNodes,
          ...placed.map((c) => placedFrame(c, layoutMap.get(c.name)!, frameUrl)),
          ...unplaced.map((c) => newFrame(c, frameUrl)),
        ],
        settlingRef.current,
      );
    });

    // A placed frame's layout is saved even if its component never sizes it.
    if (arriving.some((c) => layoutMap.has(c.name))) scheduleSave();
    // The first frames of an empty canvas: brought into view, as the frames
    // the canvas opens with are.
    if (shown.size === 0 && arriving.length > 0) void reactFlow.fitView(FIT);
  }, [components, frameUrl, setNodes, scheduleSave, reactFlow]);

  // After a box selection xyflow keeps a selection rect on top of the selected
  // nodes, and it swallows the double click that enters interaction mode. Around
  // a single node it looks just like a normal selection, so drop it.
  const store = useStoreApi();
  const soloBoxSelection = useStore(
    (s) => s.nodesSelectionActive && s.nodes.filter((n) => n.selected).length === 1,
  );

  useEffect(() => {
    if (soloBoxSelection) {
      store.setState({ nodesSelectionActive: false });
    }
  }, [soloBoxSelection, store]);

  // Sigrid: React Flow pans with Space held only where nothing is dragged.
  const panning = useKeyPress(keysOff ? null : "Space");

  // Sigrid: a plain click on one of several selected frames selects it alone:
  // React Flow leaves the group. After a box selection the click lands on the
  // rect over the group.
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (panning || e.shiftKey || e.ctrlKey || e.metaKey || !(e.target as HTMLElement).matches(".react-flow__nodesselection-rect")) return;
      const at = reactFlow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const under = nodesRef.current.filter(
        (n) => n.selected && at.x >= n.position.x && at.x <= n.position.x + frameWidth(n) && at.y >= n.position.y && at.y <= n.position.y + frameHeight(n),
      ).at(-1);
      if (under) selectOnly(under.id);
    },
    [reactFlow, selectOnly, panning],
  );
  const handleNodeClick = useCallback(
    (e: React.MouseEvent, node: IframeReactFlowNode) => {
      if (!panning && !e.shiftKey && !e.ctrlKey && !e.metaKey) selectOnly(node.id);
    },
    [selectOnly, panning],
  );

  // The toolbars' layer (FrameToolbar), kept in step with the viewport.
  const domNode = useStore((s) => s.domNode);
  const toolbarHost = useMemo(() => domNode?.querySelector(".react-flow__renderer") ?? null, [domNode]);
  const [toolbarLayer, setToolbarLayer] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!toolbarLayer) return;
    let panned = "";
    let zoomed = NaN;
    const follow = () => {
      const [x, y, zoom] = store.getState().transform;
      const pan = `translate(${x}px, ${y}px)`;
      if (pan !== panned) {
        panned = pan;
        toolbarLayer.style.transform = pan;
      }
      if (zoom !== zoomed) {
        zoomed = zoom;
        for (const toolbar of toolbarLayer.children) {
          const { x, y, w } = (toolbar as HTMLElement).dataset;
          (toolbar as HTMLElement).style.transform = toolbarTransform(Number(x), Number(y), zoom);
          if (w !== undefined) sizeToolbar(toolbar as HTMLElement, Number(w), zoom);
        }
      }
    };
    follow();
    return store.subscribe(follow);
  }, [store, toolbarLayer]);

  const touch = useCoarsePointer();
  // Sigrid: the map is there while a frame is out of sight: with all of them on
  // show it would only cover one.
  const mapped = useStore((s) => s.nodes.some((n) => !inView(s, n.id)));

  const focusMiniMapNode = useCallback(
    (_: React.MouseEvent, node: IframeReactFlowNode) => {
      reactFlow.fitView({ nodes: [{ id: node.id }], duration: flight(), padding: FRAME_PADDING, maxZoom: 1 });
    },
    [reactFlow],
  );

  const live = useLiveFrames(maxLive, interactive);
  const frameActions = useMemo(
    () => ({
      onFullscreen,
      onFrameSize: sizeMenu ? resizeFrame : undefined,
      MenuCovers: typeof sizeMenu === "object" ? sizeMenu.Covers : undefined,
      onSeeCode,
      onRefresh,
      frameLayer,
      framesTakePointer,
      onFrameActivity,
      readOnly,
      interactive,
      setInteractive,
      live,
      panning,
    }),
    [onFullscreen, sizeMenu, resizeFrame, onSeeCode, onRefresh, frameLayer, framesTakePointer, onFrameActivity, readOnly, interactive, setInteractive, live, panning],
  );

  return (
    <CanvasControlsContext.Provider value={controls}>
    <FrameActionsContext.Provider value={frameActions}>
     <ToolbarLayerContext.Provider value={toolbarLayer}>
      <div
        // Sigrid: nokey while a tool has the screens: Escape is the tool's then, and React Flow's own would deselect the frame.
        className={cn("@container/canvas h-full w-full bg-paper-2 relative", framesTakePointer && "nokey", className)}
        data-panning={panning || undefined}
        onPointerDownCapture={onPress}
        onClick={handleClick}
        onKeyDownCapture={handleFrameKeys}
      >
        <ReactFlow
          aria-label="Frame positions"
          nodes={nodes}
          onNodesChange={(changes) => handleNodesChange(changes.toArray())}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={fitViewOptions}
          maxZoom={8}
          minZoom={0.05}
          // Sigrid: under a finger a frame isn't dragged, so the swipe is the view's.
          nodesDraggable={!readOnly && !finger && !panning}
          onNodeClick={handleNodeClick}
          nodesConnectable={false}
          elementsSelectable={true}
          selectNodesOnDrag={true}
          selectionOnDrag={!touch}
          selectionMode={SelectionMode.Partial}
          panOnScroll={true}
          // React Flow's default (0.5) pans at half the trackpad's distance,
          // which feels heavy next to a scrolling page.
          panOnScrollSpeed={1.2}
          panOnDrag={touch ? true : [1, 2]}
          panActivationKeyCode={keysOff ? null : "Space"}
          // A frame is a file: React Flow's Backspace would only hide it, until
          // the canvas next opened. A host that deletes frames binds its own.
          deleteKeyCode={null}
          // undefined: React Flow's own default for each.
          selectionKeyCode={keysOff ? null : undefined}
          // Sigrid: either key on any system, as handleClick and handleNodeClick take them.
          multiSelectionKeyCode={keysOff ? null : ["Meta", "Control"]}
          zoomActivationKeyCode={keysOff ? null : undefined}
          // Sigrid: two quick taps on a frame use it, they don't zoom.
          zoomOnDoubleClick={!finger}
          onlyRenderVisibleElements={false}
        >
          {/* Phones have no room for it: they pinch and drag instead. */}
          {!touch && mapped && (
            <MiniMap
              position="bottom-right"
              className="@max-lg/canvas:hidden"
              pannable
              zoomable
              onNodeClick={focusMiniMapNode}
              // No dimming outside the viewport, or the
              // whole map turns near-black: its outline marks it instead.
              bgColor="var(--color-raised)"
              nodeColor={miniMapNodeColor}
              nodeBorderRadius={6}
              maskColor="transparent"
              maskStrokeColor="var(--color-ink-mute)"
              maskStrokeWidth={1}
              style={miniMapStyle}
            />
          )}
          {children}
        </ReactFlow>
        {toolbarHost && createPortal(<div ref={setToolbarLayer} className="canvas-toolbar-layer" />, toolbarHost)}
      </div>
     </ToolbarLayerContext.Provider>
    </FrameActionsContext.Provider>
    </CanvasControlsContext.Provider>
  );
};

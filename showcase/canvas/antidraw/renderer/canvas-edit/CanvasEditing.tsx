import { useEffect, useRef } from "react";
import { useCanvasControls, type FrameLayout, type FrameNode } from "@/renderer/canvas/Canvas";
import { useStore, useStoreApi } from "@/renderer/canvas/flow-store";
import { isCanvasItself, useClipboardCommand, useCommand } from "@/renderer/keys/react";
import { hasSelectedText } from "@/renderer/keys/context";
import { isFromFrame } from "@/renderer/keys/dispatcher";
import { getCanvasTool } from "@/renderer/store/canvas-tool";
import type { FrameBoard } from "./board-frames";
import { CLIP_TYPE, isStepKey, useFrameEdits } from "./use-frame-edits";

// The canvas's editing: its shortcuts and the clipboard. Rendered inside the
// Canvas, under the page's CommandsProvider.
//
// Its keys are commands in the board's keymap (keys/keymap): bound there, with
// when each applies (not typing, not in a dialog), and handled here, on this
// canvas's frames, while it's mounted. A command that has nothing to act on
// says so, and the key is the page's (Mod+A with no frames to select still
// selects the page's text).
//
// Copy, cut and paste come as the page's clipboard events, not as keys: the
// browser's Edit menu has the keys, and either way the page gets the event.
// Inside a frame (one that's interactive) the keys are the frame's page's, so
// its text copies as text.
//
// Sigrid: the arrows are the canvas's while the canvas itself has the focus:
// alone they go from frame to frame, with Alt they move the selected ones.
// Upstream steps with Tab; here Tab always moves the focus on, and off the canvas.

// How far Alt and an arrow move a frame, and with Shift too, in pixels.
const NUDGE_BY = 16;
const NUDGE_FINE = 1;

// What React Flow tells a screen reader of every frame: its own says that the
// arrows move it.
const FRAME_KEYS =
  "Press Enter to use the screen. The arrow keys go from frame to frame. Alt and an arrow move the selected frames. Press Delete to remove them and Escape to clear the selection.";

const geometry = (layouts: FrameLayout[]) => JSON.stringify(layouts.map((l) => [l.componentName, l.x, l.y, l.width, l.height]));

export const CanvasEditing = ({
  board,
  layouts,
}: {
  board: FrameBoard;
  // Where the board has each frame: what the Canvas has as savedLayouts. When
  // it changes (an undo, a duplicate that makes room), the frames go there.
  layouts: FrameLayout[];
}) => {
  const edits = useFrameEdits(board);
  const controls = useCanvasControls();
  const store = useStoreApi<FrameNode>();
  const domNode = useStore((s) => s.domNode);

  // Not when only a frame's look or notes changed: a drag may be under way.
  const placed = useRef("");
  useEffect(() => {
    const now = geometry(layouts);
    if (placed.current === now) return;
    placed.current = now;
    controls.placeFrames(layouts);
  }, [layouts, controls]);

  useEffect(() => {
    const { ariaLabelConfig } = store.getState();
    store.setState({
      ariaLabelConfig: { ...ariaLabelConfig, "node.a11yDescription.default": FRAME_KEYS, "node.a11yDescription.keyboardDisabled": FRAME_KEYS },
    });
  }, [store]);

  // Where the pointer is on the canvas, for a paste.
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!domNode) return;
    // Sigrid: the canvas can have the focus, without being a Tab stop, so its
    // keys are its own after a press on it or once its focused frame is gone.
    if (!domNode.hasAttribute("tabindex")) domNode.tabIndex = -1;
    const onPress = (e: PointerEvent) => {
      if (!domNode.contains(e.target as Node)) return;
      // Text selected elsewhere in the window (a note) stays selected
      // through a press on a frame, and a copy would be of it, not the frame.
      const selection = document.getSelection();
      if (selection && hasSelectedText(selection) && !domNode.contains(selection.anchorNode)) {
        selection.removeAllRanges();
      }
      // React Flow cancels some presses, and the browser then moves no focus.
      if (isCanvasItself(e.target) && !domNode.contains(document.activeElement)) domNode.focus({ preventScroll: true });
    };
    const onMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      pointerRef.current = null;
    };
    // Before React Flow's own arrows, which move a selected frame 5 pixels
    // whatever is held: they're handled on the page's root, after this.
    const onKey = (e: KeyboardEvent) => {
      if (!isCanvasItself(e.target) || isFromFrame(e)) return;
      // It clears the selection, and React Flow then takes the focus off the frame.
      // Not while a tool is on, whose Escape is its own.
      if (e.key === "Escape" && getCanvasTool() === "pointer" && e.target.closest(".react-flow__node.selected")) domNode.focus({ preventScroll: true });
      if (!isStepKey(e.key)) return;
      e.stopPropagation();
      if (e.ctrlKey || e.metaKey || (e.shiftKey && !e.altKey)) return;
      e.preventDefault();
      if (edits.busy()) return;
      if (e.altKey) edits.nudge(e.key, e.shiftKey ? NUDGE_FINE : NUDGE_BY);
      else edits.step(e.key);
    };
    const onFocus = (e: FocusEvent) => {
      lastFocus.current = domNode.contains(e.target as Node) ? (e.target as Element) : null;
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("pointerdown", onPress, true);
    domNode.addEventListener("pointermove", onMove);
    domNode.addEventListener("pointerleave", onLeave);
    domNode.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("pointerdown", onPress, true);
      domNode.removeEventListener("pointermove", onMove);
      domNode.removeEventListener("pointerleave", onLeave);
      domNode.removeEventListener("keydown", onKey);
    };
  }, [domNode, edits]);

  // Sigrid: what has the focus on the canvas can go away under it: React Flow's
  // box around several frames, a frame another tab removed. The canvas keeps it.
  const lastFocus = useRef<Element | null>(null);
  const box = useStore((s) => s.nodesSelectionActive);
  const frameCount = useStore((s) => s.nodes.length);
  const selectedCount = useStore((s) => s.nodes.filter((n) => n.selected).length);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body && lastFocus.current?.isConnected === false) domNode?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [domNode, box, frameCount, selectedCount]);

  // The clipboard: the selected frames, when there are some (the keymap
  // leaves selected text to the page), and the frames copied here, when the
  // clipboard still has them.
  const copyOrCut = (e: ClipboardEvent) => {
    if (!e.clipboardData) return false;
    const clip = e.type === "cut" ? edits.cut() : edits.copy();
    if (!clip) return false;
    e.clipboardData.setData(CLIP_TYPE, clip.id);
    e.clipboardData.setData("text/plain", clip.text);
  };
  useClipboardCommand("canvas.copy", copyOrCut);
  useClipboardCommand("canvas.cut", copyOrCut);
  useClipboardCommand("canvas.paste", (e) => {
    if (!edits.holdsClip(e.clipboardData)) return false;
    edits.paste(pointerRef.current);
  });

  // Drawn again when the counts above change, for the palette and the
  // buttons; a key asks at the press.
  const anyFrame = () => store.getState().nodes.length > 0;
  const anySelected = () => store.getState().nodes.some((n) => n.selected);
  useCommand("canvas.duplicate", edits.duplicate, anySelected);
  useCommand("canvas.delete", edits.deleteSelected, anySelected);
  useCommand("canvas.undo", edits.undo, edits.canUndo);
  useCommand("canvas.redo", edits.redo, edits.canRedo);
  useCommand("canvas.selectAll", edits.selectAll, anyFrame);
  // With no tool on (the keymap's), after a frame's own Escape (leaving its
  // interactive mode: it names the key its own, data-owns-keys).
  useCommand("canvas.deselect", edits.clearSelection, anySelected);

  return null;
};

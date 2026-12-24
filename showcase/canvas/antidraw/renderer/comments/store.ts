import { create } from "zustand";
import type { ElementInfo } from "@/agent/protocol";
import { useWorkspaceStore } from "../store/workspace";
import { setCanvasTool, useCanvasToolStore } from "../store/canvas-tool";
import { commentId } from "../lib/api";

// The Comment tool's state on the canvas: the box a click opened, the comment
// opened from its row or pin, and the pin a row lights. Whether it's on is the
// canvas's tool (store/canvas-tool). The comments themselves are the board's
// notes (lib/api).

// Where a pin is: in the frame's CSS pixels, from its top left.
export type Pos = { x: number; y: number };

// Sigrid: `context` is what an agent reads about the element, once its frame has said it.
export type Box = { frame: string; pos: Pos; element: ElementInfo | null; context?: string };

type CommentStore = {
  box: Box | null;
  opened: { id: number; edit: boolean } | null;
  lit: number | null;
  // Sigrid: edits not saved yet, by comment: closing a comment doesn't lose what was typed.
  edits: Record<number, string>;
  setBox: (box: Box | null) => void;
  setOpened: (opened: { id: number; edit: boolean } | null) => void;
  setLit: (lit: number | null) => void;
  setEdit: (id: number, text: string | null) => void;
};

const closed = { box: null, opened: null, lit: null };

export const useCommentStore = create<CommentStore>((set) => ({
  ...closed,
  edits: {},
  setBox: (box) => set({ box }),
  setOpened: (opened) => set({ opened }),
  setLit: (lit) => set({ lit }),
  setEdit: (id, text) =>
    set((s) => {
      const edits = { ...s.edits };
      if (text === null) delete edits[id];
      else edits[id] = text;
      return { edits };
    }),
}));

// Sigrid: for the board's own list of notes. Shows a pinned one at its pin,
// with the Comment tool, and lights its pin while its row is pointed at.
export const openNote = (note: string, edit = false) => {
  setCanvasTool("comment");
  useCommentStore.setState({ box: null, opened: { id: commentId(note), edit } });
};
export const lightNote = (note: string | null) => useCommentStore.setState({ lit: note === null ? null : commentId(note) });

useWorkspaceStore.subscribe((s, prev) => {
  if (s.activeWorkspaceId !== prev.activeWorkspaceId) useCommentStore.setState({ ...closed, edits: {} });
});

// Leaving the Comment tool closes what it had open.
useCanvasToolStore.subscribe((s, prev) => {
  if (prev.tool === "comment" && s.tool !== "comment") useCommentStore.setState(closed);
});

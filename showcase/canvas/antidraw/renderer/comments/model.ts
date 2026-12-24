import type { ElementInfo } from "@/agent/protocol";
import type { Comment, CommentList, CommentState } from "@/renderer/lib/api";
import type { Pos } from "./store";

// The comments as the design (CommentFlow) models them: those that are open,
// and those that were closed. Shared by the canvas's pins, box and open
// comment (CommentFlow).
// Sigrid: there is no chat, so none are sent. An agent reads the open ones
// from the board's file, and what it closes comes back through the notes.

export type CState = CommentState;
// `frame` is the frame the pin is on; `element`, the one under the pin when
// it was dropped, as the frame described it then; `note`, the agent's line on
// what it changed, once it closes it.
export type Cmt = {
  id: number;
  text: string;
  state: CState;
  pos: Pos;
  frame: string;
  element: ElementInfo | null;
  note: string | null;
  // Sigrid: its frame looked for its element and it isn't there now (anchors).
  gone?: boolean;
};
// `outside`: those closed, by an agent (done or dismissed) or by the person.
export type Flow = { draft: Cmt[]; outside: Cmt[] };

export const LABEL: Record<CState, string> = {
  draft: "",
  resolved: "Resolved",
  done: "Resolved by the agent",
  dismissed: "Dismissed by the agent",
};

const cmt = (c: Comment): Cmt => ({
  id: c.id,
  text: c.text,
  state: c.state,
  pos: { x: c.x, y: c.y },
  frame: c.componentName,
  element: c.element,
  note: c.note,
});

export const toFlow = (list: CommentList): Flow => ({
  draft: list.comments.filter((c) => c.state === "draft").map(cmt),
  outside: list.comments.filter((c) => c.state !== "draft").map(cmt),
});

export const findIn = (f: Flow, id: number | undefined) => [...f.draft, ...f.outside].find((c) => c.id === id);

export type Actions = {
  add: (t: string) => void;
  remove: (id: number) => void;
  edit: (id: number, t: string) => void;
  resolve: (id: number) => void;
  reopen: (id: number) => void;
  // Opens a comment on the canvas, to read or (open ones only) to edit.
  open: (id: number, edit?: boolean) => void;
  opened: number | null;
};

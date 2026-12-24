// Seam for Antidraw's lib/api, which reads comments from its server: here they are the notes of the board's frames.
// Upstream counts comments with a number, so the N of `note-N` is a comment's id inside renderer/comments.
import type { ElementInfo } from "@/agent/protocol";
import type { BoardFrame } from "../../../layout";

export { MAX_CONTEXT, MAX_NOTE, noteLimit } from "../../../layout";
export type { BoardFrame, NoteElement, NotePin } from "../../../layout";

// `draft`: open. The others are closed: `resolved` by the person, `done` and `dismissed` by an agent.
export type CommentState = "draft" | "resolved" | "done" | "dismissed";
export type Comment = {
  id: number;
  text: string;
  state: CommentState;
  x: number;
  y: number;
  componentName: string;
  element: ElementInfo | null;
  // An agent's words on closing it.
  note: string | null;
};
export type CommentList = { comments: Comment[] };

export const noteId = (comment: number) => `note-${comment}`;
export const commentId = (note: string) => Number(note.slice(note.indexOf("-") + 1));

// The notes with a pin. One without is about its whole frame, and has no place on the screen.
export const listComments = (frames: readonly Pick<BoardFrame, "id" | "comments">[]): CommentList => ({
  comments: frames.flatMap((frame) =>
    frame.comments.flatMap(({ id, text, resolved, state, reply, pin, element }) =>
      pin
        ? [{ id: commentId(id), text, state: resolved ? (state ?? "resolved") : "draft", x: pin.x, y: pin.y, componentName: frame.id, element: element ?? null, note: reply ?? null }]
        : [],
    ),
  ),
});

import { createContext, useContext, useEffect, useRef } from "react";
import { Button, Kbd } from "@acaprino/sigrid/primitives";
import { cn } from "@/renderer/lib/utils";
import { beside as besideAt, CommentField, FLOAT, PIN, PIN_OPEN } from "./pieces";
import { findIn, LABEL, type Actions, type Cmt, type Flow } from "./model";
import { useCommentStore, type Pos } from "./store";

// The pins and the open comment, where their frames are on the canvas
// (CommentFlow).

// Where a point in a frame is on screen here, null where the frame isn't
// shown; and the room there is to place a card in. The canvas's goes by its
// pan and zoom.
export type Placement = {
  at: (frame: string, pos: Pos) => { x: number; y: number } | null;
  width: number;
  height: number;
};
export const PlacementContext = createContext<Placement>({ at: () => null, width: 0, height: 0 });

// A pin. Its number is its note's (note-3 is 3), so it is the one an agent
// names, and it stays when another comment goes.
// Click one to open its comment; the open one has a ring around it.
const PinMark = ({ c, lit, a }: { c: Cmt; lit: boolean; a: Actions }) => {
  const p = useContext(PlacementContext).at(c.frame, c.pos);
  if (!p) return null;
  const open = a.opened === c.id;
  return (
    <button
      type="button"
      data-comment-ui
      data-comment-pin={c.id}
      aria-label={`Comment ${c.id}: ${c.text}${c.gone ? " (its element is not on the screen)" : ""}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => a.open(c.id)}
      className={cn(
        "nokey pointer-events-auto cursor-pointer pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring",
        PIN,
        // One that lost its element, or is closed, is only an outline.
        c.gone || c.state !== "draft" ? "bg-raised text-ink ring-2 ring-accent-mark" : PIN_OPEN,
        (open || lit) && "z-20 outline-2 outline-offset-2 outline-accent-mark",
      )}
      style={{ left: p.x, top: p.y }}
    >
      {c.id}
    </button>
  );
};

// Closed ones lose their pin, unless open.
export const Pins = ({ f, lit, a }: { f: Flow; lit: number | null; a: Actions }) => (
  <>
    {[...f.draft, ...f.outside.filter((c) => a.opened === c.id)].map((c) => (
      <PinMark key={c.id} c={c} lit={lit === c.id} a={a} />
    ))}
  </>
);


// Beside the pin, here.
export const useBeside = (frame: string, pos: Pos) => {
  const { at, width, height } = useContext(PlacementContext);
  const p = at(frame, pos);
  return p && besideAt(p.x, p.y, width, height);
};


// An existing comment, opened from its row or its pin. Reading:
// the text, and where it's at. Editing (open ones only): the text in a field,
// ↵ or Save to keep it, Cancel to leave it as it was. Esc goes back to
// reading (CommentFlow) and keeps what was typed for the next edit.
export const CommentCard = ({ f, id, editing: asked, a }: { f: Flow; id: number; editing: boolean; a: Actions }) => {
  const c = findIn(f, id);
  const editing = asked && c?.state === "draft";
  const edit = useCommentStore((s) => s.edits[id]);
  const { setEdit } = useCommentStore.getState();
  const card = useRef<HTMLDivElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const at = useBeside(c?.frame ?? "", c?.pos ?? { x: 0, y: 0 });
  // The focus comes in with the card, stays when an action changes what's in
  // it, and is back on Edit after an edit. The field takes it by itself.
  const placed = !!at;
  const state = c?.state;
  const edited = useRef(false);
  useEffect(() => {
    if (!placed) return;
    if (!editing) (edited.current ? editButton : card).current?.focus({ preventScroll: true });
    edited.current = editing;
  }, [placed, editing, state]);
  if (!c || !at) return null;
  const v = edit ?? c.text;
  const save = () => {
    if (!v.trim()) return;
    if (v !== c.text) a.edit(id, v);
    setEdit(id, null);
    a.open(id);
  };
  const cancel = () => {
    setEdit(id, null);
    a.open(id);
  };
  return (
    <div
      ref={card}
      role="dialog"
      aria-label={`Comment ${id}`}
      tabIndex={-1}
      data-comment-ui
      className={FLOAT}
      style={at.style}
    >
      <p className="flex shrink-0 justify-between gap-2 text-xs text-ink-mute">
        <span>Comment {id}</span>
        <span>{LABEL[c.state]}</span>
      </p>
      {editing ? (
        <CommentField aria-label="Edit comment" value={v} onChange={(t) => setEdit(id, t)} onSubmit={save} />
      ) : (
        // Each scrolls by itself, so a long comment doesn't push the agent's answer out of sight.
        <>
          <p dir="auto" className="max-h-60 min-h-0 overflow-y-auto whitespace-pre-wrap wrap-anywhere">{c.text}</p>
          {c.note && (
            <p dir="auto" className="max-h-60 min-h-0 overflow-y-auto whitespace-pre-wrap text-ink-soft wrap-anywhere">
              <span className="font-medium">Agent:</span> {c.note}
            </p>
          )}
        </>
      )}
      {c.gone && <p className="shrink-0 text-xs text-ink-mute">Its element is not on the screen now. The pin stays where you placed it.</p>}
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
        {editing ? (
          <>
            <Kbd>Enter</Kbd>
            <Button size="sm" variant="ghost" onClick={cancel}>Cancel</Button>
            <Button size="sm" disabled={!v.trim()} onClick={save}>Save</Button>
          </>
        ) : (
          <>
            {c.state === "draft" ? (
              <>
                <Button size="sm" variant="ghost" ref={editButton} onClick={() => a.open(id, true)}>{edit === undefined ? "Edit" : "Continue editing"}</Button>
                <Button size="sm" variant="ghost" onClick={() => a.resolve(id)}>Resolve</Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => a.reopen(id)}>Reopen</Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => a.remove(id)}>Delete</Button>
          </>
        )}
      </div>
    </div>
  );
};

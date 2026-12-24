import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Button, Kbd, Textarea } from "@acaprino/sigrid/primitives";
import type { ElementInfo } from "@/agent/protocol";
import { cn } from "@/renderer/lib/utils";
import { MAX_CONTEXT, MAX_NOTE } from "@/renderer/lib/api";
import { getElementContext, markElement, onCommentClick } from "@/renderer/inspector/bridge";
import { useInspectorStore } from "@/renderer/inspector/store";
import { describeContext } from "@/renderer/inspector/tags";
import { useCommentStore, type Box, type Pos } from "./store";
import { getCanvasTool, setCanvasTool } from "@/renderer/store/canvas-tool";

// The Comment tool's pieces that work over any frame: the box, each frame's
// part (its clicks), and closing on a click away. Nothing here knows the
// canvas.
// Sigrid: the controls are the toolkit's, and its tokens dress what's around them.

// The surface of the box and of the open comment. nokey, nodrag, nopan: its keys and presses aren't React Flow's.
export const FLOAT = "nokey nodrag nopan pointer-events-auto absolute z-40 flex flex-col gap-2 rounded-lg bg-raised p-3 text-sm text-ink shadow-float outline-none";

// A pin: a speech bubble whose tail sits on the point, so its square corner is the left one in any direction of text.
export const PIN = "absolute z-10 grid h-6 min-w-6 -translate-y-full place-items-center rounded-full rounded-bl-none px-1 text-xs font-medium tabular-nums leading-none shadow-md";
export const PIN_OPEN = "bg-primary text-primary-foreground ring-2 ring-paper";

// Beside the pin, unless that runs off the canvas.
// Sigrid: where neither side has room (a phone), over or under it. It grows
// away from the nearer edge, never past the farther one, and stays in view
// when its pin leaves it.
export const BOX = 280;
const EDGE = 8;
const PIN_HEIGHT = 24;
export type At = { x: number; y: number; style: CSSProperties };
export const beside = (x: number, y: number, w: number, h: number): At => {
  const after = x + 32;
  const before = x - EDGE - BOX;
  const side = after + BOX <= w - EDGE ? after : before >= EDGE ? before : null;
  const left = Math.max(EDGE, Math.min(side ?? x - BOX / 2, w - EDGE - BOX));
  const far = (at: number) => Math.max(EDGE, Math.min(at, h - EDGE - PIN_HEIGHT));
  const place =
    y <= h / 2
      ? { top: far(side === null ? y + EDGE : y - 34) }
      : { bottom: far(h - y + (side === null ? PIN_HEIGHT + EDGE : -EDGE)) };
  return { x, y, style: { ...place, left, width: BOX, maxHeight: h ? h - EDGE - (place.top ?? place.bottom!) : undefined } };
};

// Enter as "done", not a line break (Shift) nor the end of an accent or a character being composed.
export const isSubmit = (e: KeyboardEvent) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229;

// The field of the box and of an edit: the text, and how much room is left once it is little.
export const CommentField = ({ value, onChange, onSubmit, ...props }: { value: string; onChange: (t: string) => void; onSubmit: () => void; "aria-label": string; placeholder?: string }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Not autoFocus, which may scroll the canvas to it.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.setSelectionRange(ref.current.value.length, ref.current.value.length);
  }, []);
  const left = MAX_NOTE - value.length;
  return (
    <>
      <Textarea
        ref={ref}
        rows={2}
        maxRows={8}
        maxLength={MAX_NOTE}
        dir="auto"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (!isSubmit(e)) return;
          e.preventDefault();
          onSubmit();
        }}
        className="min-h-0 shrink resize-none"
        {...props}
      />
      {left <= 100 && <p className="shrink-0 text-xs text-ink-mute tabular-nums">{left === 1 ? "1 character left" : `${left} characters left`}</p>}
    </>
  );
};

// The box, opened by a click on a frame: a pin where you clicked, and the
// field beside it. ↵ adds, ⇧↵ breaks the line, Esc closes (CommentFlow) and
// what was typed is there again the next time.
// `at` is where, on screen; the canvas places it by its frame (CommentBox).
export const CommentBoxAt = ({ at, add, preset = "", onType, limit }: { at: At; add: (t: string) => void; preset?: string; onType: (t: string) => void; limit: string | null }) => {
  const [v, setV] = useState(preset);
  const submit = () => {
    if (v.trim() && !limit) add(v);
  };
  return (
    <div data-comment-ui>
      <span aria-hidden="true" className={cn(PIN, PIN_OPEN)} style={{ left: at.x, top: at.y }} />
      <div role="dialog" aria-label="New comment" className={FLOAT} style={at.style}>
        <CommentField
          aria-label="Comment"
          placeholder="What should change?"
          value={v}
          onChange={(t) => {
            setV(t);
            onType(t);
          }}
          onSubmit={submit}
        />
        <div className="flex shrink-0 items-center justify-end gap-2">
          <Kbd>Enter</Kbd>
          <Button size="sm" disabled={!v.trim() || !!limit} disabledReason={limit ?? undefined} onClick={submit}>
            Add comment
          </Button>
        </div>
        {limit && <p className="shrink-0 text-xs text-ink-mute">{limit}</p>}
      </div>
    </div>
  );
};

// Opens the box at a point of a frame, and asks the frame what an agent
// should read about the element there while the person writes.
const openBox = (frame: string, pos: Pos, element: ElementInfo | null) => {
  const box: Box = { frame, pos, element };
  useCommentStore.setState({ box, opened: null });
  if (!element) return;
  void getElementContext([{ frame, info: element }]).then(([seen]) => {
    if (seen) useCommentStore.setState((s) => (s.box === box ? { box: { ...box, context: describeContext(seen, MAX_CONTEXT) } } : s));
  });
};

// Sigrid: a comment on an element picked without a click (Inspect's selection, walked with the keys).
export const commentOnElement = (frame: string, element: ElementInfo) => {
  setCanvasTool("comment");
  const { x, y, width, height } = element.rect;
  openBox(frame, { x: x + width / 2, y: y + height / 2 }, element);
};

// Each frame's part in the Comment tool, while it's on: the frame draws the
// element under the pointer as Inspect does (@/agent), and a click there
// opens the box at that point, on that element, which the frame outlines
// while the box is open. A click while a comment is open only closes it,
// like Figma.
export const FrameCommentTarget = ({ frame }: { frame: string }) => {
  const boxed = useCommentStore((s) => (s.box?.frame === frame ? s.box.element : null));
  const ready = useInspectorStore((s) => !!s.frames[frame]?.ready);

  useEffect(
    () =>
      onCommentClick(frame, (pos, element) => {
        const s = useCommentStore.getState();
        if (getCanvasTool() !== "comment") return;
        if (s.box || s.opened) {
          s.setBox(null);
          s.setOpened(null);
          return;
        }
        openBox(frame, pos, element);
      }),
    [frame],
  );

  useEffect(() => {
    if (ready) markElement(frame, boxed?.ref ?? null);
  }, [frame, ready, boxed]);

  return null;
};


// A click away from the comment UI closes it. A click in a frame does that
// itself (FrameCommentTarget): the frame has it.
export const useCloseOnClickAway = () => {
  const open = useCommentStore((s) => !!(s.box || s.opened));
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-comment-ui]")) return;
      useCommentStore.getState().setBox(null);
      useCommentStore.getState().setOpened(null);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [open]);
};

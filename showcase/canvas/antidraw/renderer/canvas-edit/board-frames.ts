// Sigrid: the board as the canvas's editing sees it (use-frame-edits), in place
// of upstream's files, server and query cache. It is small and synchronous, and
// each call that changes the board is ONE entry of the host's history.
import type { FrameLayout } from "@/renderer/canvas/Canvas";
import {
  countIds,
  duplicateFrame,
  frameLimit,
  insertFrame,
  reachedBy,
  type BoardFrame,
  type Change,
  type History,
  type Scheme,
} from "../../../layout";

// What a frame shows, and what a copy of it carries. Not its notes: they're
// about the frame they were written on.
export type FrameContent = { screen: string; theme?: string; scheme?: Scheme };

export type ListedFrame = { id: string; label: string; content: FrameContent; layout: FrameLayout };

// The ids of the frames made, or why the board takes no more, for people to read.
export type Made = { ids: string[] } | { refused: string };

export type FrameBoard = {
  // Whose frames these are, and its name for people: frames paste only into
  // the source they were copied from.
  source: string;
  sourceName: string;
  // The frames as they are now, not as they were last drawn.
  list(): ListedFrame[];
  // New frames at these places.
  create(frames: { content: FrameContent; layout: FrameLayout }[]): Made;
  // A copy of each frame, beside it. The later frames of its row make room.
  duplicate(ids: string[]): Made;
  // The caller leaves at least one frame.
  remove(ids: string[]): void;
  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;
  // The board's own selected frame, after an undo.
  selected(): string;
  // Something the person should read: why nothing happened.
  notice(message: string): void;
};

export const layoutOf = ({ id, x, y, width, height }: BoardFrame): FrameLayout => ({
  componentName: id,
  x,
  y,
  width,
  height,
  sized: true,
});

const contentOf = ({ screen, theme, scheme }: BoardFrame): FrameContent => ({
  screen,
  ...(theme ? { theme } : {}),
  ...(scheme ? { scheme } : {}),
});

// A FrameBoard over the board's history. `history` gives the latest one, also
// right after a `dispatch`.
export const boardFrames = ({
  source,
  sourceName,
  history,
  dispatch,
  label,
  notice,
}: {
  source: string;
  sourceName: string;
  history: () => History;
  dispatch: (change: Change) => void;
  label: (frame: BoardFrame) => string;
  notice: (message: string) => void;
}): FrameBoard => {
  const frames = () => history().current.frames;
  // All of them or none: the board as it would be before the last one.
  const add = (next: BoardFrame[], made: BoardFrame[]): Made => {
    const refused = frameLimit(next.slice(1));
    if (refused) return { refused };
    dispatch({ frames: next, selected: made[0]!.id });
    return { ids: made.map((f) => f.id) };
  };
  return {
    source,
    sourceName,
    list: () => frames().map((f) => ({ id: f.id, label: label(f), content: contentOf(f), layout: layoutOf(f) })),
    create(copies) {
      const { nextFrame } = countIds(frames(), reachedBy(history()));
      const made = copies.map(({ content, layout: { x, y, width, height } }, i): BoardFrame => ({
        ...content,
        id: `frame-${nextFrame + i}`,
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height),
        comments: [],
      }));
      return add([...frames(), ...made], made);
    },
    duplicate(ids) {
      const reached = reachedBy(history());
      const made: BoardFrame[] = [];
      let next = frames();
      for (const id of ids) {
        const original = next.find((f) => f.id === id);
        if (!original) continue;
        const copy = duplicateFrame(next, original, reached);
        made.push(copy);
        next = insertFrame(next, copy, original);
      }
      return made.length > 0 ? add(next, made) : { ids: [] };
    },
    remove(ids) {
      const { selected } = history().current;
      const rest = frames().filter((f) => !ids.includes(f.id));
      if (rest.length === 0) throw new Error("A board keeps at least one frame");
      if (rest.length === frames().length) return;
      // The board's own selection passes to the frame that takes its place.
      const at = frames().slice(0, frames().findIndex((f) => f.id === selected)).filter((f) => !ids.includes(f.id)).length;
      dispatch({ frames: rest, selected: ids.includes(selected) ? rest[Math.min(at, rest.length - 1)]!.id : selected });
    },
    undo: () => dispatch("undo"),
    redo: () => dispatch("redo"),
    canUndo: () => history().past.length > 0,
    canRedo: () => history().future.length > 0,
    selected: () => history().current.selected,
    notice,
  };
};

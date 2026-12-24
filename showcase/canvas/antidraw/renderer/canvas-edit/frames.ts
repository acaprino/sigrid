import type { FrameLayout } from "@/renderer/canvas/Canvas";

// The places of the frames a paste makes, and the way from one frame to the next.
//
// Sigrid: a copy is a new frame id of the same screen, so upstream's copyName
// is left out.

type Box = { x: number; y: number; width: number; height: number };

export const boundsOf = (layouts: FrameLayout[]): Box => {
  const left = Math.min(...layouts.map((l) => l.x));
  const top = Math.min(...layouts.map((l) => l.y));
  const right = Math.max(...layouts.map((l) => l.x + l.width));
  const bottom = Math.max(...layouts.map((l) => l.y + l.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
};

// The frames moved together, apart as they were, their corner on a whole
// pixel (the pointer's place on the canvas rarely is).
const moveTo = (layouts: FrameLayout[], corner: { x: number; y: number }) => {
  const bounds = boundsOf(layouts);
  const dx = Math.round(corner.x) - bounds.x;
  const dy = Math.round(corner.y) - bounds.y;
  return layouts.map((l) => ({ ...l, x: l.x + dx, y: l.y + dy }));
};

// How far each paste of the same frames, or a duplicate, lands from the last.
export const PASTE_OFFSET = 40;

// Centred on a point: the pointer's, on the canvas.
export const centredOn = (layouts: FrameLayout[], point: { x: number; y: number }) => {
  const bounds = boundsOf(layouts);
  return moveTo(layouts, { x: point.x - bounds.width / 2, y: point.y - bounds.height / 2 });
};

// Down and to the right of where they were, by `steps` offsets.
export const offsetBy = (layouts: FrameLayout[], steps: number) => {
  const bounds = boundsOf(layouts);
  return moveTo(layouts, { x: bounds.x + PASTE_OFFSET * steps, y: bounds.y + PASTE_OFFSET * steps });
};

// Frames in reading order: rows, top to bottom, then left to right.
const ROW = 200;
const readingOrder = (a: FrameLayout, b: FrameLayout) =>
  Math.floor(a.y / ROW) - Math.floor(b.y / ROW) || a.x - b.x;

export type StepKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

// The frame an arrow goes to from the ones selected: the next or the one
// before in reading order, round the ends, or the nearest in a row below or
// above. Undefined: there's none that way.
export const frameTowards = (frames: FrameLayout[], selected: ReadonlySet<string>, key: StepKey): FrameLayout | undefined => {
  const ordered = [...frames].sort(readingOrder);
  const on = key === "ArrowRight" || key === "ArrowDown";
  // From the last selected going on, the first going back.
  const picked = ordered.flatMap((f, i) => (selected.has(f.componentName) ? [i] : []));
  const current = on ? picked[picked.length - 1] : picked[0];
  if (current === undefined) return ordered[on ? 0 : ordered.length - 1];
  if (key === "ArrowLeft" || key === "ArrowRight") return ordered[(current + (on ? 1 : -1) + ordered.length) % ordered.length];
  const from = ordered[current]!;
  const apart = (f: FrameLayout) => Math.abs(f.y - from.y) + Math.abs(f.x + f.width / 2 - from.x - from.width / 2);
  return ordered
    .filter((f) => (on ? f.y >= from.y + from.height / 2 : from.y >= f.y + f.height / 2))
    .sort((a, b) => apart(a) - apart(b))[0];
};

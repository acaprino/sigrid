import { MAX_SIZE, MIN_WIDTH, PRESETS as SIZES } from "../../../layout";

// The sizes a frame's toolbar offers (SizeMenu), and how a frame's size reads
// as one of them.

// Sigrid: the board's own presets and limits (showcase/canvas/layout.ts). The
// menu draws each one's shape: the icon set has a telephone, not a phone's.
export type PresetId = "phone" | "tablet" | "laptop" | "desktop" | "wide";
export type Preset = { id: PresetId; label: string; w: number; h: number };

export const PRESETS: Preset[] = (Object.keys(SIZES) as (keyof typeof SIZES)[]).map((label) => ({
  id: label.toLowerCase() as PresetId,
  label,
  w: SIZES[label][0],
  h: SIZES[label][1],
}));

// The smallest and the largest a side goes, typed or dragged. One limit for
// both sides: a turned frame stays within it.
export const MIN_SIZE = MIN_WIDTH;
export { MAX_SIZE };

// A frame's size as the menu has it. h null: the frame's height hugs its
// content (Auto).
export type FrameSize = { w: number; h: number | null };

// Phones and tablets turn on their side; laptops and desktops don't.
const TURNS: PresetId[] = ["phone", "tablet"];

// The preset a size is: its own, or a phone or tablet turned on its side.
export const presetAt = ({ w, h }: FrameSize): { preset: Preset; turned: boolean } | null => {
  const upright = PRESETS.find((p) => p.w === w && p.h === h);
  if (upright) return { preset: upright, turned: false };
  const turned = PRESETS.find((p) => TURNS.includes(p.id) && p.h === w && p.w === h);
  return turned ? { preset: turned, turned: true } : null;
};

export const clampSize = (n: number) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(n)));

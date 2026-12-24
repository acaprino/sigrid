import { useEffect, useId, useRef, useState, type ComponentType, type KeyboardEvent, type RefObject } from "react";
import { Button, Icon, Input, Popover, PopoverContent, PopoverTrigger, Separator } from "@acaprino/sigrid/primitives";
import type { IconName } from "@acaprino/sigrid/primitives";
import { ToolbarButton } from "@acaprino/sigrid/layout";
import { MAX_SIZE, MIN_SIZE, PRESETS, clampSize, presetAt, type FrameSize } from "./frame-size";

// A frame's size, in its toolbar (PillToggleToolbar). The button names the
// frame's size (Tablet), and its menu lists the presets with a check at the
// right edge for the one the frame is. Custom isn't something to pick: it's
// checked whenever the size is no preset's, and clicking it puts the cursor
// in W. A swap button between W and H turns the frame on its side. A preset
// sets both the width and the height.
//
// Arrow keys in the list only move the highlight: Enter, Space or a click
// picks the size, so the frame resizes once, not at every row on the way.
//
// Sigrid: the markup is the toolkit's. Auto, stepping by the arrows and
// scrubbing on a label are left out: a size is one entry of the board's
// history, so a field changes it once, on Enter or on leaving it.

// A W or H field. What's typed reaches the frame on Enter or on leaving the
// field, so typing 1280 doesn't run the frame through 12 and 128 on the way,
// and Esc drops it. Out of the limits, it takes the nearest; empty or no
// number, the size the frame has.
const SizeField = ({
  axis,
  id,
  value,
  autoFocus,
  dropped,
  onChange,
}: {
  axis: "W" | "H";
  id?: string;
  value: number;
  autoFocus?: boolean;
  // Escape was pressed: what's typed isn't applied as the field loses the
  // focus (the menu closing), which commits it.
  dropped: RefObject<boolean>;
  onChange: (n: number) => void;
}) => {
  // undefined: nothing is being typed, and the field shows the frame's size.
  const [typed, setTyped] = useState<string | undefined>(undefined);
  // Read by the blur a closing menu brings, before the next render.
  const pending = useRef<string | undefined>(undefined);
  const type = (text: string | undefined) => {
    pending.current = text;
    setTyped(text);
  };
  const commit = () => {
    const text = pending.current?.trim();
    type(undefined);
    if (dropped.current || !text || !Number.isFinite(Number(text))) return;
    const n = clampSize(Number(text));
    if (n !== value) onChange(n);
  };
  return (
    <div className="flex items-center gap-1">
      <span aria-hidden="true" className="text-xs text-ink-mute">{axis}</span>
      <Input
        id={id}
        aria-label={axis === "W" ? "Width" : "Height"}
        title={`${MIN_SIZE} to ${MAX_SIZE}`}
        inputMode="numeric"
        autoComplete="off"
        data-autofocus={autoFocus || undefined}
        value={typed ?? String(value)}
        onChange={(e) => type(e.target.value)}
        onFocus={(e) => {
          // After the press that brought the focus has put its cursor.
          const field = e.currentTarget;
          requestAnimationFrame(() => field.select());
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
        }}
        className="w-16 tabular-nums"
      />
    </div>
  );
};

// A size as its shape, in the room of an icon.
const Shape = ({ w, h }: { w: number; h: number }) => (
  <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center">
    <span className="border-[1.5px] border-current" style={{ width: (16 * w) / Math.max(w, h), height: (16 * h) / Math.max(w, h) }} />
  </span>
);

// Arrow keys typed in a W/H field are the field's: they don't reach the
// toolbar the menu opened from.
const keepArrows = (e: KeyboardEvent) => {
  if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End") e.stopPropagation();
};

const moveInList = (e: KeyboardEvent<HTMLDivElement>) => {
  keepArrows(e);
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
  const at = rows.indexOf(document.activeElement as HTMLElement);
  const to =
    e.key === "ArrowDown" ? (at + 1) % rows.length
    : e.key === "ArrowUp" ? (at - 1 + rows.length) % rows.length
    : e.key === "Home" ? 0
    : e.key === "End" ? rows.length - 1
    : undefined;
  if (to === undefined || at === -1) return;
  e.preventDefault();
  rows[to]?.focus();
};

export const SizeMenu = ({
  size,
  onSizeChange,
  huggedHeight,
  Covers,
  more,
}: {
  size: FrameSize;
  // Called with how to change the frame's size as it is when applied, so
  // quick changes build on each other.
  onSizeChange: (update: (size: FrameSize) => FrameSize) => void;
  // The height the frame hugs to right now, for the first step out of Auto.
  huggedHeight: () => number;
  // Rendered while the menu is open: the host's word that something covers
  // the canvas.
  Covers?: ComponentType;
  // Sigrid: the toolbar's other actions, while the frame is too narrow on
  // screen for them. The button then has its icon only.
  more?: { label: string; icon: IconName; run?: () => void }[];
}) => {
  const [open, setOpen] = useState(false);
  const widthId = useId();
  const content = useRef<HTMLDivElement>(null);
  const dropped = useRef(false);
  // On the window, ahead of the menu's own Escape, which closes it.
  useEffect(() => {
    if (!open) return;
    dropped.current = false;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") dropped.current = true;
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  const at = presetAt(size);
  const height = size.h ?? huggedHeight();
  const dims = `${size.w} × ${size.h ?? "Auto"}`;
  const name = at ? at.preset.label : "Custom";

  // Turns the frame on its side. An Auto height has nothing to swap with.
  const swap = () => onSizeChange((s) => (s.h === null ? s : { w: s.h, h: s.w }));

  const change = (next: boolean) => {
    // A press outside takes the menu away before the field loses the focus:
    // what was typed is applied first.
    if (!next && content.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <ToolbarButton
          label={`Frame size: ${name}, ${dims}`}
          title={dims}
          keepWord
          actionDisplay="both"
          icon={<Shape w={size.w} h={height} />}
        >
          {!more && <span>{name}</span>}
          <Icon name="chevronDown" className="size-3" />
        </ToolbarButton>
      </PopoverTrigger>
      <PopoverContent
        ref={content}
        aria-label="Frame size"
        align="start"
        sideOffset={8}
        // nokey: as the toolbar's (Canvas's FrameToolbar): React Flow's node
        // gets the menu's keys through React's tree all the same.
        className="nokey nodrag nopan flex w-72 pointer-coarse:w-80 flex-col gap-2 p-2"
      >
        <div role="group" aria-label="Presets" onKeyDown={moveInList} className="flex flex-col">
          {PRESETS.map((p) => {
            const checked = at?.preset.id === p.id;
            const turned = checked && at.turned;
            return (
              <Button
                key={p.id}
                variant="ghost"
                aria-pressed={checked}
                data-autofocus={checked || undefined}
                data-size-preset={p.id}
                onClick={() => onSizeChange(() => ({ w: p.w, h: p.h }))}
                className="w-full justify-start pointer-coarse:min-h-11"
              >
                <Shape w={turned ? p.h : p.w} h={turned ? p.w : p.h} />
                <span>{p.label}</span>
                <span className="ms-auto text-xs font-normal tabular-nums text-ink-mute">
                  {turned ? `${p.h} × ${p.w}` : `${p.w} × ${p.h}`}
                </span>
                <Icon name="check" className={checked ? "size-3.5" : "invisible size-3.5"} />
              </Button>
            );
          })}
        </div>
        <Separator />
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <label htmlFor={widthId} className="text-sm text-ink-soft">
            Custom
          </label>
          <div role="group" aria-label="Custom size" className="flex items-center gap-2" onKeyDown={keepArrows}>
            <SizeField axis="W" id={widthId} value={size.w} autoFocus={!at} dropped={dropped} onChange={(n) => onSizeChange((s) => ({ ...s, w: n }))} />
            <Button size="icon-sm" variant="ghost" aria-label="Swap width and height" title="Swap width and height" disabled={size.h === null} onClick={swap}>
              <Icon name="swap" />
            </Button>
            <SizeField axis="H" value={height} dropped={dropped} onChange={(n) => onSizeChange((s) => ({ ...s, h: n }))} />
          </div>
        </div>
        {more && (
          <>
            <Separator />
            <div role="group" aria-label="Frame" onKeyDown={moveInList} className="flex flex-col">
              {more.map(({ label, icon, run }) => (
                <Button key={label} variant="ghost" className="w-full justify-start pointer-coarse:min-h-11" icon={<Icon name={icon} />} actionDisplay="both"
                  onClick={() => {
                    setOpen(false);
                    run?.();
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          </>
        )}
        {Covers && <Covers />}
      </PopoverContent>
    </Popover>
  );
};

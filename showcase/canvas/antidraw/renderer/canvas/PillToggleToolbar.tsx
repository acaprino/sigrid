import type { ComponentType, PointerEvent } from "react";
import { Icon } from "@acaprino/sigrid/primitives";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@acaprino/sigrid/layout";
import { cn } from "@/renderer/lib/utils";
import { SizeMenu } from "./SizeMenu";
import type { FrameSize } from "./frame-size";

// Sigrid: the same pill, drawn with the toolkit's toolbar and tokens. Its
// opening isn't animated: the frame's own outline already says what was picked.

type PillToggleToolbarProps = {
  componentName: string;
  nodeId: string;
  selected?: boolean;
  // Sigrid: what a selected frame has room for on screen: its size and its
  // buttons, only its size (the buttons are in its menu), or only its name.
  room?: "all" | "size" | "name";
  onRefresh?: () => void;
  onFullscreen?: () => void;
  // Without it, the Code button is left out.
  onSeeCode?: () => void;
  // The frame's size, for its size menu (SizeMenu). Without it, the menu is
  // left out.
  size?: {
    value: FrameSize;
    onChange: (update: (size: FrameSize) => FrameSize) => void;
    huggedHeight: () => number;
    // Rendered in the menu while it's open (Canvas's sizeMenu).
    Covers?: ComponentType;
  };
  // Sigrid: a short second text (theme, scheme), the open notes, whether the
  // screen could not be drawn, and the start of a drag by the name.
  detail?: string;
  notes?: number;
  failed?: boolean;
  onNamePointerDown?: (e: PointerEvent<HTMLElement>) => void;
};

export const PillToggleToolbar = ({ componentName, nodeId, selected, room = "all", onRefresh, onFullscreen, onSeeCode, size, detail, notes = 0, failed, onNamePointerDown }: PillToggleToolbarProps) => (
  <div className="relative h-9 pointer-coarse:h-11">
    <div
      data-frame-pill={nodeId}
      className={cn(
        "canvas-frame-pill absolute start-0 top-0 flex h-full items-center rounded-full text-xs",
        selected && "bg-raised px-3 shadow-float",
      )}
    >
      {/* One element, selected or not: a drag that starts on it goes on through the select. */}
      <span
        data-frame-name=""
        onPointerDown={onNamePointerDown}
        title={detail ? `${componentName} · ${detail}` : componentName}
        className={cn(
          "flex h-full min-w-0 items-center gap-2 select-none",
          onNamePointerDown && "cursor-grab touch-none active:cursor-grabbing",
        )}
      >
        {failed && (
          <>
            <Icon name="alert" className="size-3.5 shrink-0 text-destructive" />
            <span className="sr-only">Could not be drawn.</span>
          </>
        )}
        <span dir="auto" className={cn("min-w-0 truncate font-medium", selected ? "text-ink" : "text-ink-soft")}>
          {componentName}
        </span>
        {/* Gives way before the name does, to the last pixel: a fraction of one off the name would cut a letter of it. */}
        {detail && <span dir="auto" className="min-w-0 shrink-[99999] truncate text-ink-mute">{detail}</span>}
        {notes > 0 && (
          <span className="flex shrink-0 items-center gap-1 text-ink-mute">
            <Icon name="comment" className="size-3.5" />
            <span className="tabular-nums" aria-hidden="true">{notes}</span>
            <span className="sr-only">{notes === 1 ? "1 open comment" : `${notes} open comments`}</span>
          </span>
        )}
      </span>

      {selected && room !== "name" && (
        // The toolkit's toolbar measures its own width and takes none from its
        // tools: here it is as wide as they are.
        <Toolbar aria-label={`${componentName} frame`} size="sm" className="ms-2 w-max flex-none [container-type:normal]!">
          <ToolbarSeparator />
          {size && (
            <>
              <SizeMenu size={size.value} onSizeChange={size.onChange} huggedHeight={size.huggedHeight} Covers={size.Covers}
                more={room === "size" ? [{ label: "Refresh", icon: "refresh", run: onRefresh }, { label: "Open in a new tab", icon: "external", run: onFullscreen }] : undefined} />
              {room === "all" && <ToolbarSeparator />}
            </>
          )}
          {onSeeCode && <ToolbarButton label="Code" icon={<Icon name="code" />} onClick={onSeeCode} />}
          {(room === "all" || !size) && (
            <>
              <ToolbarButton label="Refresh" icon={<Icon name="refresh" />} onClick={onRefresh} />
              <ToolbarButton label="Open in a new tab" icon={<Icon name="external" />} onClick={onFullscreen} />
            </>
          )}
        </Toolbar>
      )}
    </div>
  </div>
);

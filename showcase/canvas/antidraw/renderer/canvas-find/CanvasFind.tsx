import { useEffect, useRef, useState } from "react";
import { useCommand } from "@/renderer/keys/react";
import { useFocusComponent, type FrameNode } from "@/renderer/canvas/Canvas";
import { useStoreApi } from "@/renderer/canvas/flow-store";
import { focusFrame, selectFrames } from "@/renderer/canvas-edit/frame-focus";
import { ComponentSearch, type FindableFrame } from "./ComponentSearch";

// ⌘F (Ctrl+F off macOS), with the focus on the canvas, finds a frame, selects
// it and goes to it at once: no flight. Rendered inside the Canvas. A button
// with command="canvas.find" opens it too.
//
// Open, it stays open (like a browser's find) until Esc, Close or a click outside
// it; ⌘F again puts the focus back in it with its text selected. Closed and reopened, it has
// the last query.

export const CanvasFind = ({
  components,
  keysOff = false,
}: {
  // As the Canvas has them: a frame's id, its name, and its theme, scheme and size.
  components: FindableFrame[];
  // No frames to find: ⌘F isn't the canvas's, and an open find closes
  // (keeping its query).
  keysOff?: boolean;
}) => {
  const focusComponent = useFocusComponent();
  const [open, setOpen] = useState(false);
  const lastQuery = useRef("");
  const card = useRef<HTMLDivElement>(null);
  const store = useStoreApi<FrameNode>();
  // Sigrid: the frame it went to and what had the focus before it: the
  // keyboard goes there as it closes.
  const wentTo = useRef<string | null>(null);
  const opener = useRef<Element | null>(null);

  // The keymap's canvas.find (Mod+F).
  useCommand(
    "canvas.find",
    () => {
      const input = card.current?.querySelector("input");
      if (input) {
        input.focus();
        input.select();
      } else {
        wentTo.current = null;
        opener.current = document.activeElement;
        setOpen(true);
      }
    },
    () => !keysOff,
  );

  const close = () => {
    // Only when open: closed (keysOff coming on), the query stays as it was.
    const input = card.current?.querySelector("input");
    if (input) lastQuery.current = input.value;
    setOpen(false);
  };
  const closeAndGiveBack = () => {
    close();
    const to = opener.current;
    if (wentTo.current || !(to instanceof HTMLElement) || !to.isConnected || to === document.body) focusFrame(store, wentTo.current);
    else to.focus({ preventScroll: true });
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (keysOff) closeRef.current();
  }, [keysOff]);

  // A click outside it closes it: anywhere in the window, or into a frame
  // (a frame is its own document, so that click only shows as the window's blur).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!card.current?.contains(e.target as Node)) closeRef.current();
    };
    const onBlur = () =>
      setTimeout(() => {
        if (document.activeElement instanceof HTMLIFrameElement) closeRef.current();
      });
    // A right-click in it is its own, not the canvas's menu (Paste here,
    // Select all), which listens on the canvas around it.
    const onContextMenu = (e: MouseEvent) => e.stopPropagation();
    const el = card.current;
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("blur", onBlur);
    el?.addEventListener("contextmenu", onContextMenu);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("blur", onBlur);
      el?.removeEventListener("contextmenu", onContextMenu);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div ref={card} className="nodrag nopan nowheel nokey absolute right-3 top-3 z-40 w-72 max-w-[calc(100%-1.5rem)]">
      <ComponentSearch
        components={components}
        initialQuery={lastQuery.current}
        onGoTo={(name) => {
          wentTo.current = name;
          selectFrames(store, [name]);
          focusComponent(name, { duration: 0 });
        }}
        onClose={closeAndGiveBack}
      />
    </div>
  );
};

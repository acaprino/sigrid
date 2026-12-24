// Sigrid: which frame the person is on, for the editing and the find: the
// selection and the keyboard.
import { frameNodeId, type FrameNode } from "@/renderer/canvas/Canvas";
import type { useStoreApi } from "@/renderer/canvas/flow-store";

type FlowStore = ReturnType<typeof useStoreApi<FrameNode>>;

// These frames selected, and no others. Not addSelectedNodes: with Cmd still
// down (as it is after Cmd+D or Cmd+Z) that adds to the selection. Gives back
// whether the canvas shows it so.
export const selectFrames = (store: FlowStore, names: string[]) => {
  const { nodeLookup, triggerNodeChanges } = store.getState();
  const ids = new Set(names.map(frameNodeId).filter((id) => nodeLookup.has(id)));
  if (ids.size === 0) return () => true;
  triggerNodeChanges(
    [...nodeLookup.values()].flatMap((n) =>
      !!n.selected === ids.has(n.id) ? [] : [{ id: n.id, type: "select" as const, selected: ids.has(n.id) }],
    ),
  );
  return () => [...store.getState().nodeLookup.values()].every((n) => !!n.selected === ids.has(n.id));
};

export const canvasHoldsFocus = (store: FlowStore) => !!store.getState().domNode?.contains(document.activeElement);

// The keyboard to a frame, or to the canvas without one: the arrows and Enter
// go on from there. Where the view goes is the caller's: React Flow would jump
// to a focused frame that's out of it. Gives back whether it took: a new frame
// is hidden, and refuses it, until React Flow has measured it.
export const focusFrame = (store: FlowStore, name: string | null) => {
  const { domNode, autoPanOnNodeFocus } = store.getState();
  if (!domNode) return false;
  const frame = name && domNode.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(frameNodeId(name))}"]`);
  store.setState({ autoPanOnNodeFocus: false });
  const to = frame || domNode;
  to.focus({ preventScroll: true });
  store.setState({ autoPanOnNodeFocus });
  return document.activeElement === to;
};

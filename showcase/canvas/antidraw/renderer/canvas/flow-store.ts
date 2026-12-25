// Sigrid: React Flow 12's one store and hooks over React Flow 13's separate stores, so Canvas.tsx, canvas-edit,
// canvas-find and the inspector keep upstream's text and its later fixes still compare line by line. Not from upstream.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  NodeChangeset, useNodesState as useNodesState13, useReactFlowStoreApi,
  type Node, type NodeChange, type NodesStore, type ReactFlowState, type ViewportStore,
} from "@xyflow/react";

export type Flow12State<N extends Node = Node> = ReactFlowState<N> & ViewportStore & NodesStore<N> & {
  triggerNodeChanges: (changes: NodeChange<N>[]) => void;
};

const make = <N extends Node>({ optionsStore, viewportStore, nodesStore }: ReturnType<typeof useReactFlowStoreApi<N>>) => {
  let seen: unknown[] = [];
  let merged: Flow12State<N>;
  const getState = () => {
    const o = optionsStore.getState(), v = viewportStore.getState(), n = nodesStore.getState();
    // The same object until one of the stores changes, as useSyncExternalStore needs.
    if (seen[0] !== o || seen[1] !== v || seen[2] !== n) {
      seen = [o, v, n];
      merged = { ...o, ...v, ...n, triggerNodeChanges: o.emitNodeChanges };
    }
    return merged;
  };
  return {
    getState,
    // Each value to the store that holds it: React Flow reads the viewport from its own store only.
    setState: ({ transform, width, height, paneDragging, ...options }: Partial<ReactFlowState<N> & ViewportStore>) => {
      const viewport = Object.fromEntries(Object.entries({ transform, width, height, paneDragging }).filter(([, value]) => value !== undefined));
      if (Object.keys(viewport).length) viewportStore.setState(viewport);
      if (Object.keys(options).length) optionsStore.setState(options as Partial<ReactFlowState<N>>);
    },
    subscribe: (listener: (state: Flow12State<N>) => void) => {
      const tell = () => listener(getState());
      const stops = [optionsStore.subscribe(tell), viewportStore.subscribe(tell), nodesStore.subscribe(tell)];
      return () => stops.forEach((stop) => stop());
    },
  };
};

const apis = new WeakMap<object, unknown>();
export const useStoreApi = <N extends Node = Node>() => {
  const stores = useReactFlowStoreApi<N>();
  let api = apis.get(stores) as ReturnType<typeof make<N>> | undefined;
  if (!api) apis.set(stores, (api = make(stores)));
  return api;
};

export const useStore = <T,>(selector: (state: Flow12State) => T): T => {
  const api = useStoreApi();
  const get = () => selector(api.getState());
  return useSyncExternalStore(api.subscribe, get, get);
};

export const applyNodeChanges = <N extends Node>(changes: NodeChange<N>[], nodes: N[]): N[] => new NodeChangeset(changes).applyTo(nodes);

export const useNodesState = <N extends Node>(initial: N[]) => {
  const [nodes, setNodes, apply] = useNodesState13<N>(initial);
  const onNodesChange = useCallback((changes: NodeChange<N>[]) => apply(new NodeChangeset(changes)), [apply]);
  return useMemo(() => [nodes, setNodes, onNodesChange] as const, [nodes, setNodes, onNodesChange]);
};

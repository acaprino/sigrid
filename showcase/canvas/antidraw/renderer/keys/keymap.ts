import type { KeyContext } from "./context";

// Every board shortcut, in one table: which key runs which command, and when.
//
// A command is registered by whatever owns it (./react's useCommand from a
// component): a binding whose command no one has registered right now does
// nothing. The keys a control uses itself (Enter in a field, the arrows in a
// toolbar) stay that control's own onKeyDown, and aren't here. Nor are the
// arrows on the frames (canvas-edit/CanvasEditing): they're React Flow's too.
//
// Sigrid: the table feeds the toolkit's own commands (CommandsProvider), so a
// key is written as they write it: Ctrl is Cmd on a Mac. The panels', the
// dashboard's and Tab's rows are left out: Tab always moves the focus on.

export const COMMANDS = {
  "canvas.find": { label: "Find a frame", group: "Canvas" },

  "tool.inspect": { label: "Inspect", group: "Tools" },
  "tool.comment": { label: "Comment", group: "Tools" },
  "tool.pointer": { label: "Back to the pointer", group: "Tools" },
  "inspect.escape": { label: "Clear the pick, then stop inspecting", group: "Tools" },
  "comment.escape": { label: "Close the comment, then stop commenting", group: "Tools" },

  "canvas.copy": { label: "Copy", group: "Canvas" },
  "canvas.cut": { label: "Cut", group: "Canvas" },
  "canvas.paste": { label: "Paste", group: "Canvas" },
  "canvas.duplicate": { label: "Duplicate", group: "Canvas" },
  "canvas.delete": { label: "Delete", group: "Canvas" },
  "canvas.undo": { label: "Undo", group: "Canvas" },
  "canvas.redo": { label: "Redo", group: "Canvas" },
  "canvas.selectAll": { label: "Select all frames", group: "Canvas" },
  "canvas.deselect": { label: "Clear the selection", group: "Canvas" },
} as const satisfies Record<string, { label: string; group: string }>;

export type CommandId = keyof typeof COMMANDS;

// Sigrid: what upstream's context says, and where the focus is: on the canvas
// (or in what stands on it), on nothing at all, or on another part of the page.
export type BoardContext = KeyContext & { focus: "canvas" | "nothing" | "elsewhere" };

type BindingBase = {
  command: CommandId;
  // Context the binding needs (./context). Left out: always.
  when?: (c: BoardContext) => boolean;
  // Also for a key pressed in a frame while a tool is on (bridge forwards it).
  fromFrames?: boolean;
};

export type KeyBinding = BindingBase & {
  key: string;
  // Not on a Mac, where the same key is the browser's.
  notOnMac?: boolean;
  // Held down, it runs once.
  once?: boolean;
  // The toolkit's commands leave this key to a control, and React Flow's root
  // (role="application") counts as one: ./react runs it on the frames.
  onFrames?: boolean;
};

// Copy, cut and paste come as the page's clipboard events, not keys: the
// browser's Edit menu sends them too, and only the event can carry the frames'
// own clipboard type.
export type ClipboardBinding = BindingBase & {
  clipboard: "copy" | "cut" | "paste";
};

export type ClipboardCommandId = "canvas.copy" | "canvas.cut" | "canvas.paste";
export type KeyCommandId = Exclude<CommandId, ClipboardCommandId>;

export type Binding = KeyBinding | ClipboardBinding;

const workspace = (c: BoardContext) => c.workspaceVisible;
// Not from another part of the page: a letter alone, or a key that part may use.
const onBoard = (c: BoardContext) => c.workspaceVisible && c.focus !== "elsewhere";
const using = (tool: KeyContext["tool"]) => (c: BoardContext) => onBoard(c) && c.tool === tool;

// For a key more than one binding has (Escape), the `when` of at most one holds.
export const KEYMAP: readonly Binding[] = [
  // Find: from the canvas only. Elsewhere the key is the browser's own find.
  { key: "Ctrl+F", command: "canvas.find", when: (c) => c.workspaceVisible && c.focus === "canvas" },

  // Tools, one at a time. Their keys also come from inside the frames while
  // one is on.
  { key: "I", command: "tool.inspect", when: onBoard, fromFrames: true },
  { key: "C", command: "tool.comment", when: onBoard, fromFrames: true },
  { key: "V", command: "tool.pointer", when: (c) => onBoard(c) && c.tool !== "pointer", fromFrames: true },

  // Escape, after any open layer: the tool on, or with none, the canvas's
  // selection. With Shift held too, as on main.
  { key: "Escape", command: "comment.escape", when: using("comment"), fromFrames: true },
  { key: "Shift+Escape", command: "comment.escape", when: using("comment"), fromFrames: true },
  { key: "Escape", command: "inspect.escape", when: using("inspect"), fromFrames: true },
  { key: "Shift+Escape", command: "inspect.escape", when: using("inspect"), fromFrames: true },
  { key: "Escape", command: "canvas.deselect", when: using("pointer") },

  // The frames on the canvas.
  { clipboard: "copy", command: "canvas.copy", when: (c) => c.workspaceVisible && !c.textSelected },
  { clipboard: "cut", command: "canvas.cut", when: (c) => c.workspaceVisible && !c.textSelected },
  { clipboard: "paste", command: "canvas.paste", when: workspace },
  { key: "Ctrl+D", command: "canvas.duplicate", when: workspace, once: true },
  // Delete (⌦; Fn+Delete on a Mac laptop), not Backspace: Backspace is a
  // text field's, and pressed anywhere else it would take frames by mistake.
  { key: "Delete", command: "canvas.delete", when: onBoard, onFrames: true },
  { key: "Ctrl+Z", command: "canvas.undo", when: workspace },
  { key: "Ctrl+Shift+Z", command: "canvas.redo", when: workspace },
  { key: "Ctrl+Y", command: "canvas.redo", when: workspace, notOnMac: true },
  { key: "Ctrl+A", command: "canvas.selectAll", when: onBoard },
];

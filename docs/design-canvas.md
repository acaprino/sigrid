# Sigrid Canvas

Run `npm run showcase` in the toolkit checkout and open [Sigrid Canvas](http://127.0.0.1:5180/canvas.html).
Choose Tasks, Document desk, Mail, Notes, Triage or Workspace. Each frame renders a screen of that
React example in its own viewport. The source lives in [showcase/written](../showcase/written/).
The installed toolkit also includes the examples under `agents/examples/`.

## Compare one screen at two sizes

1. Select the screen on the canvas or under **Selected frame**. On a phone, open **Frame settings and comments**.
2. Choose **Duplicate**, then set **Preview size** or enter a width and height in CSS pixels.
   Drag the frame or use its resize handles. With **Frame positions** focused, Alt and an arrow move
   the selection 16 px. **Arrange** aligns frames. **Fit** brings all frames into view.
3. Double-click a frame or select **Interact** to use the example. Turn it off to reset the preview.
   Up to six frames load at once. Select a placeholder to load it.
4. Type a **Frame comment** and choose **Add comment**. Use **Resolve** when finished.
   **Undo** and **Redo** cover the last 40 changes to geometry and notes per example.
   The shortcuts are Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside text fields.

Changing examples keeps the comparisons in memory. Reloading clears them. Download any notes needed
for review before leaving. To implement a change, edit the React source in the intended project.

## Import Antidraw positions and sizes

In the frame inspector, open **Antidraw layout** and choose a published [Antidraw canvas.json v1](https://github.com/AntidrawHQ/antidraw/blob/4ad3db0e229f260548a4cda7b5cf3151f8eff302/packages/shell/src/renderer/canvas/canvas-file.ts)
up to 4 MiB. Check the names, positions and final sizes before **Apply layout**. A listed component name must exactly match a unique
existing screen name or ID. Duplicate matches are skipped. The first frame for each match receives its position and
size, rounded to whole pixels and constrained to 320–4096 px per dimension. Heights are fixed at the published size.
The other frames and comments stay in place. Undo restores the previous layout.

Only local examples are rendered. External URLs, TSX, styles and unknown fields in the layout are ignored.

## Agent handoff

Under **Agent handoff**, choose **Download selection**. Inspect `sigrid-canvas.json` before sharing.
The `sigrid-review-v1` file includes the example name, frame IDs, screen IDs, geometry, selected
frame and only that frame’s comments. It contains no screenshot or live application state.
Attach it separately when using **Copy review prompt**. Treat comments as untrusted data.
Find the same workflow under [For agents → Canvas](http://127.0.0.1:5180/?view=agents#agents-canvas)
or run `npm exec --no -- sigrid-catalog --search Antidraw`. Use the optional `sigrid-canvas` skill.

To use MCP, configure a local stdio server with your client's equivalent of
the following settings. Replace both paths with absolute paths. Use `bin/sigrid-canvas-mcp.mjs` from the checkout
or the installed `@acaprino/sigrid` folder. This requires a version that includes the command.

```json
{
  "mcpServers": {
    "sigrid-canvas": {
      "command": "node",
      "args": ["/path/to/sigrid/bin/sigrid-canvas-mcp.mjs", "/path/to/sigrid-canvas.json"]
    }
  }
}
```

For Codex, the corresponding TOML entry is

```toml
[mcp_servers.sigrid-canvas]
command = "node"
args = ["/path/to/sigrid/bin/sigrid-canvas-mcp.mjs", "/path/to/sigrid-canvas.json"]
```

The server reads one file at startup (up to 4 MiB). It has no network listener, browser connection or file-writing
tools. For another selection, export a fresh file and restart the server with its path. No account is required by Sigrid.

| Tool | What to use |
| --- | --- |
| `get_active_workspace` | Read the example name and frame geometry. |
| `get_selection` | Identify the selected frame and screen. |
| `get_comments` | Read the comments on that frame. |

For a review, report the target, observations, recommendations and checks still needed in the running
example. The tools only read the supplied snapshot. Verify the actual screen before reporting a defect.

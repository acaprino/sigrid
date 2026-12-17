## Default Permission

What the page side of Sigrid (`@acaprino/sigrid/tauri`) calls: the system bars, the first frame, the system accent,
the share sheet and the insets. None of them reads or writes the person's data by itself; `share` opens the system's
sheet with what the page hands it, and the person chooses where it goes.

#### This default permission set includes the following:

- `allow-set-system-bars`
- `allow-app-ready`
- `allow-get-system-accent`
- `allow-share`
- `allow-get-insets`

## Permission Table

<table>
<tr>
<th>Identifier</th>
<th>Description</th>
</tr>


<tr>
<td>

`sigrid:allow-app-ready`

</td>
<td>

Enables the app_ready command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:deny-app-ready`

</td>
<td>

Denies the app_ready command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:allow-get-insets`

</td>
<td>

Enables the get_insets command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:deny-get-insets`

</td>
<td>

Denies the get_insets command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:allow-get-system-accent`

</td>
<td>

Enables the get_system_accent command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:deny-get-system-accent`

</td>
<td>

Denies the get_system_accent command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:allow-set-system-bars`

</td>
<td>

Enables the set_system_bars command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:deny-set-system-bars`

</td>
<td>

Denies the set_system_bars command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:allow-share`

</td>
<td>

Enables the share command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:deny-share`

</td>
<td>

Denies the share command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`sigrid:shell`

</td>
<td>

The commands of Sigrid's optional desktop shell (`@acaprino/sigrid/shell` with `tauri-plugin-sigrid` feature `shell`): the main window's theme, glass, Snap Layouts maximize button, first frame, title, taskbar progress and badge, desktop notice, and OS accent colour.

</td>
</tr>

<tr>
<td>

`sigrid:allow-set-theme`

</td>
<td>

The page tells the main window its theme.

</td>
</tr>

<tr>
<td>

`sigrid:allow-kept-theme`

</td>
<td>

The page asks the main window which theme it keeps.

</td>
</tr>

<tr>
<td>

`sigrid:allow-set-glass`

</td>
<td>

The page tells the main window whether it is glass.

</td>
</tr>

<tr>
<td>

`sigrid:allow-kept-glass`

</td>
<td>

The page asks the main window whether it is glass.

</td>
</tr>

<tr>
<td>

`sigrid:allow-caption`

</td>
<td>

The page tells the main window where its maximize button is.

</td>
</tr>

<tr>
<td>

`sigrid:allow-ready`

</td>
<td>

The page tells the main window it has drawn its first frame.

</td>
</tr>

<tr>
<td>

`sigrid:allow-chrome`

</td>
<td>

The page tells the main window its title, taskbar progress and badge count.

</td>
</tr>

<tr>
<td>

`sigrid:allow-notice`

</td>
<td>

The page says something on the desktop when the main window is not in front.

</td>
</tr>

<tr>
<td>

`sigrid:allow-system-accent`

</td>
<td>

The page reads the operating system's accent colour.

</td>
</tr>
</table>

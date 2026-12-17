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
</table>

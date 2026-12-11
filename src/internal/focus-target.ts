// A place the code sends the focus to, not a control the person reaches with Tab: the title of a page just opened, the
// region of the page shown, a picture brought into view. Screen readers announce it from there and Tab goes on from
// it, but nothing is drawn around it: the browser's own ring on such an element is 1px and square, ignoring its
// corners, and the person did not ask to stand on it. The outline stays, transparent, for Windows forced colours,
// where theme.css draws the system's own. Give it to every element that takes `tabIndex={-1}` only to receive focus.
export const FOCUS_TARGET = "outline-hidden"

// Sigrid: not from upstream. The description of an element, within the room a note has for it.
import { expect, it } from "vitest";
import type { ElementContext } from "@/agent/protocol";
import { describeContext } from "../tags";

const context = {
  element: "ul.list",
  html: Array.from({ length: 200 }, (_, i) => `<li class="row">Row ${i}</li>`).join("\n"),
  text: "Row 0",
  path: [{ loc: "app.tsx:3:5", index: 0, count: 1 }],
  repeat: [],
  size: [300, 4000],
  margin: [0, 0, 0, 0],
  border: [0, 0, 0, 0],
  padding: [0, 0, 0, 0],
  viewport: [390, 844],
} as unknown as ElementContext;

it("cuts a long description at the end of its markup, and keeps the lines that say where the element is", () => {
  const whole = describeContext(context);
  const cut = describeContext(context, 2000);
  expect(whole).toContain("Row 199");
  expect(cut.length).toBeLessThanOrEqual(2000);
  expect(cut).toMatch(/\n {2}… \d+ more lines\n/);
  expect(cut).toContain("Row 0");
  expect(cut).toContain("path: app.tsx:3:5");
  expect(cut).toContain("box: 300×4000");
  expect(cut.endsWith("</element>")).toBe(true);
});

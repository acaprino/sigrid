import { describe, expect, test } from "vitest";
import { centredOn, frameTowards, offsetBy } from "../frames";

describe("placing frames", () => {
  const layouts = [
    { componentName: "A", x: 13, y: 21, width: 300, height: 200 },
    { componentName: "B", x: 413, y: 61, width: 100, height: 100 },
  ];

  test("centred on a point, apart as they were", () => {
    expect(centredOn(layouts, { x: 1000, y: 1000 })).toEqual([
      { componentName: "A", x: 750, y: 900, width: 300, height: 200 },
      { componentName: "B", x: 1150, y: 940, width: 100, height: 100 },
    ]);
  });

  test("offset from where they were", () => {
    expect(offsetBy(layouts, 2).map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 93, y: 101 },
      { x: 493, y: 141 },
    ]);
  });
});

describe("the frame an arrow goes to", () => {
  // Two rows: A B C, and D under the middle.
  const at = (componentName: string, x: number, y: number) => ({ componentName, x, y, width: 300, height: 600 });
  const board = [at("D", 420, 900), at("C", 800, 0), at("A", 0, 0), at("B", 400, 20)];
  const to = (key: Parameters<typeof frameTowards>[2], ...selected: string[]) =>
    frameTowards(board, new Set(selected), key)?.componentName;

  test("on and back in reading order, round the ends", () => {
    expect([to("ArrowRight", "A"), to("ArrowRight", "C"), to("ArrowRight", "D"), to("ArrowLeft", "A"), to("ArrowLeft", "D")]).toEqual([
      "B", "D", "A", "D", "C",
    ]);
  });

  test("up and down to the nearest frame of another row, and nowhere without one", () => {
    expect([to("ArrowDown", "A"), to("ArrowDown", "D"), to("ArrowUp", "D"), to("ArrowUp", "B")]).toEqual(["D", undefined, "B", undefined]);
  });

  test("from several, the last going on and the first going back; from none, an end", () => {
    expect([to("ArrowRight", "A", "B"), to("ArrowLeft", "B", "C"), to("ArrowDown"), to("ArrowLeft")]).toEqual(["C", "A", "A", "D"]);
    expect(frameTowards([], new Set(), "ArrowRight")).toBeUndefined();
  });
});

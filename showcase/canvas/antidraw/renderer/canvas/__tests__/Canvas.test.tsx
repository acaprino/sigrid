// @vitest-environment jsdom
import { act, StrictMode, type ComponentProps, type ComponentType, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ReactFlowProvider } from "@xyflow/react";
import { afterEach, beforeAll, expect, it, onTestFinished, vi } from "vitest";
import type { Canvas as CanvasType, CanvasComponent, CanvasControls, FrameLayer, FrameLayout } from "../Canvas";
import { useStoreApi } from "../flow-store";

// The shared canvas in jsdom, as the shell and the share page render it: what
// each frame loads, which messages may size a frame, and where layout changes go.

// What jsdom lacks and React Flow or the canvas reads.
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  (globalThis as { DOMMatrixReadOnly?: unknown }).DOMMatrixReadOnly = class {
    m22 = 1;
  };
  // The size menu's (@ui-sdk) waits for its animations.
  Element.prototype.getAnimations = () => [];
});

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
});

const SITE = "https://paper-shaders.sites.test";
const frameUrl = (componentName: string) =>
  `${SITE}/preview?componentName=${encodeURIComponent(componentName)}`;

async function renderCanvas(
  onLayoutsChange?: (layouts: FrameLayout[]) => void,
  frameLayer?: FrameLayer,
  {
    components = [{ name: "Card" }, { name: "Hero Card" }],
    savedLayouts = [{ componentName: "Card", x: 10, y: 20, width: 300, height: 200 }],
    strict = false,
    sizeMenu = false,
    children,
    props,
  }: {
    components?: CanvasComponent[];
    savedLayouts?: FrameLayout[];
    strict?: boolean;
    sizeMenu?: boolean | { Covers?: ComponentType };
    children?: ReactNode;
    // Sigrid: what else a host passes.
    props?: Partial<ComponentProps<typeof CanvasType>>;
  } = {},
) {
  const { Canvas } = await import("../Canvas");
  const container = document.body.appendChild(document.createElement("div"));
  const Mode = strict ? StrictMode : "div";
  const render = (onChange: typeof onLayoutsChange, list = components, layouts = savedLayouts, more = props) =>
    root!.render(
      <Mode>
        <ReactFlowProvider>
          <div style={{ width: 1200, height: 800 }}>
            <Canvas
              components={list}
              savedLayouts={layouts}
              frameUrl={frameUrl}
              onLayoutsChange={onChange}
              onFullscreen={() => {}}
              frameLayer={frameLayer}
              sizeMenu={sizeMenu}
              {...more}
            >
              {children}
            </Canvas>
          </div>
        </ReactFlowProvider>
      </Mode>,
    );
  root = createRoot(container);
  await act(async () => render(onLayoutsChange));
  return {
    rerender: (onChange: typeof onLayoutsChange) => act(() => render(onChange)),
    addComponents: (more: { name: string }[]) =>
      act(() => render(onLayoutsChange, [...components, ...more])),
    // The host's list now, as after a component's file is added or deleted.
    // And where its frames are saved to go, when the host has more to say.
    setComponents: (list: { name: string }[], layouts?: FrameLayout[]) =>
      act(() => render(onLayoutsChange, list, layouts)),
    setProps: (more: typeof props) => act(async () => render(onLayoutsChange, components, savedLayouts, { ...props, ...more })),
  };
}

const frames = () =>
  [...document.querySelectorAll<HTMLElement>(".react-flow__node")].map((node) => ({
    node: node.dataset.id,
    size: `${node.style.width} × ${node.style.height}`,
    src: node.querySelector("iframe")?.getAttribute("src"),
  }));

const positions = () =>
  Object.fromEntries(
    [...document.querySelectorAll<HTMLElement>(".react-flow__node")].map((node) => [
      node.dataset.id,
      node.style.transform,
    ]),
  );

const postSize = (origin: string, width: number, height: number, componentName = "Card") =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        origin,
        data: { type: "component-size", componentName, width, height },
      }),
    );
  });

it("gives each component a frame of its Preview page", async () => {
  await renderCanvas();
  expect(frames()).toMatchInlineSnapshot(`
    [
      {
        "node": "Card",
        "size": "300px × 200px",
        "src": "https://paper-shaders.sites.test/preview?componentName=Card",
      },
      {
        "node": "Hero Card",
        "size": "400px × 300px",
        "src": "https://paper-shaders.sites.test/preview?componentName=Hero%20Card",
      },
    ]
  `);
});

it("lets only the frames' origin size them", async () => {
  await renderCanvas();
  await postSize("https://elsewhere.test", 900, 900);
  const fromElsewhere = frames()[0]!.size;
  await postSize(SITE, 640, 480);
  expect({ fromElsewhere, fromTheSite: frames()[0]!.size }).toMatchInlineSnapshot(`
    {
      "fromElsewhere": "300px × 200px",
      "fromTheSite": "640px × 480px",
    }
  `);
});

const postContentHeight = (height: number, componentName = "Card", origin = SITE) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        origin,
        data: { type: "component-content-size", componentName, height },
      }),
    );
  });

it("sizes a frame no bigger than 3840 a side from what its component reports, but keeps a bigger size the user set", async () => {
  await renderCanvas(undefined, undefined, {
    components: [{ name: "Card" }, { name: "Hero Card" }, { name: "Footer" }],
    savedLayouts: [
      { componentName: "Card", x: 0, y: 0, width: 300, height: 200 },
      { componentName: "Hero Card", x: 900, y: 0, width: 390, height: 600, sized: true, autoHeight: true },
      { componentName: "Footer", x: 2000, y: 0, width: 5000, height: 9000, sized: true },
    ],
  });
  await postSize(SITE, 6000, 25000);
  await postContentHeight(30000, "Hero Card");
  await postSize(SITE, 6000, 25000, "Footer");
  expect(frames().map((f) => `${f.node}: ${f.size}`)).toMatchInlineSnapshot(`
    [
      "Card: 3840px × 3840px",
      "Hero Card: 390px × 3840px",
      "Footer: 5000px × 9000px",
    ]
  `);
});

it("keeps a size set in the size menu, and has an Auto height follow its content", async () => {
  await renderCanvas(undefined, undefined, {
    components: [{ name: "Card" }, { name: "Hero Card" }],
    savedLayouts: [
      { componentName: "Card", x: 0, y: 0, width: 768, height: 1024, sized: true },
      { componentName: "Hero Card", x: 900, y: 0, width: 390, height: 600, sized: true, autoHeight: true },
    ],
  });
  const sizes = () => frames().map((f) => f.size);
  // The component's own size: a set size keeps it; Auto takes its height.
  await postSize(SITE, 500, 300);
  await postSize(SITE, 500, 700, "Hero Card");
  const afterComponentSize = sizes();
  // Its content's height, as it changes: only Auto follows it, and only from
  // the frames' origin.
  await postContentHeight(1500);
  await postContentHeight(950, "Hero Card");
  await postContentHeight(2000, "Hero Card", "https://elsewhere.test");
  expect({ afterComponentSize, afterContentHeight: sizes() }).toMatchInlineSnapshot(`
    {
      "afterComponentSize": [
        "768px × 1024px",
        "390px × 700px",
      ],
      "afterContentHeight": [
        "768px × 1024px",
        "390px × 950px",
      ],
    }
  `);
});

it("sizes a frame from its toolbar's size menu, and saves the size as set", async () => {
  vi.useFakeTimers();
  const saved = vi.fn();
  await renderCanvas(saved, undefined, { sizeMenu: true });
  const node = () => document.querySelector<HTMLElement>('.react-flow__node[data-id="Card"]')!;
  await act(async () => {
    node().dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  const trigger = () => document.querySelector<HTMLButtonElement>('button[aria-label^="Frame size"]');
  const label = trigger()?.getAttribute("aria-label");
  await act(async () => trigger()!.click());
  const tablet = [...document.querySelectorAll<HTMLElement>('[aria-label="Presets"] button')].find((o) =>
    o.textContent?.includes("Tablet"),
  )!;
  // Arrows in the menu move its highlight, not the frame.
  const at = positions()["Card"];
  await act(async () => {
    tablet.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  });
  expect(positions()["Card"]).toBe(at);
  await act(async () => tablet.click());
  await act(async () => vi.advanceTimersByTime(600));
  vi.useRealTimers();
  expect({
    before: label,
    after: trigger()?.getAttribute("aria-label"),
    size: frames()[0]!.size,
    saved: saved.mock.calls.at(-1)?.[0][0],
  }).toMatchInlineSnapshot(`
    {
      "after": "Frame size: Tablet, 768 × 1024",
      "before": "Frame size: Custom, 300 × 200",
      "saved": {
        "componentName": "Card",
        "height": 1024,
        "sized": true,
        "width": 768,
        "x": 10,
        "y": 20,
      },
      "size": "768px × 1024px",
    }
  `);
});

it("hands a failed frame's place in the loading queue to the next frame, on its origin's word only", async () => {
  const components = Array.from({ length: 11 }, (_, i) => ({ name: `Card ${i}` }));
  await renderCanvas(undefined, undefined, { components, savedLayouts: [] });
  await act(async () => {});
  // jsdom loads no page, so the ten frames let in keep their places.
  const loading = () => frames().filter((frame) => frame.src).map((frame) => frame.node!);
  const postFailed = (origin: string, componentName: string) =>
    act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", { origin, data: { type: "component-failed", componentName } }),
      );
    });

  const atFirst = loading();
  await postFailed("https://elsewhere.test", atFirst[0]!);
  const afterElsewhere = loading().length;
  await postFailed(SITE, atFirst[0]!);
  expect({ atFirst: atFirst.length, afterElsewhere, afterTheSite: loading().length }).toEqual({
    atFirst: 10,
    afterElsewhere: 10,
    afterTheSite: 11,
  });
});

it("lines new frames up after the others, and keeps them apart as they grow", async () => {
  const canvas = await renderCanvas();
  const placed = positions();
  // The saved frame and the new one size themselves to their components.
  await postSize(SITE, 640, 480);
  await postSize(SITE, 900, 300, "Hero Card");
  const grown = positions();
  await canvas.addComponents([{ name: "Footer" }]);
  const added = positions();
  await postSize(SITE, 1000, 300, "Hero Card");
  expect({ placed, grown, added, regrown: positions() }).toMatchInlineSnapshot(`
    {
      "added": {
        "Card": "translate(10px,20px)",
        "Footer": "translate(1750px,20px)",
        "Hero Card": "translate(750px,20px)",
      },
      "grown": {
        "Card": "translate(10px,20px)",
        "Hero Card": "translate(750px,20px)",
      },
      "placed": {
        "Card": "translate(10px,20px)",
        "Hero Card": "translate(410px,20px)",
      },
      "regrown": {
        "Card": "translate(10px,20px)",
        "Footer": "translate(1850px,20px)",
        "Hero Card": "translate(750px,20px)",
      },
    }
  `);
});

it("lines new frames up after the frame reaching furthest right, level with it", async () => {
  await renderCanvas(undefined, undefined, {
    components: [{ name: "Wide" }, { name: "Narrow" }, { name: "New" }],
    savedLayouts: [
      { componentName: "Wide", x: 0, y: 0, width: 2000, height: 300 },
      { componentName: "Narrow", x: 500, y: 400, width: 300, height: 200 },
    ],
  });
  expect(positions()["New"]).toBe("translate(2100px,0px)");
});

it("starts the row at 100, 100 when nothing is saved", async () => {
  await renderCanvas(undefined, undefined, { savedLayouts: [] });
  expect(positions()).toMatchInlineSnapshot(`
    {
      "Card": "translate(100px,100px)",
      "Hero Card": "translate(600px,100px)",
    }
  `);
});

it("leaves the frames where they are once the user picks one", async () => {
  await renderCanvas();
  const hero = document.querySelector<HTMLElement>('.react-flow__node[data-id="Hero Card"]')!;
  await act(async () => {
    hero.focus();
    hero.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
  // Card grows past the gap it had before Hero Card.
  await postSize(SITE, 640, 480);
  expect(positions()["Hero Card"]).toBe("translate(410px,20px)");
});

it("saves a change with the callback given when it happened", async () => {
  vi.useFakeTimers();
  try {
    const before = vi.fn();
    const after = vi.fn();
    const canvas = await renderCanvas(before);
    await postSize(SITE, 640, 480);
    // The host moves on (the shell, to another workspace) before the save.
    canvas.rerender(after);
    await act(async () => vi.advanceTimersByTime(500));
    expect({ before: before.mock.calls, after: after.mock.calls }).toMatchInlineSnapshot(`
      {
        "after": [],
        "before": [
          [
            [
              {
                "componentName": "Card",
                "height": 480,
                "width": 640,
                "x": 10,
                "y": 20,
              },
              {
                "componentName": "Hero Card",
                "height": 300,
                "width": 400,
                "x": 750,
                "y": 20,
              },
            ],
          ],
        ],
      }
    `);
  } finally {
    vi.useRealTimers();
  }
});

it("takes a deleted component's frame off the canvas, out of the row and out of the save", async () => {
  vi.useFakeTimers();
  try {
    const onLayoutsChange = vi.fn();
    // StrictMode runs the sync's updater twice.
    const canvas = await renderCanvas(onLayoutsChange, undefined, {
      components: [{ name: "Card" }, { name: "Hero Card" }, { name: "Footer" }],
      strict: true,
    });
    const placed = positions();
    await canvas.setComponents([{ name: "Card" }, { name: "Footer" }]);
    const deleted = positions();
    const toolbars = [...document.querySelectorAll<HTMLElement>(".canvas-frame-toolbar")].map(
      (toolbar) => toolbar.dataset.id,
    );
    // Footer is still settling: it grows to its component, and the canvas saves.
    await postSize(SITE, 500, 300, "Footer");
    await act(async () => vi.advanceTimersByTime(500));
    expect({ placed, deleted, toolbars, saved: onLayoutsChange.mock.calls.at(-1)?.[0] })
      .toMatchInlineSnapshot(`
        {
          "deleted": {
            "Card": "translate(10px,20px)",
            "Footer": "translate(410px,20px)",
          },
          "placed": {
            "Card": "translate(10px,20px)",
            "Footer": "translate(910px,20px)",
            "Hero Card": "translate(410px,20px)",
          },
          "saved": [
            {
              "componentName": "Card",
              "height": 200,
              "width": 300,
              "x": 10,
              "y": 20,
            },
            {
              "componentName": "Footer",
              "height": 300,
              "width": 500,
              "x": 410,
              "y": 20,
            },
          ],
          "toolbars": [
            "Card",
            "Footer",
          ],
        }
      `);
  } finally {
    vi.useRealTimers();
  }
});

it("draws a host's layer over each frame, handing it the frame's iframe", async () => {
  await renderCanvas(undefined, ({ componentName, iframe }) => (
    <i data-layer={componentName} data-src={iframe?.getAttribute("src") ?? ""} />
  ));
  // The iframe appears once a load slot is free, after the first render.
  await act(async () => {});
  expect(
    [...document.querySelectorAll<HTMLElement>("[data-layer]")].map((el) => ({ ...el.dataset })),
  ).toMatchInlineSnapshot(`
    [
      {
        "layer": "Card",
        "src": "https://paper-shaders.sites.test/preview?componentName=Card",
      },
      {
        "layer": "Hero Card",
        "src": "https://paper-shaders.sites.test/preview?componentName=Hero%20Card",
      },
    ]
  `);
});

// React Flow's own store, for a test that sends the changes NodeResizer
// sends while the user drags a frame's edge.
const flow: { store?: ReturnType<typeof useStoreApi> } = {};
const CatchStore = () => {
  flow.store = useStoreApi();
  return null;
};
// A drag of a frame's edge, as NodeResizer reports it: both sides on each
// move, and its height as the drag began on a drag of the side edge.
const resize = (id: string, width: number, height: number, resizing: boolean) =>
  act(() => {
    flow.store!.getState().triggerNodeChanges([
      { id, type: "dimensions", dimensions: { width, height }, resizing, setAttributes: true },
    ]);
  });
const savedOf = (saved: ReturnType<typeof vi.fn>, componentName: string) =>
  (saved.mock.calls.at(-1)?.[0] as FrameLayout[] | undefined)?.find((l) => l.componentName === componentName);

it("keeps an Auto height through a drag of the frame's side edge, at its content's height, and drops it for a drag of its height", async () => {
  vi.useFakeTimers();
  const saved = vi.fn();
  await renderCanvas(saved, undefined, {
    components: [{ name: "Card" }, { name: "Hero Card" }],
    savedLayouts: [
      { componentName: "Card", x: 0, y: 0, width: 390, height: 1800, sized: true, autoHeight: true },
      { componentName: "Hero Card", x: 900, y: 0, width: 390, height: 1800, sized: true, autoHeight: true },
    ],
    children: <CatchStore />,
  });
  // Card's right edge, dragged out: the page reflows shorter as it widens.
  await resize("Card", 800, 1800, true);
  await postContentHeight(1100);
  await resize("Card", 1280, 1800, true);
  await resize("Card", 1280, 1800, false);
  // Hero Card's bottom edge, dragged down.
  await resize("Hero Card", 390, 2000, true);
  await resize("Hero Card", 390, 2000, false);
  await act(async () => vi.advanceTimersByTime(600));
  vi.useRealTimers();
  expect({
    sizes: frames().map((f) => `${f.node}: ${f.size}`),
    card: savedOf(saved, "Card"),
    hero: savedOf(saved, "Hero Card"),
  }).toEqual({
    sizes: ["Card: 1280px × 1100px", "Hero Card: 390px × 2000px"],
    card: { componentName: "Card", x: 0, y: 0, width: 1280, height: 1100, sized: true, autoHeight: true },
    hero: { componentName: "Hero Card", x: 900, y: 0, width: 390, height: 2000, sized: true },
  });
});

it("stops an Auto height that its content's height goes with, where it is", async () => {
  vi.useFakeTimers();
  const saved = vi.fn();
  await renderCanvas(saved, undefined, {
    components: [{ name: "Card" }],
    savedLayouts: [{ componentName: "Card", x: 0, y: 0, width: 390, height: 908, sized: true, autoHeight: true }],
  });
  // min-h-screen under a 64px header: each height the frame takes, 64 more.
  await act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: SITE,
        data: { type: "component-content-size", componentName: "Card", height: 972, followsViewport: true },
      }),
    );
  });
  await act(async () => vi.advanceTimersByTime(600));
  vi.useRealTimers();
  expect({ size: frames()[0]!.size, saved: savedOf(saved, "Card") }).toEqual({
    size: "390px × 908px",
    saved: { componentName: "Card", x: 0, y: 0, width: 390, height: 908, sized: true },
  });
});

const select = (name: string) =>
  act(async () => {
    document
      .querySelector<HTMLElement>(`.react-flow__node[data-id="${name}"]`)!
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
const sizeTrigger = () => document.querySelector<HTMLButtonElement>('button[aria-label^="Frame size"]')!;

it("says the canvas is covered while a frame's size menu is open, with the host's Covers", async () => {
  let covering = 0;
  const Covers = () => {
    covering++;
    return null;
  };
  await renderCanvas(undefined, undefined, { sizeMenu: { Covers } });
  await select("Card");
  const closed = covering;
  await act(async () => sizeTrigger().click());
  expect({ closed, open: covering > 0 }).toEqual({ closed: 0, open: true });
});

it("draws the size menu outside the canvas, so the keys pressed in it aren't the canvas's", async () => {
  // As in the app (Electron has the top layer): @ui-sdk draws a popover where
  // it's rendered, unless told where. Without the top layer (jsdom) it'd be
  // in <body> anyway.
  const proto = HTMLElement.prototype as { showPopover?: () => void; hidePopover?: () => void };
  proto.showPopover = function () {};
  proto.hidePopover = function () {};
  onTestFinished(() => {
    delete proto.showPopover;
    delete proto.hidePopover;
  });
  await renderCanvas(undefined, undefined, { sizeMenu: true });
  await select("Card");
  await act(async () => sizeTrigger().click());
  const menu = document.querySelector('[role="dialog"][aria-label="Frame size"]');
  expect({ shown: !!menu, inCanvas: !!menu?.closest(".react-flow") }).toEqual({ shown: true, inCanvas: false });
});

it("leaves the arrows pressed on a frame's toolbar to the toolbar, not moving the frame", async () => {
  await renderCanvas();
  await select("Card");
  const at = positions()["Card"];
  const button = document.querySelector<HTMLElement>('.canvas-frame-toolbar button[aria-label="Refresh"]')!;
  button.focus();
  await act(async () => {
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
  });
  expect({ moved: positions()["Card"] !== at }).toEqual({ moved: false });
});

// A frame's toolbar, as its width and visibility are on the page.
const toolbarOf = (id: string) => {
  const { style, dataset } = document.querySelector<HTMLElement>(`.canvas-frame-toolbar[data-id="${id}"]`)!;
  return { width: style.width, visibility: style.visibility, w: dataset.w };
};
const zoomTo = (zoom: number) =>
  act(async () => {
    flow.store!.setState({ transform: [0, 0, zoom] });
  });

it("fits a frame's name to its frame at each zoom, selected or not, and hides it where it can't", async () => {
  await renderCanvas(undefined, undefined, { children: <CatchStore /> });
  // Its width as measured: jsdom measures none.
  await resize("Card", 300, 200, false);
  const atOne = toolbarOf("Card");
  // 300 × 0.05: 15px, under MIN_TOOLBAR_WIDTH, so hidden.
  await zoomTo(0.05);
  const tooNarrow = toolbarOf("Card");
  // Sigrid: selected, it takes no more, so it covers no other frame's name.
  await select("Card");
  const selected = toolbarOf("Card");
  await zoomTo(1);
  const selectedAtOne = toolbarOf("Card");
  await act(async () => flow.store!.getState().unselectNodesAndEdges());
  const deselected = toolbarOf("Card");
  // Hidden again, then widened to 600 with no zoom: 30px, room for its name.
  await zoomTo(0.05);
  await resize("Card", 600, 200, false);
  const widened = toolbarOf("Card");
  expect({ atOne, tooNarrow, selected, selectedAtOne, deselected, widened }).toEqual({
    atOne: { width: "300px", visibility: "", w: "300" },
    tooNarrow: { width: "15px", visibility: "hidden", w: "300" },
    selected: { width: "15px", visibility: "hidden", w: "300" },
    selectedAtOne: { width: "300px", visibility: "", w: "300" },
    deselected: { width: "300px", visibility: "", w: "300" },
    widened: { width: "30px", visibility: "", w: "600" },
  });
});

// Sigrid: not from upstream.
it("gives a selected frame's toolbar what its width on screen has room for, the rest from its size menu", async () => {
  const onFullscreen = vi.fn();
  await renderCanvas(undefined, undefined, { sizeMenu: true, props: { onFullscreen }, children: <CatchStore /> });
  await resize("Card", 400, 200, false);
  await select("Card");
  const buttons = () => [...document.querySelectorAll('.canvas-frame-toolbar[data-id="Card"] button')].map((b) => b.getAttribute("aria-label")?.split(":")[0]);
  const wide = buttons();
  await zoomTo(0.5);
  const narrow = buttons();
  await act(async () => sizeTrigger().click());
  const open = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-label="Frame size"] [aria-label="Frame"] button')];
  const rows = open.map((b) => b.textContent);
  await act(async () => open[1]!.click());
  await zoomTo(0.2);
  expect({ wide, narrow, rows, opened: onFullscreen.mock.calls.length, tiny: buttons() }).toEqual({
    wide: ["Frame size", "Refresh", "Open in a new tab"],
    narrow: ["Frame size"],
    rows: ["Refresh", "Open in a new tab"],
    opened: 1,
    tiny: [],
  });
});

// The size menu's W field, as the user types in it.
const widthField = () => document.querySelector<HTMLInputElement>('input[aria-label="Width"]')!;
// Typed into a field, as a browser does: React reads the value through the
// input's own setter, not one set on the element.
const type = (field: HTMLInputElement, text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, text);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: text ? "insertText" : "deleteContentBackward" }));
  });
const key = (target: HTMLElement, k: string) =>
  act(async () => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  });

it("keeps the frame's width when Home or End is pressed in W, or W is left empty", async () => {
  await renderCanvas(undefined, undefined, { sizeMenu: true });
  await select("Card");
  await act(async () => sizeTrigger().click());
  const field = widthField();
  await act(async () => field.focus());
  await key(field, "Home");
  await key(field, "End");
  const afterHomeEnd = frames()[0]!.size;
  await type(field, "");
  await key(field, "Enter");
  expect({ afterHomeEnd, afterEmpty: frames()[0]!.size, shown: field.value }).toEqual({
    afterHomeEnd: "300px × 200px",
    afterEmpty: "300px × 200px",
    shown: "300",
  });
});

// The canvas's controls, for a host that edits it, caught from inside it.
async function withControls(options: Parameters<typeof renderCanvas>[2] = {}, onLayoutsChange?: (layouts: FrameLayout[]) => void) {
  const { useCanvasControls } = await import("../Canvas");
  const caught: { controls?: CanvasControls } = {};
  const Catch = () => {
    caught.controls = useCanvasControls();
    return null;
  };
  const canvas = await renderCanvas(onLayoutsChange, undefined, { ...options, children: <Catch /> });
  return { canvas, controls: caught.controls! };
}

const pressOn = (id: string, key: string) =>
  act(async () => {
    const node = document.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)!;
    node.focus();
    node.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });

const CARD = { componentName: "Card", x: 10, y: 20, width: 300, height: 200 };
const CARD_COPY = { componentName: "CardCopy", x: 48, y: 640, width: 300, height: 200 };

it("puts a frame that arrives where it's saved to go, and lines the rest up, leaving the others be", async () => {
  const canvas = await renderCanvas();
  const first = [{ name: "Card" }, { name: "Hero Card" }];
  // A host's paste: the frame's place, then its component.
  await canvas.setComponents(first, [CARD, CARD_COPY]);
  await canvas.setComponents([...first, { name: "CardCopy" }, { name: "Footer" }], [CARD, CARD_COPY]);
  const placed = { positions: positions(), sizes: frames().map((f) => `${f.node}: ${f.size}`) };
  // Gone, its place forgotten, and back (the agent wrote it again): lined up
  // like any new frame.
  await canvas.setComponents([...first, { name: "Footer" }], [CARD]);
  await canvas.setComponents([...first, { name: "Footer" }, { name: "CardCopy" }], [CARD]);
  expect({ placed, again: positions()["CardCopy"] }).toMatchInlineSnapshot(`
    {
      "again": "translate(1410px,20px)",
      "placed": {
        "positions": {
          "Card": "translate(10px,20px)",
          "CardCopy": "translate(48px,640px)",
          "Footer": "translate(910px,20px)",
          "Hero Card": "translate(410px,20px)",
        },
        "sizes": [
          "Card: 300px × 200px",
          "Hero Card: 400px × 300px",
          "CardCopy: 300px × 200px",
          "Footer: 400px × 300px",
        ],
      },
    }
  `);
});

it("opens with no frames, and takes its first where they'd start", async () => {
  const canvas = await renderCanvas(undefined, undefined, { components: [], savedLayouts: [] });
  const empty = positions();
  await canvas.setComponents([{ name: "Card" }, { name: "Hero" }], []);
  expect({ empty, first: positions() }).toEqual({
    empty: {},
    first: { "Card": "translate(100px,100px)", "Hero": "translate(600px,100px)" },
  });
});

it("saves a frame put where it's saved to go, though its component never sizes it", async () => {
  vi.useFakeTimers();
  try {
    const onLayoutsChange = vi.fn();
    // StrictMode runs the sync's updater twice.
    const canvas = await renderCanvas(onLayoutsChange, undefined, { strict: true });
    await canvas.setComponents([{ name: "Card" }, { name: "Hero Card" }, { name: "CardCopy" }], [CARD, CARD_COPY]);
    await act(async () => vi.advanceTimersByTime(500));
    expect(onLayoutsChange.mock.calls.at(-1)?.[0].at(-1)).toEqual(CARD_COPY);
  } finally {
    vi.useRealTimers();
  }
});

it("tells the host of each move the user makes once it ends, from where it began", async () => {
  vi.useFakeTimers();
  try {
    const { controls } = await withControls();
    const moves = vi.fn();
    controls.onFramesMoved(moves);
    await pressOn("Hero Card", "Enter");
    for (let i = 0; i < 3; i++) await pressOn("Hero Card", "ArrowRight");
    const during = moves.mock.calls.length;
    await act(async () => vi.advanceTimersByTime(300));
    expect({ during, moves: moves.mock.calls, now: positions()["Hero Card"] }).toMatchInlineSnapshot(`
      {
        "during": 0,
        "moves": [
          [
            [
              {
                "componentName": "Hero Card",
                "from": {
                  "x": 410,
                  "y": 20,
                },
                "to": {
                  "x": 425,
                  "y": 20,
                },
              },
            ],
          ],
        ],
        "now": "translate(425px,20px)",
      }
    `);
  } finally {
    vi.useRealTimers();
  }
});

// A drag of a frame by the mouse, from its corner, dropped where it's let go.
const drag = async (id: string, by: { x: number; y: number }) => {
  const node = document.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)!;
  // Sigrid: without a size every point is at the canvas's edge, and React Flow
  // pans along with the drag on each animation frame that lands in it.
  node.closest(".react-flow")!.getBoundingClientRect = () => new DOMRect(-1000, -1000, 2000, 2000);
  const mouse = (type: string, x: number, y: number, target: EventTarget) =>
    act(async () => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
      // d3-drag listens on the event's window; jsdom won't take vitest's as one.
      Object.defineProperty(event, "view", { value: window });
      target.dispatchEvent(event);
    });
  await mouse("mousedown", 0, 0, node);
  await mouse("mousemove", by.x / 2, by.y / 2, window);
  await mouse("mousemove", by.x, by.y, window);
  // Sigrid: React Flow 13 asks whether the target is inside the frame, so it is an element.
  await mouse("mouseup", by.x, by.y, document.body);
};

it("tells the host of a drag as it's dropped, and of the next drag as its own", async () => {
  const { controls } = await withControls();
  const moves = vi.fn();
  controls.onFramesMoved(moves);
  await drag("Card", { x: 80, y: 40 });
  const afterFirst = moves.mock.calls.length;
  // At once: no waiting for the first to settle.
  await drag("Hero Card", { x: 160, y: 0 });
  expect({ afterFirst, moves: moves.mock.calls.map(([m]) => m), now: positions() }).toMatchInlineSnapshot(`
    {
      "afterFirst": 1,
      "moves": [
        [
          {
            "componentName": "Card",
            "from": {
              "x": 10,
              "y": 20,
            },
            "to": {
              "x": 50,
              "y": 40,
            },
          },
        ],
        [
          {
            "componentName": "Hero Card",
            "from": {
              "x": 410,
              "y": 20,
            },
            "to": {
              "x": 490,
              "y": 20,
            },
          },
        ],
      ],
      "now": {
        "Card": "translate(50px,40px)",
        "Hero Card": "translate(490px,20px)",
      },
    }
  `);
});

it("moves frames for the host, and saves it, without calling it the user's move", async () => {
  vi.useFakeTimers();
  try {
    const onLayoutsChange = vi.fn();
    const { controls } = await withControls({}, onLayoutsChange);
    const moves = vi.fn();
    controls.onFramesMoved(moves);
    await act(async () => controls.moveFrames([{ componentName: "Card", x: 800, y: 800 }, { componentName: "Gone", x: 0, y: 0 }]));
    await act(async () => vi.advanceTimersByTime(500));
    expect({
      at: positions()["Card"],
      saved: onLayoutsChange.mock.calls.at(-1)?.[0][0],
      moves: moves.mock.calls.length,
    }).toMatchInlineSnapshot(`
      {
        "at": "translate(800px,800px)",
        "moves": 0,
        "saved": {
          "componentName": "Card",
          "height": 200,
          "width": 300,
          "x": 800,
          "y": 800,
        },
      }
    `);
  } finally {
    vi.useRealTimers();
  }
});

it("leaves an interactive frame selected on the Escape that ends its interaction", async () => {
  await renderCanvas();
  await pressOn("Card", "Enter");
  const node = document.querySelector<HTMLElement>('.react-flow__node[data-id="Card"]')!;
  const isSelected = () => node.classList.contains("selected");
  const escape = () =>
    act(async () => {
      node.querySelector(".iframe-node-container")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
  // Into the frame: its cover goes.
  await act(async () => {
    node.querySelector(".cursor-grab")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  });
  const interactive = node.querySelector(".cursor-grab") === null;
  await escape();
  const afterFirst = { selected: isSelected(), interactive: node.querySelector(".cursor-grab") === null };
  await escape();
  expect({ interactive, afterFirst, afterSecond: isSelected() }).toEqual({
    interactive: true,
    afterFirst: { selected: true, interactive: false },
    afterSecond: false,
  });
});

it("leaves a selected frame on the canvas on Backspace: deleting one is the host's", async () => {
  await renderCanvas();
  await pressOn("Card", "Enter");
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
  });
  expect(Object.keys(positions())).toEqual(["Card", "Hero Card"]);
});

it("takes the focus back from a frame that took it by itself, but leaves it with a frame in use", async () => {
  await renderCanvas();
  await act(async () => {});
  const [card, hero] = [...document.querySelectorAll<HTMLIFrameElement>(".react-flow__node iframe")];
  // jsdom can't take the focus off an iframe: what's told is the blur.
  const cardBlur = vi.spyOn(card!, "blur");
  const heroBlur = vi.spyOn(hero!, "blur");
  const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 0))));
  // A page that focuses an input as it loads: the window's keys would be its.
  card!.focus();
  window.dispatchEvent(new Event("blur"));
  await settle();
  // Double-clicked into, a frame is in use: its focus is the user's.
  act(() => {
    hero!.closest(".react-flow__node")!.querySelector(".z-10")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  });
  hero!.focus();
  window.dispatchEvent(new Event("blur"));
  await settle();
  expect({ card: cardBlur.mock.calls.length, hero: heroBlur.mock.calls.length }).toEqual({ card: 1, hero: 0 });
});

it("gives the focus a frame took back to the window's field it was taken from, and to none once the field was left", async () => {
  await renderCanvas();
  await act(async () => {});
  const [card] = [...document.querySelectorAll<HTMLIFrameElement>(".react-flow__node iframe")];
  const chat = document.body.appendChild(document.createElement("textarea"));
  const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 0))));
  const steal = async () => {
    card!.focus();
    window.dispatchEvent(new Event("blur"));
    await settle();
    return document.activeElement === chat ? "back in the chat" : "not in the chat";
  };
  // Typing in the chat when a frame's page focuses its input.
  chat.focus();
  await settle();
  const whileTyping = await steal();
  // A press on the canvas: the focus is the page's, and the canvas's keys.
  chat.blur();
  await settle();
  const afterLeaving = await steal();
  expect({ whileTyping, afterLeaving }).toEqual({ whileTyping: "back in the chat", afterLeaving: "not in the chat" });
});

// Sigrid: what the port adds to upstream's canvas.

const commits = () => vi.fn<(layouts: FrameLayout[]) => void>();
const SIZED = { componentName: "Card", x: 10, y: 20, width: 400, height: 500, sized: true };

it("commits each gesture once, when it ends, in whole pixels, with only the frames it changed", async () => {
  vi.useFakeTimers();
  try {
    const onLayoutsCommit = commits();
    await renderCanvas(undefined, undefined, { savedLayouts: [SIZED], sizeMenu: true, children: <CatchStore />, props: { onLayoutsCommit } });
    // A run of arrow keys: 300 ms after the last.
    await pressOn("Card", "Enter");
    for (let i = 0; i < 40; i++) await pressOn("Card", "ArrowRight");
    const duringKeys = onLayoutsCommit.mock.calls.length;
    await act(async () => vi.advanceTimersByTime(300));
    const keys = onLayoutsCommit.mock.calls.splice(0);
    // A resize from the left edge, which moves the frame too.
    const drawEdge = (x: number, width: number) =>
      act(() => {
        flow.store!.getState().triggerNodeChanges([
          { id: "Card", type: "position", position: { x, y: 20 } },
          { id: "Card", type: "dimensions", dimensions: { width, height: 500 }, resizing: true, setAttributes: true },
        ]);
      });
    await drawEdge(200.4, 409.6);
    await act(async () => vi.advanceTimersByTime(1000));
    const duringResize = onLayoutsCommit.mock.calls.length;
    // Its last step and its end before a render, as a quick hand has them.
    await act(async () => {
      void drawEdge(150, 460);
      void resize("Card", 460, 500, false);
    });
    const resized = onLayoutsCommit.mock.calls.splice(0);
    // The size menu.
    await act(async () => sizeTrigger().click());
    await act(async () => document.querySelector<HTMLElement>('[data-size-preset="laptop"]')!.click());
    const menu = onLayoutsCommit.mock.calls.splice(0);
    await act(async () => vi.advanceTimersByTime(1000));
    expect({ duringKeys, keys, duringResize, resized, menu, later: onLayoutsCommit.mock.calls }).toEqual({
      duringKeys: 0,
      keys: [[[{ ...SIZED, x: 210 }]]],
      duringResize: 0,
      resized: [[[{ ...SIZED, x: 150, width: 460 }]]],
      menu: [[[{ ...SIZED, x: 150, width: 1280, height: 800 }]]],
      later: [],
    });
  } finally {
    vi.useRealTimers();
  }
});

it("commits a drag as it's dropped, after the arrow keys still settling before it", async () => {
  const onLayoutsCommit = commits();
  await renderCanvas(undefined, undefined, { savedLayouts: [SIZED], props: { onLayoutsCommit } });
  await pressOn("Card", "Enter");
  await pressOn("Card", "ArrowDown");
  await drag("Card", { x: 80, y: 40 });
  expect(onLayoutsCommit.mock.calls.map(([layouts]) => layouts.map(({ componentName, x, y }) => ({ componentName, x, y })))).toEqual([
    [{ componentName: "Card", x: 10, y: 25 }],
    [{ componentName: "Card", x: 50, y: 45 }],
  ]);
});

it("places frames where the history says, sizes too, and tells no one", async () => {
  vi.useFakeTimers();
  try {
    const onLayoutsCommit = commits();
    const onLayoutsChange = vi.fn();
    const { controls } = await withControls({ savedLayouts: [SIZED], props: { onLayoutsCommit } }, onLayoutsChange);
    const moves = vi.fn();
    controls.onFramesMoved(moves);
    await act(async () =>
      controls.placeFrames([
        { componentName: "Card", x: 700, y: 80, width: 768, height: 1024, sized: true },
        { componentName: "Gone", x: 0, y: 0, width: 400, height: 400 },
      ]),
    );
    await act(async () => vi.advanceTimersByTime(1000));
    expect({
      at: positions()["Card"],
      size: frames()[0]!.size,
      frames: frames().length,
      commits: onLayoutsCommit.mock.calls.length,
      saves: onLayoutsChange.mock.calls.length,
      moves: moves.mock.calls.length,
    }).toEqual({ at: "translate(700px,80px)", size: "768px × 1024px", frames: 2, commits: 0, saves: 0, moves: 0 });
  } finally {
    vi.useRealTimers();
  }
});

it("tells of a move still settling at once on a flush, and not again", async () => {
  vi.useFakeTimers();
  try {
    const onLayoutsCommit = commits();
    const { controls } = await withControls({ savedLayouts: [SIZED], props: { onLayoutsCommit } });
    await pressOn("Card", "Enter");
    await pressOn("Card", "ArrowRight");
    await act(async () => controls.flush());
    const flushed = onLayoutsCommit.mock.calls.splice(0);
    await act(async () => controls.flush());
    await act(async () => vi.advanceTimersByTime(1000));
    expect({ flushed, again: onLayoutsCommit.mock.calls }).toEqual({ flushed: [[[{ ...SIZED, x: 15 }]]], again: [] });
  } finally {
    vi.useRealTimers();
  }
});

it("shows a frame's label, detail and open notes instead of its id, and keeps two frames of one screen apart", async () => {
  await renderCanvas(undefined, undefined, {
    components: [
      { name: "frame-1", label: "Inbox", detail: "Brera, dark", notes: 2 },
      { name: "frame-2", label: "Inbox" },
    ],
    savedLayouts: [],
  });
  const names = [...document.querySelectorAll<HTMLElement>(".canvas-frame-toolbar")].map((t) => t.textContent);
  const nodes = [...document.querySelectorAll<HTMLElement>(".react-flow__node")].map((n) => `${n.dataset.id}: ${n.getAttribute("aria-label")}`);
  expect({ names, nodes }).toEqual({
    names: ["InboxBrera, dark22 open comments", "Inbox"],
    nodes: ["frame-1: Inbox, Brera, dark, 2 open comments", "frame-2: Inbox"],
  });
});

const themed = (theme: string) => (name: string) => `${frameUrl(name)}&theme=${theme}`;

it("loads a kept frame again at its new address, in a new page, where it is", async () => {
  const canvas = await renderCanvas(undefined, undefined, { props: { frameUrl: themed("a") } });
  await act(async () => {});
  const at = positions();
  const before = document.querySelector("iframe");
  await canvas.setProps({ frameUrl: themed("b") });
  const after = document.querySelector("iframe");
  expect({ src: after?.getAttribute("src"), fresh: after !== before, moved: positions() }).toEqual({
    src: `${SITE}/preview?componentName=Card&theme=b`,
    // Not the same page gone on to another address, which Back would undo.
    fresh: true,
    moved: at,
  });
});

it("holds no loading place for a frame that is back at the address it shows", async () => {
  const components = Array.from({ length: 20 }, (_, i) => ({ name: `Card ${i}` }));
  const canvas = await renderCanvas(undefined, undefined, { components, savedLayouts: [], props: { frameUrl: themed("a") } });
  await act(async () => {});
  const pages = () => [...document.querySelectorAll("iframe")];
  // Each page that loads says it has drawn, until no more load.
  const told = new Set<Element>();
  const draw = async () => {
    const news = () => pages().filter((p) => !told.has(p));
    for (let fresh = news(); fresh.length > 0; fresh = news()) {
      for (const page of fresh) {
        told.add(page);
        await postSize(SITE, 400, 300, new URL(page.src).searchParams.get("componentName")!);
      }
      await act(async () => {});
    }
  };
  await draw();
  const all = pages().length;
  // To b: ten load it, ten wait their turn at a. And back to a.
  await canvas.setProps({ frameUrl: themed("b") });
  await canvas.setProps({ frameUrl: themed("a") });
  await draw();
  const back = pages().every((p) => p.src.endsWith("theme=a"));
  await canvas.addComponents([{ name: "New" }]);
  await act(async () => {});
  expect({ all, back, new: !!document.querySelector('.react-flow__node[data-id="New"] iframe') }).toEqual({ all: 20, back: true, new: true });
});

const postFrom = (data: object, source?: Window | null) =>
  act(async () => {
    window.dispatchEvent(new MessageEvent("message", { origin: SITE, data, source: source ?? null }));
  });

it("lets the host say which frame is in use, and ends it on an Escape no one else took", async () => {
  const onInteractiveChange = vi.fn();
  const canvas = await renderCanvas(undefined, undefined, { props: { interactive: null, onInteractiveChange } });
  await act(async () => {});
  const cover = () => document.querySelector('.react-flow__node[data-id="Card"] .cursor-grab');
  const frame = document.querySelector<HTMLIFrameElement>('[data-id="Card"] iframe')!;
  await act(async () => {
    cover()!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  });
  // Asked, not done: the host has the word.
  const asked = { calls: onInteractiveChange.mock.calls.splice(0), covered: !!cover() };
  await canvas.setProps({ interactive: "Card" });
  const inUse = {
    covered: !!cover(),
    focused: document.activeElement === frame,
    tab: frame.tabIndex,
    selected: !!document.querySelector('.react-flow__node.selected[data-id="Card"]'),
  };
  const press = (prevented: boolean) =>
    act(async () => {
      const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      if (prevented) event.preventDefault();
      document.body.dispatchEvent(event);
    });
  await press(true);
  const taken = onInteractiveChange.mock.calls.splice(0);
  await press(false);
  const escaped = onInteractiveChange.mock.calls.splice(0);
  // Its screen's own word, and only its own window's.
  await postFrom({ type: "sigrid-canvas:escape" }, window);
  const fromAnother = onInteractiveChange.mock.calls.splice(0);
  await postFrom({ type: "sigrid-canvas:escape" }, frame.contentWindow);
  const fromItself = onInteractiveChange.mock.calls.splice(0);
  await canvas.setProps({ interactive: null });
  expect({ asked, inUse, taken, escaped, fromAnother, fromItself, after: { covered: !!cover(), tab: frame.tabIndex } }).toEqual({
    asked: { calls: [["Card"]], covered: true },
    inUse: { covered: false, focused: true, tab: 0, selected: true },
    taken: [],
    escaped: [[null]],
    fromAnother: [],
    fromItself: [[null]],
    after: { covered: true, tab: -1 },
  });
});

it("uses the frame selected on Enter, and leaves use when it's deselected", async () => {
  await renderCanvas(undefined, undefined, { children: <CatchStore /> });
  const used = () => document.querySelector('[data-owns-keys]')?.closest<HTMLElement>(".react-flow__node")?.dataset.id;
  await pressOn("Card", "Enter");
  const selected = used();
  await pressOn("Card", "Enter");
  const entered = used();
  await act(async () => flow.store!.getState().unselectNodesAndEdges());
  expect({ selected, entered, deselected: used() }).toEqual({ selected: undefined, entered: "Card", deselected: undefined });
});

it("says a frame is loading until its screen has drawn, and offers to load again one that can't", async () => {
  await renderCanvas();
  await act(async () => {});
  const card = () => document.querySelector<HTMLElement>('[data-id="Card"]')!;
  const state = () => card().querySelector<HTMLElement>("[data-frame-state]")!.dataset.frameState;
  const loading = { state: state(), cover: !!card().querySelector("[data-frame-loading]") };
  await postSize(SITE, 300, 200);
  const drawn = { state: state(), cover: !!card().querySelector("[data-frame-loading]") };
  await postFrom({ type: "component-failed", componentName: "Card" });
  const failed = { state: state(), named: !!document.querySelector('.canvas-frame-toolbar[data-id="Card"] .text-destructive') };
  const before = card().querySelector("iframe");
  await act(async () => card().querySelector<HTMLElement>('[role="status"] button')!.click());
  const after = card().querySelector("iframe");
  expect({ loading, drawn, failed, reloaded: { state: state(), fresh: after !== before, src: after?.getAttribute("src") } }).toEqual({
    loading: { state: "waiting", cover: true },
    drawn: { state: "drawn", cover: false },
    failed: { state: "failed", named: true },
    reloaded: { state: "waiting", fresh: true, src: `${SITE}/preview?componentName=Card&_r=1` },
  });
});

// A press that moves, by a finger or a mouse, on a frame's name or its screen.
const swipe = async (target: Element, pointerType: string, by: { x: number; y: number }) => {
  const pointer = (type: string, x: number, y: number) =>
    act(async () => {
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType, clientX: x, clientY: y }));
    });
  await pointer("pointerdown", 0, 0);
  await pointer("pointermove", by.x / 2, by.y / 2);
  await pointer("pointermove", by.x, by.y);
  await pointer("pointerup", by.x, by.y);
};

it("moves a frame under a finger only by its name", async () => {
  const onLayoutsCommit = commits();
  await renderCanvas(undefined, undefined, { savedLayouts: [SIZED], props: { onLayoutsCommit } });
  const node = document.querySelector('.react-flow__node[data-id="Card"]')!;
  const takesDrag = () => node.classList.contains("draggable");
  const mouse = takesDrag();
  await swipe(node, "touch", { x: 0, y: 80 });
  const finger = { takesDrag: takesDrag(), at: positions()["Card"], commits: onLayoutsCommit.mock.calls.length };
  await swipe(document.querySelector('[data-id="Card"] [data-frame-name]')!, "touch", { x: 80, y: 40 });
  const byName = onLayoutsCommit.mock.calls.map(([layouts]) => layouts.map(({ componentName, x, y }) => ({ componentName, x, y })));
  await swipe(node, "mouse", { x: 0, y: 0 });
  expect({ mouse, finger, byName, mouseAgain: takesDrag() }).toEqual({
    mouse: true,
    finger: { takesDrag: false, at: "translate(10px,20px)", commits: 0 },
    byName: [[{ componentName: "Card", x: 90, y: 60 }]],
    mouseAgain: true,
  });
});

it("unloads the screens past the host's limit, never the one selected", async () => {
  vi.useFakeTimers();
  try {
    const components = Array.from({ length: 5 }, (_, i) => ({ name: `Card ${i}` }));
    await renderCanvas(undefined, undefined, { components, savedLayouts: [], props: { maxLive: 2 } });
    const loaded = () => frames().filter((f) => f.src).map((f) => f.node);
    const settle = () => act(async () => vi.advanceTimersByTime(300));
    await settle();
    const first = loaded();
    const away = ["Card 0", "Card 4"].find((id) => !first.includes(id))!;
    await pressOn(away, "Enter");
    await settle();
    expect({ first: first.length, then: loaded().length, withSelected: loaded().includes(away) }).toEqual({ first: 2, then: 2, withSelected: true });
  } finally {
    vi.useRealTimers();
  }
});

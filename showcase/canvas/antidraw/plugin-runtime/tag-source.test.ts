// @vitest-environment node
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "vitest"
import { createServer, resolveConfig } from "vite"
import { tagSource as plugin } from "./tag-source.mjs"

// The dev server stamps each element in the showcase's and the toolkit's JSX
// with where it is written (data-ad-loc), for the canvas's inspector.

const repo = fileURLToPath(new URL("../../../../", import.meta.url))
const configFile = path.join(repo, "showcase/vite.config.mjs")

const tagSource = () => {
  const { handler } = plugin({ root: repo }).transform
  return (code: string, file: string) => handler(code, path.join(repo, file))?.code ?? null
}

test("stamps DOM elements with file, line and column, and leaves components alone", () => {
  const transform = tagSource()
  const code = `const motion = { div: (props: object) => null }
function Button(props: object) {
  return <button {...props} />
}
export default function List<T>({ items }: { items: T[] }) {
  return (
    <ul className="list">
      <Button />
      <motion.div<{ a: 1 }> />
      <li data-ad-loc="kept" />
      {items.map((_, i) => <li key={i}>{String(i)}</li>)}
      <>text</>
    </ul>
  )
}
`
  expect(transform(code, "src/components/user-components/List.tsx")).toMatchInlineSnapshot(`
    "const motion = { div: (props: object) => null }
    function Button(props: object) {
      return <button data-ad-loc={"src/components/user-components/List.tsx:3:10"} {...props} />
    }
    export default function List<T>({ items }: { items: T[] }) {
      return (
        <ul data-ad-loc={"src/components/user-components/List.tsx:7:5"} className="list">
          <Button />
          <motion.div<{ a: 1 }> data-ad-loc={"src/components/user-components/List.tsx:9:7"} />
          <li data-ad-loc="kept" />
          {items.map((_, i) => <li data-ad-loc={"src/components/user-components/List.tsx:11:28"} key={i}>{String(i)}</li>)}
          <>text</>
        </ul>
      )
    }
    "
  `)
})

test("counts lines as editors do: only \\n ends one, and a byte order mark isn't a column", () => {
  const transform = tagSource()
  // Shown with the characters editors don't break a line at made visible.
  const visible = (code: string | null) =>
    code!.replace(/\u2028/g, "<LS>").replace(/\u2029/g, "<PS>").replace(/\r(?!\n)/g, "<CR>").replace(/\ufeff/g, "<BOM>")
  const file = "src/components/user-components/A.tsx"
  // U+2028 and U+2029 in pasted text, a lone \r: one line each, to an editor.
  expect(
    visible(transform("// one\u2028two\u2029three\rfour\nexport default () => <p>a\u2028b <span/></p>\n", file)),
  ).toMatchInlineSnapshot(`
    "// one<LS>two<PS>three<CR>four
    export default () => <p data-ad-loc={"src/components/user-components/A.tsx:2:22"}>a<LS>b <span data-ad-loc={"src/components/user-components/A.tsx:2:29"}/></p>
    "
  `)
  expect(visible(transform("\ufeffexport default () => <div/>\r\n", file))).toMatchInlineSnapshot(`
    "<BOM>export default () => <div data-ad-loc={"src/components/user-components/A.tsx:1:22"}/>
    "
  `)
})

test("skips files that aren't JSX, aren't the workspace's, or don't parse", () => {
  const transform = tagSource()
  expect(transform(`export const a = <div />`, "src/lib/a.ts")).toBeNull()
  expect(transform(`export const A = () => <div />`, "node_modules/pkg/A.tsx")).toBeNull()
  expect(transform(`export const A = () => <div`, "src/components/user-components/A.tsx")).toBeNull()
  expect(transform(`export const A = () => <Card />`, "src/components/user-components/A.tsx")).toBeNull()
})

// Sigrid: a screen of the showcase has almost no DOM tags of its own.
test("stamps the component tags of a screen too, except those that take no props", () => {
  const transform = tagSource()
  const code = `export const A = () => (
  <Look.Provider value={1}>
    <Suspense fallback={<Loading />}>
      <Card><DatePicker.Root<Date> /><b>x</b></Card>
    </Suspense>
  </Look.Provider>
)
`
  expect(transform(code, "showcase/written/a.tsx")).toMatchInlineSnapshot(`
    "export const A = () => (
      <Look.Provider value={1}>
        <Suspense fallback={<Loading data-ad-loc={"showcase/written/a.tsx:3:25"} />}>
          <Card data-ad-loc={"showcase/written/a.tsx:4:7"}><DatePicker.Root<Date> data-ad-loc={"showcase/written/a.tsx:4:13"} /><b data-ad-loc={"showcase/written/a.tsx:4:38"}>x</b></Card>
        </Suspense>
      </Look.Provider>
    )
    "
  `)
  expect(transform(code, "showcase/canvas/board.tsx")).toBeNull()
  expect(transform(code, "test/a.tsx")).toBeNull()
  // A file's text, shown or copied as an example, holds no elements.
  expect(transform(`export default ${JSON.stringify(code)}`, "showcase/written/a.tsx?raw")).toBeNull()
})

test("is part of the showcase's dev server, and not of its build", async () => {
  const names = async (command: "serve" | "build") =>
    (await resolveConfig({ configFile, logLevel: "silent" }, command)).plugins.map((p) => p.name)
  expect(await names("serve")).toContain("antidraw:tag-source")
  expect(await names("build")).not.toContain("antidraw:tag-source")

  // Its own cache: a dev server may be running on the project's.
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "tag-source-"))
  const server = await createServer({
    configFile,
    cacheDir,
    logLevel: "silent",
    server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true, include: [], entries: [] },
  })
  try {
    // Stamped on the file as written, before plugin-react reprints it.
    const file = "showcase/written/tasks.tsx"
    const served = await server.transformRequest("/written/tasks.tsx")
    const source = fs.readFileSync(path.join(repo, file), "utf8").split("\n")
    const stamps = [...served!.code.matchAll(/"data-ad-loc": "showcase\/written\/tasks\.tsx:(\d+):(\d+)"/g)]
    expect(stamps.length).toBeGreaterThan(50)
    for (const [, line, column] of stamps) expect(source[Number(line) - 1]!.slice(Number(column) - 1)).toMatch(/^<[A-Za-z]/)
  } finally {
    await server.close()
    fs.rmSync(cacheDir, { recursive: true, force: true })
  }
}, 30_000)

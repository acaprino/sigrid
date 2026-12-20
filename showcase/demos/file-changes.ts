// One retry policy change across the implementation, tests and a retired default.
import type { FileChange } from '../../src/code'

export const fileChanges = [
  { path: 'src/network/retry.ts', status: 'modified', patch: `@@ -18,3 +18,4 @@
 export function delay(attempt: number) {
-  return 1000
+  const backoff = 250 * 2 ** attempt
+  return Math.min(backoff, 8000)
 }` },
  { path: 'test/retry.test.ts', status: 'added', patch: `@@ -0,0 +1,6 @@
+import { delay } from '../src/network/retry'
+
+test('caps the retry delay', () => {
+  expect(delay(0)).toBe(250)
+  expect(delay(6)).toBe(8000)
+})` },
  { path: 'src/network/defaults.ts', status: 'deleted', patch: `@@ -1 +0,0 @@
-export const retryDelay = 1000` },
] satisfies FileChange[]

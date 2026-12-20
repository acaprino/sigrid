// Unified patches, replacement revisions and host-controlled review marks in a second locale.
import { useState } from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src'
import { FileChangesReview, type FileChange } from '../../src/code'
import { Button, Cluster, Column, Heading } from '../../src/primitives'

const changes = [
  { path: 'src/retry.ts', patch: '@@ -18,2 +24,3 @@\n-return 1000\n+const backoff = 250 * 2 ** attempt\n+return Math.min(backoff, 8000)\n }\n' },
  { path: 'src/network/transport/default-configuration-for-every-client.ts', patch: '@@ -1 +0,0 @@\n-export const delay = 1000', status: 'deleted' },
] as const

export default function FileChangesReviewBench() {
  const [revision, setRevision] = useState(0)
  const [files, setFiles] = useState<readonly FileChange[]>(changes)
  const [reviewed, setReviewed] = useState<string[]>([])
  return (
    <Column gap="lg">
      <Heading level={1}>Review changes</Heading>
      <FileChangesReview files={files.map(file => ({ ...file }))} revision={revision} />
      <Cluster wrap>
        <Button variant="outline" onClick={() => setRevision(n => n + 1)}>New revision</Button>
        <Button variant="outline" onClick={() => setFiles([changes[0], changes[0]])}>Duplicate path</Button>
        <Button variant="outline" onClick={() => setFiles(files.length ? [] : changes)}>Toggle files</Button>
      </Cluster>
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <FileChangesReview files={[{ path: 'logo.png', patch: '', status: 'renamed' }]} reviewed={reviewed} onReviewedChange={setReviewed} />
      </WordsProvider>
    </Column>
  )
}

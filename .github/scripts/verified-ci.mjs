// A release merge may reuse only the full CI run on the identical tree pushed to develop.
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const command = (file, ...args) =>
  execFileSync(file, args, { encoding: 'utf8', timeout: 15_000 }).trim()

export async function verifiedRun({ event, ref, repo, sha, pull }, run = command, wait = sleep) {
  const isPR = event === 'pull_request'
  if (isPR) {
    if (pull?.base.ref !== 'main' || pull.head.ref !== 'develop' || pull.head.repo?.full_name !== repo) return
  } else if (event !== 'push' || ref !== 'refs/heads/main') return

  try {
    const parents = run('git', 'rev-list', '--parents', '-n1', sha).split(' ')
    const head = parents[2]
    if (parents.length !== 3 || parents[0] !== sha || (isPR && head !== pull.head.sha)) return
    const [merged, tested] = run('git', 'rev-parse', sha + '^{tree}', head + '^{tree}').split(/\r?\n/)
    if (!merged || merged !== tested) return

    // A PR can open while its push is still testing. Never select an older success over a newer attempt.
    const url = `repos/${repo}/actions/workflows/ci.yml/runs?event=push&branch=develop&head_sha=${head}&per_page=1`
    for (let attempt = 0; ; attempt++) {
      const [ci] = JSON.parse(run('gh', 'api', url)).workflow_runs
      if (!ci || ci.path !== '.github/workflows/ci.yml' || ci.event !== 'push' ||
          ci.repository?.full_name !== repo || ci.head_repository?.full_name !== repo ||
          ci.head_branch !== 'develop' || ci.head_sha !== head || !Number.isSafeInteger(ci.id)) return
      if (ci.status === 'completed') return ci.conclusion === 'success' ? ci.id : undefined
      if (attempt >= 45 || !['queued', 'in_progress'].includes(ci.status)) return
      if (attempt === 0) console.log(`Waiting up to 15 minutes for develop CI ${ci.id}`)
      await wait(20_000)
    }
  } catch {
    console.warn('Could not verify develop CI. Running all checks.')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env
  const id = await verifiedRun({
    event: env.GITHUB_EVENT_NAME, ref: env.GITHUB_REF, repo: env.GITHUB_REPOSITORY, sha: env.GITHUB_SHA,
    pull: env.GITHUB_EVENT_NAME === 'pull_request' ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).pull_request : undefined,
  })
  if (id) {
    console.log(`Identical files tested by ${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${id}`)
    appendFileSync(env.GITHUB_OUTPUT, `run=${id}\n`)
  } else console.log('Running the full suite.')
}

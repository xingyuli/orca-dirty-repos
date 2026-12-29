import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { OrcaWorkerApi } from 'orca/worker'
import { readGroups, type Group } from './groups.ts'
import type { Dirty, Scan } from './protocol'

const exec = promisify(execFile)
const run = async (cmd: string, args: string[]) =>
  (await exec(cmd, args, { timeout: 20000, maxBuffer: 16 * 1024 * 1024 })).stdout
// --no-optional-locks: never contend with an agent for the index lock
const git = (dir: string, ...args: string[]) => run('git', ['--no-optional-locks', '-C', dir, ...args])

// git prints forward slashes on Windows; Orca may not.
const samePath = (a: string, b: string) => a.replace(/\\/g, '/') === b.replace(/\\/g, '/')

export async function scan(orca: OrcaWorkerApi): Promise<Scan> {
  const { projects } = await orca.host.call('project.list', {})
  const trees = new Map<string, { name: string; branch: string; group: string | null; groupOrder: number }>()
  const errors: string[] = []
  let groups = new Map<string, Group>()
  try {
    groups = await readGroups()
  } catch (e) {
    errors.push(`Project groups unavailable: ${(e as Error).message.split('\n')[0]}`)
  }

  // Remote (SSH or paired server) projects cannot be read with the local git.
  for (const repo of projects) {
    if (repo.kind !== 'git' || (repo.hostId ?? 'local') !== 'local') continue
    try {
      const list = await git(repo.path, 'worktree', 'list', '--porcelain')
      for (const block of list.trim().split('\n\n')) {
        const lines = block.split('\n')
        const path = lines[0].replace(/^worktree /, '')
        if (lines.some((l) => l === 'bare' || l.startsWith('prunable'))) continue
        const ref = lines.find((l) => l.startsWith('branch '))
        const group = groups.get(repo.path)
        trees.set(path, { group: group?.name ?? null, groupOrder: group?.order ?? Number.MAX_SAFE_INTEGER, name: repo.name, branch: ref ? ref.slice('branch refs/heads/'.length) : 'detached' })
      }
    } catch (e) {
      errors.push(`${repo.name}: ${(e as Error).message.split('\n')[0]}`)
    }
  }

  const dirty: Dirty[] = []
  await Promise.all(
    [...trees].map(async ([path, info]) => {
      try {
        const files = (await git(path, '-c', 'core.quotepath=false', 'status', '--porcelain', '--untracked-files=all')).split('\n').filter(Boolean)
        if (files.length) dirty.push({ ...info, path, files })
      } catch (e) {
        errors.push(`${path}: ${(e as Error).message.split('\n')[0]}`)
      }
    })
  )
  dirty.sort((a, b) => a.groupOrder - b.groupOrder || (a.group ?? '').localeCompare(b.group ?? '') || a.path.localeCompare(b.path))
  return { scanned: trees.size, dirty, errors }
}

export default function activate(orca: OrcaWorkerApi): void {
  orca.panels.handle('repos.scan', () => scan(orca))

  orca.panels.handle('repos.openSourceControl', async ({ path }) => {
    const { workspaces } = await orca.host.call('workspace.list', {})
    const target = workspaces.find((w) => samePath(w.path, path) && (w.hostId ?? 'local') === 'local')
    if (!target) return { opened: false }
    await orca.host.call('workspace.open', { workspaceId: target.id })
    // The only Source Control action is a toggle; this panel is showing now, so it opens it.
    await orca.host.call('commands.run', { action: 'sidebar.sourceControl.toggle' })
    return { opened: true }
  })
}

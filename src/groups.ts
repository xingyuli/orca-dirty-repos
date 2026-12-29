import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

export type Group = { name: string; order: number }

// Orca's plugin API does not expose project groups, so read them (read-only) from its
// local state database. The format is internal to Orca and may change.
function dataDir(): string {
  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Application Support', 'orca')
  if (process.platform === 'win32') return join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'orca')
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'orca')
}

const QUERY = "select domain, payload from profile_state_documents where domain in ('repos', 'projectGroups')"

async function rows(file: string): Promise<{ domain: string; payload: string }[]> {
  try {
    const { DatabaseSync } = await import('node:sqlite')
    const db = new DatabaseSync(file, { readOnly: true })
    try {
      return db.prepare(QUERY).all() as { domain: string; payload: string }[]
    } finally {
      db.close()
    }
  } catch {
    const { stdout } = await promisify(execFile)('sqlite3', ['-readonly', '-json', file, QUERY], { maxBuffer: 16 * 1024 * 1024 })
    return JSON.parse(stdout)
  }
}

/** Maps each repo path to its project group. */
export async function readGroups(): Promise<Map<string, Group>> {
  const root = dataDir()
  const index = JSON.parse(await readFile(join(root, 'orca-profile-index.json'), 'utf8'))
  const docs = new Map((await rows(join(root, 'profiles', index.activeProfileId, 'profile-state.db'))).map((r) => [r.domain, JSON.parse(r.payload)]))

  const groups = new Map<string, any>((docs.get('projectGroups') ?? []).map((g: any) => [g.id, g]))
  // Nested groups read as "Parent / Child".
  const fullName = (g: any, depth = 0): string => {
    const parent = groups.get(g.parentGroupId)
    return parent && depth < 8 ? `${fullName(parent, depth + 1)} / ${g.name}` : g.name
  }

  const byPath = new Map<string, Group>()
  for (const repo of docs.get('repos') ?? []) {
    const g = groups.get(repo.projectGroupId)
    if (g) byPath.set(repo.path, { name: fullName(g), order: g.tabOrder ?? 0 })
  }
  return byPath
}

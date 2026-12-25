import type { TreeItem } from 'orca'

type Dir = { dirs: Map<string, Dir>; files: { name: string; status: string }[] }
const newDir = (): Dir => ({ dirs: new Map(), files: [] })

// Turns `git status --porcelain` lines into tree items; single-child folder chains are merged.
export function buildTree(root: string, lines: string[]): { items: TreeItem[]; folders: string[] } {
  const top = newDir()
  for (const line of lines) {
    const status = line.slice(0, 2).trim().replace('??', 'U')
    const path = line.slice(3).split(' -> ').pop()!.replace(/^"|"$/g, '')
    const parts = path.replace(/\/$/, '').split('/')
    const name = parts.pop()! + (path.endsWith('/') ? '/' : '')
    let dir = top
    for (const part of parts) {
      if (!dir.dirs.has(part)) dir.dirs.set(part, newDir())
      dir = dir.dirs.get(part)!
    }
    dir.files.push({ name, status })
  }

  const folders: string[] = []
  const walk = (dir: Dir, prefix: string): TreeItem[] => [
    ...[...dir.dirs].map(([name, child]) => {
      let label = name
      while (child.files.length === 0 && child.dirs.size === 1) {
        const [[next, grandchild]] = [...child.dirs]
        label += `/${next}`
        child = grandchild
      }
      const key = `${prefix}/${label}`
      folders.push(key)
      return { key, label, children: walk(child, key) }
    }),
    ...dir.files.map((f) => ({ key: `${prefix}/${f.name}`, label: f.name, description: f.status }))
  ]
  return { items: walk(top, root), folders }
}

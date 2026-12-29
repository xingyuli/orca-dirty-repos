import { atom, Badge, Button, Collapsible, Heading, IconButton, plugin, read, Row, set, Stack, Text, Tree, type PanelContext } from 'orca'
import type { Scan } from './protocol'
import { buildTree } from './tree'

const scan = atom<Scan | null>(null)
const status = atom('Scanning...')

async function refresh(): Promise<void> {
  set(status, 'Scanning...')
  try {
    set(scan, await plugin.request('repos.scan'))
    set(status, '')
  } catch (e) {
    set(status, `Scan failed: ${(e as Error).message}`)
  }
}

async function openSourceControl(path: string): Promise<void> {
  set(status, '')
  try {
    const { opened } = await plugin.request('repos.openSourceControl', { path })
    if (!opened) set(status, `Not shown as a workspace in Orca: ${path}`)
  } catch (e) {
    set(status, `Could not open: ${(e as Error).message}`)
  }
}

// Orca rejects keys over 1024 characters, so hash the file list instead of joining it.
function fingerprint(lines: string[]): string {
  let hash = 0
  for (const c of lines.join('\n')) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0
  return `${lines.length}:${hash}`
}

// Orca also limits the whole layout (512 KB, 5000 nodes), so share one budget across repos.
function fileLimits(repos: Scan['dirty']): number[] {
  const each = Math.max(5, Math.min(500, Math.floor(1000 / Math.max(1, repos.length))))
  return repos.map((repo) => Math.min(repo.files.length, each))
}

export function setup(_ctx: PanelContext): void {
  void refresh()
}

export default function Panel() {
  const data = read(scan)
  const message = read(status)
  const limits = fileLimits(data?.dirty ?? [])
  const groupNames = [...new Set((data?.dirty ?? []).map((repo) => repo.group))]
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>Dirty repos</Heading>
        <Button onPress={refresh}>Refresh</Button>
      </Row>
      {message ? <Text muted>{message}</Text> : null}
      {data ? <Text muted size="xs">{data.dirty.length} of {data.scanned} checkouts have changes</Text> : null}
      {groupNames.map((group) => {
        const repos = (data?.dirty ?? []).map((repo, i) => ({ repo, i })).filter((x) => x.repo.group === group)
        const list = repos.map(({ repo, i }) => (
        <Stack gap="xs" key={repo.path}>
          <Row justify="between">
            <Text>{repo.name} ({repo.branch})</Text>
            <Row gap="sm" align="center">
              <Badge tone="accent">{repo.files.length}</Badge>
              <IconButton icon="branch" label="Open Source Control" variant="ghost" size="sm" onPress={() => openSourceControl(repo.path)} />
            </Row>
          </Row>
          <Text muted size="xs">{repo.path}</Text>
          <Tree
            key={fingerprint(repo.files)}
            label={`Changes in ${repo.name}`}
            items={buildTree(repo.path, repo.files.slice(0, limits[i])).items}
            defaultExpanded={buildTree(repo.path, repo.files.slice(0, limits[i])).folders}
          />
          {repo.files.length > limits[i] ? <Text muted size="xs">+{repo.files.length - limits[i]} more</Text> : null}
        </Stack>
        ))
        // With no project groups at all, keep a flat list.
        return groupNames.length === 1 && group === null ? (
          <Stack gap="md" key="flat">{list}</Stack>
        ) : (
          <Collapsible key={group ?? ''} title={`${group ?? 'Ungrouped'} (${repos.length})`} defaultOpen>
            <Stack gap="md">{list}</Stack>
          </Collapsible>
        )
      })}
      {data?.errors.map((e) => <Text size="xs" key={e}>{e}</Text>)}
    </Stack>
  )
}

import { atom, Badge, Button, Heading, plugin, read, Row, set, Stack, Text, Tree, type PanelContext } from 'orca'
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

export function setup(_ctx: PanelContext): void {
  void refresh()
}

export default function Panel() {
  const data = read(scan)
  const message = read(status)
  return (
    <Stack gap="md">
      <Row justify="between">
        <Heading>Dirty repos</Heading>
        <Button onPress={refresh}>Refresh</Button>
      </Row>
      {message ? <Text muted>{message}</Text> : null}
      {data ? <Text muted size="xs">{data.dirty.length} of {data.scanned} checkouts have changes</Text> : null}
      {data?.dirty.map((repo) => (
        <Stack gap="xs" key={repo.path}>
          <Row justify="between">
            <Text>{repo.name} ({repo.branch})</Text>
            <Badge tone="accent">{repo.files.length}</Badge>
          </Row>
          <Text muted size="xs">{repo.path}</Text>
          <Row>
            <Button variant="ghost" onPress={() => openSourceControl(repo.path)}>Open Source Control</Button>
          </Row>
          <Tree
            key={repo.files.join('|')}
            label={`Changes in ${repo.name}`}
            items={buildTree(repo.path, repo.files.slice(0, 500)).items}
            defaultExpanded={buildTree(repo.path, repo.files.slice(0, 500)).folders}
          />
          {repo.files.length > 500 ? <Text muted size="xs">+{repo.files.length - 500} more</Text> : null}
        </Stack>
      ))}
      {data?.errors.map((e) => <Text size="xs" key={e}>{e}</Text>)}
    </Stack>
  )
}

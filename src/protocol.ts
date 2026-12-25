export type Dirty = { name: string; path: string; branch: string; files: string[] }
export type Scan = { scanned: number; dirty: Dirty[]; errors: string[] }

declare module 'orca' {
  interface PluginRequests {
    'repos.scan': { output: Scan }
    'repos.openSourceControl': { input: { path: string }; output: { opened: boolean } }
  }
}

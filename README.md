# Dirty Repos

An [Orca](https://github.com/stablyai/orca) sidebar panel that shows uncommitted changes across all your repos and worktrees, so you don't have to open them one by one.

![Dirty Repos panel](images/panel.png)

## Features

- Lists every local git project in Orca, including linked worktrees, that has uncommitted changes
- Groups repos by Orca project group
- Shows the branch, file count and a file tree with git status
- The branch icon (**Open Source Control**) jumps to that workspace
- **Refresh** rescans (there is no automatic refresh)

Unpushed commits, stashes, non-git folders and remote (SSH or paired server) projects are not covered.

## Install

In Orca: **Settings → Plugins → Add plugin → Git URL**, then enter

    https://github.com/xingyuli/orca-dirty-repos.git

Enable the plugin, approve its access and open **Dirty Repos** in the right sidebar. Requires Orca 1.4.322 or later and `git` on your PATH.

## Platforms

Developed on macOS. **Linux and Windows are untested**; reports are welcome.

## Access

The plugin runs a Node worker with your user account's access.

- `workspace:read`: list your projects and workspaces
- `workspace:write`: open a workspace and toggle the Source Control panel

Orca's plugin API does not expose project groups, so the worker also reads them, read-only, from Orca's local state database. A future Orca version may change that format; the panel then lists repos without groups and says why.

It only reads git (`worktree list`, `status`) and makes no network requests.

## License

[MIT](LICENSE)

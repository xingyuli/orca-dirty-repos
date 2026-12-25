# Dirty Repos

An [Orca](https://github.com/stablyai/orca) sidebar panel that shows uncommitted changes across all your repos and worktrees, so you don't have to open them one by one.

![Dirty Repos panel](images/panel.png)

## Features

- Lists every local git project in Orca, including linked worktrees, that has uncommitted changes
- Shows the branch, file count and a file tree with git status
- **Open Source Control** jumps to that workspace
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

It only reads git (`worktree list`, `status`) and makes no network requests.

## Known limitation

Orca only offers a toggle for Source Control, so the button may close it if it was already selected.

## License

[MIT](LICENSE)

<div align="center">

If you support my work and want to keep me motivated to continue developing useful open source tools, consider leaving a [GitHub star](https://github.com/andradev-io/herdr-plugin-obsidian/stargazers). ⭐ And if you really think it is worth it, support me by [buying me a coffee](https://buymeacoffee.com/andradev.io). ☕

<a href="https://buymeacoffee.com/andradev.io"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="48"></a>

</div>

# herdr-plugin-obsidian

Search, open and create Obsidian notes from inside [herdr](https://herdr.dev). Wraps the `obsidian` CLI when the app is running and falls back to direct markdown I/O when it is not.

## Install

```bash
herdr plugin install andradev-io/herdr-plugin-obsidian
```

No build step required — the plugin ships as plain Node.js ESM.

## Commands

```bash
herdr-plugin-obsidian search "deployment checklist"
herdr-plugin-obsidian open "Daily Note 2026-12-06"
herdr-plugin-obsidian create "Meeting Notes"
```

- **search** queries the running Obsidian instance; falls back to `rg` (or `grep`) over the resolved vault directory.
- **open** asks Obsidian to focus a note; falls back to `$EDITOR vault/<name>.md`.
- **create** asks Obsidian to create a note; falls back to writing a YAML-frontmatter stub at `vault/<name>.md` and opening it in `$EDITOR`. Refuses with exit code 3 if the note already exists.

## Keybindings

Keybindings are host config, not manifest: bind a plugin action in your herdr config:

```toml
[[keys.command]]
key = "prefix+f"
type = "plugin_action"
command = "andradev-io.obsidian.search"
description = "search notes"
```

Replace `search` with `open`, `create` or `daily` (qualified ids are `andradev-io.obsidian.<action>`).

## Vault resolution

The plugin resolves the vault in this order:

1. `OBSIDIAN_VAULT_PATH` environment variable
2. `herdr config get obsidian.vault`
3. First directory containing `.obsidian/` under `~/Documents`, `~/Notes`, `~/Obsidian`, or `$HOME`

If none of these resolve, the plugin prints a diagnostic and exits with code 2.

## Daily notes

The `daily` action opens today's daily note in Obsidian, creating it from a template if it does not yet exist.

- **Keybinding:** `Ctrl-g Ctrl-d`
- **Pane:** A managed split pane prints the vault path, note path, and whether the note already existed or was just created. The pane stays open until herdr closes it.
- **Path format:** `<vault>/Daily/<YYYY>/<YYYY-MM-DD>.md` by default. Override with the `OBSIDIAN_DAILY_FORMAT` environment variable (supports `YYYY`, `MM`, `DD`, and `YYYY-MM-DD` tokens).
- **Template:** New notes receive YAML frontmatter (`date`, `tags: [daily]`), a heading, and empty Tasks and Notes sections.
- **Vault resolution failure:** Exits with code 2 and a diagnostic message, matching the plugin-wide convention.

## Notes browser

The `notes` pane is a mini-Obsidian inside herdr: note list on the left, rendered
markdown preview on the right.

```bash
herdr plugin pane open --plugin andradev-io.obsidian --entrypoint notes
```

| Key | Action |
| --- | --- |
| `j`/`k` (or `↑`/`↓`) | move through the list |
| `h` | back — clears the active filter |
| `l` / `Enter` / `i` | open — write mode on the selected note |
| `gg` / `G` | jump to top / bottom of the list |
| `Ctrl+d` / `Ctrl+u` | half page down / up |
| `/` | filter notes by name |
| `n` | create a note (the active filter becomes the name) |
| `e` | edit the selected note in `$EDITOR` |
| `r` | rescan the vault |
| `q` / `Esc` | close the pane (in write mode, `Esc` saves and returns to the list) |

Write mode is modal, vim-style: it opens in **insert** — type away, the preview
re-renders on every keystroke. `Esc` switches to **normal** mode, where `u`
undoes, `Ctrl+r` or `U` redoes, `i`/`a`/`A`/`I`/`o`/`O` go back to insert, `x`
deletes a character, `D` clears to end of line, `h j k l 0 $` move, and a second
`Esc` saves and returns to the list. `Ctrl+s` saves at any time. Outside write
mode the preview re-renders when a file changes on disk (polled every 1.5 s). Rendering uses a zero-dependency ANSI
markdown renderer (`lib/md.mjs`): headings, lists, tasks, code, links, wikilinks
and quotes. Daily notes live at `<vault>/Daily/<YYYY>/<YYYY-MM-DD>.md` (override
with `OBSIDIAN_DAILY_FORMAT`).
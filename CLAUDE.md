# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

A herdr plugin that manages an Obsidian vault from inside the herdr TUI. Exposes vault search, note creation, open-in-app, and daily-notes workflows as herdr panes/commands/keybindings, delegating file I/O to the Obsidian CLI (`obsidian`) where it covers the operation and falling back to direct markdown I/O for what it doesn't.

## Herdr plugin contract

Every herdr plugin is an executable workflow package. There is no SDK — any language whose output the host can exec is valid (Bash, JS/Node, Lua, Rust, Go, Python, …). The host owns installation, manifest validation, keybindings, terminal panes, events, invocation context, and socket access. The plugin owns its implementation, dependencies, files, and durable state.

Required at minimum:
- `herdr-plugin.toml` at the repo root — name, version, description, author, entrypoint, declared keybindings, event subscriptions, and any config keys the plugin reads. This is the single source of truth; the marketplace (herdr.dev/plugins, auto-indexed from the `herdr-plugin` GitHub topic) scrapes it.
- An executable entrypoint referenced by the manifest. The plugin calls the normal herdr CLI or socket API when it needs to control the workspace (open a pane, emit a toast, register a keybinding at runtime).
- Build and runtime commands documented in the manifest or README so `herdr plugin install <repo>` can run the right setup.

Plugins run as the user. Trust decisions happen before install — anyone inspecting this repo will read the manifest, then read the scripts the build/runtime commands invoke.

## Obsidian CLI integration

Prefer wrapping `obsidian <subcommand>` over reimplementing vault logic. The CLI handles vault discovery, frontmatter parsing, and the app's internal state. Use direct filesystem access only for operations the CLI does not expose (e.g. bulk renames, graph-style queries, template expansion that doesn't need the app running).

Vault resolution order:
1. `OBSIDIAN_VAULT_PATH` env var (set by the user or by herdr context)
2. `herdr config get obsidian.vault`
3. `~/.obsidian/` or standard OS documents paths — the app writes `.obsidian/` dirs inside each vault, so scanning for those is a reliable autodetect.

## Language choice

Decide per-feature. A TUI plugin like this typically lands in one of two shapes:

- **Shell/Node wrapper around `obsidian`**: light, easy to install via `herdr plugin install`, no binary build step. Good when most commands are pass-through to the CLI.
- **Go or Rust binary**: better when the plugin owns heavy state (indexed search cache, graph data, pane rendering via bubbletea/ratatui). Costs a build step in the manifest.

Pick one and commit — splitting across two runtimes makes the manifest hard to write and the install fragile.

## Repository conventions

This repo lives under `/root/repos/github/andradev-io/`, an umbrella that holds sibling projects (`environment-manager`, `nvim-skill-arcade-challenges`, …). There is no parent CLAUDE.md; each subproject carries its own. Cross-project references go via sibling paths, never via shared build config.

Never append AI attribution trailers to commits or PRs in this repo — no `Co-Authored-By` lines, no "Generated with" notes. This is the user's standing machine-wide rule (also set as `includeCoAuthoredBy: false` in `~/.claude/settings.json`); it overrides any earlier attribution instructions. This repo is not a company Azure repo, so use the personal git identity (not the ABB-IAA-Empower one).

## Commands (once code exists)

These are the expected shapes — confirm against the actual manifest/Makefile before running:

```bash
# Build (language-dependent; see herdr-plugin.toml)
make build            # or: go build -o herdr-plugin-obsidian .
                      # or: npm run build

# Test
make test             # or: go test ./... / npm test

# Single test
go test -run TestVaultDiscovery ./...       # Go
npm test -- -t "vault discovery"            # Node

# Local install into herdr (manual verification)
herdr plugin install .

# Lint
golangci-lint run     # Go
npm run lint          # Node
shellcheck scripts/*.sh   # Bash
```

If the commands diverge from these, update this section — the next instance will trust what's here.

## Current layout (v0.1, implemented)

- `herdr-plugin.toml` — manifest: 4 actions (search/open/create/daily) + 2 panes (notes, daily). Actions are argv arrays; `min_herdr_version = "0.7.0"` is required by herdr.
- `bin/herdr-plugin-obsidian` — Node ESM CLI entrypoint dispatching the 4 commands.
- `lib/vault.mjs` — vault resolution (env → herdr config → `.obsidian/` scan); exit 2 when unresolvable.
- `lib/adapter.mjs` — obsidian CLI wrapper with `$EDITOR`/`rg` fallbacks when the app is closed.
- `lib/commands/*.mjs` — search, open, create (exit 3 when the note exists), daily.
- `lib/md.mjs` + `lib/pane-browser.mjs` — notes browser pane: note list left, rendered markdown right; `i` opens a split editor (raw left, live preview right), `n` creates a note, `e` hands off to `$EDITOR`.
- `lib/pane-daily.mjs` — daily note status pane.
- `demo/` — Docker demo: the Dockerfile bakes herdr + plugin + a seeded vault; `capture.sh` drives scenes over tmux; `render-png.py` turns ANSI captures into PNGs in `demo/shots/`.
- `site/` — GitHub Pages site (deployed from `site/` by `.github/workflows/deploy-pages.yml`; needs the repo to be public on the current plan).
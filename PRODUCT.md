# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary (inferred from session decisions and the user's stated goal — "feel like we are using Obsidian, but in the terminal"): developers who run coding agents in the herdr terminal and keep their notes in Obsidian, wanting vault access without leaving the terminal. Secondary (inferred; the audience interview timed out unanswered): herdr marketplace and GitHub browsers deciding whether to install — the Pages site serves them.

## Product Purpose

A herdr plugin that manages an Obsidian vault from inside the herdr TUI: a notes browser pane with rendered markdown preview and modal (vim-style) editing, a daily-note pane, and search/open/create CLI commands. Success = routine vault work happens without leaving the terminal.

## Positioning

"Obsidian in the terminal": the notes browser pane with a live split editor inside herdr, backed by a CLI-first adapter that wraps the official `obsidian` CLI when the app is running and falls back to plain markdown I/O when it is not. A competing plugin could not truthfully copy the combination of in-pane browsing + per-keystroke preview + CLI/fallback duality.

## Operating Context

- Runs as a herdr plugin (herdr-plugin.toml manifest; actions + panes; plugins run as the user, no sandbox).
- The Obsidian CLI requires the Obsidian app running; headless environments (containers, cron) must work via direct markdown I/O over the resolved vault path.
- Marketplace discovery: herdr.dev/plugins auto-indexes GitHub repos tagged with the `herdr-plugin` topic (set on this repo).
- Distributed as a plain GitHub repo; the site is GitHub Pages built from `site/` (deploy blocked while the repo is private).

## Capabilities and Constraints

- 4 actions (search, open, create, daily) + 2 panes (notes browser, daily).
- Zero dependencies, plain Node.js ESM, no build step — `herdr plugin install` works directly. Constraint: do not add frameworks, transpilers, or runtime dependencies without revisiting this decision.
- Vault resolution: `OBSIDIAN_VAULT_PATH` → `herdr config get obsidian.vault` → `.obsidian/` scan. Exit 2 = vault unresolvable; exit 3 = note already exists.
- Vim-style navigation and modal editing are a confirmed user requirement ("nvim like keybinds works better, like hjkl"; later "do and undo" → `u`/`Ctrl+r`).
- The site's 10 screenshots are real captures from a Docker-run herdr + plugin; the demo harness (`demo/`) reproduces them.

## Brand Commitments

andradev.io design system (design-philosophy skill): dark-first, monospace-forward, flat surfaces with border elevation, one purple accent (#9d7cff family). Applied to the Pages site. (Recorded as binding-by-evidence: the user invoked the design system for the site build; the visual-system binding question timed out unanswered — confirm at the next chance.)

## Evidence on Hand

- `site/screenshots/` + `demo/shots/`: 10 real terminal captures (plugin link, list, TUI, search, create, daily action, notes browser, split editor, daily pane, pane handle).
- `demo/Dockerfile`, `demo/capture.sh`, `demo/test-container.sh`: reproducible container harness, verified end-to-end.
- No testimonials, benchmarks, user counts, or licensing claims exist — future work must not fabricate any.

## Product Principles

1. Terminal-native: everything works inside herdr's panes and CLI; no second app required.
2. Zero-friction install: no build step, no dependencies.
3. Graceful degradation: every operation works with or without the Obsidian app running.
4. Keyboard-first, vim-style interaction.

## Accessibility & Inclusion

The TUI is keyboard-only by nature. Site: semantic HTML and alt text on every screenshot; no specific WCAG target recorded.

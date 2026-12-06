#!/bin/sh
# Seed a demo Obsidian vault used for plugin screenshots.
set -eu
VAULT="${1:-/vault}"
mkdir -p "$VAULT/.obsidian" "$VAULT/Daily"

cat > "$VAULT/deployment-checklist.md" <<'EOF'
---
tags: [ops]
---
# Deployment checklist

- [ ] run migrations
- [ ] smoke test the gateway
- [ ] flip DNS
- [ ] update the changelog
EOF

cat > "$VAULT/agent-notes.md" <<'EOF'
---
tags: [agents, herdr]
---
# Agent notes

Herdr runs coding agents in terminal workspaces.
The obsidian plugin keeps project notes one keystroke away.

## Ideas
- export session logs into the vault
- link daily notes to agent runs
EOF

cat > "$VAULT/meeting-notes.md" <<'EOF'
---
tags: [meeting]
---
# Meeting notes

Discussed the plugin marketplace listing.
Action: add the herdr-plugin topic on GitHub.
EOF

echo "vault seeded at $VAULT"

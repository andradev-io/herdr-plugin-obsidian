#!/bin/sh
# Capture herdr + plugin screenshots inside the container.
# Window "tui" runs the real herdr TUI; window "cli" drives plugin
# registration and commands. Scenes are dumped as ANSI text, rendered
# to PNG afterwards by render-png.py.
set -eu

OUT=/plugin/demo/shots
mkdir -p "$OUT"
rm -f "$OUT"/*.ans
export OBSIDIAN_VAULT_PATH=/vault
export TERM=xterm-256color
export EDITOR=cat

# capture only the visible screen (last 32 rows): scrollback would otherwise
# repeat every earlier command inside each scene
scene() { tmux capture-pane -t "$1" -p -e -S -31 > "$OUT/$2.ans"; }

# run a command in the cli window on a clean screen, then capture it
runcap() {
  tmux send-keys -t demo:cli "clear" Enter
  sleep 0.4
  tmux send-keys -t demo:cli "$1" Enter
  sleep "$2"
  scene demo:cli "$3"
}

tmux kill-server 2>/dev/null || true
tmux new-session -d -s demo -x 120 -y 32 -n cli
sleep 1

# --- scene 1: plugin registration (works without a running server)
: > "$OUT/herdr-tui.log"
runcap "herdr plugin link /plugin" 3 01-plugin-link
runcap "herdr plugin list" 2 02-plugin-list

# --- scene 3: boot the herdr TUI in its own window
tmux new-window -t demo -n tui
tmux send-keys -t demo:tui "herdr 2>$OUT/herdr-tui.log" Enter
sleep 8
scene demo:tui 03-herdr-tui

# --- scene 4: search the vault with the plugin CLI (no server needed)
runcap "node /plugin/bin/herdr-plugin-obsidian search gateway" 2 04-search

# --- scene 5: create a note (EDITOR=cat prints the frontmatter stub)
runcap "node /plugin/bin/herdr-plugin-obsidian create 'Meeting Notes'" 2 05-create

# --- scene 6: daily note through the herdr action
: > "$OUT/action-daily.log"
runcap "herdr plugin action invoke andradev-io.obsidian.daily 2>$OUT/action-daily.log" 3 06-daily-action

# --- scene 7: notes browser pane (list + live preview) inside herdr's UI
tmux send-keys -t demo:cli "clear" Enter
sleep 0.4
tmux send-keys -t demo:cli "herdr plugin pane open --plugin andradev-io.obsidian --entrypoint notes" Enter
sleep 3
tmux send-keys -t demo:tui Down Down
sleep 1
scene demo:tui 07-notes-browser

# --- scene 8: split editor (raw markdown left, rendered preview right)
# driven standalone in its own window so keystrokes reach the TUI directly
tmux new-window -t demo -n notes
sleep 1
tmux send-keys -t demo:notes "node /plugin/lib/pane-browser.mjs" Enter
sleep 2
tmux send-keys -t demo:notes "n"
sleep 0.8
tmux send-keys -t demo:notes "## Shipping notes"
tmux send-keys -t demo:notes Enter
sleep 0.3
tmux send-keys -t demo:notes "The preview re-renders on **every** keystroke."
tmux send-keys -t demo:notes Enter
sleep 0.3
tmux send-keys -t demo:notes "Wikilinks like [[deployment-checklist]] work too."
sleep 1
scene demo:notes 08-editor
tmux send-keys -t demo:notes Escape
sleep 1
tmux send-keys -t demo:notes "q"
sleep 1
tmux kill-window -t demo:notes 2>/dev/null || true

# --- scene 9: daily pane opened inside herdr's UI
tmux send-keys -t demo:cli "clear" Enter
sleep 0.4
tmux send-keys -t demo:cli "herdr plugin pane open --plugin andradev-io.obsidian --entrypoint daily" Enter
sleep 3
scene demo:tui 09-daily-pane
scene demo:cli 10-pane-open

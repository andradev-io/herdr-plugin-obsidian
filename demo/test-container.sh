#!/bin/sh
# One-command interactive test of the plugin inside this container.
# Boots herdr in a tmux window, waits for its API socket, opens the
# notes browser pane, then attaches you to the TUI.
set -eu

export PATH="/root/.local/bin:$PATH"

tmux kill-server 2>/dev/null || true
tmux new-session -d -s demo -x 160 -y 40 -n tui
tmux send-keys -t demo:tui "herdr" Enter

# wait for the herdr API socket (pane open needs a running server)
i=0
while [ ! -S /root/.config/herdr/herdr.sock ] && [ "$i" -lt 30 ]; do
  sleep 0.5
  i=$((i + 1))
done
sleep 1

# open the notes browser from a second window (the TUI owns window 0)
tmux new-window -t demo -n cli
tmux send-keys -t demo:cli "herdr plugin pane open --plugin andradev-io.obsidian --entrypoint notes" Enter
sleep 3
tmux send-keys -t demo:cli "herdr plugin pane open --plugin andradev-io.obsidian --entrypoint daily" Enter
sleep 3
tmux select-window -t demo:tui

exec tmux attach-session -t demo

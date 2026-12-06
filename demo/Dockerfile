FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl tmux ripgrep git python3 nodejs npm xvfb xterm \
    fonts-jetbrains-mono x11-apps imagemagick \
    && rm -rf /var/lib/apt/lists/*

# herdr stable binary
RUN curl -fsSL https://herdr.dev/install.sh | sh
# login shells (tmux windows) reset PATH from /etc/profile, so make herdr
# resolvable from the standard PATH too
RUN ln -sf /root/.local/bin/herdr /usr/local/bin/herdr

# ANSI screenshot renderer needs Pillow
RUN python3 -m pip install --no-input pillow || \
    (apt-get update && apt-get install -y --no-install-recommends python3-pil && rm -rf /var/lib/apt/lists/*)

WORKDIR /plugin
COPY . /plugin

# seed demo vault
RUN /plugin/demo/seed-vault.sh /vault

ENV OBSIDIAN_VAULT_PATH=/vault
ENV TERM=xterm-256color

# pre-register the plugin so interactive containers work out of the box
# (herdr plugin link works with no server running)
RUN herdr plugin link /plugin

CMD ["/plugin/demo/capture.sh"]

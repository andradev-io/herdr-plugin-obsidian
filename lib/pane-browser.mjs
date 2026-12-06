#!/usr/bin/env node
// Notes browser: a herdr pane that feels like Obsidian in the terminal.
// Left: note list. Right: rendered markdown preview. `e` opens $EDITOR and
// the preview refreshes when the file changes on disk. Zero dependencies.
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { spawnSync } from "node:child_process";
import { resolveVault } from "./vault.mjs";
import { renderMarkdown, visibleLength, clip, C } from "./md.mjs";

const ACCENT = C.accent;
const DIM = C.dim;
const REVERSE = C.reverse;

const vault = resolveVault(); // exits 2 with a diagnostic when unresolvable

if (!process.stdout.isTTY) {
  // Degraded mode: not a terminal pane — print the note list and exit.
  for (const n of listNotes()) console.log(relative(vault, n.path));
  process.exit(0);
}

let notes = [];
let filter = "";
let filtering = false;
let selected = 0;
let quit = false;

function listNotes() {
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 4 || found.length > 500) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith(".")) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (extname(e.name).toLowerCase() === ".md") {
        try {
          found.push({ path: p, mtime: statSync(p).mtimeMs });
        } catch {}
      }
    }
  };
  walk(vault, 0);
  found.sort((a, b) => b.mtime - a.mtime);
  return found;
}

function visible() {
  const q = filter.toLowerCase();
  return notes.filter((n) => !q || relative(vault, n.path).toLowerCase().includes(q));
}

function refresh() {
  notes = listNotes();
  const vis = visible();
  if (selected >= vis.length) selected = Math.max(0, vis.length - 1);
}

function pad(s, w) {
  const n = visibleLength(s);
  return n >= w ? s : s + " ".repeat(w - n);
}

function draw() {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  const listW = Math.min(36, Math.max(18, Math.floor(cols / 3)));
  const prevW = Math.max(10, cols - listW - 3);
  const body = Math.max(1, rows - 2);
  const vis = visible();
  const note = vis[selected];

  let md = [];
  if (note) {
    try {
      md = renderMarkdown(readFileSync(note.path, "utf8"), prevW - 2);
    } catch (e) {
      md = [DIM("error reading note: " + e.message)];
    }
  } else {
    md = [
      DIM("no notes match."),
      DIM("create one: node bin/herdr-plugin-obsidian create 'Title'"),
    ];
  }

  const lines = [];
  const status =
    ACCENT("● obsidian") +
    DIM(`  ${vault}`) +
    DIM(`  ${notes.length} note${notes.length === 1 ? "" : "s"}`) +
    (filter ? ACCENT(`  ~ ${filter}${filtering ? "▌" : ""}`) : "");
  lines.push(status);

  for (let i = 0; i < body; i++) {
    const n = vis[i];
    let left;
    if (!n) {
      left = pad("", listW);
    } else {
      const rel = relative(vault, n.path);
      const label = " " + clip(rel, listW - 2);
      left = i === selected ? REVERSE(pad(label, listW)) : pad(label, listW);
    }
    const right = clip(md[i] || "", prevW);
    lines.push(left + DIM("│") + " " + right);
  }

  const bar =
    DIM(" ↑/↓ select · / filter · e edit · r refresh · q quit") +
    (note ? DIM("  ·  " + relative(vault, note.path)) : "");
  lines.push(bar);

  const frame = lines.map((l) => clip(l, cols) + "\x1b[K").join("\r\n");
  process.stdout.write("\x1b[H" + frame);
}

function editSelected() {
  const vis = visible();
  const note = vis[selected];
  if (!note) return;
  const editor = process.env.EDITOR || "vi";
  process.stdin.setRawMode(false);
  process.stdout.write("\x1b[?25h\x1b[2J\x1b[H");
  const res = spawnSync(editor, [note.path], { stdio: "inherit" });
  if (res.error) process.stdout.write(DIM(`could not launch ${editor}: ${res.error.message}\n`));
  refresh();
  process.stdin.setRawMode(true);
  draw();
}

function onKey(buf) {
  if (filtering) {
    if (buf[0] === 0x1b) {
      filtering = false;
      filter = "";
    } else if (buf[0] === 0x0d || buf[0] === 0x0a) {
      filtering = false;
    } else if (buf[0] === 0x7f || buf[0] === 0x08) {
      filter = filter.slice(0, -1);
    } else if (buf[0] >= 0x20 && buf[0] < 0x7f) {
      filter += String.fromCharCode(buf[0]);
    }
    selected = 0;
    return;
  }
  const s = buf.toString("latin1");
  if (buf[0] === 0x03 || s === "q" || s === "\x1b") {
    quit = true;
  } else if (s === "\x1b[A" || s === "k") {
    selected = Math.max(0, selected - 1);
  } else if (s === "\x1b[B" || s === "j") {
    selected = Math.min(visible().length - 1, selected + 1);
  } else if (s === "/") {
    filtering = true;
  } else if (s === "r") {
    refresh();
  } else if (s === "e" || s === "\r" || s === "\n") {
    editSelected();
  }
}

function signature() {
  return notes.map((n) => {
    try {
      return n.path + ":" + statSync(n.path).mtimeMs;
    } catch {
      return n.path + ":x";
    }
  }).join("|");
}

function shutdown() {
  process.stdin.setRawMode(false);
  process.stdout.write("\x1b[?25h\x1b[2J\x1b[H");
  process.exit(0);
}

process.stdout.write("\x1b[?25l\x1b[2J");
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.on("data", (buf) => {
  onKey(buf);
  if (quit) shutdown();
  else draw();
});
process.stdout.on("resize", () => {
  process.stdout.write("\x1b[2J");
  draw();
});

refresh();
draw();

let lastSig = signature();
setInterval(() => {
  if (quit) return;
  const fresh = listNotes();
  const sig = fresh
    .map((n) => n.path + ":" + n.mtime)
    .join("|");
  if (sig !== lastSig) {
    lastSig = sig;
    notes = fresh;
    const vis = visible();
    if (selected >= vis.length) selected = Math.max(0, vis.length - 1);
    draw();
  }
}, 1500);

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

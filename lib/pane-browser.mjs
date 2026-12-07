#!/usr/bin/env node
// Notes browser + editor: a herdr pane that feels like Obsidian in the terminal.
// Browse: note list left, rendered markdown preview right. `i`/Enter opens a
// split editor — raw markdown left (live cursor), rendered preview right —
// with autosave on Esc and a re-render on every keystroke. Zero dependencies.
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, extname, basename } from "node:path";
import { spawnSync } from "node:child_process";
import { resolveVault } from "./vault.mjs";
import { renderMarkdown, visibleLength, clip, C } from "./md.mjs";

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
let pendingG = false;

// editor state
let mode = "browse"; // "browse" | "edit"
let edLines = [""];
let edRow = 0;
let edCol = 0;
let edTop = 0;
let edLeft = 0;
let editingPath = "";
let edSubMode = "insert"; // within edit mode: "insert" | "normal" (vim-style)

// undo/redo: buffer snapshots taken before each edit unit; consecutive typed
// characters coalesce into one unit, structural ops (newline, backspace,
// delete) each form their own
let undoStack = [];
let redoStack = [];
let typingRun = false;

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

// ---------- editor helpers ----------

function enterEdit(note) {
  if (!note) return;
  try {
    const src = readFileSync(note.path, "utf8").replace(/\r\n/g, "\n").replace(/\n$/, "");
    edLines = src.length ? src.split("\n") : [""];
  } catch {
    edLines = [""];
  }
  edRow = 0;
  edCol = 0;
  edTop = 0;
  edLeft = 0;
  editingPath = note.path;
  edSubMode = "insert";
  undoStack = [];
  redoStack = [];
  typingRun = false;
  mode = "edit";
}

function saveEdit() {
  if (!editingPath) return;
  try {
    writeFileSync(editingPath, edLines.join("\n") + "\n", "utf8");
  } catch {}
}

function exitEdit() {
  saveEdit();
  mode = "browse";
  editingPath = "";
  undoStack = [];
  redoStack = [];
  typingRun = false;
  refresh();
}

function newNote() {
  const name = (filtering ? filter : "") || "Untitled";
  const safe = basename(name.trim() || "Untitled").replace(/\.md$/i, "") || "Untitled";
  const p = join(vault, `${safe}.md`);
  if (!existsSync(p)) {
    try {
      writeFileSync(p, "", "utf8");
    } catch {}
  }
  refresh();
  const vis = visible();
  const idx = vis.findIndex((n) => n.path === p);
  if (idx >= 0) selected = idx;
  enterEdit(visible()[selected]);
}

function editInsert(ch) {
  if (!typingRun) pushUndo();
  typingRun = true;
  const line = edLines[edRow];
  edLines[edRow] = line.slice(0, edCol) + ch + line.slice(edCol);
  edCol += ch.length;
}

function editSplitLine() {
  pushUndo();
  typingRun = false;
  const line = edLines[edRow];
  const rest = line.slice(edCol);
  edLines[edRow] = line.slice(0, edCol);
  edLines.splice(edRow + 1, 0, rest);
  edRow++;
  edCol = 0;
}

function editBackspace() {
  pushUndo();
  typingRun = false;
  if (edCol > 0) {
    const line = edLines[edRow];
    edLines[edRow] = line.slice(0, edCol - 1) + line.slice(edCol);
    edCol--;
  } else if (edRow > 0) {
    const prev = edLines[edRow - 1];
    edLines[edRow - 1] = prev + edLines[edRow];
    edLines.splice(edRow, 1);
    edRow--;
    edCol = prev.length;
  }
}

function editDeleteForward() {
  pushUndo();
  typingRun = false;
  const line = edLines[edRow];
  if (edCol < line.length) {
    edLines[edRow] = line.slice(0, edCol) + line.slice(edCol + 1);
  } else if (edRow < edLines.length - 1) {
    edLines[edRow] = line + edLines[edRow + 1];
    edLines.splice(edRow + 1, 1);
  }
}

function snapshot() {
  return { lines: edLines.slice(), row: edRow, col: edCol };
}

function pushUndo() {
  undoStack.push(snapshot());
  if (undoStack.length > 500) undoStack.shift();
  redoStack = [];
}

function doUndo() {
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  const st = undoStack.pop();
  edLines = st.lines;
  edRow = Math.min(st.row, edLines.length - 1);
  edCol = Math.min(st.col, edLines[edRow].length);
  typingRun = false;
}

function doRedo() {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  const st = redoStack.pop();
  edLines = st.lines;
  edRow = Math.min(st.row, edLines.length - 1);
  edCol = Math.min(st.col, edLines[edRow].length);
  typingRun = false;
}

// vim normal mode inside the editor: motions, undo, re-enter insert
function normalKey(ch) {
  const line = edLines[edRow] ?? "";
  if (ch === "u") doUndo();
  else if (ch === "U") doRedo();
  else if (ch === "i") edSubMode = "insert";
  else if (ch === "a") {
    if (edCol < line.length) edCol++;
    edSubMode = "insert";
  } else if (ch === "A") {
    edCol = line.length;
    edSubMode = "insert";
  } else if (ch === "I") {
    edCol = line.length - line.trimStart().length;
    edSubMode = "insert";
  } else if (ch === "o") {
    pushUndo();
    edLines.splice(edRow + 1, 0, "");
    edRow++;
    edCol = 0;
    edSubMode = "insert";
  } else if (ch === "O") {
    pushUndo();
    edLines.splice(edRow, 0, "");
    edCol = 0;
    edSubMode = "insert";
  } else if (ch === "x") {
    if (line.length) {
      pushUndo();
      edLines[edRow] = line.slice(0, edCol) + line.slice(edCol + 1);
      edCol = Math.min(edCol, edLines[edRow].length);
    }
  } else if (ch === "D") {
    pushUndo();
    edLines[edRow] = line.slice(0, edCol);
  } else if (ch === "h") {
    if (edCol > 0) edCol--;
  } else if (ch === "l") {
    if (edCol < line.length) edCol++;
  } else if (ch === "j") {
    if (edRow < edLines.length - 1) {
      edRow++;
      edCol = Math.min(edCol, edLines[edRow].length);
    }
  } else if (ch === "k") {
    if (edRow > 0) {
      edRow--;
      edCol = Math.min(edCol, edLines[edRow].length);
    }
  } else if (ch === "0") {
    edCol = 0;
  } else if (ch === "$") {
    edCol = Math.max(0, line.length - 1);
  } else if (ch === "G") {
    edRow = edLines.length - 1;
    edCol = Math.min(edCol, edLines[edRow].length);
  }
}

function editKey(data) {
  const s = data.toString("utf8");
  if (data[0] === 0x03) {
    quit = true;
    return;
  }
  if (data[0] === 0x13) {
    saveEdit();
    return;
  }
  if (data[0] === 0x1a) {
    doUndo();
    return;
  }
  if (data[0] === 0x12) {
    doRedo();
    return;
  }
  if (s.startsWith("\x1b[")) {
    typingRun = false;
    if (s === "\x1b[A") edRow = Math.max(0, edRow - 1);
    else if (s === "\x1b[B") edRow = Math.min(edLines.length - 1, edRow + 1);
    else if (s === "\x1b[C") {
      if (edCol < edLines[edRow].length) edCol++;
      else if (edRow < edLines.length - 1) {
        edRow++;
        edCol = 0;
      }
    } else if (s === "\x1b[D") {
      if (edCol > 0) edCol--;
      else if (edRow > 0) {
        edRow--;
        edCol = edLines[edRow].length;
      }
    } else if (s === "\x1b[3~") {
      if (edSubMode === "insert") editDeleteForward();
      else normalKey("x");
    } else if (s === "\x1b[H" || s === "\x1b[1~") edCol = 0;
    else if (s === "\x1b[H" || s === "\x1b[1~") edCol = 0;
    else if (s === "\x1b[F" || s === "\x1b[4~") edCol = edLines[edRow].length;
    return;
  }
  if (s === "\x1b") {
    if (edSubMode === "insert") {
      edSubMode = "normal";
      typingRun = false;
    } else {
      exitEdit();
    }
    return;
  }
  if (edSubMode === "insert") {
    for (const ch of s) {
      if (ch === "\r" || ch === "\n") editSplitLine();
      else if (ch === "\x7f" || ch === "\x08") editBackspace();
      else if (ch === "\t") editInsert("  ");
      else if (ch >= " ") editInsert(ch);
    }
    edRow = Math.min(edRow, edLines.length - 1);
    edCol = Math.min(edCol, edLines[edRow].length);
    return;
  }
  for (const ch of s) normalKey(ch);
}

// ---------- drawing ----------

function draw() {
  if (mode === "edit") return drawEdit();
  drawBrowse();
}

function drawBrowse() {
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
      DIM("n creates a note" + (filter ? ` named “${filter}”` : "")),
      DIM("node bin/herdr-plugin-obsidian create 'Title' also works"),
    ];
  }

  const lines = [];
  const status =
    C.accent("● obsidian") +
    DIM(`  ${vault}`) +
    DIM(`  ${notes.length} note${notes.length === 1 ? "" : "s"}`) +
    (filter ? C.accent(`  ~ ${filter}${filtering ? "▌" : ""}`) : "");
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
    DIM(" hjkl move · gg/G ends · C-d/C-u half page · / filter · i/l write · e $EDITOR · n new · r refresh · q quit") +
    (note ? DIM("  ·  " + relative(vault, note.path)) : "");
  lines.push(bar);

  const frame = lines.map((l) => clip(l, cols) + "\x1b[K").join("\r\n");
  process.stdout.write("\x1b[H" + frame);
}

function drawEdit() {
  const cols = process.stdout.columns || 80;
  const rows = process.stdout.rows || 24;
  const L = Math.max(20, Math.floor((cols - 2) / 2) - 1);
  const R = Math.max(20, cols - L - 2);
  const body = Math.max(1, rows - 2);

  // keep the cursor inside the viewport
  if (edRow < edTop) edTop = edRow;
  if (edRow > edTop + body - 1) edTop = edRow - body + 1;
  if (edCol < edLeft) edLeft = Math.max(0, edCol - Math.floor(L / 2));
  if (edCol > edLeft + L - 1) edLeft = edCol - L + 1;

  const preview = renderMarkdown(edLines.join("\n"), R);

  const lines = [];
  const rel = editingPath ? relative(vault, editingPath) : "";
  const chip =
    edSubMode === "insert" ? REVERSE(C.accent(" INSERT ")) : REVERSE(C.accent(" NORMAL "));
  const hint =
    edSubMode === "insert"
      ? DIM("  ·  type to write · Esc normal mode · Ctrl+s save")
      : DIM("  ·  u undo · Ctrl+r/U redo · i a A I o O insert · x delete · hjkl 0 $ move · Esc save & close");
  lines.push(chip + " " + C.bold(C.accent(rel)) + hint);

  for (let i = 0; i < body; i++) {
    const idx = edTop + i;
    let left;
    if (idx < edLines.length) {
      const raw = edLines[idx];
      if (idx === edRow) {
        const caret = REVERSE(raw[edCol] ?? " ");
        left =
          raw.slice(edLeft, edCol) + caret + raw.slice(edCol + 1, edLeft + L);
      } else {
        left = raw.slice(edLeft, edLeft + L);
      }
    } else {
      left = "";
    }
    const right = clip(preview[i] || "", R);
    lines.push(pad(clip(left, L), L) + DIM("│") + " " + right);
  }

  lines.push(
    DIM(" split editor · raw left, preview right · preview re-renders on every keystroke"),
  );

  const frame = lines.map((l) => clip(l, cols) + "\x1b[K").join("\r\n");
  process.stdout.write("\x1b[H" + frame);
}

// ---------- input ----------

function editSelectedExternal() {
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

function onKey(data) {
  if (mode === "edit") {
    editKey(data);
    return;
  }

  if (filtering) {
    if (data[0] === 0x1b) {
      filtering = false;
      filter = "";
    } else if (data[0] === 0x0d || data[0] === 0x0a) {
      filtering = false;
    } else if (data[0] === 0x7f || data[0] === 0x08) {
      filter = filter.slice(0, -1);
    } else if (data[0] >= 0x20 && data[0] < 0x7f) {
      filter += String.fromCharCode(data[0]);
    }
    selected = 0;
    return;
  }

  const s = data.toString("latin1");
  const vis = visible();
  const halfPage = Math.max(1, Math.floor(((process.stdout.rows || 24) - 2) / 2));

  // multi-byte sequences first (arrows, Ctrl keys)
  if (s === "\x1b[A" || s === "\x1bOA") {
    selected = Math.max(0, selected - 1);
    return;
  }
  if (s === "\x1b[B" || s === "\x1bOB") {
    selected = Math.min(vis.length - 1, selected + 1);
    return;
  }
  if (data[0] === 0x04) {
    selected = Math.min(vis.length - 1, selected + halfPage);
    return;
  }
  if (data[0] === 0x15) {
    selected = Math.max(0, selected - halfPage);
    return;
  }

  // letters, char by char, so batched input ("gg" in one read) still works
  for (const ch of s) {
    if (pendingG) {
      pendingG = false;
      if (ch === "g") {
        selected = 0;
        continue;
      }
    }
    if (ch === "q") {
      quit = true;
      break;
    }
    if (ch === "\x1b") {
      quit = true;
      break;
    }
    if (ch === "k") selected = Math.max(0, selected - 1);
    else if (ch === "j") selected = Math.min(vis.length - 1, selected + 1);
    else if (ch === "g") pendingG = true;
    else if (ch === "G") selected = Math.max(0, vis.length - 1);
    else if (ch === "/") filtering = true;
    else if (ch === "i" || ch === "l" || ch === "\r" || ch === "\n") enterEdit(vis[selected]);
    else if (ch === "h") {
      if (filter) {
        filter = "";
        selected = 0;
      }
    } else if (ch === "n") newNote();
    else if (ch === "e") editSelectedExternal();
    else if (ch === "r") refresh();
  }
}

function signature() {
  return notes
    .map((n) => {
      try {
        return n.path + ":" + statSync(n.path).mtimeMs;
      } catch {
        return n.path + ":x";
      }
    })
    .join("|");
}

function shutdown() {
  process.stdin.setRawMode(false);
  process.stdout.write("\x1b[?25h\x1b[2J\x1b[H");
  process.exit(0);
}

process.stdout.write("\x1b[?25l\x1b[2J");
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.on("data", (data) => {
  onKey(data);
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
  if (quit || mode === "edit") return;
  const fresh = listNotes();
  const sig = fresh.map((n) => n.path + ":" + n.mtime).join("|");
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

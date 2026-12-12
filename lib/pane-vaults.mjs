#!/usr/bin/env node
// Vault manager pane: list discovered vaults, switch active vault,
// create a new vault, or open one in Obsidian. Vim-style navigation.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, basename } from "node:path";
import { homedir } from "node:os";
import { execSync } from "node:child_process";
import { discoverVaults, setVault, resolveVault } from "./vault.mjs";
import { C, clip, visibleLength } from "./md.mjs";

const ACCENT = C.accent;
const DIM = C.dim;
const REVERSE = C.reverse;
const BOLD = C.bold;

let vaults = [];
let selected = 0;
let quit = false;
let creating = false;
let createName = "";
let statusMsg = "";
let statusTimer = null;

function currentVault() {
 try {
 return resolveVault();
 } catch {
 return null;
 }
}

function refresh() {
 vaults = discoverVaults();
 const cur = currentVault();
 if (cur) {
 const idx = vaults.indexOf(cur);
 if (idx >= 0) selected = idx;
 }
 if (selected >= vaults.length) selected = Math.max(0, vaults.length - 1);
}

function pad(s, w) {
 const n = visibleLength(s);
 return n >= w ? s : s + " ".repeat(w - n);
}

function showStatus(msg) {
 statusMsg = msg;
 if (statusTimer) clearTimeout(statusTimer);
 statusTimer = setTimeout(() => {
 statusMsg = "";
 draw();
 }, 3000);
}

function noteCount(vaultPath) {
 let count = 0;
 const walk = (dir, depth) => {
 if (depth > 4 || count > 9999) return;
 let entries;
 try {
 entries = require("node:fs").readdirSync(dir, { withFileTypes: true });
 } catch {
 return;
 }
 for (const e of entries) {
 if (e.name.startsWith(".")) continue;
 const p = join(dir, e.name);
 if (e.isDirectory()) walk(p, depth + 1);
 else if (e.name.endsWith(".md")) count++;
 }
 };
 walk(vaultPath, 0);
 return count;
}

function draw() {
 const cols = process.stdout.columns || 80;
 const rows = process.stdout.rows || 24;
 const body = Math.max(1, rows - 4);
 const cur = currentVault();

 const lines = [];

 // Header
 const header =
 ACCENT("● vault manager") +
 DIM(` ${vaults.length} vault${vaults.length === 1 ? "" : "s"} discovered`) +
 (cur ? DIM(` · active: ${cur}`) : "");
 lines.push(header);
 lines.push(DIM("─".repeat(cols)));

 if (creating) {
 lines.push("");
 lines.push(BOLD(" Create new vault"));
 lines.push(` Name: ${createName}▌`);
 lines.push(DIM(" Enter to create · Esc to cancel"));
 for (let i = 0; i < body - 4; i++) lines.push("");
 } else if (!vaults.length) {
 lines.push("");
 lines.push(DIM(" No vaults found."));
 lines.push(DIM(" Press 'n' to create one, or place a .obsidian/ directory"));
 lines.push(DIM(" under ~/Documents, ~/Notes, ~/Obsidian or $HOME."));
 for (let i = 0; i < body - 4; i++) lines.push("");
 } else {
 for (let i = 0; i < body; i++) {
 const v = vaults[i];
 if (!v) {
 lines.push(pad("", cols));
 continue;
 }
 const isActive = v === cur;
 const name = basename(v);
 const notes = noteCount(v);
 const marker = isActive ? ACCENT("● ") : " ";
 const label = `${marker}${name}`;
 const meta = DIM(`${notes} note${notes === 1 ? "" : "s"} · ${v}`);
 const row = i === selected
 ? REVERSE(pad(` ${label} ${meta}`, cols))
 : pad(` ${label} ${meta}`, cols);
 lines.push(row);
 }
 }

 // Status bar
 const statusBar = creating
 ? ""
 : DIM(" j/k move · Enter switch · n new · o open in Obsidian · r refresh · q quit");
 lines.push(statusBar);
 if (statusMsg) {
 lines.push(ACCENT(` ${statusMsg}`));
 } else {
 lines.push("");
 }

 const frame = lines.map((l) => clip(l, cols) + "\x1b[K").join("\r\n");
 process.stdout.write("\x1b[H" + frame);
}

function switchToSelected() {
 const v = vaults[selected];
 if (!v) return;
 try {
 setVault(v);
 showStatus(`Switched to: ${v}`);
 } catch (e) {
 showStatus(`Error: ${e.message}`);
 }
 refresh();
}

function openInObsidian() {
 const v = vaults[selected];
 if (!v) return;
 try {
 execSync(`obsidian open "${v}"`, { stdio: "ignore", timeout: 5000 });
 showStatus(`Opened in Obsidian: ${v}`);
 } catch {
 // Fallback: try xdg-open / open
 try {
 const cmd = process.platform === "darwin" ? "open" : "xdg-open";
 execSync(`${cmd} "${v}"`, { stdio: "ignore", timeout: 5000 });
 showStatus(`Opened with ${cmd}: ${v}`);
 } catch {
 showStatus("Could not open vault in Obsidian (is it installed?)");
 }
 }
}

function startCreate() {
 creating = true;
 createName = "";
}

function finishCreate() {
 const name = createName.trim();
 if (!name) {
 creating = false;
 return;
 }
 // Default location: ~/Documents/<name> or ~/Obsidian/<name>
 const base = existsSync(join(homedir(), "Documents"))
 ? join(homedir(), "Documents")
 : homedir();
 const newPath = join(base, name);
 if (existsSync(newPath)) {
 showStatus(`Error: ${newPath} already exists`);
 creating = false;
 draw();
 return;
 }
 try {
 mkdirSync(join(newPath, ".obsidian"), { recursive: true });
 writeFileSync(join(newPath, ".obsidian", "app.json"), "{}\n", "utf8");
 setVault(newPath);
 showStatus(`Created and switched to: ${newPath}`);
 } catch (e) {
 showStatus(`Error creating vault: ${e.message}`);
 }
 creating = false;
 refresh();
}

function onKey(data) {
 if (creating) {
 if (data[0] === 0x1b) {
 creating = false;
 } else if (data[0] === 0x0d || data[0] === 0x0a) {
 finishCreate();
 } else if (data[0] === 0x7f || data[0] === 0x08) {
 createName = createName.slice(0, -1);
 } else if (data[0] >= 0x20 && data[0] < 0x7f) {
 createName += String.fromCharCode(data[0]);
 }
 return;
 }

 const s = data.toString("latin1");
 if (data[0] === 0x03 || s === "q" || s === "\x1b") {
 quit = true;
 } else if (s === "\x1b[A" || s === "k") {
 selected = Math.max(0, selected - 1);
 } else if (s === "\x1b[B" || s === "j") {
 selected = Math.min(vaults.length - 1, selected + 1);
 } else if (s === "\r" || s === "\n" || s === "l") {
 switchToSelected();
 } else if (s === "n") {
 startCreate();
 } else if (s === "o") {
 openInObsidian();
 } else if (s === "r") {
 refresh();
 showStatus("Refreshed vault list");
 }
}

function shutdown() {
 if (statusTimer) clearTimeout(statusTimer);
 process.stdin.setRawMode(false);
 process.stdout.write("\x1b[?25h\x1b[2J\x1b[H");
 process.exit(0);
}

if (!process.stdout.isTTY) {
 const vs = discoverVaults();
 const cur = (() => { try { return resolveVault(); } catch { return null; } })();
 for (const v of vs) {
 console.log(`${v === cur ? "* " : " "}${v}`);
 }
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

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { resolveVault } from "./vault.mjs";
// WP-1 will add obsidianOpen and obsidianCreate to lib/adapter.mjs.
// Until then, these imports will fail at runtime — integration resolves ordering.
import { obsidianOpen, obsidianCreate } from "./adapter.mjs";

main();

function main() {
  const vault = resolveVault();
  const notePath = computeDailyPath(vault);
  const existed = existsSync(notePath);

  if (!existed) {
    createDailyNote(notePath);
  }

  printStatusLine(vault, notePath, existed);

  if (existed) {
    obsidianOpen(notePath);
  } else {
    obsidianCreate(notePath);
  }

  keepAlive();
}

function computeDailyPath(vault) {
  const format = process.env.OBSIDIAN_DAILY_FORMAT || "YYYY/YYYY-MM-DD";
  const today = new Date();
  const yyyy = String(today.getFullYear());
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const yyyymmdd = `${yyyy}-${mm}-${dd}`;

  const relative = format
    .replace("YYYY-MM-DD", yyyymmdd)
    .replace("YYYY", yyyy)
    .replace("MM", mm)
    .replace("DD", dd);

  return join(vault, "Daily", `${relative}.md`);
}

function createDailyNote(notePath) {
  const today = new Date();
  const yyyy = String(today.getFullYear());
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const yyyymmdd = `${yyyy}-${mm}-${dd}`;

  const template = [
    "---",
    `date: ${yyyymmdd}`,
    "tags: [daily]",
    "---",
    `# ${yyyymmdd}`,
    "",
    "## Tasks",
    "- [ ] ",
    "",
    "## Notes",
    "",
    "",
  ].join("\n");

  mkdirSync(dirname(notePath), { recursive: true });
  writeFileSync(notePath, template, "utf8");
}

function printStatusLine(vault, notePath, existed) {
  const status = existed ? "exists" : "created";
  console.log(`[daily] vault: ${vault}`);
  console.log(`[daily] note:  ${notePath}`);
  console.log(`[daily] status: ${status}`);
}

function keepAlive() {
  // Stay open until herdr closes the pane.
  // A no-op interval prevents Node from exiting.
  setInterval(() => {}, 60_000);

  process.on("SIGTERM", () => process.exit(0));
  process.on("SIGINT", () => process.exit(0));
}
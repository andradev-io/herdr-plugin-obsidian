import { execSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveVault } from "../vault.mjs";
import { isObsidianRunning, runObsidian } from "../adapter.mjs";

export function create(noteName) {
  if (!noteName) {
    console.error("usage: herdr-plugin-obsidian create <note-name>");
    process.exit(1);
  }

  if (isObsidianRunning()) {
    runObsidian(`create "${noteName}"`);
    return;
  }

  const vault = resolveVault();
  const notePath = join(vault, `${noteName}.md`);

  if (existsSync(notePath)) {
    console.error(`error: note already exists at ${notePath}`);
    process.exit(3);
  }

  const frontmatter = buildFrontmatter(noteName);
  writeFileSync(notePath, frontmatter, "utf8");

  const editor = process.env.EDITOR || "vi";
  console.log(`obsidian not running; created ${notePath} and opening with ${editor}`);
  execSync(`${editor} "${notePath}"`, { stdio: "inherit" });
}

function buildFrontmatter(title) {
  const today = new Date().toISOString().slice(0, 10);
  return `---\ntitle: "${title}"\ncreated: ${today}\n---\n\n`;
}
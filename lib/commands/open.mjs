import { execSync } from "node:child_process";
import { join } from "node:path";
import { resolveVault } from "../vault.mjs";
import { isObsidianRunning, runObsidian } from "../adapter.mjs";

export function open(noteName) {
  if (!noteName) {
    console.error("usage: herdr-plugin-obsidian open <note-name>");
    process.exit(1);
  }

  if (isObsidianRunning()) {
    runObsidian(`open "${noteName}"`);
    return;
  }

  const vault = resolveVault();
  const editor = process.env.EDITOR || "vi";
  const notePath = join(vault, `${noteName}.md`);
  console.log(`obsidian not running; opening ${notePath} with ${editor}`);
  execSync(`${editor} "${notePath}"`, { stdio: "inherit" });
}
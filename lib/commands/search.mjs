import { execSync } from "node:child_process";
import { resolveVault } from "../vault.mjs";
import { isObsidianRunning, runObsidian } from "../adapter.mjs";

export function search(query) {
  if (!query) {
    console.error("usage: herdr-plugin-obsidian search <query>");
    process.exit(1);
  }

  if (isObsidianRunning()) {
    runObsidian(`search "${query}"`);
    return;
  }

  const vault = resolveVault();
  console.log(`obsidian not running; falling back to ripgrep in ${vault}`);
  try {
    execSync(`rg --fixed-strings -- "${query}" "${vault}"`, { stdio: "inherit" });
  } catch {
    execSync(`grep -R --fixed-strings -- "${query}" "${vault}"`, { stdio: "inherit" });
  }
}
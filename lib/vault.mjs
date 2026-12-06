import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const SCAN_ROOTS = [
  join(homedir(), "Documents"),
  join(homedir(), "Notes"),
  join(homedir(), "Obsidian"),
  homedir(),
];

export function resolveVault() {
  const fromEnv = process.env.OBSIDIAN_VAULT_PATH;
  if (fromEnv && existsSync(fromEnv)) return fromEnv;

  const fromHerdr = readHerdrConfig();
  if (fromHerdr && existsSync(fromHerdr)) return fromHerdr;

  const scanned = scanForObsidianMarker();
  if (scanned) return scanned;

  console.error(
    "error: could not resolve Obsidian vault.\n" +
      "Set OBSIDIAN_VAULT_PATH, run `herdr config set obsidian.vault <path>`,\n" +
      "or place a .obsidian/ directory under ~/Documents, ~/Notes, ~/Obsidian or $HOME.",
  );
  process.exit(2);
}

function readHerdrConfig() {
  try {
    return execSync("herdr config get obsidian.vault", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function scanForObsidianMarker() {
  for (const root of SCAN_ROOTS) {
    if (!existsSync(root)) continue;
    const marker = join(root, ".obsidian");
    if (existsSync(marker)) return root;
  }
  return null;
}
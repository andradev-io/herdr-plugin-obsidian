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

export function discoverVaults() {
  const found = [];
  const seen = new Set();
  const add = (p) => {
    if (!p || !existsSync(p)) return;
    const real = (() => { try { return require("node:fs").realpathSync(p); } catch { return p; } })();
    if (seen.has(real)) return;
    seen.add(real);
    found.push(real);
  };
  if (process.env.OBSIDIAN_VAULT_PATH) add(process.env.OBSIDIAN_VAULT_PATH);
  const cfg = readHerdrConfig();
  if (cfg) add(cfg);
  for (const root of SCAN_ROOTS) {
    if (!existsSync(root)) continue;
    let entries;
    try { entries = require("node:fs").readdirSync(root, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      const candidate = join(root, e.name);
      if (existsSync(join(candidate, ".obsidian"))) add(candidate);
    }
  }
  return found;
}

export function setVault(path) {
  execSync(`herdr config set obsidian.vault "${path}"`, { stdio: "inherit" });
}
import { discoverVaults, setVault } from "../vault.mjs";

export function switchVault(target) {
  const vaults = discoverVaults();
  if (!vaults.length) {
    console.error("error: no Obsidian vaults found.\nPlace a .obsidian/ directory under ~/Documents, ~/Notes, ~/Obsidian or $HOME.");
    process.exit(2);
  }

  if (!target) {
    console.log("Available vaults:");
    vaults.forEach((v, i) => console.log(`  ${i + 1}. ${v}`));
    console.log("\nUsage: herdr-plugin-obsidian switch-vault <path|number>");
    return;
  }

  const idx = parseInt(target, 10);
  const resolved = !isNaN(idx) && idx >= 1 && idx <= vaults.length
    ? vaults[idx - 1]
    : vaults.find((v) => v === target || v.endsWith(`/${target}`));

  if (!resolved) {
    console.error(`error: "${target}" does not match any discovered vault.`);
    console.log("Discovered vaults:");
    vaults.forEach((v) => console.log(`  - ${v}`));
    process.exit(1);
  }

  setVault(resolved);
  console.log(`Switched active vault to: ${resolved}`);
}
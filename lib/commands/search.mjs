import { spawnSync } from "node:child_process";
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
  console.log(`obsidian not running; searching files in ${vault}`);

  const tools = [
    { cmd: "rg", args: ["--fixed-strings", "--", query, vault] },
    { cmd: "grep", args: ["-R", "--fixed-strings", "--", query, vault] },
  ];

  for (const tool of tools) {
    const result = spawnSync(tool.cmd, tool.args, { encoding: "utf8" });

    // Tool not installed — try the next one.
    if (result.error && result.error.code === "ENOENT") continue;

    if (result.status === 0) {
      process.stdout.write(result.stdout);
      return;
    }

    // Exit 1 from rg/grep means "no matches", not a failure.
    if (result.status === 1) {
      console.log(`no matches for "${query}"`);
      return;
    }

    console.error(`error: ${tool.cmd} exited with status ${result.status}`);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exit(1);
  }

  console.error("error: neither rg nor grep is available to search the vault");
  process.exit(1);
}

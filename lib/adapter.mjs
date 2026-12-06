import { execSync } from "node:child_process";

export function isObsidianRunning() {
  try {
    execSync("obsidian help", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export function runObsidian(args) {
  execSync(`obsidian ${args}`, { stdio: "inherit" });
}

export function obsidianOpen(path) {
  if (isObsidianRunning()) {
    runObsidian(`open "${path}"`);
  } else {
    const editor = process.env.EDITOR || "vi";
    execSync(`${editor} "${path}"`, { stdio: "inherit" });
  }
}

export function obsidianCreate(path) {
  if (isObsidianRunning()) {
    runObsidian(`create "${path}"`);
  } else {
    // File already written by caller; just open it.
    obsidianOpen(path);
  }
}
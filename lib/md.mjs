// Markdown -> ANSI renderer. Zero dependencies; targets 256-color terminals.
// Used by the notes browser pane to preview notes without leaving herdr.

export const C = {
  accent: (s) => `\x1b[38;5;141m${s}\x1b[39m`,
  dim: (s) => `\x1b[38;5;245m${s}\x1b[39m`,
  code: (s) => `\x1b[38;5;114m${s}\x1b[39m`,
  link: (s) => `\x1b[38;5;75m${s}\x1b[39m`,
  bold: (s) => `\x1b[1m${s}\x1b[22m`,
  italic: (s) => `\x1b[3m${s}\x1b[23m`,
  bgCode: (s) => `\x1b[48;5;236m${s}\x1b[49m`,
  reverse: (s) => `\x1b[7m${s}\x1b[27m`,
};

export function visibleLength(s) {
  return s.replace(/\x1b\[[0-9;]*m/g, "").length;
}

// ANSI-aware clip to a visible width; closes any open SGR so color never bleeds.
export function clip(s, width) {
  if (visibleLength(s) <= width) return s;
  let out = "";
  let n = 0;
  let i = 0;
  while (i < s.length && n < width) {
    const m = s.slice(i).match(/^\x1b\[[0-9;]*m/);
    if (m) {
      out += m[0];
      i += m[0].length;
      continue;
    }
    out += s[i];
    i++;
    n++;
  }
  return out + "\x1b[39m\x1b[22m\x1b[23m\x1b[27m\x1b[49m";
}

function padTo(s, w) {
  const n = visibleLength(s);
  return n >= w ? s : s + " ".repeat(w - n);
}

function wrap(line, width) {
  if (width <= 0) return [line];
  if (visibleLength(line) <= width) return [line];
  // word wrap on the plain text, keeping styles naive: wrap only unstyled runs
  const words = line.split(" ");
  const out = [];
  let cur = "";
  for (const word of words) {
    const candidate = cur ? `${cur} ${word}` : word;
    if (visibleLength(candidate) <= width) {
      cur = candidate;
    } else {
      if (cur) out.push(cur);
      cur = word;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function inline(text) {
  let s = text;
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, t) => C.link(t));
  s = s.replace(/\[\[([^\]]+)\]\]/g, (_m, t) => C.accent(t));
  s = s.replace(/`([^`]+)`/g, (_m, t) => C.code(t));
  s = s.replace(/\*\*([^*]+)\*\*/g, (_m, t) => C.bold(t));
  s = s.replace(/__([^_]+)__/g, (_m, t) => C.bold(t));
  s = s.replace(/\*([^*]+)\*/g, (_m, t) => C.italic(t));
  s = s.replace(/_([^_]+)_/g, (_m, t) => C.italic(t));
  return s;
}

// Render markdown source into an array of ANSI-styled lines wrapped to width.
export function renderMarkdown(src, width) {
  let text = src;
  const fm = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  if (fm) text = text.slice(fm[0].length);

  const out = [];
  let inCode = false;
  for (const raw of text.split(/\r?\n/)) {
    if (/^```/.test(raw.trim())) {
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      out.push(C.bgCode(" " + padTo(clip(raw, width - 2), Math.max(0, width - 2))));
      continue;
    }
    if (!raw.trim()) {
      out.push("");
      continue;
    }
    let m;
    if ((m = raw.match(/^(#{1,6})\s+(.*)/))) {
      const level = m[1].length;
      const line = level <= 2 ? C.bold(C.accent(inline(m[2]))) : C.accent(inline(m[2]));
      out.push(...wrap(line, width));
      if (level <= 2) out.push(C.dim("─".repeat(Math.min(width, visibleLength(m[2]) + 1))));
      continue;
    }
    if ((m = raw.match(/^ {0,3}([-_*])(\s*\1){2,}\s*$/))) {
      out.push(C.dim("─".repeat(width)));
      continue;
    }
    if ((m = raw.match(/^&gt;\s?(.*)/)) || (m = raw.match(/^>\s?(.*)/))) {
      out.push(...wrap(C.dim("│ ") + C.dim(inline(m[1])), width));
      continue;
    }
    if ((m = raw.match(/^(\s*)([-*+])\s+\[([ xX])\]\s+(.*)/))) {
      const box = m[3].trim() ? C.code("☑") : C.dim("☐");
      out.push(...wrap(m[1] + box + " " + inline(m[4]), width));
      continue;
    }
    if ((m = raw.match(/^(\s*)([-*+])\s+(.*)/))) {
      out.push(...wrap(m[1] + C.accent("•") + " " + inline(m[3]), width));
      continue;
    }
    if ((m = raw.match(/^(\s*)(\d+)\.\s+(.*)/))) {
      out.push(...wrap(m[1] + C.accent(m[2] + ".") + " " + inline(m[3]), width));
      continue;
    }
    out.push(...wrap(inline(raw), width));
  }
  return out;
}

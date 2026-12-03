// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// What an app still builds by hand that a release gave it a component for
// (RULES R6.16). Every **Apps adopt** paragraph in docs/CHANGES.md names the
// component and carries `find:` patterns, regular expressions in backticks
// that match the hand-rolled version. This greps an app's source for them.
//
//   pnpm adoption ../Nexis                 # every entry in CHANGES.md
//   pnpm adoption ../Nexis --since v0.5.0  # entries added after a tag
//
// family-sync imports `adoptionItems` and puts the same list in the bump PR.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP = new Set(["node_modules", "dist", "build", "target", ".git", ".vite", "coverage", "src-tauri"]);
const EXT = /\.(tsx?|jsx?|css)$/;
const MAX_HITS = 15;

/** Each **Apps adopt** paragraph: its text and its `find:` patterns. */
export function adoptParagraphs(text) {
  const out = [];
  for (const para of text.split(/\n\s*\n/)) {
    const p = para.trim();
    if (!/^\*\*Apps adopt/.test(p)) continue;
    const finds = [...p.matchAll(/find:\s*`([^`]+)`/g)].map((m) => m[1]);
    out.push({ text: p.replace(/\s*\n\s*/g, " "), finds });
  }
  return out;
}

function* sourceFiles(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith(".")) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* sourceFiles(p);
    else if (EXT.test(name) && !/\.test\.[tj]sx?$/.test(name)) yield p;
  }
}

/** `file:line` for every line of the app's src/ that matches one of the patterns. */
export function findCallSites(appDir, finds) {
  const root = existsSync(join(appDir, "src")) ? join(appDir, "src") : appDir;
  const res = finds.map((f) => new RegExp(f));
  const hits = [];
  for (const file of sourceFiles(root)) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (res.some((re) => re.test(line))) hits.push(`${relative(appDir, file).split("\\").join("/")}:${i + 1}`);
    });
  }
  return hits;
}

/** Checklist lines for a bump PR: each adoption, then its call sites in the app. */
export function adoptionItems(changesText, appDir) {
  const items = [];
  for (const { text, finds } of adoptParagraphs(changesText)) {
    items.push(`- [ ] ${text}`);
    if (!finds.length) continue;
    const hits = findCallSites(appDir, finds);
    if (!hits.length) items.push("  - nothing found in this app's source");
    for (const h of hits.slice(0, MAX_HITS)) items.push(`  - [ ] \`${h}\``);
    if (hits.length > MAX_HITS) items.push(`  - …and ${hits.length - MAX_HITS} more`);
  }
  return items;
}

// ── CLI ───────────────────────────────────────────────────────────────────────
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const HERE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const args = process.argv.slice(2);
  const app = args.find((a) => !a.startsWith("--"));
  if (!app) {
    console.error("usage: pnpm adoption <path-to-app> [--since <tag>]");
    process.exit(2);
  }
  const i = args.indexOf("--since");
  let text = readFileSync(join(HERE, "docs/CHANGES.md"), "utf8");
  if (i !== -1) {
    const diff = execFileSync("git", ["diff", "--unified=0", `${args[i + 1]}..HEAD`, "--", "docs/CHANGES.md"], { cwd: HERE, encoding: "utf8" });
    text = diff.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1)).join("\n");
  }
  const items = adoptionItems(text, resolve(app));
  console.log(items.length ? items.join("\n") : "No **Apps adopt** entries.");
}

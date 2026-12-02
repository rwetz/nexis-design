// The family's design rules, as tripwires. Each one exists because the thing
// it forbids already happened somewhere — see docs/PITFALLS.md and Nexis's
// AGENTS.md for the incident behind each.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "..");

function walk(dir: string, exts = [".ts", ".tsx", ".css"]): [string, string][] {
  const out: [string, string][] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, exts));
    else if (exts.some((e) => name.endsWith(e)) && !name.includes(".test.")) out.push([relative(ROOT, p).split("\\").join("/"), readFileSync(p, "utf8")]); // posix paths, so allowlists match on Windows too
  }
  return out;
}

/** The repo's Markdown, minus what is installed, built or vendored. */
function markdown(dir: string): [string, string][] {
  const out: [string, string][] = [];
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".git", "dist", ".claude"].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...markdown(p));
    else if (name.endsWith(".md")) out.push([relative(ROOT, p).split("\\").join("/"), readFileSync(p, "utf8")]);
  }
  return out;
}

/** The text a person reads in a source file: string literals, template text and JSX text, with their line. */
function readableText(rel: string, src: string): [number, string][] {
  const kind = rel.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(rel, src, ts.ScriptTarget.Latest, true, kind);
  const out: [number, string][] = [];
  const visit = (node: ts.Node) => {
    if (node.kind === ts.SyntaxKind.JsxText || ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      out.push([sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, node.getText(sf)]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

const SHIPPED = [...walk(join(ROOT, "src")), ...walk(join(ROOT, "templates"))];
const EVERYTHING = [...SHIPPED, ...walk(join(ROOT, "gallery"))];

function offenders(files: [string, string][], re: RegExp, allow: (rel: string, line: string) => boolean = () => false) {
  const hits: string[] = [];
  for (const [rel, text] of files) {
    text.split("\n").forEach((line, i) => {
      if (re.test(line) && !allow(rel, line)) hits.push(`${rel}:${i + 1}: ${line.trim()}`);
    });
  }
  return hits;
}

describe("design rules", () => {
  it("the icon vendor is imported only by the Icon choke point (Nexis pitfall 18)", () => {
    const hits = EVERYTHING.filter(([rel, src]) => rel !== "src/icon/icon.tsx" && /from\s*["']@phosphor-icons\/react["']/.test(src));
    expect(hits.map(([r]) => r), 'use <Icon name="…" /> — add a name to src/icon/icon.tsx if the idea has none').toEqual([]);
  });

  it("no second icon library sneaks back in", () => {
    const hits = EVERYTHING.filter(([, src]) => /from\s*["'](@hugeicons|lucide-react|react-icons)/.test(src));
    expect(hits.map(([r]) => r)).toEqual([]);
  });

  it("no emoji anywhere (Nexis pitfall 19)", () => {
    expect(offenders(EVERYTHING, /[\p{Emoji_Presentation}️]/u)).toEqual([]);
  });

  it("components and templates use theme tokens, not Tailwind's stock palette", () => {
    // `text-emerald-500` ignores the theme: it is the same green on Aurelian
    // and on Glacier, and it was the commonest raw colour in Nexis. Status
    // colours are `success` / `warning` / `info` / `destructive`, which follow
    // the theme's ANSI roles.
    const STOCK =
      /\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|decoration|shadow)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/;
    expect(offenders(SHIPPED, STOCK)).toEqual([]);
  });

  it("components and templates carry no raw hex colours", () => {
    // Theme files are palettes — that is where hex belongs. Everywhere else a
    // hex literal is a colour that will not change when the theme does.
    const hits = offenders(
      SHIPPED.filter(([rel]) => !rel.startsWith("src/theme/") && !rel.endsWith(".css") && rel !== "src/styles/tokens.ts"),
      /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])/,
      // `#000` inside a mask gradient is alpha, not colour.
      (_rel, line) => /^\s*(\/\/|\*)/.test(line) || /url\(#|href="#|`#\$|"#\/|'#\//.test(line) || /gradient\(.*#000/.test(line),
    );
    expect(hits).toEqual([]);
  });

  it("text below 14px uses a type-scale step, not raw pixels (Nexis pitfall 18)", () => {
    // Nexis drifted to ~1,450 hand-picked `text-[Npx]` sizes across eleven
    // values from 8px to 13px, half-pixels included, so adjacent rows never
    // matched. Use text-micro (10) / text-caption (11) / text-ui (12) /
    // text-body (13). Display sizes of 14px and up are deliberate one-offs.
    const RAW = /text-\[(?:\d|1[0-3])(?:\.\d+)?px\]/;
    expect(offenders(EVERYTHING, RAW)).toEqual([]);
  });

  it("one UI face: no display face or font-heading (RULES R1.1)", () => {
    // Space Grotesk was the family's display face and was illegible below
    // ~13px, so every app had to know where it was allowed. Inter at
    // text-lg/600 is the title now.
    expect(offenders(EVERYTHING, /\bfont-heading\b|Space Grotesk/)).toEqual([]);
  });

  it("numbers are the sans with tabular-nums, never mono (RULES R1.2)", () => {
    // Mono numbers read as code and widen every readout; Press's slider
    // values were the complaint. Mono is for code, paths and ids.
    expect(offenders(EVERYTHING, /font-mono[^"'`]*tabular-nums|tabular-nums[^"'`]*font-mono/)).toEqual([]);
  });

  it("sizes come from the type list (RULES R1.4)", () => {
    // micro 10 · caption 11 · ui 12 · body 13 · sm 14 · lg 18 · 2xl 24. text-xs
    // duplicated text-ui under another name, and text-base / text-xl / 3xl+
    // were one-off sizes between the steps.
    expect(offenders(EVERYTHING, /(?<![\w-])text-(?:xs|base|xl|[3-9]xl)\b|text-\[[\d.]+(?:px|rem|em)\]/)).toEqual([]);
  });

  it("weights are 400, 500 or 600 (RULES R1.5)", () => {
    expect(offenders(EVERYTHING, /\bfont-(?:thin|extralight|light|bold|extrabold|black)\b/)).toEqual([]);
  });

  it("menus open beside their trigger, never over it (RULES R5.1)", () => {
    // item-aligned centres a select's list on the current option, so it
    // opened up, down or across its own trigger depending on the value.
    expect(offenders(EVERYTHING, /position=["']item-aligned["']/)).toEqual([]);
    const select = readFileSync(join(ROOT, "src/components/ui/select.tsx"), "utf8");
    expect(select).toMatch(/position = "popper"/);
  });

  it("the accent marks the primary action, focus and live progress, not selection (RULES R6.2, R6.3)", () => {
    // Selected tabs, rows, cards and nav items wore coral rings, tints and
    // bars, so the accent stopped meaning "do this". Selection is bg-muted
    // and full-strength text. Badge's brand variant and the brand button's
    // own hover are the only tints allowed.
    const TINT = /\b(?:ring|border|outline)-brand\b|\bbg-brand\/\d+|inset_[^\]]*var\(--brand\)/;
    expect(offenders(SHIPPED, TINT, (rel) => rel === "src/components/ui/badge.tsx" || rel === "src/components/ui/button.tsx")).toEqual([]);
  });

  it("no rainbow, aurora or gradient text in the family (RULES R6.4)", () => {
    expect(offenders(EVERYTHING, /(?:rainbow|aurora)[- ]text|text[- ](?:rainbow|aurora)|bg-clip-text/i, (_rel, line) => /^\s*(\/\/|\*)/.test(line))).toEqual([]);
  });

  it("layout keeps to the 4px grid: no half steps in templates (RULES R3.1)", () => {
    // Half steps (6px, 10px) belong inside a control's own markup; layout
    // that uses them drifts off the grid one call site at a time.
    const HALF = /(?<![\w-])-?(?:p[xytblr]?|m[xytblr]?|gap(?:-[xy])?)-\d+\.5\b/;
    expect(offenders(walk(join(ROOT, "templates"), [".tsx"]), HALF)).toEqual([]);
  });

  it("no em dashes in text a person reads (strings, JSX text, docs)", () => {
    // The family's copy rule (AGENTS.md rule 13). Comments are exempt, so
    // code is parsed and only string literals, template text and JSX text
    // are checked; Markdown is checked whole, code blocks included, since
    // diagrams and trees in docs render as text too.
    const EM = "—";
    const hits: string[] = [];
    for (const [rel, src] of EVERYTHING) {
      if (!/\.tsx?$/.test(rel) || !src.includes(EM)) continue;
      for (const [line, text] of readableText(rel, src)) {
        if (text.includes(EM)) hits.push(`${rel}:${line}: ${text.trim().slice(0, 80)}`);
      }
    }
    for (const [rel, src] of markdown(ROOT)) {
      src.split("\n").forEach((line, i) => {
        if (line.includes(EM)) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 80)}`);
      });
    }
    // The scaffold writes files a person reads (AGENTS.md, README, code), so
    // the whole script is checked, comments included (SCAFFOLD-ISSUES 5).
    readFileSync(join(ROOT, "scripts/new-app.sh"), "utf8").split("\n").forEach((line, i) => {
      if (line.includes(EM)) hits.push(`scripts/new-app.sh:${i + 1}: ${line.trim().slice(0, 80)}`);
    });
    expect(hits, "use a colon, comma, parentheses, a period, a middle dot or an en dash (AGENTS.md rule 13)").toEqual([]);
  });

  it("copy says it plainly: no hype words or machine-written framings (RULES R10.2)", () => {
    // Synthetic profundity, action-explaining and AI-splaining are mostly a
    // review item, but their tell-tale words are not. Checked in what ships
    // and what the scaffold writes; the gallery's Rules page is exempt, since
    // its Don't examples break rules on purpose.
    const HYPE =
      /\b(seamless(ly)?|effortless(ly)?|supercharge[sd]?|game[- ]chang(er|ing)|unlock(s|ing)?|elevate[sd]?|delve[sd]?|dive in|deep dive|journey|robust|powerful|revolutioni[sz]e[sd]?|cutting[- ]edge|next[- ]level|in other words|simply put|it'?s not just|let'?s (dive|explore|get started|take a look))\b/i;
    const hits: string[] = [];
    for (const [rel, src] of EVERYTHING) {
      if (!/\.tsx?$/.test(rel) || rel.endsWith("gallery/pages/rules.tsx")) continue;
      for (const [line, text] of readableText(rel, src)) {
        const m = text.match(HYPE);
        if (m) hits.push(`${rel}:${line}: "${m[0]}" in ${text.trim().slice(0, 70)}`);
      }
    }
    readFileSync(join(ROOT, "scripts/new-app.sh"), "utf8").split("\n").forEach((line, i) => {
      const m = line.match(HYPE);
      if (m) hits.push(`scripts/new-app.sh:${i + 1}: "${m[0]}"`);
    });
    expect(hits, "say the fact plainly (RULES R10.2)").toEqual([]);
  });

  it("state is not copied into state by an effect (RULES R14.3)", () => {
    // `useEffect(() => setX(...), [y])` and `useEffect(() => { if (c) setX(...) }, [y])`
    // render once with stale state and then again. Derive the value while
    // rendering, key the state to what it depends on, or set it in the event
    // handler that changed `y`. Effects that subscribe to something outside
    // React (timers, observers, the window) are fine and do not match.
    const ONE_LINER = /useEffect\(\(\) => set[A-Z]/;
    const GUARDED = /useEffect\(\(\) => \{\s*if \([^)]*\) set[A-Z]\w*\([^;]*\);\s*\}, \[/;
    const hits: string[] = [];
    for (const [rel, src] of SHIPPED) {
      if (ONE_LINER.test(src) || GUARDED.test(src)) hits.push(rel);
    }
    expect(hits).toEqual([]);
  });

  it("indeterminate progress is the house loader; nothing uses animate-spin", () => {
    // `<Spinner>` is the heptagram loader and `.nexis-spin` a smooth turn on
    // --loader-cadence; animate-spin
    // is the stock sweep every shadcn app has.
    expect(offenders(SHIPPED, /\banimate-spin\b/, (_r, line) => /^\s*(\/\/|\*)/.test(line))).toEqual([]);
  });

  it("motion components use `m`, never `motion.*` (LazyMotion strict)", () => {
    expect(offenders(SHIPPED, /<motion\.[a-z]/)).toEqual([]);
  });

  it("nested corners are concentric: a menu's items are its radius minus its padding (RULES R3.6)", () => {
    // Menus are rounded-3xl with p-1.5, so their items are rounded-menu-item;
    // a bare radius on an item makes its curve rounder than the menu's.
    for (const f of ["dropdown-menu", "context-menu", "menubar"]) {
      const src = readFileSync(join(ROOT, `src/components/ui/${f}.tsx`), "utf8");
      expect(src, f).toMatch(/rounded-3xl bg-popover p-1\.5/);
      expect(src, f).not.toMatch(/\brounded-(?:xl|2xl)\b/);
    }
    const css = readFileSync(join(ROOT, "src/styles/globals.css"), "utf8");
    expect(css).toMatch(/--radius-menu-item: calc\(var\(--radius-3xl\) - 0\.375rem\)/);
    expect(css).toMatch(/--radius-palette-item: calc\(var\(--radius-4xl\) - 0\.625rem\)/);
  });

  it("hairlines are alpha, not solid, so they read the same on every surface (RULES R6.7)", () => {
    const css = readFileSync(join(ROOT, "src/styles/globals.css"), "utf8");
    const solid = [...css.matchAll(/^\s*--(border|input|sidebar-border):\s*oklch\(([^)]*)\);/gm)].filter((m) => !m[2].includes("/"));
    expect(solid.map((m) => m[0].trim())).toEqual([]);
  });

  it("gradients interpolate in OKLCH (RULES R6.8)", () => {
    const hits: string[] = [];
    for (const [rel, text] of walk(join(ROOT, "src/styles"), [".css"])) {
      const lines = text.split(/\r?\n/);
      lines.forEach((line, i) => {
        // The method can sit on the next line of a multi-line gradient.
        if (!/-gradient\(/.test(line) || /\bin oklch\b/.test(line + (lines[i + 1] ?? ""))) return;
        if (lines.slice(Math.max(0, i - 3), i).some((l) => l.includes("oklab fallback"))) return;
        hits.push(`${rel}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it("nothing near glass blends: it switches off the backdrop filter (RULES R6.14)", () => {
    const glass = [...walk(join(ROOT, "src/components/ui")), ...walk(join(ROOT, "src/styles"), [".css"]), ...walk(join(ROOT, "src/lib"))].filter(
      ([rel]) => /glass/.test(rel),
    );
    expect(offenders(glass, /mix-blend|mix-blend-mode|\bmix-blend-/, (_rel, line) => /^\s*(\/\/|\*|-)/.test(line))).toEqual([]);
  });

  it("high-contrast tokens are declared on body, where they beat inline theme vars", () => {
    const css = readFileSync(join(ROOT, "src/styles/globals.css"), "utf8");
    expect(css).toMatch(/html\[data-contrast="high"\] body \{[^}]*--muted-foreground:/);
    expect(css).not.toMatch(/html\[data-contrast="high"\]\s*\{[^}]*--[a-z-]+:/);
  });

  it("globals.css scans the package's own components (@source)", () => {
    // Without it, a consumer's Tailwind never sees the component classes
    // and every component renders unstyled.
    const css = readFileSync(join(ROOT, "src/styles/globals.css"), "utf8");
    expect(css).toMatch(/@source\s+"\.\.\/";/);
  });

  it("every component module is exported from the package root", () => {
    const index = readFileSync(join(ROOT, "src/index.ts"), "utf8");
    const missing = readdirSync(join(ROOT, "src/components/ui"))
      .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
      .map((f) => f.replace(/\.tsx$/, ""))
      .filter((m) => !index.includes(`./components/ui/${m}"`));
    expect(missing).toEqual([]);
  });

  it("the woven heptagram is drawn at 20px or more (RULES R17.5)", () => {
    // Below lg its weave closes into a blur; the line form, "nexis", is the
    // small one. No size means sm (14), so a bare use is caught too.
    const BIG = /\bsize=(?:["'](?:lg|xl)["']|\{(?:[2-9]\d|\d{3,})\})/;
    expect(
      offenders(EVERYTHING, /name=["']nexis-woven["']/, (_rel, line) => /^\s*(\/\/|\*)/.test(line) || BIG.test(line)),
    ).toEqual([]);
  });

  it("every template opens a command palette and draws a title bar", () => {
    for (const [rel, src] of walk(join(ROOT, "templates"), [".tsx"])) {
      expect(src, `${rel}: title bar`).toMatch(/<TitleBar\b/);
      if (!rel.endsWith("wizard.tsx")) expect(src, `${rel}: command palette`).toMatch(/<CommandPalette\b/);
    }
  });
});

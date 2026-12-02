// Gallery scaffolding: the docs page, the Preview / Code example block, props
// tables and the page footer. Not part of the package.
import * as React from "react";
import { Button, cn, Icon, Segmented } from "@nexis/design";
import PROPS from "virtual:gallery-props";
import type { PropRow } from "./props-plugin";

// ── Where a page sits, for its overline and footer ───────────────────────────

export type DocLink = { id: string; label: string };
export type DocNav = { route: string; section?: string; prev?: DocLink; next?: DocLink; go: (id: string) => void };
export const DocContext = React.createContext<DocNav | null>(null);

// Every page's own source, so an example can show the code that draws it.
const SOURCES = import.meta.glob<string>("./pages/*.tsx", { query: "?raw", import: "default", eager: true });

// ── Page ─────────────────────────────────────────────────────────────────────

export function Page({
  title,
  lede,
  children,
  className,
}: {
  title: string;
  lede?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const nav = React.useContext(DocContext);
  return (
    <article className={cn("mx-auto flex w-full max-w-[1040px] flex-col gap-12 px-10 pt-12 pb-10", className)}>
      {title && (
        <header className="flex flex-col gap-3">
          {nav?.section && <span className="text-ui font-medium text-muted-foreground">{nav.section}</span>}
          <h1 className="text-2xl leading-tight font-semibold tracking-tight">{title}</h1>
          {lede && <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">{lede}</p>}
        </header>
      )}
      {children}
      {nav && (nav.prev || nav.next) && <PageFooter nav={nav} />}
    </article>
  );
}

function PageFooter({ nav }: { nav: DocNav }) {
  return (
    <nav aria-label="Pages" className="mt-6 grid grid-cols-2 gap-4 border-t border-border/60 pt-6">
      {nav.prev ? <FooterLink link={nav.prev} dir="prev" go={nav.go} /> : <span />}
      {nav.next && <FooterLink link={nav.next} dir="next" go={nav.go} />}
    </nav>
  );
}

function FooterLink({ link, dir, go }: { link: DocLink; dir: "prev" | "next"; go: (id: string) => void }) {
  const next = dir === "next";
  return (
    <button
      type="button"
      onClick={() => go(link.id)}
      className={cn(
        "group flex flex-col gap-1 rounded-xl px-3 py-2 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40",
        next ? "col-start-2 items-end text-right" : "items-start text-left",
      )}
    >
      <span className="text-ui text-muted-foreground">{next ? "Next" : "Previous"}</span>
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {!next && <Icon name="arrow-right" className="rotate-180 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />}
        {link.label}
        {next && <Icon name="arrow-right" className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />}
      </span>
    </button>
  );
}

// ── Example block ────────────────────────────────────────────────────────────

type View = "preview" | "code" | "props";

export function Demo({
  title,
  meta,
  children,
  className,
  bodyClassName,
  flush,
  actions,
  props,
}: {
  title: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  flush?: boolean;
  actions?: React.ReactNode;
  /** The component(s) whose props table follows the example. Defaults to the one the title names. */
  props?: string | readonly string[] | false;
}) {
  const nav = React.useContext(DocContext);
  const [view, setView] = React.useState<View>("preview");
  const code = React.useMemo(() => (nav ? exampleSource(nav.route, title) : undefined), [nav, title]);
  const used = React.useMemo(() => (code ? usedComponents(code) : []), [code]);
  const primary = props === false ? [] : props ? [props].flat() : titleComponent(title);

  const segments = [
    { id: "preview" as const, label: "Preview" },
    ...(code ? [{ id: "code" as const, label: "Code" }] : []),
    ...(used.length ? [{ id: "props" as const, label: "Props" }] : []),
  ];

  return (
    <section className={cn("flex min-w-0 flex-col gap-4", className)}>
      <header className="flex min-w-0 items-baseline gap-3">
        <h2 className="truncate text-lg font-semibold tracking-tight">{title}</h2>
        {meta !== undefined && <span className="truncate text-ui text-muted-foreground">{meta}</span>}
      </header>
      <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-card text-card-foreground ring-1 ring-foreground/6 dark:ring-foreground/10">
        {(segments.length > 1 || actions) && (
          <div className="flex h-12 shrink-0 items-center gap-3 border-b border-border/60 px-3">
            {segments.length > 1 && <Segmented size="sm" label={`${title} view`} value={view} onChange={setView} segments={segments} />}
            <span className="flex-1" />
            {view === "code" && code ? <CopyButton text={code} /> : view === "preview" && actions}
          </div>
        )}
        {/* Hidden, not unmounted, so a demo keeps its state across Code and back. */}
        <div hidden={view !== "preview"} className="min-h-0 flex-1">
          <div className={cn("flex h-full flex-col gap-4", flush ? "" : "p-6", bodyClassName)}>{children}</div>
        </div>
        {view === "code" && code && <CodeView code={code} />}
        {view === "props" && (
          <div className="flex flex-col gap-6 p-6">
            {used.map((name) => (
              <div key={name} className="flex flex-col gap-2">
                <h3 className="font-mono text-ui font-medium">{name}</h3>
                <PropsTable rows={PROPS[name]!} />
              </div>
            ))}
          </div>
        )}
      </div>
      {primary.map((name) =>
        PROPS[name] ? (
          <div key={name} className="mt-2 flex flex-col gap-3">
            <h3 className="text-sm font-medium">
              {primary.length > 1 ? <span className="font-mono">{name}</span> : "Props"}
            </h3>
            <PropsTable rows={PROPS[name]} />
          </div>
        ) : null,
      )}
    </section>
  );
}

export function Row({ label, children, className }: { label?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-ui font-medium text-muted-foreground">{label}</span>}
      <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>
    </div>
  );
}

export function Grid({ cols = 2, children, className }: { cols?: 1 | 2 | 3 | 4; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid gap-x-6 gap-y-12",
        cols === 2 && "lg:grid-cols-2",
        cols === 3 && "lg:grid-cols-3",
        cols === 4 && "md:grid-cols-2 xl:grid-cols-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ── Props table ──────────────────────────────────────────────────────────────

export function PropsTable({ rows }: { rows: readonly PropRow[] }) {
  // A container query, not a breakpoint: the same table sits in a full-width
  // section and in one column of a grid, and stacks when its own box is narrow.
  return (
    <div className="@container overflow-hidden rounded-xl ring-1 ring-foreground/6 dark:ring-foreground/10">
      <div role="table" className="flex flex-col">
        <div role="row" className="hidden grid-cols-[38%_1fr_18%] bg-muted/50 text-ui font-medium text-muted-foreground @xl:grid">
          <span role="columnheader" className="px-4 py-2.5">Prop</span>
          <span role="columnheader" className="px-4 py-2.5">Type</span>
          <span role="columnheader" className="px-4 py-2.5">Default</span>
        </div>
        {rows.map((r) => (
          <div key={r.name} role="row" className="grid gap-1.5 border-t border-border/60 px-4 py-3 nth-2:border-t-0 @xl:grid-cols-[38%_1fr_18%] @xl:gap-0 @xl:px-0 @xl:nth-2:border-t">
            <div role="cell" className="min-w-0 @xl:px-4">
              <div className="flex flex-wrap items-center gap-2">
                <Chip>{r.name}</Chip>
                {r.required && <span className="text-micro text-muted-foreground uppercase">required</span>}
                {r.default && (
                  <span className="text-ui text-muted-foreground @xl:hidden">
                    = <Chip>{r.default}</Chip>
                  </span>
                )}
              </div>
              {r.description && <p className="mt-1.5 text-body leading-relaxed text-muted-foreground">{r.description}</p>}
            </div>
            <div role="cell" className="min-w-0 font-mono text-ui leading-relaxed break-words text-muted-foreground @xl:px-4">
              {r.type}
            </div>
            <div role="cell" className="hidden min-w-0 @xl:block @xl:px-4">
              {r.default ? <Chip>{r.default}</Chip> : <span className="text-ui text-muted-foreground/60">-</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-ui break-all text-foreground">{children}</code>;
}

// ── Code ─────────────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={() => {
        void navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      <Icon name={done ? "check" : "copy"} />
      {done ? "Copied" : "Copy"}
    </Button>
  );
}

function CodeView({ code }: { code: string }) {
  return (
    <pre className="nexis-scrollbar max-h-[560px] overflow-auto p-6 font-mono text-ui leading-relaxed">
      <code>{highlight(code)}</code>
    </pre>
  );
}

const TOKEN =
  /(\{\/\*[\s\S]*?\*\/\}|\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?)([A-Za-z][\w.]*)|\b([a-zA-Z][\w-]*)(?==)|\b(import|from|const|let|return|new|function|export|type)\b|\b(true|false|null|undefined)\b|\b(\d+(?:\.\d+)?)\b|([{}()[\]<>/=,;])/g;

function highlight(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of code.matchAll(TOKEN)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [all, comment, str, open, tag, attr, kw, atom, num, punct] = m;
    const span = (cls: string, text: string) => <span key={k++} className={cls}>{text}</span>;
    if (comment) out.push(span("tok-comment", comment));
    else if (str) out.push(span("tok-string", str));
    else if (open && tag) out.push(span("tok-punctuation", open), span(/^[A-Z]/.test(tag) ? "tok-typeName" : "tok-tagName", tag));
    else if (attr) out.push(span("tok-attributeName", attr));
    else if (kw) out.push(span("tok-keyword", kw));
    else if (atom) out.push(span("tok-bool", atom));
    else if (num) out.push(span("tok-number", num));
    else if (punct) out.push(span("tok-punctuation", punct));
    else out.push(all);
    last = m.index + all.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

// ── Source lookup ────────────────────────────────────────────────────────────

/** The children of `<Demo title="…">` in a page's source, with the imports they use. */
function exampleSource(route: string, title: string): string | undefined {
  const src = SOURCES[`./pages/${route}.tsx`];
  if (!src) return;
  let i = 0;
  while ((i = src.indexOf("<Demo", i)) !== -1) {
    if (!/\s/.test(src[i + 5] ?? "")) {
      i += 5;
      continue;
    }
    const end = tagEnd(src, i);
    if (end < 0) return;
    const head = src.slice(i, end);
    const m = head.match(/\btitle=(?:"([^"]*)"|\{["'`]([^"'`]*)["'`]\})/);
    if (m && (m[1] ?? m[2]) === title && src[end - 1] !== "/") {
      const close = src.indexOf("</Demo>", end);
      if (close < 0) return;
      const body = dedent(src.slice(end + 1, close));
      const imports = importsOf(src).filter((n) => new RegExp(`\\b${n}\\b`).test(body));
      return imports.length ? `import { ${imports.join(", ")} } from "@nexis/design";\n\n${body}` : body;
    }
    i = end;
  }
}

/** Index of the `>` that closes the JSX opening tag starting at `from`. */
function tagEnd(src: string, from: number): number {
  let depth = 0;
  let quote = "";
  for (let j = from; j < src.length; j++) {
    const ch = src[j]!;
    if (quote) {
      if (ch === "\\") j++;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === ">" && depth === 0) return j;
  }
  return -1;
}

function dedent(text: string): string {
  const lines = text.replace(/^\s*\n/, "").replace(/\n\s*$/, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}

function importsOf(src: string): string[] {
  const m = src.match(/import\s*\{([^}]*)\}\s*from\s*"@nexis\/design"/);
  if (!m) return [];
  return m[1]!
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("type "));
}

/** Package components the example draws, in the order they first appear. */
function usedComponents(code: string): string[] {
  const seen = new Set<string>();
  for (const m of code.matchAll(/<([A-Z]\w*)/g)) if (PROPS[m[1]!]) seen.add(m[1]!);
  return [...seen];
}

const TITLE_ALIASES: Record<string, string> = {
  sidebar: "SidebarNav",
  donut: "DonutChart",
  sparklines: "Sparkline",
  "proportion bar": "ProportionBar",
  "gliding rail": "GlidingTabs",
  "run live": "RunLive",
  "settings tree": "SettingsTree",
  "empty state": "Empty",
};

/** "Line chart" names LineChart, "Avatars" names Avatar; a title that names no component returns none. */
function titleComponent(title: string): string[] {
  const t = title.toLowerCase();
  if (TITLE_ALIASES[t]) return [TITLE_ALIASES[t]];
  const key = t.replace(/[^a-z]/g, "");
  const names = Object.keys(PROPS);
  const hit = names.find((n) => n.toLowerCase() === key) ?? names.find((n) => n.toLowerCase() === key.replace(/s$/, ""));
  return hit ? [hit] : [];
}

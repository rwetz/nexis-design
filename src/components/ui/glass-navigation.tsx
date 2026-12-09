// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Getting around on liquid glass: a floating sidebar and a spotlight search.
 * The tab bar is in glass-controls, next to the segmented control it is
 * made from.
 */
import * as React from "react";
import { Dialog as DI } from "radix-ui";
import { Icon, type IconName } from "../../icon/icon";
import { rankItems } from "../../lib/fuzzy";
import { cn } from "../../lib/utils";
import { GlassPanel } from "./glass-menus";

// ── Sidebar ────────────────────────────────────────────────────────────────

export type GlassSidebarItem<Id extends string> = { id: Id; label: string; icon?: IconName; /** A count at the row's end. */ meta?: React.ReactNode };
export type GlassSidebarSection<Id extends string> = { title?: string; items: readonly GlassSidebarItem<Id>[] };

/**
 * A sidebar that floats over the content as a glass panel, inset from the
 * window's edge, so a hero or a canvas runs under it.
 */
export function GlassSidebar<Id extends string>({
  sections,
  value,
  onChange,
  label = "Sidebar",
  header,
  footer,
  className,
}: {
  sections: readonly GlassSidebarSection<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  label?: string;
  /** Above the sections: a title, an account, a search field. */
  header?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <GlassPanel variant="regular" className={cn("flex w-56 flex-col gap-1 overflow-y-auto rounded-3xl p-2 animate-none", className)}>
      {header}
      <nav aria-label={label} className="flex flex-col gap-3">
        {sections.map((section, index) => (
          <div key={section.title ?? index} className="flex flex-col gap-0.5">
            {section.title && <span className="px-3 pt-1 pb-1 text-caption font-medium text-foreground/60">{section.title}</span>}
            {section.items.map((item) => {
              const on = item.id === value;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => onChange(item.id)}
                  className={cn(
                    "flex h-8 items-center gap-2.5 rounded-xl px-3 text-sm font-medium outline-none select-none",
                    "transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/60",
                    on ? "bg-(--glass-selection) text-foreground" : "text-foreground/75 hover:bg-(--glass-selection) hover:text-foreground",
                  )}
                >
                  {item.icon && <Icon name={item.icon} className={on ? "text-primary" : undefined} />}
                  <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                  {item.meta !== undefined && <span className="text-ui text-foreground/60 tabular-nums">{item.meta}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      {footer && <div className="mt-auto pt-2">{footer}</div>}
    </GlassPanel>
  );
}

// ── Spotlight ──────────────────────────────────────────────────────────────

export type GlassSpotlightItem = {
  id: string;
  label: string;
  icon?: IconName;
  /** An app's own mark for the item, drawn in place of `icon`. About 16px. */
  glyph?: React.ReactNode;
  /** Heading the item is listed under. */
  group?: string;
  /** Shown at the row's end: a kind, a shortcut. */
  hint?: string;
  /** More words it is found by. */
  keywords?: readonly string[];
};

/** The label with its matched letters drawn in full strength. */
function Matched({ text, indices }: { text: string; indices: readonly number[] }) {
  if (!indices.length) return <>{text}</>;
  const hit = new Set(indices);
  return (
    <>
      {Array.from(text, (letter, i) =>
        hit.has(i) ? (
          <span key={i} className="font-semibold text-foreground">
            {letter}
          </span>
        ) : (
          letter
        ),
      )}
    </>
  );
}

/**
 * A search that opens over everything as one glass panel: a field, and a
 * list under it. Before anything is typed it lists `suggestions` (or every
 * item); as you type it ranks the items as the command palette does (best
 * first, matched letters marked, the best match's group on top). The panel
 * only grows while it is open, so it does not jump as the list changes.
 * Arrow keys move, Enter picks.
 */
export function GlassSpotlight({
  open,
  onOpenChange,
  items,
  suggestions,
  onSelect,
  placeholder = "Search",
  empty = "Nothing found",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly GlassSpotlightItem[];
  /** Ids of the items to list before anything is typed, in order (recent, frequent). Every item if left out. */
  suggestions?: readonly string[];
  onSelect: (item: GlassSpotlightItem) => void;
  placeholder?: string;
  empty?: React.ReactNode;
}) {
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const list = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const tallest = React.useRef(0);

  const groups = React.useMemo(() => {
    if (!query.trim() && suggestions) {
      const byId = new Map(items.map((item) => [item.id, item]));
      const picked = suggestions.flatMap((id) => byId.get(id) ?? []);
      return rankItems(picked, "");
    }
    return rankItems(items, query);
  }, [items, suggestions, query]);
  const found = React.useMemo(() => groups.flatMap(([, ranked]) => ranked.map((r) => r.item)), [groups]);

  const search = (next: string) => {
    setQuery(next);
    setActive(0);
  };
  // Opened again, it starts empty and at its own height.
  const toggle = (next: boolean) => {
    if (!next) {
      search("");
      tallest.current = 0;
    }
    onOpenChange(next);
  };
  React.useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);
  // Grow only: hold the tallest height the panel has had since it opened.
  React.useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    element.style.minHeight = "";
    tallest.current = Math.max(tallest.current, element.offsetHeight);
    element.style.minHeight = `${tallest.current}px`;
  }, [found, open]);

  const pick = (item: GlassSpotlightItem | undefined) => {
    if (!item) return;
    onSelect(item);
    toggle(false);
  };

  let index = -1;
  return (
    <DI.Root open={open} onOpenChange={toggle}>
      <DI.Portal>
        <DI.Overlay className="fixed inset-0 z-50 bg-black/20 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DI.Content
          aria-describedby={undefined}
          className="fixed top-[18%] left-1/2 z-50 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 outline-none animate-in zoom-in-95 duration-200 ease-(--ease-enter)"
        >
          <DI.Title className="sr-only">{placeholder}</DI.Title>
          {/* A big pane of text over a page that moves as you type: it frosts, and
              does not bend (a bend this size held a page to about 30 fps). */}
          <GlassPanel ref={panel} bend={false} data-spotlight-panel="" className="flex max-h-[60vh] flex-col overflow-hidden rounded-3xl">
            <label className="flex h-14 shrink-0 items-center gap-3 px-5">
              <Icon name="search" size="md" className="text-foreground/60" />
              <input
                autoFocus
                value={query}
                placeholder={placeholder}
                onChange={(event) => search(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    const step = event.key === "ArrowDown" ? 1 : -1;
                    setActive((at) => (found.length ? (at + step + found.length) % found.length : 0));
                  } else if (event.key === "Enter") {
                    event.preventDefault();
                    pick(found[active]);
                  }
                }}
                role="combobox"
                aria-expanded
                aria-controls="glass-spotlight-results"
                aria-activedescendant={found[active] ? `glass-spotlight-${found[active].id}` : undefined}
                className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-foreground/50"
              />
            </label>
            <div
              ref={list}
              id="glass-spotlight-results"
              role="listbox"
              className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto p-1.5", (found.length > 0 || query) && "border-t border-(--glass-edge)")}
            >
              {found.length === 0 && query && <div className="px-4 py-6 text-center text-sm text-foreground/60">{empty}</div>}
              {groups.map(([group, ranked]) => (
                <div key={group || "_"} role="group" aria-label={group || undefined}>
                  {group && <div className="px-3 pt-2 pb-1 text-caption font-medium text-foreground/60">{group}</div>}
                  {ranked.map(({ item, indices }) => {
                    const at = ++index;
                    return (
                      <div
                        key={item.id}
                        id={`glass-spotlight-${item.id}`}
                        role="option"
                        aria-selected={at === active}
                        data-index={at}
                        onPointerMove={() => setActive(at)}
                        onClick={() => pick(item)}
                        className={cn(
                          "flex h-10 cursor-default items-center gap-3 rounded-xl px-3 text-sm font-medium select-none",
                          at === active && "bg-(--glass-selection)",
                        )}
                      >
                        {item.glyph ? (
                          <span aria-hidden className="flex size-4 shrink-0 items-center justify-center text-foreground/75">
                            {item.glyph}
                          </span>
                        ) : (
                          item.icon && <Icon name={item.icon} className="text-foreground/75" />
                        )}
                        <span className={cn("min-w-0 flex-1 truncate", query.trim() && "text-foreground/75")}>
                          <Matched text={item.label} indices={indices} />
                        </span>
                        {item.hint && <span className="text-ui text-foreground/60">{item.hint}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </GlassPanel>
        </DI.Content>
      </DI.Portal>
    </DI.Root>
  );
}

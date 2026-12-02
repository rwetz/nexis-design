// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Showing more on liquid glass: an accordion, an action sheet that rises from
 * the bottom, and a breadcrumb path.
 */
import * as React from "react";
import { Accordion as AC, Dialog as DI } from "radix-ui";
import { Icon, type IconName } from "../../icon/icon";
import { cn } from "../../lib/utils";
import { GlassPanel } from "./glass-menus";
import { LiquidGlass } from "./liquid-glass";

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/60";

// ── Accordion ──────────────────────────────────────────────────────────────

export type GlassAccordionItem = { id: string; title: React.ReactNode; icon?: IconName; content: React.ReactNode };

/** Sections on one glass panel that open in place; one at a time unless `multiple`. */
export function GlassAccordion({
  items,
  defaultOpen,
  multiple = false,
  className,
}: {
  items: readonly GlassAccordionItem[];
  /** The id (or ids, with `multiple`) open at first. */
  defaultOpen?: string | string[];
  multiple?: boolean;
  className?: string;
}) {
  const rows = items.map((item) => (
    <AC.Item key={item.id} value={item.id} className="border-b border-(--glass-edge) last:border-b-0">
      <AC.Header className="flex">
        <AC.Trigger
          className={cn(
            "group/glass-accordion flex h-12 flex-1 items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold select-none",
            "transition-colors duration-150 hover:bg-(--glass-selection)",
            FOCUS,
          )}
        >
          {item.icon && <Icon name={item.icon} className="text-foreground/75" />}
          <span className="min-w-0 flex-1 truncate">{item.title}</span>
          <Icon
            name="chevron-down"
            className="text-foreground/60 transition-[rotate] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] group-data-[state=open]/glass-accordion:rotate-180"
          />
        </AC.Trigger>
      </AC.Header>
      <AC.Content className="nexis-collapsible-content">
        <div className="px-3 pt-1 pb-4 text-sm text-foreground/80">{item.content}</div>
      </AC.Content>
    </AC.Item>
  ));
  const look = "block w-full";
  return (
    <LiquidGlass variant="regular" bend data-slot="glass-accordion" className={cn("rounded-3xl p-1.5", className)}>
      {multiple ? (
        <AC.Root type="multiple" defaultValue={typeof defaultOpen === "string" ? [defaultOpen] : defaultOpen} className={look}>
          {rows}
        </AC.Root>
      ) : (
        <AC.Root type="single" collapsible defaultValue={Array.isArray(defaultOpen) ? defaultOpen[0] : defaultOpen} className={look}>
          {rows}
        </AC.Root>
      )}
    </LiquidGlass>
  );
}

// ── Action sheet ───────────────────────────────────────────────────────────

export type GlassAction = { id: string; label: string; icon?: IconName; variant?: "default" | "destructive"; disabled?: boolean };

/**
 * A short list of things to do with something, rising from the bottom: a
 * group of actions, and Cancel apart from them.
 */
export function GlassActionSheet({
  open,
  onOpenChange,
  title,
  message,
  actions,
  onAction,
  cancelLabel = "Cancel",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  message?: React.ReactNode;
  actions: readonly GlassAction[];
  onAction: (action: GlassAction) => void;
  cancelLabel?: string;
}) {
  const row = "flex h-14 w-full items-center justify-center gap-2.5 text-lg font-medium select-none transition-colors duration-150 hover:bg-(--glass-selection) disabled:opacity-50";
  return (
    <DI.Root open={open} onOpenChange={onOpenChange}>
      <DI.Portal>
        <DI.Overlay className="fixed inset-0 z-50 bg-black/25 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DI.Content
          aria-describedby={undefined}
          data-slot="glass-action-sheet"
          className="fixed inset-x-2 bottom-2 z-50 mx-auto flex max-w-sm flex-col gap-2 outline-none animate-in slide-in-from-bottom-10 duration-300 ease-(--ease-enter)"
        >
          <GlassPanel className="flex flex-col overflow-hidden rounded-3xl">
            {title || message ? (
              <div className="flex flex-col items-center gap-0.5 border-b border-(--glass-edge) px-6 py-3.5 text-center">
                <DI.Title className="text-ui font-semibold text-foreground/70">{title ?? "Actions"}</DI.Title>
                {message && <p className="text-ui text-foreground/60">{message}</p>}
              </div>
            ) : (
              <DI.Title className="sr-only">Actions</DI.Title>
            )}
            {actions.map((action, index) => (
              <button
                key={action.id}
                type="button"
                disabled={action.disabled}
                onClick={() => {
                  onAction(action);
                  onOpenChange(false);
                }}
                className={cn(
                  row,
                  FOCUS,
                  "focus-visible:ring-inset",
                  index > 0 && "border-t border-(--glass-edge)",
                  action.variant === "destructive" ? "text-destructive" : "text-primary",
                )}
              >
                {action.icon && <Icon name={action.icon} size="md" />}
                {action.label}
              </button>
            ))}
          </GlassPanel>
          <GlassPanel className="overflow-hidden rounded-3xl">
            <DI.Close className={cn(row, FOCUS, "font-semibold text-primary focus-visible:ring-inset")}>{cancelLabel}</DI.Close>
          </GlassPanel>
        </DI.Content>
      </DI.Portal>
    </DI.Root>
  );
}

// ── Breadcrumb ─────────────────────────────────────────────────────────────

export type GlassCrumb = { id: string; label: string; icon?: IconName };

/** Where you are, as a path on a glass pill. The last crumb is the current place. */
export function GlassBreadcrumb({
  items,
  onSelect,
  label = "Breadcrumb",
  className,
}: {
  items: readonly GlassCrumb[];
  onSelect: (crumb: GlassCrumb) => void;
  label?: string;
  className?: string;
}) {
  return (
    <LiquidGlass className={cn("inline-flex h-9 max-w-full items-center rounded-full px-1", className)}>
      <nav aria-label={label} className="min-w-0">
        <ol className="flex min-w-0 items-center">
          {items.map((crumb, index) => {
            const last = index === items.length - 1;
            return (
              <li key={crumb.id} className={cn("flex min-w-0 items-center", last && "shrink-0")}>
                {index > 0 && <Icon name="chevron-right" size="xs" className="mx-0.5 shrink-0 text-foreground/45" />}
                {last ? (
                  <span aria-current="page" className="flex h-7 items-center gap-1.5 rounded-full bg-(--glass-selection) px-3 text-sm font-semibold">
                    {crumb.icon && <Icon name={crumb.icon} size="sm" />}
                    {crumb.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(crumb)}
                    className={cn(
                      "flex h-7 min-w-0 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-foreground/70 transition-colors duration-150",
                      "hover:bg-(--glass-selection) hover:text-foreground",
                      FOCUS,
                    )}
                  >
                    {crumb.icon && <Icon name={crumb.icon} size="sm" className="shrink-0" />}
                    <span className="truncate">{crumb.label}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </LiquidGlass>
  );
}

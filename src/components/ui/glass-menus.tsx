// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Menus and overlays made of liquid glass: a right-click menu with a row of
 * quick actions on top, a dropdown, a popover and a tooltip. They behave as
 * ContextMenu, DropdownMenu, Popover and Tooltip do (Radix underneath); only
 * the surface changes, so use them where they open over imagery.
 *
 * The glass is an inner panel, not the Radix content itself: the content
 * fades in, and a fading ancestor would cut the panel off from what is
 * behind it while it does.
 */
import * as React from "react";
import { ContextMenu as CM, DropdownMenu as DM, Popover as PO, Tooltip as TT } from "radix-ui";
import { Icon, IconWeightProvider, type IconName } from "../../icon/icon";
import { cn } from "../../lib/utils";
import { glassClasses, useLiquidGlass, type GlassVariant } from "./liquid-glass";

// ── The surface ────────────────────────────────────────────────────────────

const LIFT = "shadow-[inset_0_0_0_0.5px_var(--glass-edge),0_12px_40px_rgb(0_0_0/0.22)]";
// Scale on the positioner (a transform keeps the backdrop), fade on the glass.
const GROW = "outline-none animate-in zoom-in-95 duration-150 ease-(--ease-enter)";

/**
 * The largest panel that bends, in device pixels: about 330 by 330 CSS px at
 * 1.5x density, room for a menu or a context menu. BibleLM timed a 66-book picker (about 1000
 * by 870) bending at 9 to 21 fps on a 1.5x screen.
 */
export const PANEL_BEND_LIMIT = 250_000;

/** A floating glass panel; mounts with its overlay, so it fits as it opens. */
function GlassPanel({
  variant = "regular",
  bend = true,
  className,
  ref,
  ...props
}: React.ComponentProps<"div"> & {
  variant?: GlassVariant;
  /**
   * Bend the backdrop at the rim. On for menus, which are small; off for a
   * large pane of text (GlassSpotlight), where the bend is filtered again on
   * every frame that changes under it and costs more than it shows. Left on,
   * it still stops once the panel is larger than a menu (PANEL_BEND_LIMIT):
   * a book picker, a sheet or a long dialog frosts without it.
   */
  bend?: boolean;
}) {
  const own = React.useRef<HTMLDivElement>(null);
  // A caller's ref gets the element too; the glass keeps its own.
  React.useImperativeHandle(ref, () => own.current!, []);
  // Text sits on it, so a heavy frost; a menu still bends at the rim.
  useLiquidGlass(own, { variant, bend, bendLimit: PANEL_BEND_LIMIT });
  return (
    <div
      ref={own}
      data-slot="glass-panel"
      className={cn(glassClasses(variant), LIFT, "text-foreground animate-in fade-in-0 duration-150", className)}
      {...props}
    />
  );
}

const MENU_PANEL = "max-h-(--glass-menu-height) min-w-52 overflow-x-hidden overflow-y-auto rounded-3xl p-1.5";

const ITEM = cn(
  "group/glass-item relative flex cursor-default items-center gap-2.5 rounded-menu-item px-3 py-2 text-sm font-medium outline-hidden select-none",
  "data-highlighted:bg-(--glass-selection) data-disabled:pointer-events-none data-disabled:opacity-50",
  "data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/15",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
);

const TILE = cn(
  "flex min-w-0 cursor-default flex-col items-center justify-center gap-1.5 rounded-2xl bg-(--glass-selection) px-2 py-3 text-caption font-medium outline-hidden select-none",
  "transition-[background-color,scale] duration-150 data-highlighted:bg-(--glass-clear-active) active:scale-95 motion-reduce:transition-none",
  "data-disabled:pointer-events-none data-disabled:opacity-50 data-[variant=destructive]:text-destructive",
  "[&_svg]:size-5 [&_svg]:shrink-0",
);

type ItemExtras = { icon?: IconName; shortcut?: string; variant?: "default" | "destructive" };

function ItemBody({ icon, shortcut, children }: Omit<ItemExtras, "variant"> & { children?: React.ReactNode }) {
  return (
    <>
      {icon && <Icon name={icon} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut && <span className="ml-auto pl-4 text-ui tracking-widest text-muted-foreground">{shortcut}</span>}
    </>
  );
}

// ── Context menu ───────────────────────────────────────────────────────────

const GlassContextMenu = CM.Root;

function GlassContextMenuTrigger({ className, ...props }: React.ComponentProps<typeof CM.Trigger>) {
  return <CM.Trigger data-slot="glass-context-menu-trigger" className={cn("select-none", className)} {...props} />;
}

/** The right-click menu. Put `GlassContextMenuQuickActions` first for a row of quick actions. */
function GlassContextMenuContent({ className, children, style, ...props }: React.ComponentProps<typeof CM.Content>) {
  return (
    <CM.Portal>
      <CM.Content
        data-slot="glass-context-menu-content"
        className={cn("z-50 origin-(--radix-context-menu-content-transform-origin)", GROW)}
        style={{ "--glass-menu-height": "var(--radix-context-menu-content-available-height)", ...style } as React.CSSProperties}
        {...props}
      >
        <GlassPanel className={cn(MENU_PANEL, className)}>
          <IconWeightProvider weight="bold">{children}</IconWeightProvider>
        </GlassPanel>
      </CM.Content>
    </CM.Portal>
  );
}

/** The row of quick actions at the top of a context menu: copy, share, pin, delete. */
function GlassContextMenuQuickActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="glass-context-menu-quick-actions"
      className={cn("mb-1.5 grid auto-cols-fr grid-flow-col gap-1.5", className)}
      {...props}
    />
  );
}

/** One quick action: an icon over a short label. */
function GlassContextMenuQuickAction({
  icon,
  variant = "default",
  className,
  children,
  ...props
}: React.ComponentProps<typeof CM.Item> & { icon: IconName; variant?: "default" | "destructive" }) {
  return (
    <CM.Item data-slot="glass-context-menu-quick-action" data-variant={variant} className={cn(TILE, className)} {...props}>
      <Icon name={icon} />
      <span className="max-w-full truncate">{children}</span>
    </CM.Item>
  );
}

function GlassContextMenuItem({ icon, shortcut, variant = "default", className, children, ...props }: React.ComponentProps<typeof CM.Item> & ItemExtras) {
  return (
    <CM.Item data-slot="glass-context-menu-item" data-variant={variant} className={cn(ITEM, className)} {...props}>
      <ItemBody icon={icon} shortcut={shortcut}>
        {children}
      </ItemBody>
    </CM.Item>
  );
}

function GlassContextMenuCheckboxItem({ className, children, ...props }: React.ComponentProps<typeof CM.CheckboxItem>) {
  return (
    <CM.CheckboxItem data-slot="glass-context-menu-checkbox-item" className={cn(ITEM, "pr-8", className)} {...props}>
      {children}
      <CM.ItemIndicator className="absolute right-3">
        <Icon name="check" size="sm" />
      </CM.ItemIndicator>
    </CM.CheckboxItem>
  );
}

const GlassContextMenuSub = CM.Sub;

function GlassContextMenuSubTrigger({ icon, className, children, ...props }: React.ComponentProps<typeof CM.SubTrigger> & { icon?: IconName }) {
  return (
    <CM.SubTrigger data-slot="glass-context-menu-sub-trigger" className={cn(ITEM, "data-open:bg-(--glass-selection) data-[state=open]:bg-(--glass-selection)", className)} {...props}>
      <ItemBody icon={icon}>{children}</ItemBody>
      <Icon name="chevron-right" size="sm" className="-mr-1 text-muted-foreground" />
    </CM.SubTrigger>
  );
}

function GlassContextMenuSubContent({ className, children, style, ...props }: React.ComponentProps<typeof CM.SubContent>) {
  return (
    <CM.Portal>
      <CM.SubContent
        data-slot="glass-context-menu-sub-content"
        className={cn("z-50 origin-(--radix-context-menu-content-transform-origin)", GROW)}
        style={{ "--glass-menu-height": "var(--radix-context-menu-content-available-height)", ...style } as React.CSSProperties}
        {...props}
      >
        <GlassPanel className={cn(MENU_PANEL, "min-w-40", className)}>
          <IconWeightProvider weight="bold">{children}</IconWeightProvider>
        </GlassPanel>
      </CM.SubContent>
    </CM.Portal>
  );
}

function GlassContextMenuLabel({ className, ...props }: React.ComponentProps<typeof CM.Label>) {
  return <CM.Label data-slot="glass-context-menu-label" className={cn("px-3 py-2 text-ui text-muted-foreground", className)} {...props} />;
}

function GlassContextMenuSeparator({ className, ...props }: React.ComponentProps<typeof CM.Separator>) {
  return <CM.Separator data-slot="glass-context-menu-separator" className={cn("mx-2 my-1.5 h-px bg-(--glass-edge)", className)} {...props} />;
}

// ── Dropdown menu ──────────────────────────────────────────────────────────

const GlassDropdownMenu = DM.Root;
const GlassDropdownMenuTrigger = DM.Trigger;

function GlassDropdownMenuContent({ className, children, sideOffset = 8, style, ...props }: React.ComponentProps<typeof DM.Content>) {
  return (
    <DM.Portal>
      <DM.Content
        data-slot="glass-dropdown-menu-content"
        sideOffset={sideOffset}
        className={cn("z-50 origin-(--radix-dropdown-menu-content-transform-origin)", GROW)}
        style={{ "--glass-menu-height": "var(--radix-dropdown-menu-content-available-height)", ...style } as React.CSSProperties}
        {...props}
      >
        <GlassPanel className={cn(MENU_PANEL, className)}>
          <IconWeightProvider weight="bold">{children}</IconWeightProvider>
        </GlassPanel>
      </DM.Content>
    </DM.Portal>
  );
}

function GlassDropdownMenuItem({ icon, shortcut, variant = "default", className, children, ...props }: React.ComponentProps<typeof DM.Item> & ItemExtras) {
  return (
    <DM.Item data-slot="glass-dropdown-menu-item" data-variant={variant} className={cn(ITEM, className)} {...props}>
      <ItemBody icon={icon} shortcut={shortcut}>
        {children}
      </ItemBody>
    </DM.Item>
  );
}

function GlassDropdownMenuRadioGroup(props: React.ComponentProps<typeof DM.RadioGroup>) {
  return <DM.RadioGroup data-slot="glass-dropdown-menu-radio-group" {...props} />;
}

function GlassDropdownMenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof DM.RadioItem>) {
  return (
    <DM.RadioItem data-slot="glass-dropdown-menu-radio-item" className={cn(ITEM, "pr-8", className)} {...props}>
      {children}
      <DM.ItemIndicator className="absolute right-3">
        <Icon name="check" size="sm" />
      </DM.ItemIndicator>
    </DM.RadioItem>
  );
}

function GlassDropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof DM.Label>) {
  return <DM.Label data-slot="glass-dropdown-menu-label" className={cn("px-3 py-2 text-ui text-muted-foreground", className)} {...props} />;
}

function GlassDropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof DM.Separator>) {
  return <DM.Separator data-slot="glass-dropdown-menu-separator" className={cn("mx-2 my-1.5 h-px bg-(--glass-edge)", className)} {...props} />;
}

// ── Popover ────────────────────────────────────────────────────────────────

const GlassPopover = PO.Root;
const GlassPopoverTrigger = PO.Trigger;

function GlassPopoverContent({ className, sideOffset = 8, align = "center", children, ...props }: React.ComponentProps<typeof PO.Content>) {
  return (
    <PO.Portal>
      <PO.Content
        data-slot="glass-popover-content"
        sideOffset={sideOffset}
        align={align}
        className={cn("z-50 origin-(--radix-popover-content-transform-origin)", GROW)}
        {...props}
      >
        <GlassPanel className={cn("flex w-72 flex-col gap-3 rounded-3xl p-4 text-sm", className)}>{children}</GlassPanel>
      </PO.Content>
    </PO.Portal>
  );
}

// ── Tooltip ────────────────────────────────────────────────────────────────

/** Glass tooltip content; use it inside the ordinary `Tooltip` and `TooltipTrigger`. */
function GlassTooltipContent({ className, sideOffset = 8, children, ...props }: React.ComponentProps<typeof TT.Content>) {
  return (
    <TT.Portal>
      <TT.Content
        data-slot="glass-tooltip-content"
        sideOffset={sideOffset}
        className={cn("z-50 origin-(--radix-tooltip-content-transform-origin)", GROW)}
        {...props}
      >
        <GlassPanel variant="default" className={cn("inline-flex max-w-xs items-center gap-1.5 rounded-full px-3 py-1.5 text-ui font-medium", className)}>
          {children}
        </GlassPanel>
      </TT.Content>
    </TT.Portal>
  );
}

export {
  GlassPanel,
  GlassContextMenu,
  GlassContextMenuTrigger,
  GlassContextMenuContent,
  GlassContextMenuQuickActions,
  GlassContextMenuQuickAction,
  GlassContextMenuItem,
  GlassContextMenuCheckboxItem,
  GlassContextMenuSub,
  GlassContextMenuSubTrigger,
  GlassContextMenuSubContent,
  GlassContextMenuLabel,
  GlassContextMenuSeparator,
  GlassDropdownMenu,
  GlassDropdownMenuTrigger,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuRadioGroup,
  GlassDropdownMenuRadioItem,
  GlassDropdownMenuLabel,
  GlassDropdownMenuSeparator,
  GlassPopover,
  GlassPopoverTrigger,
  GlassPopoverContent,
  GlassTooltipContent,
};

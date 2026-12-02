// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Larger pieces of liquid glass: a dialog and a sheet (Radix Dialog
 * underneath), a notification banner, filter chips, a stepper, a progress
 * bar and a dock. As with the other glass components, use them where they
 * float over imagery; over plain chrome the ordinary ones read better.
 */
import * as React from "react";
import { Dialog as DI } from "radix-ui";
import { Icon, type IconName } from "../../icon/icon";
import { cn } from "../../lib/utils";
import { GlassPanel } from "./glass-menus";
import { glassClasses, useLiquidGlass, usePressLight } from "./liquid-glass";

const SPRING = "duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none";

// ── Dialog and sheet ───────────────────────────────────────────────────────

const GlassDialog = DI.Root;
const GlassDialogTrigger = DI.Trigger;
const GlassDialogClose = DI.Close;

// A light scrim with no blur of its own: the panel's glass does the work,
// and the art behind stays readable as art.
function Scrim() {
  return (
    <DI.Overlay
      data-slot="glass-dialog-overlay"
      className="fixed inset-0 z-50 bg-black/25 duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
    />
  );
}

/** A centred glass dialog. Give it a `GlassDialogTitle`. */
function GlassDialogContent({ className, children, ...props }: React.ComponentProps<typeof DI.Content>) {
  return (
    <DI.Portal>
      <Scrim />
      <DI.Content
        data-slot="glass-dialog-content"
        className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 outline-none animate-in zoom-in-90 duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)]"
        {...props}
      >
        <GlassPanel className={cn("flex flex-col gap-4 rounded-4xl p-6", className)}>{children}</GlassPanel>
      </DI.Content>
    </DI.Portal>
  );
}

/** A glass sheet that rises from the bottom, or slides in from the right. */
function GlassSheetContent({
  side = "bottom",
  className,
  children,
  ...props
}: React.ComponentProps<typeof DI.Content> & { side?: "bottom" | "right" }) {
  return (
    <DI.Portal>
      <Scrim />
      <DI.Content
        data-slot="glass-sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 outline-none animate-in duration-300 ease-(--ease-enter)",
          side === "bottom" ? "inset-x-2 bottom-2 mx-auto max-w-2xl slide-in-from-bottom-8" : "top-2 right-2 bottom-2 w-[min(24rem,calc(100vw-1rem))] slide-in-from-right-8",
        )}
        {...props}
      >
        <GlassPanel className={cn("flex h-full flex-col gap-4 overflow-y-auto rounded-4xl p-6", className)}>
          {side === "bottom" && <span aria-hidden className="mx-auto -mt-3 mb-1 h-1 w-10 shrink-0 rounded-full bg-(--glass-edge)" />}
          {children}
        </GlassPanel>
      </DI.Content>
    </DI.Portal>
  );
}

function GlassDialogTitle({ className, ...props }: React.ComponentProps<typeof DI.Title>) {
  return <DI.Title data-slot="glass-dialog-title" className={cn("text-lg font-semibold tracking-tight", className)} {...props} />;
}

function GlassDialogDescription({ className, ...props }: React.ComponentProps<typeof DI.Description>) {
  return <DI.Description data-slot="glass-dialog-description" className={cn("text-sm text-foreground/75", className)} {...props} />;
}

function GlassDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="glass-dialog-footer" className={cn("mt-2 flex justify-end gap-2", className)} {...props} />;
}

// ── Notification ───────────────────────────────────────────────────────────

export type GlassNotificationProps = Omit<React.ComponentProps<"div">, "title"> & {
  icon?: IconName;
  /** A picture in place of the icon, such as an avatar or cover art. */
  media?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** When it came, shown at the top right ("now", "2 m"). */
  time?: React.ReactNode;
  /** A button or two under the text. */
  actions?: React.ReactNode;
  /** Shows a close button. */
  onDismiss?: () => void;
};

/** A notification banner on glass, as one drops in over a game or a player. */
function GlassNotification({ icon, media, title, description, time, actions, onDismiss, className, ...props }: GlassNotificationProps) {
  return (
    <GlassPanel
      role="status"
      data-slot="glass-notification"
      className={cn("flex w-[min(24rem,100%)] gap-3 rounded-3xl p-3 pr-4 animate-in slide-in-from-top-4 duration-300 ease-(--ease-enter)", className)}
      {...props}
    >
      {media ?? (icon && (
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Icon name={icon} />
        </span>
      ))}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</span>
          {time && <span className="shrink-0 text-caption text-foreground/60">{time}</span>}
          {onDismiss && (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={onDismiss}
              className="-mr-1 grid size-6 shrink-0 place-items-center self-center rounded-full text-foreground/60 outline-none hover:bg-(--glass-selection) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <Icon name="close" size="sm" />
            </button>
          )}
        </div>
        {description && <p className="line-clamp-2 text-ui text-foreground/75">{description}</p>}
        {actions && <div className="mt-2 flex gap-2">{actions}</div>}
      </div>
    </GlassPanel>
  );
}

// ── Chips ──────────────────────────────────────────────────────────────────

export type GlassChipProps = React.ComponentProps<"button"> & {
  /** Chosen: filled with the primary colour. */
  selected?: boolean;
  icon?: IconName;
};

/** A toggle chip on glass, for filters over a gallery or a map. */
function GlassChip({ selected = false, icon, className, children, ...props }: GlassChipProps) {
  const own = React.useRef<HTMLButtonElement>(null);
  useLiquidGlass(own);
  const press = usePressLight<HTMLButtonElement>();
  return (
    <button
      ref={own}
      type="button"
      aria-pressed={selected}
      data-slot="glass-chip"
      className={cn(
        glassClasses("default"),
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-ui font-medium whitespace-nowrap select-none outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50",
        `transition-[scale,background-color,color] ${SPRING}`,
        selected && "bg-[color-mix(in_oklab,var(--primary)_86%,transparent)] text-primary-foreground",
        press.pressed && "scale-[1.06]",
        className,
      )}
      {...press.props}
      {...props}
    >
      {icon && <Icon name={icon} size="sm" />}
      {children}
    </button>
  );
}

// ── Stepper ────────────────────────────────────────────────────────────────

export type GlassStepperProps = {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name. */
  label: string;
  /** How the value reads; defaults to the number itself. */
  format?: (value: number) => React.ReactNode;
  className?: string;
};

/** A minus and plus around a value, on one glass capsule. */
function GlassStepper({ value, onValueChange, min = -Infinity, max = Infinity, step = 1, label, format = String, className }: GlassStepperProps) {
  const own = React.useRef<HTMLDivElement>(null);
  useLiquidGlass(own);
  const set = (next: number) => onValueChange(Math.min(max, Math.max(min, next)));
  const end = (icon: IconName, name: string, delta: number, disabled: boolean) => (
    <button
      type="button"
      aria-label={`${name} ${label}`}
      disabled={disabled}
      onClick={() => set(value + delta)}
      className={cn(
        "grid size-8 place-items-center rounded-full outline-none select-none hover:bg-(--glass-selection) focus-visible:ring-2 focus-visible:ring-ring/60",
        `transition-[scale,background-color] ${SPRING} active:scale-90 disabled:pointer-events-none disabled:opacity-40`,
      )}
    >
      <Icon name={icon} size="sm" />
    </button>
  );
  return (
    <div
      ref={own}
      role="spinbutton"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={Number.isFinite(min) ? min : undefined}
      aria-valuemax={Number.isFinite(max) ? max : undefined}
      tabIndex={0}
      onKeyDown={(event) => {
        const delta = event.key === "ArrowUp" || event.key === "ArrowRight" ? step : event.key === "ArrowDown" || event.key === "ArrowLeft" ? -step : 0;
        if (!delta) return;
        event.preventDefault();
        set(value + delta);
      }}
      data-slot="glass-stepper"
      className={cn(glassClasses("default"), "inline-flex h-10 items-center gap-1 rounded-full p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60", className)}
    >
      {end("minus", "Decrease", -step, value <= min)}
      <span className="min-w-10 text-center text-sm font-medium tabular-nums">{format(value)}</span>
      {end("add", "Increase", step, value >= max)}
    </div>
  );
}

// ── Progress ───────────────────────────────────────────────────────────────

export type GlassProgressProps = React.ComponentProps<"div"> & {
  /** 0 to 100; leave it out while the amount is unknown. */
  value?: number;
  label?: string;
};

/** A progress bar on the slider's glass track; with no value it sweeps. */
function GlassProgress({ value, label, className, ...props }: GlassProgressProps) {
  const known = value !== undefined;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={known ? Math.round(value) : undefined}
      data-slot="glass-progress"
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-(--glass-selection) shadow-[inset_0_0_0_0.5px_var(--glass-edge)]", className)}
      {...props}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0 rounded-full bg-primary",
          known ? "transition-[width] duration-300 ease-(--ease-enter)" : "w-1/3 animate-[nexis-glass-sweep_1.4s_ease-in-out_infinite] motion-reduce:animate-none",
        )}
        style={known ? { width: `${Math.min(100, Math.max(0, value))}%` } : undefined}
      />
    </div>
  );
}

// ── Dock ───────────────────────────────────────────────────────────────────

export type GlassDockItem<Id extends string> = {
  id: Id;
  label: string;
  icon: IconName;
  /** Shows a dot under it, as for an app that is running. */
  running?: boolean;
};

const DOCK_SIZE = 44;
const DOCK_GROW = 20;
const DOCK_REACH = 110;

/**
 * A row of launchers on a glass shelf that swell toward the pointer, with
 * the name of the one under it shown above. Without a pointer (keyboard,
 * touch, reduced motion) it holds still.
 */
function GlassDock<Id extends string>({
  items,
  onSelect,
  label = "Dock",
  className,
}: {
  items: readonly GlassDockItem<Id>[];
  onSelect?: (id: Id) => void;
  label?: string;
  className?: string;
}) {
  const own = React.useRef<HTMLDivElement>(null);
  const slots = React.useRef(new Map<Id, HTMLButtonElement>());
  const [x, setX] = React.useState<number | null>(null);
  const [hover, setHover] = React.useState<Id | null>(null);
  const still = React.useSyncExternalStore(
    (on) => {
      const query = matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", on);
      return () => query.removeEventListener("change", on);
    },
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
  useLiquidGlass(own);

  const grow = (id: Id) => {
    const slot = slots.current.get(id);
    if (x === null || still || !slot) return 0;
    const box = slot.getBoundingClientRect();
    const distance = Math.abs(box.left + box.width / 2 - x);
    return Math.max(0, Math.cos(Math.min(1, distance / DOCK_REACH) * (Math.PI / 2)));
  };

  return (
    <div
      ref={own}
      role="toolbar"
      aria-label={label}
      data-slot="glass-dock"
      className={cn(glassClasses("default"), "inline-flex items-end gap-2 rounded-[28px] p-2", className)}
      onPointerMove={(event) => event.pointerType === "mouse" && setX(event.clientX)}
      onPointerLeave={() => {
        setX(null);
        setHover(null);
      }}
    >
      {items.map((item) => {
        const size = DOCK_SIZE + DOCK_GROW * grow(item.id);
        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) slots.current.set(item.id, el);
              else slots.current.delete(item.id);
            }}
            type="button"
            aria-label={item.label}
            onClick={() => onSelect?.(item.id)}
            onPointerEnter={() => setHover(item.id)}
            onFocus={() => setHover(item.id)}
            onBlur={() => setHover(null)}
            className="group/dock relative flex flex-col items-center outline-none"
          >
            {hover === item.id && (
              <span className="pointer-events-none absolute bottom-full mb-3 rounded-full bg-(--glass-active) px-2.5 py-1 text-caption font-medium whitespace-nowrap shadow-[inset_0_0_0_0.5px_var(--glass-edge)] animate-in fade-in-0 slide-in-from-bottom-1 duration-150">
                {item.label}
              </span>
            )}
            <span
              className={cn(
                "grid place-items-center rounded-[30%] bg-(--glass-selection) shadow-[inset_0_0_0_0.5px_var(--glass-edge)] group-focus-visible/dock:ring-2 group-focus-visible/dock:ring-ring/60",
                x === null && "transition-[width,height] duration-200 ease-(--ease-enter)",
              )}
              style={{ width: size, height: size }}
            >
              <Icon name={item.icon} style={{ width: size * 0.45, height: size * 0.45 }} />
            </span>
            <span aria-hidden className={cn("mt-1 size-1 rounded-full bg-foreground/70", !item.running && "invisible")} />
          </button>
        );
      })}
    </div>
  );
}

export {
  GlassDialog,
  GlassDialogTrigger,
  GlassDialogClose,
  GlassDialogContent,
  GlassSheetContent,
  GlassDialogTitle,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassNotification,
  GlassChip,
  GlassStepper,
  GlassProgress,
  GlassDock,
};

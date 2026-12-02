// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Controls made of liquid glass, for floating over imagery and busy
 * backdrops: a media overlay, a launcher's hero, a toolbar over a canvas.
 * Over plain app chrome the ordinary Button, Segmented and Switch read
 * better; these are for where the glass has something to bend.
 *
 * They take Nexis' colours (primary, destructive) and sizes, not iOS's.
 */
import * as React from "react";
import { Slider as SliderPrimitive } from "radix-ui";
import { Icon, type IconName } from "../../icon/icon";
import { cn } from "../../lib/utils";
import { glassClasses, useLiquidGlass, usePressLight } from "./liquid-glass";

const SPRING = "duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none";

// ── Button ─────────────────────────────────────────────────────────────────

export type GlassButtonProps = React.ComponentProps<"button"> & {
  /** `glass` lets the backdrop through; `primary` and `destructive` tint it. */
  variant?: "glass" | "primary" | "destructive";
  size?: "sm" | "md" | "lg";
  /** Shown before the label. With no label the button is a circle; give it an aria-label. */
  icon?: IconName;
};

const HEIGHT = { sm: "h-7 text-ui", md: "h-8 text-sm", lg: "h-10 text-sm" } as const;
const SQUARE = { sm: "w-7", md: "w-8", lg: "w-10" } as const;

export function GlassButton({ className, variant = "glass", size = "md", icon, children, ref, ...props }: GlassButtonProps) {
  const own = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(ref, () => own.current!, []);
  useLiquidGlass(own);
  const press = usePressLight<HTMLButtonElement>();
  const round = icon && !children;
  return (
    <button
      ref={own}
      type="button"
      data-slot="glass-button"
      className={cn(
        glassClasses("default"),
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap select-none",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50",
        `transition-[scale,background-color] ${SPRING}`,
        HEIGHT[size],
        round ? SQUARE[size] : "px-4",
        variant === "primary" && "bg-[color-mix(in_oklab,var(--primary)_86%,transparent)] text-primary-foreground",
        variant === "destructive" && "bg-[color-mix(in_oklab,var(--destructive)_86%,transparent)] text-(--glass-light)",
        variant === "glass" && press.pressed && "bg-(--glass-active)",
        press.pressed && "scale-[1.06]",
        className,
      )}
      {...press.props}
      {...props}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

// ── Segmented ──────────────────────────────────────────────────────────────

export type GlassSegment<Id extends string> = {
  id: Id;
  label?: string;
  icon?: IconName;
  /** A count or short mark on the segment's corner, such as unread messages. */
  badge?: number | string;
};

/**
 * A choice between a few options on a glass track. The thumb springs to the
 * chosen one; held or dragged, it lifts into a clear lens over the labels.
 */
export function GlassSegmented<Id extends string>({
  segments,
  value,
  onChange,
  label,
  size = "md",
  stacked = false,
  className,
}: {
  segments: readonly GlassSegment<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /** Accessible name for the group. */
  label: string;
  size?: "sm" | "md" | "lg";
  /** Icon over label, as a tab bar lays them out. */
  stacked?: boolean;
  className?: string;
}) {
  const track = React.useRef<HTMLDivElement>(null);
  const thumb = React.useRef<HTMLDivElement>(null);
  const items = React.useRef(new Map<Id, HTMLButtonElement>());
  const [rect, setRect] = React.useState<{ left: number; width: number } | null>(null);
  // While held: where the thumb's middle is, in px from the track's left.
  const [drag, setDrag] = React.useState<number | null>(null);
  const held = drag !== null;
  useLiquidGlass(track);
  useLiquidGlass(thumb, { variant: "clear" });

  const measure = React.useCallback(() => {
    const button = items.current.get(value);
    if (button) setRect({ left: button.offsetLeft, width: button.offsetWidth });
  }, [value]);
  React.useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [measure]);

  const nearest = (x: number): Id => {
    let best = value;
    let distance = Infinity;
    for (const [id, button] of items.current) {
      const d = Math.abs(button.offsetLeft + button.offsetWidth / 2 - x);
      if (d < distance) [best, distance] = [id, d];
    }
    return best;
  };
  const xOf = (event: React.PointerEvent) => event.clientX - track.current!.getBoundingClientRect().left;

  const selected = Math.max(0, segments.findIndex((segment) => segment.id === value));
  const left = rect ? (held ? Math.max(rect.width / 2, Math.min(drag, track.current!.offsetWidth - rect.width / 2)) - rect.width / 2 : rect.left) : 0;

  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label={label}
      data-slot="glass-segmented"
      className={cn(glassClasses("default"), "inline-flex items-center rounded-full p-1 select-none touch-none", className)}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag(xOf(event));
      }}
      onPointerMove={(event) => {
        if (held) setDrag(xOf(event));
      }}
      onPointerUp={(event) => {
        if (!held) return;
        const id = nearest(xOf(event));
        setDrag(null);
        if (id !== value) onChange(id);
      }}
      onPointerCancel={() => setDrag(null)}
    >
      <div
          ref={thumb}
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1 bottom-1 rounded-full",
            `transition-[translate,scale,background-color] ${SPRING}`,
            // Resting, it is a selection under the labels; held, a lens over them.
            held ? "z-10 scale-[1.18] bg-(--glass-clear)" : "z-0 bg-(--glass-selection)",
            !rect && "invisible",
          )}
          style={{ width: rect?.width ?? 0, translate: `${left}px 0`, left: 0 }}
        />
      {segments.map((segment, index) => {
        const on = segment.id === value;
        return (
          <button
            key={segment.id}
            ref={(el) => {
              if (el) items.current.set(segment.id, el);
              else items.current.delete(segment.id);
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={index === selected ? 0 : -1}
            onKeyDown={(event) => {
              const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
              if (!step) return;
              event.preventDefault();
              const next = segments[(index + step + segments.length) % segments.length]!;
              onChange(next.id);
              items.current.get(next.id)?.focus();
            }}
            className={cn(
              "relative z-[1] inline-flex items-center justify-center rounded-full font-medium outline-none",
              "focus-visible:ring-2 focus-visible:ring-ring/60",
              stacked ? "min-w-16 flex-col gap-0.5 px-4 py-1.5 text-micro" : cn("gap-1.5 px-3.5", HEIGHT[size]),
              on ? "text-foreground" : "text-foreground/70",
            )}
          >
            {segment.icon && <Icon name={segment.icon} size={stacked ? "md" : undefined} />}
            {segment.label}
            {segment.badge !== undefined && (
              <span className="absolute top-0.5 right-2 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-micro leading-none font-semibold text-(--glass-light) tabular-nums">
                {segment.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ── Switch ─────────────────────────────────────────────────────────────────

export type GlassSwitchProps = Omit<React.ComponentProps<"button">, "onChange"> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

/** An on/off switch whose thumb, while pressed, turns to a clear lens over its track. */
export function GlassSwitch({ checked, onCheckedChange, className, ...props }: GlassSwitchProps) {
  const thumb = React.useRef<HTMLSpanElement>(null);
  const [pressed, setPressed] = React.useState(false);
  useLiquidGlass(thumb, { variant: "clear" });
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-slot="glass-switch"
      onClick={() => onCheckedChange(!checked)}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      className={cn(
        "relative inline-flex h-7 w-[3.25rem] shrink-0 items-center rounded-full outline-none select-none",
        "shadow-[inset_0_0_0_0.5px_var(--glass-edge)] transition-colors duration-200",
        "focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50",
        checked ? "bg-primary" : "bg-(--glass-selection)",
        className,
      )}
      {...props}
    >
      <span
        ref={thumb}
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0.5 h-6 w-8 rounded-full shadow-[0_2px_6px_rgb(0_0_0/0.2)]",
          `transition-[translate,scale,background-color] ${SPRING}`,
          checked ? "translate-x-4" : "translate-x-0",
          // As Switch: on, the thumb takes the primary's foreground so it stands
          // out on the primary track in every theme; off, the glass's light.
          pressed ? "scale-[1.3] bg-(--glass-clear)" : checked ? "bg-primary-foreground" : "bg-(--glass-light)",
        )}
      />
    </button>
  );
}

// ── Slider ─────────────────────────────────────────────────────────────────

export type GlassSliderProps = React.ComponentProps<typeof SliderPrimitive.Root> & {
  /** Accessible name for the thumb. */
  label?: string;
};

/** A slider on a thin glass track; held, the thumb swells into a lens over the fill. */
export function GlassSlider({ className, label, defaultValue, value, min = 0, max = 100, ...props }: GlassSliderProps) {
  const [held, setHeld] = React.useState(false);
  const count = (Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min]).length;
  return (
    <SliderPrimitive.Root
      data-slot="glass-slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn("relative flex h-7 w-full touch-none items-center select-none data-disabled:opacity-50", className)}
      onPointerDown={() => setHeld(true)}
      onPointerUp={() => setHeld(false)}
      onLostPointerCapture={() => setHeld(false)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 grow overflow-hidden rounded-full bg-(--glass-selection) shadow-[inset_0_0_0_0.5px_var(--glass-edge)]">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
      </SliderPrimitive.Track>
      {Array.from({ length: count }, (_, index) => (
        <GlassSliderThumb key={index} held={held} label={label} />
      ))}
    </SliderPrimitive.Root>
  );
}

function GlassSliderThumb({ held, label }: { held: boolean; label?: string }) {
  const own = React.useRef<HTMLSpanElement>(null);
  useLiquidGlass(own, { variant: "clear" });
  return (
    <SliderPrimitive.Thumb
      ref={own}
      aria-label={label}
      className={cn(
        "block h-5 w-8 rounded-full outline-none shadow-[0_2px_6px_rgb(0_0_0/0.2)]",
        "focus-visible:ring-2 focus-visible:ring-ring/60",
        `transition-[scale,background-color] ${SPRING}`,
        held ? "scale-[1.4] bg-(--glass-clear)" : "bg-(--glass-light)",
      )}
    />
  );
}

// ── Toolbar ────────────────────────────────────────────────────────────────

/**
 * One glass capsule holding a row of plain buttons, as a floating toolbar
 * over a canvas or a player. The buttons share the glass rather than each
 * being their own.
 */
export function GlassToolbar({ className, variant = "default", ...props }: React.ComponentProps<"div"> & { variant?: "default" | "clear" }) {
  const own = React.useRef<HTMLDivElement>(null);
  useLiquidGlass(own, { variant });
  return (
    <div
      ref={own}
      role="toolbar"
      data-slot="glass-toolbar"
      className={cn(glassClasses(variant), "inline-flex items-center gap-0.5 rounded-full p-1", className)}
      {...props}
    />
  );
}

export function GlassToolbarButton({
  icon,
  active = false,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { icon?: IconName; /** Shown as on, for a toggle. */ active?: boolean }) {
  const press = usePressLight<HTMLButtonElement>();
  return (
    <button
      type="button"
      data-slot="glass-toolbar-button"
      aria-pressed={active || undefined}
      className={cn(
        "relative inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full text-sm font-medium outline-none select-none",
        children ? "px-3" : "px-0",
        "hover:bg-(--glass-selection) focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50",
        `transition-[scale,background-color] ${SPRING}`,
        active && "bg-primary text-primary-foreground hover:bg-primary",
        press.pressed && "scale-[1.08]",
        className,
      )}
      {...press.props}
      {...props}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function GlassToolbarSeparator({ className, ...props }: React.ComponentProps<"span">) {
  return <span role="separator" aria-orientation="vertical" className={cn("mx-1 h-4 w-px bg-(--glass-edge)", className)} {...props} />;
}

// ── Field ──────────────────────────────────────────────────────────────────

export type GlassFieldProps = Omit<React.ComponentProps<"input">, "size"> & {
  /** Shown before the text: a search field takes "search". */
  icon?: IconName;
  /** Shown after the text, such as a clear button or a shortcut. */
  end?: React.ReactNode;
};

/** A text field on a glass capsule, as a search bar floating over content. */
export function GlassField({ icon, end, className, ...props }: GlassFieldProps) {
  const own = React.useRef<HTMLLabelElement>(null);
  useLiquidGlass(own);
  return (
    <label
      ref={own}
      data-slot="glass-field"
      className={cn(
        glassClasses("default"),
        "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm",
        "focus-within:ring-2 focus-within:ring-ring/60 has-disabled:opacity-50",
        className,
      )}
    >
      {icon && <Icon name={icon} className="shrink-0 text-muted-foreground" />}
      <input className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" {...props} />
      {end}
    </label>
  );
}

// ── Tab bar ────────────────────────────────────────────────────────────────

/**
 * A floating tab bar: icons over labels on one glass capsule, the chosen tab
 * on a sliding thumb that lifts into a lens while dragged. It is
 * GlassSegmented, stacked; the `navigation` landmark is yours to add.
 */
export function GlassTabBar<Id extends string>({
  tabs,
  label = "Tabs",
  ...props
}: Omit<React.ComponentProps<typeof GlassSegmented<Id>>, "segments" | "stacked" | "size" | "label"> & {
  tabs: readonly (GlassSegment<Id> & { label: string; icon: IconName })[];
  label?: string;
}) {
  return <GlassSegmented {...props} label={label} segments={tabs} stacked />;
}

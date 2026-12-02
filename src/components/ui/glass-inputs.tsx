// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Small inputs on liquid glass: a checkbox, a radio group, a rotary knob,
 * page dots and an activity spinner.
 */
import * as React from "react";
import { RadioGroup as RG } from "radix-ui";
import { Icon } from "../../icon/icon";
import { cn } from "../../lib/utils";
import { glassClasses, LiquidGlass, useLiquidGlass } from "./liquid-glass";

const SPRING = "duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none";
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/60";

// ── Checkbox ───────────────────────────────────────────────────────────────

export type GlassCheckboxProps = Omit<React.ComponentProps<"button">, "onChange"> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Text beside the box; leave out and give it an aria-label instead. */
  label?: React.ReactNode;
  description?: React.ReactNode;
};

/** A glass box that fills with the primary and springs a tick when checked. */
export function GlassCheckbox({ checked, onCheckedChange, label, description, className, disabled, ...props }: GlassCheckboxProps) {
  const box = React.useRef<HTMLSpanElement>(null);
  useLiquidGlass(box, { variant: "clear", bend: true });
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      data-slot="glass-checkbox"
      onClick={() => onCheckedChange(!checked)}
      className={cn("group/glass-check inline-flex items-start gap-3 rounded-lg text-left select-none disabled:opacity-50", FOCUS, className)}
      {...props}
    >
      <span
        ref={box}
        aria-hidden
        className={cn(
          glassClasses("clear"),
          "mt-px grid size-[1.375rem] shrink-0 place-items-center rounded-[0.45rem] transition-[background-color,scale]",
          SPRING,
          "group-active/glass-check:scale-90",
          checked && "bg-primary text-primary-foreground",
        )}
      >
        <Icon name="check" size="sm" className={cn("transition-[scale,opacity]", SPRING, checked ? "scale-100 opacity-100" : "scale-50 opacity-0")} />
      </span>
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="text-sm font-medium">{label}</span>}
          {description && <span className="text-ui text-foreground/65">{description}</span>}
        </span>
      )}
    </button>
  );
}

// ── Radio group ────────────────────────────────────────────────────────────

export type GlassRadioOption<Id extends string> = { id: Id; label: React.ReactNode; description?: React.ReactNode; disabled?: boolean };

function GlassRadioDot({ selected }: { selected: boolean }) {
  const ring = React.useRef<HTMLSpanElement>(null);
  useLiquidGlass(ring, { variant: "clear", bend: true });
  return (
    <span ref={ring} aria-hidden className={cn(glassClasses("clear"), "mt-px grid size-[1.375rem] shrink-0 place-items-center rounded-full", selected && "bg-primary")}>
      <span className={cn("size-2 rounded-full bg-primary-foreground transition-[scale]", SPRING, selected ? "scale-100" : "scale-0")} />
    </span>
  );
}

/** A set of choices, one at a time, as glass rings that fill. */
export function GlassRadioGroup<Id extends string>({
  options,
  value,
  onValueChange,
  label,
  orientation = "vertical",
  className,
}: {
  options: readonly GlassRadioOption<Id>[];
  value: Id;
  onValueChange: (id: Id) => void;
  /** Accessible name for the group. */
  label: string;
  orientation?: "vertical" | "horizontal";
  className?: string;
}) {
  return (
    <RG.Root
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(next as Id)}
      orientation={orientation}
      data-slot="glass-radio-group"
      className={cn("flex gap-3", orientation === "vertical" ? "flex-col" : "flex-row flex-wrap gap-5", className)}
    >
      {options.map((option) => (
        <RG.Item
          key={option.id}
          value={option.id}
          disabled={option.disabled}
          className={cn("group/glass-radio flex items-start gap-3 rounded-lg text-left select-none disabled:opacity-50", FOCUS)}
        >
          <GlassRadioDot selected={option.id === value} />
          <span className="flex flex-col">
            <span className="text-sm font-medium">{option.label}</span>
            {option.description && <span className="text-ui text-foreground/65">{option.description}</span>}
          </span>
        </RG.Item>
      ))}
    </RG.Root>
  );
}

// ── Knob ───────────────────────────────────────────────────────────────────

const SWEEP = 270;

export type GlassKnobProps = {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name, and the caption under it. */
  label: string;
  /** How the value reads: "72%", "-3 dB". */
  format?: (value: number) => string;
  /** Diameter in px. */
  size?: number;
  className?: string;
};

/**
 * A rotary knob: a glass dome over a lit arc. Drag up or down, scroll, or use
 * the arrow keys; Home and End go to the ends.
 */
export function GlassKnob({ value, onValueChange, min = 0, max = 100, step = 1, label, format = String, size = 72, className }: GlassKnobProps) {
  const drag = React.useRef<{ y: number; from: number } | null>(null);
  const [held, setHeld] = React.useState(false);
  const share = (Math.min(max, Math.max(min, value)) - min) / (max - min || 1);
  const set = (next: number) => {
    const snapped = Math.round((next - min) / step) * step + min;
    const clamped = Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
    if (clamped !== value) onValueChange(clamped);
  };

  // The arc, as a dashed circle turned so its gap sits at the bottom.
  const radius = size / 2 - 3;
  const round = 2 * Math.PI * radius;
  const arc = (round * SWEEP) / 360;
  const turn = 90 + (360 - SWEEP) / 2;

  return (
    <div data-slot="glass-knob" className={cn("inline-flex flex-col items-center gap-1.5", className)}>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { y: event.clientY, from: value };
          setHeld(true);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          // 160px of travel runs the whole range; Shift for fine.
          const travel = event.shiftKey ? 640 : 160;
          set(drag.current.from + ((drag.current.y - event.clientY) / travel) * (max - min));
        }}
        onPointerUp={() => {
          drag.current = null;
          setHeld(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setHeld(false);
        }}
        onWheel={(event) => set(value + (event.deltaY < 0 ? step : -step))}
        onKeyDown={(event) => {
          const big = Math.max(step, (max - min) / 10);
          const moves: Record<string, number> = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: big, PageDown: -big };
          if (event.key in moves) set(value + moves[event.key]!);
          else if (event.key === "Home") set(min);
          else if (event.key === "End") set(max);
          else return;
          event.preventDefault();
        }}
        className={cn("relative grid cursor-ns-resize touch-none place-items-center rounded-full select-none", FOCUS)}
        style={{ width: size, height: size }}
      >
        <svg aria-hidden width={size} height={size} className="absolute inset-0" style={{ rotate: `${turn}deg` }}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${arc} ${round}`} className="stroke-(--glass-selection)" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${arc * share} ${round}`}
            className="stroke-primary transition-[stroke-dasharray] duration-100"
          />
        </svg>
        <LiquidGlass
          className={cn("relative rounded-full shadow-[inset_0_0_0_0.5px_var(--glass-edge),0_4px_12px_rgb(0_0_0/0.25)] transition-[scale]", SPRING, held && "scale-105")}
          style={{ width: size - 16, height: size - 16 }}
        >
          {/* Only the tick turns: turning the glass would turn its light too. */}
          <span aria-hidden className="absolute inset-0" style={{ rotate: `${-SWEEP / 2 + share * SWEEP}deg` }}>
            <span className="absolute top-1.5 left-1/2 h-2.5 w-1 -translate-x-1/2 rounded-full bg-foreground/85" />
          </span>
        </LiquidGlass>
      </div>
      <span className="text-caption font-medium text-foreground/70">{label}</span>
      <span className="-mt-1 text-ui font-semibold tabular-nums">{format(value)}</span>
    </div>
  );
}

// ── Page dots ──────────────────────────────────────────────────────────────

/** Page dots on a small glass pill: the current page stretches into a bar. */
export function GlassPageControl({
  count,
  value,
  onValueChange,
  label = "Pages",
  className,
}: {
  count: number;
  value: number;
  onValueChange: (page: number) => void;
  label?: string;
  className?: string;
}) {
  return (
    <LiquidGlass data-slot="glass-page-control" role="group" aria-label={label} className={cn("inline-flex h-7 items-center gap-1 rounded-full px-2", className)}>
      {Array.from({ length: count }, (_, page) => (
        <button
          key={page}
          type="button"
          aria-label={`Page ${page + 1}`}
          aria-current={page === value ? "page" : undefined}
          onClick={() => onValueChange(page)}
          className={cn("grid h-5 place-items-center rounded-full px-0.5", FOCUS)}
        >
          <span
            className={cn(
              "block h-2 rounded-full transition-[width,background-color]",
              SPRING,
              page === value ? "w-5 bg-foreground/90" : "w-2 bg-foreground/35 hover:bg-foreground/55",
            )}
          />
        </button>
      ))}
    </LiquidGlass>
  );
}

// ── Spinner ────────────────────────────────────────────────────────────────

/**
 * The spoked activity indicator, on a glass disc unless `bare`. Give it a
 * label for what is loading.
 */
export function GlassSpinner({ label = "Loading", size = 48, bare = false, className }: { label?: string; size?: number; bare?: boolean; className?: string }) {
  const spokes = 8;
  const wheel = (
    <span aria-hidden className="relative block animate-[spin_0.9s_steps(8)_infinite] motion-reduce:animate-none" style={{ width: size * 0.5, height: size * 0.5 }}>
      {Array.from({ length: spokes }, (_, index) => (
        <span
          key={index}
          className="absolute top-0 left-1/2 h-[30%] w-[11%] -translate-x-1/2 rounded-full bg-foreground"
          style={{ rotate: `${(index * 360) / spokes}deg`, transformOrigin: `50% ${size * 0.25}px`, opacity: 0.2 + (0.8 * index) / (spokes - 1) }}
        />
      ))}
    </span>
  );
  if (bare) {
    return (
      <span role="status" aria-label={label} data-slot="glass-spinner" className={cn("inline-grid place-items-center", className)} style={{ width: size, height: size }}>
        {wheel}
      </span>
    );
  }
  return (
    <LiquidGlass role="status" aria-label={label} data-slot="glass-spinner" className={cn("inline-grid place-items-center rounded-full", className)} style={{ width: size, height: size }}>
      {wheel}
    </LiquidGlass>
  );
}

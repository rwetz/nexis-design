// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Liquid glass: a surface whose backdrop bends at its rim, splits a little by
 * colour, and catches light along its edge.
 *
 * Three variants, as iOS 26 names them:
 * - `default`: the glass controls are made of. A light frost, and it bends.
 * - `regular`: for panels with text on them. A heavy frost, no bend.
 * - `clear`: for over pictures and video. Barely frosted, bent at the rim.
 *
 * The rim light is painted, so it shows in every webview. The bend needs one
 * that applies SVG filters to the live backdrop (Chromium, so WebView2 on
 * Windows); elsewhere, and on Linux and in high contrast where Nexis turns
 * backdrop filters off, the surface keeps its frost and fill.
 *
 * `useLiquidGlass(ref)` puts the material on any element of yours;
 * `<LiquidGlass>` is a ready surface. The optics are in lib/liquid-glass.
 */
import * as React from "react";
import {
  acquireGlassFilter,
  DEFAULT_OPTICS,
  glassFilterId,
  refractsBackdrop,
  paintLayers,
  PAINTED,
  releaseGlassFilter,
  resolveColour,
  rimLayers,
  watchSize,
  type GlassOptics,
} from "../../lib/liquid-glass";
import { cn } from "../../lib/utils";

export type GlassVariant = "default" | "regular" | "clear";

export interface LiquidGlassOptions extends Partial<GlassOptics> {
  variant?: GlassVariant;
  /** Blur under the bend, in px. Defaults by variant: 3, 16 or 0.5. */
  frost?: number;
  /** Saturation of what shows through. */
  saturate?: number;
  /** Whether it bends. Defaults to every variant but `regular`. */
  bend?: boolean;
  /**
   * Stop bending past this size, in device pixels (width x height x the
   * screen's density squared): a bend is filtered again on every frame that
   * changes under it, at a cost that grows with its area. A larger surface
   * keeps its frost and rim. No limit by default; GlassPanel sets one.
   */
  bendLimit?: number;
  /** Turn the bend and rim light off, leaving the plain surface. */
  disabled?: boolean;
}

const FROST: Record<GlassVariant, number> = { default: 3, regular: 16, clear: 0.5 };

// Surfaces that mount together (a page of cards, each with a button and a
// badge) are fitted together: every one measured, then every one written.
// Fitted one by one, each write (rim, filter) made the next one's measuring
// lay the page out again: 26 surfaces cost a third of a second per page.
type Measure = () => (() => void) | null;
let pending: Measure[] = [];
function fitTogether(measure: Measure) {
  if (!pending.length) {
    queueMicrotask(() => {
      const batch = pending;
      pending = [];
      for (const write of batch.map((m) => m())) write?.();
    });
  }
  pending.push(measure);
}

/** Puts liquid glass on `ref`'s element. Returns whether it is bending. */
export function useLiquidGlass<T extends HTMLElement>(ref: React.RefObject<T | null>, options: LiquidGlassOptions = {}): boolean {
  const { variant = "default", frost, saturate = 1.5, bend, bendLimit = Infinity, disabled = false, ...rest } = options;
  // Options left out (or passed through as undefined) keep their defaults.
  const optics: GlassOptics = { ...DEFAULT_OPTICS };
  for (const [key, value] of Object.entries(rest) as [keyof GlassOptics, number | undefined][]) {
    if (value !== undefined) optics[key] = value;
  }
  const opticsKey = JSON.stringify(optics);
  const blur = frost ?? FROST[variant];
  const wantsBend = bend ?? variant !== "regular";
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    const element = ref.current;
    const root = document.documentElement;
    if (!element || disabled) return;
    const tuned: GlassOptics = JSON.parse(opticsKey);
    let held: string | null = null;

    const clear = () => {
      if (held) releaseGlassFilter(held);
      held = null;
      for (const name of ["backdrop-filter", "-webkit-backdrop-filter", ...PAINTED]) element.style.removeProperty(name);
      delete element.dataset.liquid;
    };

    // Reads only (sizes, styles), and returns the writes, so many surfaces can
    // be measured before any of them changes the page.
    let live = true;
    const measure: Measure = () => {
      if (!live) return null;
      // High contrast takes the decoration off; Linux keeps the rim, not the bend.
      if (root.dataset.contrast === "high") {
        return () => {
          clear();
          setActive(false);
        };
      }
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return null;
      const style = getComputedStyle(element);
      const corner = style.borderTopLeftRadius;
      const radius = Math.min(width / 2, height / 2, corner.endsWith("%") ? (Math.min(width, height) * parseFloat(corner)) / 100 : parseFloat(corner) || 0);
      const shape = { width, height, radius };
      const shine = parseFloat(style.getPropertyValue("--glass-rim-shine")) || 0;
      // The rim is lit in the theme's light (--glass-light), not plain white.
      const colour = resolveColour(style.getPropertyValue("--glass-light").trim());
      const dpr = window.devicePixelRatio || 1;
      const small = width * height * dpr * dpr <= bendLimit;

      return () => {
        if (!live) return;
        paintLayers(element, shine > 0 ? rimLayers(shape, shine, colour) : []);
        const bends = wantsBend && small && refractsBackdrop();
        const key = bends ? acquireGlassFilter(shape, tuned) : null;
        if (held) releaseGlassFilter(held);
        held = key;
        const id = key && glassFilterId(key);
        if (id) {
          const value = `blur(${blur}px) url("#${id}") saturate(${saturate})`;
          element.style.setProperty("backdrop-filter", value);
          element.style.setProperty("-webkit-backdrop-filter", value);
        } else {
          element.style.removeProperty("backdrop-filter");
          element.style.removeProperty("-webkit-backdrop-filter");
        }
        element.dataset.liquid = id ? "bend" : "rim";
        setActive(!!id);
      };
    };
    const fit = () => measure()?.();

    fitTogether(measure);
    // The rim holds at any size; the bend is redrawn for the new one.
    const unwatch = watchSize(element, fit);
    // The rim's shine and colour are the theme's (applied as attributes and
    // inline custom properties on <html>), and high contrast turns it off.
    const themed = new MutationObserver(fit);
    themed.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-contrast", "data-os"] });
    return () => {
      live = false;
      unwatch();
      themed.disconnect();
      clear();
      setActive(false);
    };
  }, [ref, disabled, blur, saturate, wantsBend, bendLimit, opticsKey]);

  return active;
}

/**
 * Lights glass under the pointer while it is pressed: sets `data-pressed`
 * and `--glass-x/y`, which the `[data-glass-press]` rule in globals.css draws.
 */
export function usePressLight<T extends HTMLElement>() {
  const [pressed, setPressed] = React.useState(false);
  const place = (event: React.PointerEvent<T>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--glass-x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--glass-y", `${event.clientY - box.top}px`);
  };
  return {
    pressed,
    props: {
      "data-glass-press": "",
      "data-pressed": pressed ? "" : undefined,
      onPointerDown: (event: React.PointerEvent<T>) => {
        place(event);
        setPressed(true);
      },
      onPointerMove: (event: React.PointerEvent<T>) => {
        if (pressed) place(event);
      },
      onPointerUp: () => setPressed(false),
      onPointerCancel: () => setPressed(false),
      onPointerLeave: () => setPressed(false),
    },
  };
}

/** The material's classes: fill, frost (the fallback where it doesn't bend), edge. */
export function glassClasses(variant: GlassVariant = "default"): string {
  return cn(
    "relative isolate",
    variant === "clear" ? "bg-(--glass-clear)" : "bg-(--glass)",
    variant === "regular" ? "backdrop-blur-lg" : variant === "clear" ? "backdrop-blur-[0.5px]" : "backdrop-blur-[3px]",
    "backdrop-saturate-150",
    "shadow-[inset_0_0_0_0.5px_var(--glass-edge),0_1px_3px_var(--glass-drop)]",
  );
}

export type LiquidGlassProps = React.ComponentProps<"div"> &
  LiquidGlassOptions & {
    /** Lights up under the pointer and grows a little while pressed. */
    interactive?: boolean;
  };

/** A liquid glass surface. Shape it with a border radius; the bend and rim follow it. */
export function LiquidGlass({
  className,
  variant = "default",
  frost,
  saturate,
  bend,
  disabled,
  depth,
  maxDepth,
  strength,
  dispersion,
  shine,
  interactive = false,
  ref,
  ...props
}: LiquidGlassProps) {
  const own = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => own.current!, []);
  useLiquidGlass(own, { variant, frost, saturate, bend, disabled, depth, maxDepth, strength, dispersion, shine });
  const press = usePressLight<HTMLDivElement>();
  return (
    <div
      ref={own}
      data-slot="liquid-glass"
      data-variant={variant}
      className={cn(
        "rounded-3xl text-foreground",
        glassClasses(variant),
        interactive && "transition-[scale,background-color] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] select-none",
        interactive && press.pressed && "scale-[1.04]",
        interactive && press.pressed && (variant === "clear" ? "bg-(--glass-clear-active)" : "bg-(--glass-active)"),
        className,
      )}
      {...(interactive ? press.props : {})}
      {...props}
    />
  );
}

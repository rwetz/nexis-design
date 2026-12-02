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
  releaseGlassFilter,
  resolveColour,
  rimPicture,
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
  /** Turn the bend and rim light off, leaving the plain surface. */
  disabled?: boolean;
}

const FROST: Record<GlassVariant, number> = { default: 3, regular: 16, clear: 0.5 };

// Wait for a resize to settle before drawing new maps: drawing one is a few
// ms, and a dragged window resizes every frame.
const SETTLE = 120;

/** Puts liquid glass on `ref`'s element. Returns whether it is bending. */
export function useLiquidGlass<T extends HTMLElement>(ref: React.RefObject<T | null>, options: LiquidGlassOptions = {}): boolean {
  const { variant = "default", frost, saturate = 1.5, bend, disabled = false, ...rest } = options;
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
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clear = () => {
      if (held) releaseGlassFilter(held);
      held = null;
      for (const name of ["backdrop-filter", "-webkit-backdrop-filter", "background-image", "background-size"]) element.style.removeProperty(name);
      delete element.dataset.liquid;
    };

    const fit = () => {
      // High contrast takes the decoration off; Linux keeps the rim, not the bend.
      if (root.dataset.contrast === "high") {
        clear();
        setActive(false);
        return;
      }
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      const style = getComputedStyle(element);
      const corner = style.borderTopLeftRadius;
      const radius = Math.min(width / 2, height / 2, corner.endsWith("%") ? (Math.min(width, height) * parseFloat(corner)) / 100 : parseFloat(corner) || 0);
      const shape = { width, height, radius };

      const shine = parseFloat(style.getPropertyValue("--glass-rim-shine")) || 0;
      // The rim is lit in the theme's light (--glass-light), not plain white.
      const colour = resolveColour(style.getPropertyValue("--glass-light").trim());
      const rim = shine > 0 ? rimPicture(shape, shine, colour) : undefined;
      if (rim) {
        element.style.setProperty("background-image", `url("${rim}")`);
        element.style.setProperty("background-size", "100% 100%");
      } else {
        element.style.removeProperty("background-image");
      }

      const bends = wantsBend && refractsBackdrop();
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

    fit();
    const resized = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(fit, SETTLE);
    });
    resized.observe(element);
    // The rim's shine and colour are the theme's (applied as attributes and
    // inline custom properties on <html>), and high contrast turns it off.
    const themed = new MutationObserver(fit);
    themed.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-contrast", "data-os"] });
    return () => {
      resized.disconnect();
      themed.disconnect();
      clearTimeout(timer);
      clear();
      setActive(false);
    };
  }, [ref, disabled, blur, saturate, wantsBend, opticsKey]);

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

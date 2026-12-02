// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * Textured glass, as in windows and partitions: reeded, glass block and
 * frosted. Where liquid glass bends only at its rim, these bend across the
 * whole pane.
 *
 * Use them for a pane over a picture or a busy background: a hero's caption,
 * a privacy screen, a divider. Text on reeded or block glass wants a plain
 * surface of its own on top.
 *
 * The bend needs Chromium (WebView2 on Windows); elsewhere, on Linux and in
 * high contrast, the pane is a plain blur with its pattern painted on. The
 * optics are in lib/glass-textures.
 */
import * as React from "react";
import {
  acquireTextureFilter,
  fitTexture,
  releaseTextureFilter,
  TEXTURE_OPTICS,
  textureFilterId,
  type GlassTexture,
  type TextureOptics,
} from "../../lib/glass-textures";
import { refractsBackdrop, resolveColour, rimPicture } from "../../lib/liquid-glass";
import { cn } from "../../lib/utils";

export type { GlassTexture } from "../../lib/glass-textures";

export interface TexturedGlassOptions extends Partial<TextureOptics> {
  texture: GlassTexture;
  /** Blur before the pattern bends it, in px. Defaults by texture: 1, 2 or 16. */
  frost?: number;
  saturate?: number;
  /** Turn the bend off, leaving the painted pattern on a blur. */
  disabled?: boolean;
}

const FROST: Record<GlassTexture, number> = { reeded: 1, block: 2, frosted: 16 };
// Frost greys what shows through a little; the clear patterns keep it lively.
const SATURATE: Record<GlassTexture, number> = { reeded: 1.3, block: 1.4, frosted: 0.9 };

// The pattern painted over the bend: the light along each rib, the grout and
// bevel of each block, the grain of a frost. Sized by --glass-cell-w and -h,
// which the hook sets to the fitted rib or cell.
const tint = (token: string, amount: number) => `color-mix(in oklab, var(${token}) ${amount}%, transparent)`;
const GROUT = "color-mix(in oklab, var(--foreground) 14%, transparent)";
const PATTERN: Record<GlassTexture, { image: string; size: string }[]> = {
  reeded: [
    {
      // Each rib a cylinder: a thin dark seam, a narrow highlight a third of
      // the way across, and a shade rolling into the next seam.
      image: `repeating-linear-gradient(to right in oklch, var(--glass-edge) 0px, ${tint("--glass-light", 0)} calc(var(--glass-cell-w) * 0.1), ${tint("--glass-light", 34)} calc(var(--glass-cell-w) * 0.3), ${tint("--glass-light", 0)} calc(var(--glass-cell-w) * 0.5), ${tint("--glass-edge", 0)} calc(var(--glass-cell-w) * 0.7), ${tint("--glass-edge", 80)} var(--glass-cell-w))`,
      size: "auto",
    },
  ],
  block: [
    {
      // Mortar: 2px on each side of a cell, so 4px between two.
      image: `linear-gradient(to right in oklch, ${GROUT} 0 2px, transparent 2px calc(100% - 2px), ${GROUT} calc(100% - 2px))`,
      size: "var(--glass-cell-w) var(--glass-cell-h)",
    },
    {
      image: `linear-gradient(to bottom in oklch, ${GROUT} 0 2px, transparent 2px calc(100% - 2px), ${GROUT} calc(100% - 2px))`,
      size: "var(--glass-cell-w) var(--glass-cell-h)",
    },
    {
      // The bevel: lit along the top inside the mortar, shaded along the foot.
      image: `linear-gradient(to bottom in oklch, transparent 2px, ${tint("--glass-light", 45)} 2px, ${tint("--glass-light", 0)} 8px, ${tint("--glass-edge", 0)} calc(100% - 8px), ${tint("--glass-edge", 90)} calc(100% - 2px), transparent calc(100% - 2px))`,
      size: "var(--glass-cell-w) var(--glass-cell-h)",
    },
    {
      image: `linear-gradient(to right in oklch, transparent 2px, ${tint("--glass-light", 35)} 2px, ${tint("--glass-light", 0)} 7px, ${tint("--glass-edge", 0)} calc(100% - 7px), ${tint("--glass-edge", 80)} calc(100% - 2px), transparent calc(100% - 2px))`,
      size: "var(--glass-cell-w) var(--glass-cell-h)",
    },
  ],
  frosted: [
    {
      // A fine light grain, so the frost reads as sandblasted rather than smooth.
      image: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.2' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.35 0 0 0 -0.15'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`,
      size: "160px 160px",
    },
  ],
};

const SETTLE = 120;

/** Puts textured glass on `ref`'s element. Returns whether it is bending. */
export function useTexturedGlass<T extends HTMLElement>(ref: React.RefObject<T | null>, options: TexturedGlassOptions): boolean {
  const { texture, frost, saturate = SATURATE[options.texture], disabled = false, ...rest } = options;
  const optics: TextureOptics = { ...TEXTURE_OPTICS[texture] };
  for (const [key, value] of Object.entries(rest) as [keyof TextureOptics, number | undefined][]) {
    if (value !== undefined) optics[key] = value;
  }
  const opticsKey = JSON.stringify(optics);
  const blur = frost ?? FROST[texture];
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    const element = ref.current;
    const root = document.documentElement;
    if (!element) return;
    const tuned: TextureOptics = JSON.parse(opticsKey);
    let held: string | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const painted = ["backdrop-filter", "-webkit-backdrop-filter", "background-image", "background-size", "--glass-cell-w", "--glass-cell-h"];

    const unbend = () => {
      if (held) releaseTextureFilter(held);
      held = null;
      element.style.removeProperty("backdrop-filter");
      element.style.removeProperty("-webkit-backdrop-filter");
    };

    const fit = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      const style = getComputedStyle(element);
      const fitted = fitTexture(texture, width, height, tuned.pitch);
      element.style.setProperty("--glass-cell-w", `${fitted.cellWidth}px`);
      element.style.setProperty("--glass-cell-h", `${fitted.cellHeight}px`);

      // High contrast keeps the plain surface: no pattern, no rim.
      const plain = root.dataset.contrast === "high";
      const corner = style.borderTopLeftRadius;
      const radius = Math.min(width / 2, height / 2, corner.endsWith("%") ? (Math.min(width, height) * parseFloat(corner)) / 100 : parseFloat(corner) || 0);
      const shine = parseFloat(style.getPropertyValue("--glass-rim-shine")) || 0;
      const rim = !plain && shine > 0 ? rimPicture({ width, height, radius }, shine, resolveColour(style.getPropertyValue("--glass-light").trim())) : undefined;
      const layers = [...(rim ? [{ image: `url("${rim}")`, size: "100% 100%" }] : []), ...(plain ? [] : PATTERN[texture])];
      if (layers.length) {
        element.style.setProperty("background-image", layers.map((layer) => layer.image).join(", "));
        element.style.setProperty("background-size", layers.map((layer) => layer.size).join(", "));
      } else {
        element.style.removeProperty("background-image");
        element.style.removeProperty("background-size");
      }

      const key = !disabled && !plain && refractsBackdrop() ? acquireTextureFilter(texture, fitted, tuned) : null;
      unbend();
      held = key;
      const id = key && textureFilterId(key);
      if (id) {
        const value = `blur(${blur}px) url("#${id}") saturate(${saturate})`;
        element.style.setProperty("backdrop-filter", value);
        element.style.setProperty("-webkit-backdrop-filter", value);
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
    const themed = new MutationObserver(fit);
    themed.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-contrast", "data-os"] });
    return () => {
      resized.disconnect();
      themed.disconnect();
      clearTimeout(timer);
      unbend();
      for (const name of painted) element.style.removeProperty(name);
      delete element.dataset.liquid;
      setActive(false);
    };
  }, [ref, texture, disabled, blur, saturate, opticsKey]);

  return active;
}

/** The pane's classes: a thin fill, the blur it falls back to, its edge. */
export function texturedGlassClasses(texture: GlassTexture): string {
  return cn(
    "relative isolate text-foreground",
    texture === "frosted" ? "bg-[color-mix(in_oklab,var(--glass-light)_16%,var(--glass))] backdrop-blur-xl" : "bg-(--glass-clear)",
    texture === "reeded" && "backdrop-blur-[6px]",
    texture === "block" && "backdrop-blur-[8px]",
    "backdrop-saturate-150 shadow-[inset_0_0_0_0.5px_var(--glass-edge),0_1px_3px_var(--glass-drop)]",
  );
}

export type TexturedGlassProps = React.ComponentProps<"div"> & TexturedGlassOptions;

/** A pane of textured glass. Shape it with a border radius; the rim light follows. */
export function TexturedGlass({
  texture,
  frost,
  saturate,
  disabled,
  pitch,
  strength,
  dispersion,
  smear,
  ripple,
  className,
  ref,
  ...props
}: TexturedGlassProps) {
  const own = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => own.current!, []);
  useTexturedGlass(own, { texture, frost, saturate, disabled, pitch, strength, dispersion, smear, ripple });
  return <div ref={own} data-slot="textured-glass" data-texture={texture} className={cn("rounded-3xl", texturedGlassClasses(texture), className)} {...props} />;
}

type Pane = Omit<TexturedGlassProps, "texture">;

/** Upright ribs, each showing a squeezed, flipped slice of what is behind. */
export const ReededGlass = (props: Pane) => <TexturedGlass texture="reeded" {...props} />;

/** A grid of rippled pillow lenses with grout between. */
export const GlassBlock = (props: Pane) => <TexturedGlass texture="block" {...props} />;

/** Sandblasted: a heavy blur with a fine grain through it. */
export const FrostedGlass = (props: Pane) => <TexturedGlass texture="frosted" {...props} />;

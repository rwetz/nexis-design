// Textured glass: the patterned glass of windows and partitions, where the
// whole pane bends the backdrop, not only its rim.
//
// - Reeded (fluted): upright ribs, each a half cylinder. A rib shows a slice
//   of what is behind it squeezed and flipped, smeared across a little.
// - Glass block: a grid of cells, each a pillow lens with a ripple in it.
// - Frosted: sandblasted. A heavy blur scattered by a fine grain.
//
// Same method as liquid glass (lib/liquid-glass): a map of how far each pixel
// is pulled, drawn for the pane's size, fed to feDisplacementMap once per
// colour for a little dispersion. Every rib and cell pulls towards its own
// middle, so nothing reaches past the pane's edge. Chromium only; elsewhere
// the pane keeps a plain blur.

import { hostSvg } from "./liquid-glass";

export type GlassTexture = "reeded" | "block" | "frosted";

export interface TextureOptics {
  /** Width of a rib, or size of a cell, in px. Fitted so whole ones fill the pane. Unused by frosted. */
  pitch: number;
  /**
   * How far it pulls. Reeded and block: as a multiple of the pitch (2 flips
   * each rib edge to edge). Frosted: the grain's scatter, in px.
   */
  strength: number;
  /** How much further red bends than blue. */
  dispersion: number;
  /** Blur along the ribs' run before they bend, in px (both ways for block). */
  smear: number;
  /** Waviness inside a block, 0 to 1. */
  ripple: number;
}

export const TEXTURE_OPTICS: Record<GlassTexture, TextureOptics> = {
  reeded: { pitch: 12, strength: 2, dispersion: 0.3, smear: 6, ripple: 0 },
  block: { pitch: 64, strength: 0.9, dispersion: 0.3, smear: 1, ripple: 0.6 },
  frosted: { pitch: 0, strength: 4, dispersion: 0, smear: 0, ripple: 0 },
};

export interface TextureFit {
  width: number;
  height: number;
  /** The fitted rib or cell size. */
  cellWidth: number;
  cellHeight: number;
}

/** Fits whole ribs (across) or cells (both ways) into a pane. */
export function fitTexture(texture: GlassTexture, width: number, height: number, pitch: number): TextureFit {
  if (texture === "frosted" || pitch <= 0) return { width, height, cellWidth: width, cellHeight: height };
  const cellWidth = width / Math.max(1, Math.round(width / pitch));
  const cellHeight = texture === "block" ? height / Math.max(1, Math.round(height / pitch)) : height;
  return { width, height, cellWidth, cellHeight };
}

// The pull across a lens, from -1 at its left edge to 1 at its right: a
// cylinder's surface steepens towards its edges, so the pull grows faster there.
const lens = (s: number) => s * (0.55 + 0.45 * s * s);

/** The pull maps, as greys (128 = none): across, and down (block only). */
export function textureMaps(
  texture: Exclude<GlassTexture, "frosted">,
  fit: TextureFit,
  optics: TextureOptics,
  density: number,
): { columns: number; rows: number; across: Uint8ClampedArray; down?: Uint8ClampedArray } {
  const columns = Math.max(1, Math.round(fit.width * density));
  const rows = texture === "reeded" ? 1 : Math.max(1, Math.round(fit.height * density));
  const across = new Uint8ClampedArray(columns * rows * 4);
  const down = texture === "block" ? new Uint8ClampedArray(columns * rows * 4) : undefined;
  const grey = (data: Uint8ClampedArray, i: number, pull: number) => {
    data[i] = data[i + 1] = data[i + 2] = Math.round((0.5 - 0.5 * Math.max(-1, Math.min(1, pull))) * 255);
    data[i + 3] = 255;
  };
  const at = (position: number, cell: number) => (((position % cell) + cell) % cell) / cell;
  // Pressed glass ripples: two crossing waves, so the cell isn't a plain lens.
  const wave = (u: number, v: number) => Math.sin(u * Math.PI * 5 + v * Math.PI * 2) + 0.5 * Math.sin(v * Math.PI * 7 - u * Math.PI * 3);

  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * fit.height;
    const v = at(y, fit.cellHeight);
    for (let column = 0; column < columns; column++) {
      const x = ((column + 0.5) / columns) * fit.width;
      const u = at(x, fit.cellWidth);
      const i = (row * columns + column) * 4;
      const s = 2 * u - 1;
      if (!down) {
        grey(across, i, lens(s));
        continue;
      }
      const t = 2 * v - 1;
      // Pulled less by the ripple near the cell's edge, where it would reach out.
      const calm = (1 - s * s) * (1 - t * t);
      grey(across, i, lens(s) * 0.6 + optics.ripple * 0.45 * calm * wave(u, v));
      grey(down, i, lens(t) * 0.6 + optics.ripple * 0.45 * calm * wave(v, u));
    }
  }
  return { columns, rows, across, down };
}

// ── The filter ─────────────────────────────────────────────────────────────

const SVG_NS = "http://www.w3.org/2000/svg";
const CHANNELS = ["1 0 0 0 0  0 0 0 0 0  0 0 0 0 0", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0"];

function el(name: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function png(columns: number, rows: number, data: Uint8ClampedArray): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const image = context.createImageData(columns, rows);
  image.data.set(data);
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Builds the filter for one textured pane, in the element's own px. */
export function textureFilter(id: string, texture: GlassTexture, fit: TextureFit, optics: TextureOptics): SVGElement | null {
  const box = { x: 0, y: 0, width: fit.width, height: fit.height };
  const filter = el("filter", { id, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", ...box });

  if (texture === "frosted") {
    // A fine grain scatters the blurred backdrop: sandblasted, not smooth.
    filter.append(
      el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.9, numOctaves: 2, seed: 7, result: "grain", ...box }),
      el("feDisplacementMap", { in: "SourceGraphic", in2: "grain", scale: optics.strength, xChannelSelector: "R", yChannelSelector: "G", ...box }),
    );
    return filter;
  }

  const density = Math.min(globalThis.devicePixelRatio || 1, 2);
  const maps = textureMaps(texture, fit, optics, density);
  const across = png(maps.columns, maps.rows, maps.across);
  const down = maps.down && png(maps.columns, maps.rows, maps.down);
  if (!across || (maps.down && !down)) return null;

  const image = (href: string, result: string) => el("feImage", { href, preserveAspectRatio: "none", result, ...box });
  filter.append(
    // Smeared along the ribs' run first: reeded glass keeps the up and down of
    // what is behind it and loses the across.
    el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: texture === "reeded" ? `${optics.smear} 0` : optics.smear, result: "smeared" }),
    image(across, "across"),
    el("feFlood", { "flood-color": "rgb(128, 128, 128)", result: "neutral", ...box }),
  );
  if (down) filter.append(image(down, "down"));
  // Each pull as a grey with an alpha of one half (no pull) for the other direction.
  for (const pull of down ? ["across", "down"] : ["across"]) {
    const half = el("feComponentTransfer", { in: `${pull}-grey`, result: `${pull}-pull` });
    half.append(el("feFuncA", { type: "linear", slope: 0, intercept: 0.5 }));
    filter.append(el("feComposite", { in: pull, in2: "neutral", operator: "over", result: `${pull}-grey` }), half);
  }

  const reach = optics.strength * fit.cellWidth;
  const reachDown = optics.strength * fit.cellHeight;
  const spectrum = [1 + 0.2 * optics.dispersion, 1 + 0.1 * optics.dispersion, 1];
  CHANNELS.forEach((_, i) => {
    filter.append(
      el("feDisplacementMap", {
        in: "smeared",
        in2: "across-pull",
        scale: reach * spectrum[i]!,
        xChannelSelector: "R",
        yChannelSelector: "A",
        result: down ? `across-${i}` : `ray-${i}`,
        ...box,
      }),
    );
    if (down) {
      filter.append(
        el("feDisplacementMap", { in: `across-${i}`, in2: "down-pull", scale: reachDown * spectrum[i]!, xChannelSelector: "A", yChannelSelector: "R", result: `ray-${i}` }),
      );
    }
  });
  const matrix = (input: string, values: string, result: string) => el("feColorMatrix", { in: input, type: "matrix", values, result });
  const sum = (a: string, b: string, result: string) => el("feComposite", { in: a, in2: b, operator: "arithmetic", k2: 1, k3: 1, result });
  // A third of each ray's alpha and its own colour, added up, the colour tripled back.
  filter.append(
    ...CHANNELS.map((channel, i) => matrix(`ray-${i}`, `${channel}  0 0 0 0.3333 0`, `light-${i}`)),
    sum("light-0", "light-1", "light-01"),
    sum("light-01", "light-2", "spread"),
    matrix("spread", "3 0 0 0 0  0 3 0 0 0  0 0 3 0 0  0 0 0 1 0", "bent"),
  );
  return filter;
}

// ── Sharing filters between panes ──────────────────────────────────────────

const filters = new Map<string, { id: string; node: SVGElement; users: number }>();
let next = 0;

/** Takes a filter for this pane, building it if none has one yet. Give it back with `releaseTextureFilter`. */
export function acquireTextureFilter(texture: GlassTexture, fit: TextureFit, optics: TextureOptics): string | null {
  const key = [texture, fit.width, fit.height, fit.cellWidth, fit.cellHeight, ...Object.values(optics), globalThis.devicePixelRatio].join("|");
  const found = filters.get(key);
  if (found) {
    found.users++;
    return key;
  }
  const id = `nexis-texture-${next++}`;
  const node = textureFilter(id, texture, fit, optics);
  if (!node) return null;
  hostSvg().append(node);
  filters.set(key, { id, node, users: 1 });
  return key;
}

export function releaseTextureFilter(key: string): void {
  const found = filters.get(key);
  if (!found || --found.users > 0) return;
  found.node.remove();
  filters.delete(key);
}

export const textureFilterId = (key: string): string | undefined => filters.get(key)?.id;

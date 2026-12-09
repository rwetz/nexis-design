// Liquid glass: a backdrop that bends at a surface's rim the way light bends
// through a rounded bezel, split a little by colour and lit along the edge.
//
// The optics are ported from Glisse (https://github.com/0kzh/glisse, MIT,
// Copyright (c) 2026 Kelvin Zhang), which in turn follows
// https://kube.io/blog/liquid-glass-css-svg/. Only the math and the filter
// graph are taken; there are no Glisse components or styles here. The
// copyright notice is kept as the MIT license asks.
//
// How it works:
// 1. For a rounded rectangle of a given size, draw three small maps:
//    the pull across and the pull down (greys, 128 = none), and the light
//    caught on the rim (grey for its strength, alpha where the rim bends).
//    Greys come through Chromium's wide-gamut colour conversion unchanged,
//    where a red/green map would not, so each direction gets its own map.
// 2. Build an SVG filter that displaces its input by those maps, once each
//    for red, green and blue at slightly different strengths (dispersion),
//    adds the rim light, and leaves everything past the rim untouched.
// 3. Use it as `backdrop-filter: blur() url(#filter) saturate()`. Only
//    Chromium applies an SVG filter to the live backdrop (WebView2 on
//    Windows); everywhere else the surface keeps its plain frosted blur.

export interface GlassShape {
  width: number;
  height: number;
  /** Corner radius in px, clamped to half the shorter side. */
  radius: number;
}

export interface GlassOptics {
  /** Width of the bending band, as a share of the shorter side. */
  depth: number;
  /** Most the band can be, in px. */
  maxDepth: number;
  /** How far the rim reaches for what it shows, as a multiple of the band's width. */
  strength: number;
  /** How much further red bends than blue: at 1, a fifth further. */
  dispersion: number;
  /**
   * Strength of a light the filter adds over the bend, 0 to 1. Off by
   * default: surfaces paint their rim light instead (`rimLayers`), so frost
   * never blurs it.
   */
  shine: number;
}

export const DEFAULT_OPTICS: GlassOptics = { depth: 0.3, maxDepth: 36, strength: 2, dispersion: 0.6, shine: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// How far a rounded bezel bends, from 1 at its very edge to 0 where it meets
// the flat of the glass, `t` being how far in that is. A ray straight down
// through a squircle surface, refracted by glass of index 1.5, lands further
// in by the tangent of how far it turned, times the glass under it.
const BEZEL = (() => {
  const samples = new Float32Array(256);
  let most = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = Math.max(0.004, i / (samples.length - 1));
    const surface = (1 - (1 - t) ** 4) ** 0.25;
    const incident = Math.atan((1 - t) ** 3 / surface ** 3);
    const refracted = Math.asin(Math.sin(incident) / 1.5);
    samples[i] = Math.tan(incident - refracted) * (0.6 + surface);
    most = Math.max(most, samples[i]!);
  }
  return samples.map((sample) => sample / most);
})();

function bezel(t: number): number {
  const at = clamp(t, 0, 1) * (BEZEL.length - 1);
  const lower = Math.floor(at);
  const a = BEZEL[lower]!;
  return a + (BEZEL[Math.min(lower + 1, BEZEL.length - 1)]! - a) * (at - lower);
}

/** Signed distance to a rounded rectangle centred on the origin; negative inside. */
function distance(x: number, y: number, halfWidth: number, halfHeight: number, radius: number): number {
  const qx = Math.abs(x) - halfWidth + radius;
  const qy = Math.abs(y) - halfHeight + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/** Width of the bending band, in px. */
export function bandOf({ width, height }: GlassShape, optics: GlassOptics): number {
  return Math.min(optics.depth * Math.min(width, height), optics.maxDepth);
}

export interface GlassMaps {
  columns: number;
  rows: number;
  across: Uint8ClampedArray;
  down: Uint8ClampedArray;
  light: Uint8ClampedArray;
}

// The light: a glow along the light's axis and a thin lit edge, as Aave's
// dark-surround light.
const LIGHT = { angle: 45, glow: 0.4, spread: 0.5, glowPower: 1.5, edge: 0.5, edgeWidth: 2, edgePower: 1.5 };

/** Draws a shape's maps at `density` device pixels to the CSS px. */
export function glassMaps(shape: GlassShape, optics: GlassOptics, density: number): GlassMaps {
  const { width, height } = shape;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const radius = clamp(shape.radius, 0, Math.min(halfWidth, halfHeight));
  const band = bandOf(shape, optics);
  // Round each corner's way in at least as much as the band is wide, so the
  // pull turns smoothly even round a sharp corner.
  const round = clamp(Math.max(radius, band), 0, Math.min(halfWidth, halfHeight));
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const across = new Uint8ClampedArray(columns * rows * 4);
  const down = new Uint8ClampedArray(columns * rows * 4);
  const light = new Uint8ClampedArray(columns * rows * 4);
  const cos = Math.cos((LIGHT.angle * Math.PI) / 180);
  const sin = Math.sin((LIGHT.angle * Math.PI) / 180);
  const glowStart = (1 - LIGHT.spread) * Math.SQRT2;
  const glowRange = LIGHT.spread * Math.SQRT2;

  const grey = (data: Uint8ClampedArray, i: number, value: number, alpha = 255) => {
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = alpha;
  };
  // Start every pixel at no pull and no light (grey 128; the light clear),
  // then draw only the band along the rim: the flat middle stays as it is.
  new Uint32Array(across.buffer).fill(0xff808080);
  new Uint32Array(down.buffer).fill(0xff808080);
  new Uint32Array(light.buffer).fill(0x00808080);

  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * height - halfHeight;
    // This row's middle, further in from both sides than the band (and
    // clear of the corners), bends nothing.
    const fromSide = halfHeight - Math.abs(y);
    const inner = fromSide > band ? halfWidth - Math.max(band, fromSide < radius ? radius : 0) : 0;
    const from = inner > 0 ? Math.ceil(((halfWidth - inner) / width) * columns) : columns;
    const to = columns - from;
    for (let column = 0; column < columns; column++) {
      if (column === from && to > from) column = to;
      const i = (row * columns + column) * 4;
      const x = ((column + 0.5) / columns) * width - halfWidth;
      const edge = distance(x, y, halfWidth, halfHeight, radius);
      if (edge >= 0 || band <= 0 || -edge >= band) {
        grey(across, i, 128);
        grey(down, i, 128);
        grey(light, i, 128, 0);
        continue;
      }
      // The way out through the nearest rim.
      let px = 0;
      let py = 0;
      const qx = Math.abs(x) - halfWidth + round;
      const qy = Math.abs(y) - halfHeight + round;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy);
        px = (Math.sign(x) * qx) / length;
        py = (Math.sign(y) * qy) / length;
      } else if (qx > qy) px = Math.sign(x);
      else py = Math.sign(y);
      const amount = bezel(-edge / band);
      grey(across, i, Math.round((0.5 - 0.5 * px * amount) * 255));
      grey(down, i, Math.round((0.5 - 0.5 * py * amount) * 255));

      const facing = Math.abs(clamp(x / halfWidth, -1, 1) * cos + clamp(y / halfHeight, -1, 1) * sin);
      const glow = LIGHT.glow * clamp((facing - glowStart) / glowRange, 0, 1) ** LIGHT.glowPower * amount;
      const rim = LIGHT.edge * Math.max(0, 1 + edge / LIGHT.edgeWidth) * facing ** LIGHT.edgePower;
      // Fully in once the bend is a twentieth of its strength; smoothed over
      // the last pixel at the edge.
      const bends = Math.min(1, amount * 20, -edge);
      grey(light, i, Math.round(127 * Math.min(1, glow + rim) + 128), Math.round(255 * bends));
    }
  }
  return { columns, rows, across, down, light };
}

// ── The rim light ─────────────────────────────────────────────────────────
//
// The light on a glass rim as iOS draws it: a line brightest at the very
// edge and gone 1.2px in, slightly bowed. A light from the top left lights
// the left side and top, and its reflection the right side and bottom; it
// fades out over the two corners between, and is a little wider on the two
// it faces. Painted as the surface's background image, over its fill and
// under its content, so it reads in every browser, bending or not.

const RIM_WIDTH = 1.22;

/** Where a point stands against a rounded rectangle's edge, and the edge's outward normal there (for x, y >= 0). */
function edgeOf(x: number, y: number, halfWidth: number, halfHeight: number, radius: number): { distance: number; nx: number; ny: number } {
  const qx = Math.abs(x) - halfWidth + radius;
  const qy = Math.abs(y) - halfHeight + radius;
  if (qx > 0 && qy > 0) {
    const length = Math.hypot(qx, qy);
    return { distance: length - radius, nx: qx / length, ny: qy / length };
  }
  return qx > qy ? { distance: qx - radius, nx: 1, ny: 0 } : { distance: qy - radius, nx: 0, ny: 1 };
}

/** An sRGB colour, 0 to 255 a channel. */
export type Rgb = readonly [number, number, number];

/** The rim light, in `colour` with alpha, at `density` device pixels to the px. */
export function rimMap(
  shape: GlassShape,
  shine: number,
  density: number,
  colour: Rgb = [255, 255, 255],
): { columns: number; rows: number; data: Uint8ClampedArray } {
  const { width, height } = shape;
  const columns = Math.max(1, Math.round(width * density));
  const rows = Math.max(1, Math.round(height * density));
  const data = new Uint8ClampedArray(columns * rows * 4);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corner = clamp(shape.radius, 0, Math.min(halfWidth, halfHeight));
  const half = 0.5 / density;
  // Only a band along the edge is lit: each row's middle, clear of the
  // corners and further in than the band, is skipped.
  const band = 2 * RIM_WIDTH + 2 / density;
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows) * height - halfHeight;
    const down = halfHeight - Math.abs(y);
    const inner = down > band ? halfWidth - Math.max(band, down < corner ? corner : 0) : 0;
    const from = inner > 0 ? Math.ceil(((halfWidth - inner) / width) * columns) : columns;
    const to = columns - from;
    for (let column = 0; column < columns; column++) {
      if (column === from && to > from) column = to;
      const x = ((column + 0.5) / columns) * width - halfWidth;
      const edge = edgeOf(x, y, halfWidth, halfHeight, corner);
      const depth = -edge.distance;
      if (depth < -half || depth > 2 * RIM_WIDTH) continue;
      // 1 along the lit sides, about 1.4 on the corners they meet at, 0 on the others.
      const facing = Math.abs(Math.sign(x) * edge.nx + Math.sign(y) * edge.ny);
      const along = Math.max(0, depth) / (RIM_WIDTH * Math.sqrt(Math.max(1, facing)));
      const cover = clamp((depth + half) * density, 0, 1);
      const light = along < 1 ? shine * Math.min(1, facing) ** 1.5 * (1 - along ** 1.5) * cover : 0;
      if (light <= 0) continue;
      const i = (row * columns + column) * 4;
      data[i] = colour[0];
      data[i + 1] = colour[1];
      data[i + 2] = colour[2];
      data[i + 3] = Math.round(255 * light);
    }
  }
  return { columns, rows, data };
}

// The rim as pieces: four corners, and edges whose every pixel along them is
// alike, so a surface of any size takes the same pieces, the edges stretched
// along their length. A surface that changes size (a list filtering as you
// type, a dragged window) keeps a true rim with nothing redrawn. A side too
// short to slice is drawn whole, at its length.

/** One layer of a surface's background. Position defaults to the top left, repeat to `repeat`. */
export interface BackgroundLayer {
  image: string;
  size: string;
  position?: string;
  repeat?: string;
}

interface Slice {
  /** First device pixel of the drawn picture, and how many. */
  from: number;
  count: number;
  size: string;
  position: string;
}

// Device pixels in each edge piece.
const MIDDLE = 2;

function slicesOf(length: number, reach: number, density: number): { pixels: number; slices: Slice[] } {
  const whole = Math.max(1, Math.round(length * density));
  if (whole < 2 * reach + MIDDLE) return { pixels: whole, slices: [{ from: 0, count: whole, size: "100%", position: "0px" }] };
  const corner = reach / density;
  return {
    pixels: 2 * reach + MIDDLE,
    slices: [
      { from: 0, count: reach, size: `${corner}px`, position: "0px" },
      { from: reach, count: MIDDLE, size: `calc(100% - ${2 * corner}px)`, position: `${corner}px` },
      { from: reach + MIDDLE, count: reach, size: `${corner}px`, position: "100%" },
    ],
  };
}

const rims = new Map<string, BackgroundLayer[]>();

/**
 * The rim light for a shape, as background layers: drawn
 * once per corner, shine and colour, and fit to any size by its layers.
 */
export function rimLayers(shape: GlassShape, shine: number, colour?: Rgb): BackgroundLayer[] {
  const density = Math.min(globalThis.devicePixelRatio || 1, 2);
  const radius = clamp(shape.radius, 0, Math.min(shape.width, shape.height) / 2);
  // A corner piece takes the whole curve and the lit band past it.
  const reach = Math.ceil(Math.max(radius, 2 * RIM_WIDTH + 2 / density) * density);
  const across = slicesOf(shape.width, reach, density);
  const down = slicesOf(shape.height, reach, density);
  const key = [across.pixels, down.pixels, radius, shine, density, colour?.join(",")].join("|");
  const found = rims.get(key);
  if (found) return found;

  const drawn = { width: across.pixels / density, height: down.pixels / density, radius };
  const { columns, rows, data } = rimMap(drawn, shine, density, colour);
  const image = new ImageData(data as Uint8ClampedArray<ArrayBuffer>, columns, rows);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return [];
  const layers: BackgroundLayer[] = [];
  for (const y of down.slices) {
    for (const x of across.slices) {
      // Skip a piece with no light in it (the middle of a sliced surface).
      let lit = false;
      for (let row = y.from; row < y.from + y.count && !lit; row++) {
        for (let column = x.from; column < x.from + x.count; column++) {
          if (data[(row * columns + column) * 4 + 3]) {
            lit = true;
            break;
          }
        }
      }
      if (!lit) continue;
      canvas.width = x.count;
      canvas.height = y.count;
      context.putImageData(image, -x.from, -y.from, x.from, y.from, x.count, y.count);
      layers.push({ image: `url("${canvas.toDataURL()}")`, size: `${x.size} ${y.size}`, position: `${x.position} ${y.position}`, repeat: "no-repeat" });
    }
  }
  // Keep the last few dozen: a side too short to slice draws one per length.
  if (rims.size > 48) rims.delete(rims.keys().next().value!);
  rims.set(key, layers);
  return layers;
}

export const PAINTED = ["background-image", "background-size", "background-position", "background-repeat"] as const;

/** Paints `layers` as the element's background images, or takes them off. */
export function paintLayers(element: HTMLElement, layers: readonly BackgroundLayer[]): void {
  if (!layers.length) {
    for (const name of PAINTED) element.style.removeProperty(name);
    return;
  }
  element.style.setProperty("background-image", layers.map((layer) => layer.image).join(", "));
  element.style.setProperty("background-size", layers.map((layer) => layer.size).join(", "));
  element.style.setProperty("background-position", layers.map((layer) => layer.position ?? "0px 0px").join(", "));
  element.style.setProperty("background-repeat", layers.map((layer) => layer.repeat ?? "repeat").join(", "));
}

// A dragged window resizes every frame, and drawing a bend is a few ms.
const SETTLE = 120;

/**
 * Calls `fit` when the element changes size: straight away (before the
 * frame is painted), then at most once every 120 ms while it keeps changing,
 * and once more after the last change. Returns the way to stop.
 */
export function watchSize(element: Element, fit: () => void): () => void {
  let last = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    timer = undefined;
    last = performance.now();
    fit();
  };
  const observer = new ResizeObserver(() => {
    if (timer !== undefined) return;
    const wait = last + SETTLE - performance.now();
    if (wait <= 0) run();
    else timer = setTimeout(run, wait);
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    clearTimeout(timer);
  };
}

let probe: CanvasRenderingContext2D | null | undefined;

/**
 * Any CSS colour (oklch, color-mix, a custom property's value) as sRGB, by
 * painting one pixel of it. Undefined if it can't be read.
 */
export function resolveColour(css: string): Rgb | undefined {
  if (!css) return;
  if (probe === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return;
  probe.clearRect(0, 0, 1, 1);
  // An unreadable colour leaves the pixel clear, so it reads as undefined.
  probe.fillStyle = "transparent";
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  // Unpremultiplied already; a colour with no alpha has nothing to say.
  return a ? [r!, g!, b!] : undefined;
}

// ── The filter ─────────────────────────────────────────────────────────────

const SVG_NS = "http://www.w3.org/2000/svg";
const CHANNELS = ["1 0 0 0 0  0 0 0 0 0  0 0 0 0 0", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0"];

function el(name: string, attributes: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function png(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, maps: GlassMaps, data: Uint8ClampedArray): string {
  const image = context.createImageData(maps.columns, maps.rows);
  image.data.set(data);
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * Builds the filter for one shape. `reach` is how far the rim reaches, in px.
 * The filter works in the element's own px, from its top left.
 */
export function glassFilter(id: string, shape: GlassShape, optics: GlassOptics): SVGElement | null {
  const density = Math.min(globalThis.devicePixelRatio || 1, 2);
  const maps = glassMaps(shape, optics, density);
  const canvas = document.createElement("canvas");
  canvas.width = maps.columns;
  canvas.height = maps.rows;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const urls = { across: png(canvas, context, maps, maps.across), down: png(canvas, context, maps, maps.down), light: png(canvas, context, maps, maps.light) };

  const { width, height } = shape;
  const box = { x: 0, y: 0, width, height };
  const reach = optics.strength * bandOf(shape, optics);
  const spectrum = [1 + 0.2 * optics.dispersion, 1 + 0.1 * optics.dispersion, 1];
  const matrix = (input: string, values: string, result: string) => el("feColorMatrix", { in: input, type: "matrix", values, result });
  const sum = (a: string, b: string, result: string, k2 = 1, k3 = 1) => el("feComposite", { in: a, in2: b, operator: "arithmetic", k2, k3, result });

  const filter = el("filter", { id, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", ...box });
  const image = (href: string, result: string) => el("feImage", { href, preserveAspectRatio: "none", result, ...box });
  filter.append(
    image(urls.across, "across"),
    image(urls.down, "down"),
    image(urls.light, "raw"),
    el("feFlood", { "flood-color": "rgb(128, 128, 128)", result: "neutral", ...box }),
  );
  // Each pull as a grey, with an alpha of one half (no pull) for the other direction.
  for (const pull of ["across", "down"]) {
    const half = el("feComponentTransfer", { in: `${pull}-grey`, result: `${pull}-pull` });
    half.append(el("feFuncA", { type: "linear", slope: 0, intercept: 0.5 }));
    filter.append(el("feComposite", { in: pull, in2: "neutral", operator: "over", result: `${pull}-grey` }), half);
  }
  // One ray per colour: the backdrop displaced as far as that colour bends.
  CHANNELS.forEach((_, i) => {
    filter.append(
      el("feDisplacementMap", { in: "SourceGraphic", in2: "across-pull", scale: reach * spectrum[i]!, xChannelSelector: "R", yChannelSelector: "A", result: `across-${i}`, ...box }),
      el("feDisplacementMap", { in: `across-${i}`, in2: "down-pull", scale: reach * spectrum[i]!, xChannelSelector: "A", yChannelSelector: "R", result: `ray-${i}` }),
    );
  });
  // Keep a third of each ray's alpha and its own colour, add them up, and
  // triple the colour back.
  filter.append(
    ...CHANNELS.map((channel, i) => matrix(`ray-${i}`, `${channel}  0 0 0 0.3333 0`, `light-${i}`)),
    sum("light-0", "light-1", "light-01"),
    sum("light-01", "light-2", "spread"),
    matrix("spread", "3 0 0 0 0  0 3 0 0 0  0 0 3 0 0  0 0 0 1 0", "bent"),
  );
  let lit = "bent";
  if (optics.shine > 0) {
    filter.append(
      matrix("raw", `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 ${-128 / 255}`, "glint"),
      sum("glint", "bent", "lit", optics.shine, 1),
    );
    lit = "lit";
  }
  // The bent backdrop where the rim bends, the backdrop as it was elsewhere.
  filter.append(
    el("feComposite", { in: lit, in2: "raw", operator: "in", result: "inside" }),
    el("feComposite", { in: "SourceGraphic", in2: "raw", operator: "out", result: "outside" }),
    sum("inside", "outside", "seen"),
  );
  return filter;
}

// ── Sharing filters between surfaces ──────────────────────────────────────

let host: SVGSVGElement | null = null;
const filters = new Map<string, { id: string; node: SVGElement; users: number }>();
let next = 0;

/** The hidden <svg> the glass filters live in. */
export function hostSvg(): SVGSVGElement {
  if (host?.isConnected) return host;
  host = document.createElementNS(SVG_NS, "svg") as SVGSVGElement;
  host.setAttribute("aria-hidden", "true");
  host.setAttribute("width", "0");
  host.setAttribute("height", "0");
  host.style.position = "absolute";
  host.style.pointerEvents = "none";
  document.body.append(host);
  return host;
}

const keyOf = (shape: GlassShape, optics: GlassOptics) =>
  [shape.width, shape.height, shape.radius, optics.depth, optics.maxDepth, optics.strength, optics.dispersion, optics.shine, globalThis.devicePixelRatio].join("|");

/** Takes a filter for this shape, building it if no surface has one yet. Give it back with `releaseGlassFilter`. */
export function acquireGlassFilter(shape: GlassShape, optics: GlassOptics): string | null {
  const key = keyOf(shape, optics);
  const found = filters.get(key);
  if (found) {
    found.users++;
    return key;
  }
  const id = `nexis-glass-${next++}`;
  const node = glassFilter(id, shape, optics);
  if (!node) return null;
  hostSvg().append(node);
  filters.set(key, { id, node, users: 1 });
  return key;
}

export function releaseGlassFilter(key: string): void {
  const found = filters.get(key);
  if (!found || --found.users > 0) return;
  found.node.remove();
  filters.delete(key);
}

export const glassFilterId = (key: string): string | undefined => filters.get(key)?.id;

/**
 * Whether this webview bends the live backdrop. Chromium only (WebView2,
 * Chrome, Edge), and not where Nexis turns backdrop filters off: Linux and
 * high contrast.
 */
export function refractsBackdrop(): boolean {
  if (typeof navigator === "undefined" || typeof document === "undefined") return false;
  if (!/Chrom(?:e|ium)\//.test(navigator.userAgent)) return false;
  const root = document.documentElement;
  return root.dataset.os !== "linux" && root.dataset.contrast !== "high";
}

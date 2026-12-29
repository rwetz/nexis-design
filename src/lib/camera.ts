// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * The camera behind `CanvasStage`: pure maths, no DOM. A camera is the world
 * point at the middle of the view and a scale (CSS px per world unit).
 */

export type Point = { x: number; y: number };
export type Camera = { x: number; y: number; k: number };
export type Size = { width: number; height: number };
export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };
export type ZoomLimits = { min: number; max: number };
/** Space the view must keep clear, for example under a floating panel. */
export type Insets = { top?: number; right?: number; bottom?: number; left?: number };

export const clampZoom = (k: number, { min, max }: ZoomLimits) => Math.min(max, Math.max(min, k));

export function worldToScreen(p: Point, cam: Camera, size: Size): Point {
  return { x: (p.x - cam.x) * cam.k + size.width / 2, y: (p.y - cam.y) * cam.k + size.height / 2 };
}

export function screenToWorld(p: Point, cam: Camera, size: Size): Point {
  return { x: (p.x - size.width / 2) / cam.k + cam.x, y: (p.y - size.height / 2) / cam.k + cam.y };
}

/** Zoom by `factor`, keeping the world point under `at` (screen px) where it is. */
export function zoomAt(cam: Camera, size: Size, at: Point, factor: number, limits: ZoomLimits): Camera {
  const k = clampZoom(cam.k * factor, limits);
  const w = screenToWorld(at, cam, size);
  return { k, x: w.x - (at.x - size.width / 2) / k, y: w.y - (at.y - size.height / 2) / k };
}

/** The camera that shows all of `b` inside the view, clear of `insets`. */
export function fitCamera(b: Bounds, size: Size, limits: ZoomLimits, insets: Insets = {}): Camera {
  const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
  const w = Math.max(1, size.width - left - right);
  const h = Math.max(1, size.height - top - bottom);
  const k = clampZoom(Math.min(w / Math.max(1e-6, b.maxX - b.minX), h / Math.max(1e-6, b.maxY - b.minY)), limits);
  return {
    k,
    x: (b.minX + b.maxX) / 2 - (left - right) / 2 / k,
    y: (b.minY + b.maxY) / 2 - (top - bottom) / 2 / k,
  };
}

/**
 * A flight from `a` to `b` at `t` (0 to 1). Scale moves geometrically, so a
 * long zoom feels even; the target stays on a straight screen path rather
 * than swinging past, because position follows the scale.
 */
export function flyCamera(a: Camera, b: Camera, t: number): Camera {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const k = a.k * Math.pow(b.k / a.k, t);
  const same = Math.abs(b.k / a.k - 1) < 1e-3;
  const s = same ? t : (1 / a.k - 1 / k) / (1 / a.k - 1 / b.k);
  return { k, x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
}

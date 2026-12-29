// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * A zoomable, draggable canvas that fills its (relative) parent: maps, node
 * graphs, trees, boards (RULES R4.12, the `canvas` template). It owns the
 * camera and the gestures; the app owns the picture. `draw` paints in world
 * units, `hitTest` says what is under a point, and the rest is callbacks.
 *
 * Gestures: drag the ground to pan (it glides on release), drag an item to
 * move it, wheel or pinch to zoom at the pointer, click to select, double
 * click to open. Keys while focused: arrows pan, + and - zoom, 0 fits,
 * Escape clears.
 *
 * It draws only when something changed: after a render, a gesture, or while
 * `draw` returns true ("still moving"). An idle stage costs nothing, which
 * matters under glass (every bend is filtered again on each new frame).
 *
 * A canvas is one opaque element to a screen reader. `label` names it; the
 * app must also offer its items as real controls (the palette, a list).
 */

import * as React from "react";
import {
  type Bounds,
  type Camera,
  fitCamera,
  flyCamera,
  type Insets,
  type Point,
  screenToWorld,
  type Size,
  worldToScreen,
  zoomAt,
  type ZoomLimits,
} from "../../lib/camera";
import { useReducedMotion } from "../../lib/motion";
import { cn } from "../../lib/utils";

export type StageFrame = Size & {
  camera: Camera;
  /** Milliseconds, the frame's own clock. */
  time: number;
  /** Seconds since the last frame, at most 1/30 (safe to integrate with). */
  dt: number;
  reducedMotion: boolean;
  /** The interface face, ready for `ctx.font`: a canvas does not inherit it. */
  fontFamily: string;
};

export type StageHandle = {
  zoomBy: (factor: number) => void;
  fit: () => void;
  /** Fly until `bounds` fills the view. */
  flyTo: (bounds: Bounds) => void;
  /** Draw again: call it after changing something `draw` reads outside React. */
  redraw: () => void;
  camera: () => Camera;
  toScreen: (p: Point) => Point;
};

export type CanvasStageProps = {
  ref?: React.Ref<StageHandle>;
  /** What the canvas shows, for screen readers. */
  label: string;
  /** Paint in world units; the context is already moved, scaled and cleared. Return true to get another frame. */
  draw: (ctx: CanvasRenderingContext2D, frame: StageFrame) => boolean | void;
  /** What `fit` shows. */
  bounds: () => Bounds;
  hitTest?: (world: Point, camera: Camera) => string | null;
  onHover?: (id: string | null) => void;
  /** A click: an item's id, or null for the ground. */
  onSelect?: (id: string | null) => void;
  /** A double click on an item. */
  onOpen?: (id: string) => void;
  onDragItem?: (id: string, world: Point, phase: "start" | "move" | "end") => void;
  /** After the scale settles on a new value (for a "120%" readout). */
  onZoom?: (k: number) => void;
  zoom?: ZoomLimits;
  /** Room to keep clear of floating controls when fitting and flying. */
  insets?: Insets;
  className?: string;
};

const LIMITS: ZoomLimits = { min: 0.1, max: 8 };
const NO_INSETS: Insets = {};
const CLICK_SLOP = 4;
const FLY_MS = 620;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Gesture =
  | { kind: "idle" }
  | { kind: "press"; at: Point; item: string | null; moved: boolean; last: Point; lastT: number; grab: Point }
  | { kind: "pinch"; dist: number; mid: Point };

export function CanvasStage(props: CanvasStageProps) {
  const { ref, label, className } = props;
  const reduced = useReducedMotion() ?? false;
  const canvas = React.useRef<HTMLCanvasElement>(null);
  // The loop outlives renders, so it reads the latest props from here.
  const latest = React.useRef({ ...props, reduced });
  const engine = React.useRef<ReturnType<typeof createEngine> | null>(null);

  React.useLayoutEffect(() => {
    latest.current = { ...props, reduced };
    engine.current?.redraw();
  });

  React.useEffect(() => {
    const e = createEngine(canvas.current!, () => latest.current);
    engine.current = e;
    return () => {
      engine.current = null;
      e.dispose();
    };
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      zoomBy: (f) => engine.current?.zoomBy(f),
      fit: () => engine.current?.fit(),
      flyTo: (b) => engine.current?.flyTo(b),
      redraw: () => engine.current?.redraw(),
      camera: () => engine.current?.camera() ?? { x: 0, y: 0, k: 1 },
      toScreen: (p) => engine.current?.toScreen(p) ?? p,
    }),
    [],
  );

  return (
    <canvas
      ref={canvas}
      data-slot="canvas-stage"
      role="application"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "absolute inset-0 size-full touch-none outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset",
        className,
      )}
    />
  );
}

function createEngine(el: HTMLCanvasElement, get: () => CanvasStageProps & { reduced: boolean }) {
  const ctx = el.getContext("2d");
  let size: Size = { width: 0, height: 0 };
  let cam: Camera = { x: 0, y: 0, k: 1 };
  let placed = false;
  const fontFamily = getComputedStyle(el).fontFamily || "sans-serif";
  let raf = 0;
  let lastTime = 0;
  let flight: { from: Camera; to: Camera; start: number } | null = null;
  let glide: Point | null = null; // screen px per second
  let reportedZoom = 0;
  let hover: string | null = null;
  let gesture: Gesture = { kind: "idle" };
  const pointers = new Map<number, Point>();
  const limits = () => get().zoom ?? LIMITS;

  const redraw = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
  };

  function tick(now: number) {
    raf = 0;
    const p = get();
    const dt = lastTime ? Math.min(1 / 30, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;
    if (!ctx || size.width === 0) return;
    let moving = false;
    if (flight) {
      const t = Math.min(1, (now - flight.start) / FLY_MS);
      cam = flyCamera(flight.from, flight.to, easeInOut(Math.max(0, t)));
      if (t >= 1) flight = null;
      else moving = true;
    }
    if (glide) {
      cam = { ...cam, x: cam.x - (glide.x * dt) / cam.k, y: cam.y - (glide.y * dt) / cam.k };
      const decay = Math.exp(-dt * 5);
      glide = { x: glide.x * decay, y: glide.y * decay };
      if (Math.hypot(glide.x, glide.y) < 8) glide = null;
      else moving = true;
    }
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    const s = cam.k * dpr;
    ctx.setTransform(s, 0, 0, s, (size.width / 2) * dpr - cam.x * s, (size.height / 2) * dpr - cam.y * s);
    if (p.draw(ctx, { ...size, camera: cam, time: now, dt, reducedMotion: p.reduced, fontFamily })) moving = true;
    if (!moving && cam.k !== reportedZoom) {
      reportedZoom = cam.k;
      p.onZoom?.(cam.k);
    }
    if (moving) redraw();
    else lastTime = 0;
  }

  const stop = () => {
    flight = null;
    glide = null;
  };
  const go = (to: Camera) => {
    stop();
    if (get().reduced) cam = to;
    else flight = { from: cam, to, start: performance.now() };
    redraw();
  };
  const fitted = (b: Bounds) => fitCamera(b, size, limits(), get().insets ?? NO_INSETS);
  const fit = () => go(fitted(get().bounds()));
  const zoomBy = (f: number) => go(zoomAt(flight?.to ?? cam, size, { x: size.width / 2, y: size.height / 2 }, f, limits()));

  const at = (e: { clientX: number; clientY: number }): Point => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const world = (p: Point) => screenToWorld(p, cam, size);
  const hit = (p: Point) => get().hitTest?.(world(p), cam) ?? null;
  const setHover = (id: string | null) => {
    if (id === hover) return;
    hover = id;
    el.style.cursor = id ? "pointer" : "";
    get().onHover?.(id);
    redraw();
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const p = at(e);
    pointers.set(e.pointerId, p);
    el.setPointerCapture(e.pointerId);
    stop();
    if (pointers.size === 2) {
      if (gesture.kind === "press" && gesture.item && gesture.moved) get().onDragItem?.(gesture.item, world(gesture.last), "end");
      const [a, b] = [...pointers.values()];
      gesture = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      return;
    }
    gesture = { kind: "press", at: p, item: hit(p), moved: false, last: p, lastT: performance.now(), grab: { x: 0, y: 0 } };
  };

  const onMove = (e: PointerEvent) => {
    const p = at(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (gesture.kind === "pinch" && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      cam = { ...cam, x: cam.x - (mid.x - gesture.mid.x) / cam.k, y: cam.y - (mid.y - gesture.mid.y) / cam.k };
      cam = zoomAt(cam, size, mid, dist / Math.max(1, gesture.dist), limits());
      gesture = { kind: "pinch", dist, mid };
      redraw();
      return;
    }
    if (gesture.kind !== "press") {
      setHover(hit(p));
      return;
    }
    const g = gesture;
    if (!g.moved) {
      if (Math.hypot(p.x - g.at.x, p.y - g.at.y) < CLICK_SLOP) return;
      g.moved = true;
      if (g.item) get().onDragItem?.(g.item, world(g.at), "start");
      else el.style.cursor = "grabbing";
    }
    const now = performance.now();
    if (g.item) get().onDragItem?.(g.item, world(p), "move");
    else {
      const dt = Math.max(1, now - g.lastT) / 1000;
      const d = { x: p.x - g.last.x, y: p.y - g.last.y };
      cam = { ...cam, x: cam.x - d.x / cam.k, y: cam.y - d.y / cam.k };
      g.grab = { x: g.grab.x * 0.6 + (d.x / dt) * 0.4, y: g.grab.y * 0.6 + (d.y / dt) * 0.4 };
    }
    g.last = p;
    g.lastT = now;
    redraw();
  };

  const onUp = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    const g = gesture;
    gesture = { kind: "idle" };
    if (g.kind !== "press") return;
    const cancelled = e.type === "pointercancel";
    if (!g.moved) {
      if (!cancelled) get().onSelect?.(g.item);
    } else if (g.item) get().onDragItem?.(g.item, world(g.last), "end");
    else {
      el.style.cursor = "";
      // a throw, not a stop-then-release
      if (!cancelled && !get().reduced && performance.now() - g.lastT < 60) glide = g.grab;
    }
    redraw();
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    stop();
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.height : 1);
    // a pinch on a trackpad arrives as ctrl+wheel with small deltas
    const rate = e.ctrlKey ? 0.01 : 0.0016;
    cam = zoomAt(cam, size, at(e), Math.exp(-Math.max(-300, Math.min(300, px)) * rate), limits());
    redraw();
  };

  const onDouble = (e: MouseEvent) => {
    const id = hit(at(e));
    if (id) get().onOpen?.(id);
  };
  const onLeave = () => gesture.kind === "idle" && setHover(null);

  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const step = 80 / cam.k;
    const pan = (x: number, y: number) => {
      stop();
      cam = { ...cam, x: cam.x + x * step, y: cam.y + y * step };
      redraw();
    };
    if (e.key === "ArrowLeft") pan(-1, 0);
    else if (e.key === "ArrowRight") pan(1, 0);
    else if (e.key === "ArrowUp") pan(0, -1);
    else if (e.key === "ArrowDown") pan(0, 1);
    else if (e.key === "+" || e.key === "=") zoomBy(1.4);
    else if (e.key === "-") zoomBy(1 / 1.4);
    else if (e.key === "0") fit();
    else if (e.key === "Escape") get().onSelect?.(null);
    else return;
    e.preventDefault();
  };

  const measure = () => {
    const width = el.clientWidth;
    const height = el.clientHeight;
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    size = { width, height };
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    if (!placed) {
      placed = true;
      cam = fitted(get().bounds());
    }
    redraw();
  };
  // text drawn before the web font arrives would keep the fallback until the next change
  void document.fonts?.ready.then(() => el.isConnected && redraw());
  const observer = new ResizeObserver(measure);
  observer.observe(el);
  measure();
  const onVisible = () => {
    lastTime = 0;
    redraw();
  };

  document.addEventListener("visibilitychange", onVisible);
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("dblclick", onDouble);
  el.addEventListener("keydown", onKey);
  // React's onWheel is passive; zooming must keep the page still
  el.addEventListener("wheel", onWheel, { passive: false });

  return {
    redraw,
    fit,
    zoomBy,
    flyTo: (b: Bounds) => go(fitted(b)),
    camera: () => cam,
    toScreen: (p: Point) => worldToScreen(p, cam, size),
    dispose: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("dblclick", onDouble);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("wheel", onWheel);
    },
  };
}

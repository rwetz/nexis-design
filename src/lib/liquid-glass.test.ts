// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_OPTICS, bandOf, glassMaps, watchSize } from "./liquid-glass";

describe("watchSize", () => {
  let fire: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          fire = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("refits at once, then once a settle while resizing, then after the last", () => {
    const fit = vi.fn();
    const stop = watchSize(document.createElement("div"), fit);
    fire();
    expect(fit).toHaveBeenCalledTimes(1); // straight away, not after a pause
    vi.advanceTimersByTime(30);
    fire();
    vi.advanceTimersByTime(30);
    fire();
    expect(fit).toHaveBeenCalledTimes(1); // held while it keeps changing
    vi.advanceTimersByTime(60);
    expect(fit).toHaveBeenCalledTimes(2); // and fit to where it ended
    vi.advanceTimersByTime(500);
    fire();
    expect(fit).toHaveBeenCalledTimes(3); // a later change is fit at once again
    stop();
  });

  it("drops a pending refit when stopped", () => {
    const fit = vi.fn();
    const stop = watchSize(document.createElement("div"), fit);
    fire();
    fire();
    stop();
    vi.advanceTimersByTime(500);
    expect(fit).toHaveBeenCalledTimes(1);
  });
});

describe("glassMaps", () => {
  it("bends only the band along the rim", () => {
    const shape = { width: 300, height: 200, radius: 24 };
    const maps = glassMaps(shape, DEFAULT_OPTICS, 1);
    const band = bandOf(shape, DEFAULT_OPTICS);
    const at = (data: Uint8ClampedArray, x: number, y: number) => Array.from(data.slice((y * maps.columns + x) * 4, (y * maps.columns + x) * 4 + 4));
    // The flat middle: no pull, no light.
    expect(at(maps.across, 150, 100)).toEqual([128, 128, 128, 255]);
    expect(at(maps.light, 150, 100)).toEqual([128, 128, 128, 0]);
    // Just inside the left rim: pulled across, not down.
    expect(at(maps.across, 2, 100)[0]).not.toBe(128);
    expect(at(maps.down, 2, 100)[0]).toBe(128);
    // Past the band, straight in from the rim, nothing bends.
    expect(at(maps.across, Math.ceil(band) + 1, 100)[0]).toBe(128);
  });
});

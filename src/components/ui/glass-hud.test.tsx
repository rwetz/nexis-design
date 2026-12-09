// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GlassHud } from "./glass-media";

afterEach(cleanup);

const lit = (value: number, steps?: number) => {
  const { container } = render(<GlassHud visible icon="text" label="Size" value={value} steps={steps} />);
  const dots = [...container.querySelectorAll('[data-slot="glass-hud"] [aria-hidden] > span')];
  cleanup();
  return { dots: dots.length, lit: dots.filter((d) => d.className.includes("bg-foreground")).length };
};

describe("GlassHud", () => {
  it("draws as many dots as steps, and lights one more for each step", () => {
    const steps = 14;
    for (let k = 0; k <= steps; k++) {
      const value = Math.round((k / steps) * 100);
      expect(lit(value, steps)).toEqual({ dots: steps, lit: k });
    }
  });

  it("keeps 16 dots by default", () => {
    expect(lit(50).dots).toBe(16);
  });
});

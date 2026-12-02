// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fitTexture, textureMaps, TEXTURE_OPTICS } from "../../lib/glass-textures";
import { glassMaps, DEFAULT_OPTICS } from "../../lib/liquid-glass";
import { ThemeProvider } from "../../theme/ThemeProvider";
import { GlassBackdrop } from "./glass-backdrop";
import { glassTintLabel, GlassTintControl } from "./glass-tint-control";
import { adjustForTarget, InterfaceSizeControl, interfaceScaleFraction } from "./interface-size-control";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("data-glass-chrome");
});

describe("liquid glass optics", () => {
  it("bends only the rim: the middle of the pane is neutral", () => {
    const maps = glassMaps({ width: 200, height: 100, radius: 24 }, DEFAULT_OPTICS, 1);
    const middle = (50 * maps.columns + 100) * 4;
    expect(maps.across[middle]).toBe(128);
    expect(maps.down[middle]).toBe(128);
    // At the left rim the pull points inward (a grey above neutral).
    const rim = (50 * maps.columns + 2) * 4;
    expect(maps.across[rim]!).toBeGreaterThan(128);
  });
});

describe("textured glass", () => {
  it("fits whole ribs and cells into the pane", () => {
    const reeded = fitTexture("reeded", 100, 40, 12);
    expect(100 / reeded.cellWidth).toBe(Math.round(100 / 12));
    expect(reeded.cellHeight).toBe(40);
    const block = fitTexture("block", 200, 130, 64);
    expect(Number.isInteger(200 / block.cellWidth) && Number.isInteger(130 / block.cellHeight)).toBe(true);
  });

  it("pulls each rib toward its own middle, so nothing reaches past the pane", () => {
    const fit = fitTexture("reeded", 48, 10, 12);
    const maps = textureMaps("reeded", fit, TEXTURE_OPTICS.reeded, 1);
    const grey = (column: number) => maps.across[column * 4]!;
    // A rib's left edge samples to its right (a grey above neutral), its right edge to its left.
    expect(grey(0)).toBeGreaterThan(128);
    expect(grey(11)).toBeLessThan(128);
    expect(maps.down).toBeUndefined();
  });
});

describe("window glass", () => {
  it("marks the root and draws the backdrop only while it's on", () => {
    function Shell() {
      return (
        <div data-app-shell>
          <GlassBackdrop />
          <GlassTintControl />
        </div>
      );
    }
    const { container } = render(
      <ThemeProvider storageKey="w">
        <Shell />
      </ThemeProvider>,
    );
    expect(document.documentElement.hasAttribute("data-glass-chrome")).toBe(false);
    expect(container.querySelector("[data-slot=glass-backdrop]")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Frosted" }));
    expect(document.documentElement.getAttribute("data-glass-chrome")).toBe("frosted");
    expect(container.querySelector("[data-slot=glass-backdrop]")).not.toBeNull();
    expect(localStorage.getItem("w:glass-chrome")).toBe("frosted");
  });

  it("starts from defaultGlassChrome when nothing is stored", () => {
    render(
      <ThemeProvider storageKey="d" defaultGlassChrome="clear">
        <GlassBackdrop kind="bloom" />
      </ThemeProvider>,
    );
    expect(document.documentElement.getAttribute("data-glass-chrome")).toBe("clear");
    expect(document.querySelectorAll("[data-slot=glass-backdrop] > span")).toHaveLength(4);
  });
});

describe("settings controls", () => {
  it("labels the glass tint", () => {
    expect(glassTintLabel(0)).toBe("Clear");
    expect(glassTintLabel(1)).toBe("Fully tinted");
    expect(glassTintLabel(0.4)).toBe("40% tinted");
  });

  it("maps scales onto the slider and back to an adjustment", () => {
    expect(interfaceScaleFraction(0.75)).toBe(0);
    expect(interfaceScaleFraction(2.5)).toBe(1);
    expect(adjustForTarget(1.32, 1.2)).toBeCloseTo(1.1);
    expect(adjustForTarget(9, 1)).toBe(1.5);
  });

  it("sets the glass tint on the root and remembers it", () => {
    render(
      <ThemeProvider storageKey="t">
        <GlassTintControl />
      </ThemeProvider>,
    );
    const thumb = screen.getByRole("slider", { name: "Glass" });
    act(() => {
      fireEvent.keyDown(thumb, { key: "End" });
    });
    expect(document.documentElement.style.getPropertyValue("--glass-user-tint")).toBe("1");
    expect(localStorage.getItem("t:glass-tint")).toBe("1");
  });

  it("switches between Auto and Fixed without changing what's on screen", () => {
    render(
      <ThemeProvider storageKey="t">
        <InterfaceSizeControl />
      </ThemeProvider>,
    );
    const before = document.documentElement.style.getPropertyValue("--ui-scale");
    fireEvent.click(screen.getByRole("radio", { name: "Fixed" }));
    expect(localStorage.getItem("t:ui-size")).toBe(before);
    expect(document.documentElement.style.getPropertyValue("--ui-scale")).toBe(before);
    fireEvent.click(screen.getByRole("radio", { name: "Auto" }));
    expect(localStorage.getItem("t:ui-size")).toBe("auto");
    expect(document.documentElement.style.getPropertyValue("--ui-scale")).toBe(before);
    expect(screen.getByRole("slider", { name: "Interface size" })).toBeTruthy();
  });
});

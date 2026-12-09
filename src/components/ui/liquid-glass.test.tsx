// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiquidGlass } from "./liquid-glass";

// jsdom lays nothing out; give every element a size and log what touches it.
let log: string[] = [];
const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth");
const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");

beforeEach(() => {
  log = [];
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get() {
      log.push("read");
      return 120;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 40 });
  const remove = CSSStyleDeclaration.prototype.removeProperty;
  vi.spyOn(CSSStyleDeclaration.prototype, "removeProperty").mockImplementation(function (this: CSSStyleDeclaration, name: string) {
    log.push("write");
    return remove.call(this, name);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (width) Object.defineProperty(HTMLElement.prototype, "offsetWidth", width);
  if (height) Object.defineProperty(HTMLElement.prototype, "offsetHeight", height);
});

describe("LiquidGlass", () => {
  it("measures every surface that mounts together before writing any", async () => {
    await act(async () => {
      render(
        <>
          {Array.from({ length: 4 }, (_, i) => (
            <LiquidGlass key={i} data-testid="glass" />
          ))}
        </>,
      );
    });
    const reads = log.filter((entry) => entry === "read").length;
    expect(reads).toBeGreaterThanOrEqual(4);
    // All four measured first: no write until every read is done.
    expect(log.slice(0, reads).every((entry) => entry === "read")).toBe(true);
    expect(log.slice(reads)).toContain("write");
    expect(document.querySelectorAll("[data-liquid=rim]")).toHaveLength(4);
  });
});

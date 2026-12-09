// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { rankItems } from "../../lib/fuzzy";
import { GlassSpotlight, type GlassSpotlightItem } from "./glass-navigation";

afterEach(cleanup);

const ITEMS: GlassSpotlightItem[] = [
  { id: "home", label: "Go to Home", group: "Navigate" },
  { id: "read", label: "Go to Read", group: "Navigate" },
  { id: "topics", label: "Go to Topics", group: "Navigate" },
  { id: "spacing", label: "Compact spacing", group: "Settings" },
  { id: "theme", label: "Theme: Tenebrae", group: "Settings", keywords: ["dark"] },
];

const options = () => screen.getAllByRole("option").map((option) => option.textContent);

describe("rankItems", () => {
  it("puts the best match first, and its group on top", () => {
    const groups = rankItems(ITEMS, "th");
    expect(groups[0]![0]).toBe("Settings");
    expect(groups[0]![1][0]!.item.id).toBe("theme");
  });

  it("prefers a word that starts with the query to letters spread over words", () => {
    const groups = rankItems([{ label: "Look: today's painting" }, { label: "Go to Topics" }], "top");
    expect(groups[0]![1].map((r) => r.item.label)).toEqual(["Go to Topics", "Look: today's painting"]);
  });

  it("keeps every item in its order for an empty query", () => {
    expect(rankItems(ITEMS, "").flatMap(([, ranked]) => ranked.map((r) => r.item.id))).toEqual(ITEMS.map((item) => item.id));
  });

  it("finds by keyword, without marking the label", () => {
    const hit = rankItems(ITEMS, "dark")[0]?.[1][0];
    expect(hit!.item.id).toBe("theme");
    expect(hit!.indices).toEqual([]);
  });
});

describe("GlassSpotlight", () => {
  const open = (props: Partial<React.ComponentProps<typeof GlassSpotlight>> = {}) =>
    render(<GlassSpotlight open onOpenChange={() => {}} items={ITEMS} onSelect={() => {}} {...props} />);

  it("lists every item before anything is typed", () => {
    open();
    expect(options()).toHaveLength(ITEMS.length);
  });

  it("lists only the suggestions before typing, in their order", () => {
    open({ suggestions: ["theme", "home"] });
    expect(options()).toEqual(["Theme: Tenebrae", "Go to Home"]);
  });

  it("ranks as you type and marks the matched letters", () => {
    open();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "top" } });
    expect(options()[0]).toBe("Go to Topics");
    const marked = screen.getAllByRole("option")[0]!.querySelectorAll(".font-semibold");
    expect([...marked].map((letter) => letter.textContent).join("").toLowerCase()).toBe("top");
  });

  it("picks the best match on Enter", () => {
    const onSelect = vi.fn();
    open({ onSelect });
    const field = screen.getByRole("combobox");
    fireEvent.change(field, { target: { value: "compact" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "spacing" }));
  });

  it("draws an app's own glyph in place of an icon", () => {
    open({ items: [{ id: "mark", label: "Lab", icon: "search", glyph: <svg data-testid="mark" /> }] });
    expect(screen.getByTestId("mark")).toBeTruthy();
  });
});

// The ordinary components follow the user's Glass setting (RULES R6.17).
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "../../theme/ThemeProvider";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { DataTable } from "./data-table";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "./dialog";
import { GlassScope } from "./glass-follow";
import { Slider } from "./slider";
import { Switch } from "./switch";

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-glass-chrome");
});

const isGlass = (el: Element) => el.hasAttribute("data-glass");

function Controls() {
  return (
    <>
      <Button>Go</Button>
      <Switch aria-label="On" />
      <Checkbox aria-label="Check" />
      <Slider aria-label="Level" defaultValue={[40]} />
    </>
  );
}

function controls() {
  return [
    screen.getByRole("button", { name: "Go" }),
    screen.getByRole("switch", { name: "On" }),
    screen.getByRole("checkbox", { name: "Check" }),
    document.querySelector('[data-slot="slider"]')!,
  ];
}

describe("glass follows the setting", () => {
  it("is ordinary with window glass off", () => {
    render(
      <ThemeProvider defaultGlassChrome="off">
        <Controls />
      </ThemeProvider>,
    );
    expect(controls().map(isGlass)).toEqual([false, false, false, false]);
  });

  it("is glass with window glass on", () => {
    render(
      <ThemeProvider defaultGlassChrome="regular">
        <Controls />
      </ThemeProvider>,
    );
    expect(controls().map(isGlass)).toEqual([true, true, true, true]);
  });

  it("follows data-glass-chrome outside a ThemeProvider (an app's own engine)", async () => {
    render(<Controls />);
    expect(isGlass(controls()[0]!)).toBe(false);
    await act(async () => document.documentElement.setAttribute("data-glass-chrome", "frosted"));
    expect(isGlass(controls()[0]!)).toBe(true);
    await act(async () => document.documentElement.setAttribute("data-glass-chrome", "off"));
    expect(isGlass(controls()[0]!)).toBe(false);
  });

  it("GlassScope overrides it both ways", () => {
    render(
      <ThemeProvider defaultGlassChrome="regular">
        <GlassScope glass={false}>
          <Button>Plain</Button>
        </GlassScope>
      </ThemeProvider>,
    );
    render(
      <GlassScope>
        <Button>Scene</Button>
      </GlassScope>,
    );
    expect(isGlass(screen.getByRole("button", { name: "Plain" }))).toBe(false);
    expect(isGlass(screen.getByRole("button", { name: "Scene" }))).toBe(true);
  });

  it("a link button stays text", () => {
    render(
      <GlassScope>
        <Button variant="link">More</Button>
      </GlassScope>,
    );
    expect(isGlass(screen.getByRole("button", { name: "More" }))).toBe(false);
  });

  it("a glass dialog keeps its body ordinary and its footer glass (R6.12)", () => {
    render(
      <ThemeProvider defaultGlassChrome="regular">
        <Dialog open>
          <DialogContent showCloseButton={false}>
            <DialogTitle>Settings</DialogTitle>
            <Button>In body</Button>
            <DialogFooter>
              <Button>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </ThemeProvider>,
    );
    expect(document.querySelector('[data-slot="glass-dialog-content"]')).not.toBeNull();
    expect(isGlass(screen.getByRole("button", { name: "In body" }))).toBe(false);
    expect(isGlass(screen.getByRole("button", { name: "Save" }))).toBe(true);
  });

  it("dense content keeps its controls ordinary", () => {
    render(
      <ThemeProvider defaultGlassChrome="regular">
        <DataTable
          columns={[{ key: "name", header: "Name", cell: (row: { name: string }) => row.name }]}
          rows={[{ name: "a" }]}
          rowKey={(row) => row.name}
          selection={new Set()}
          onSelectionChange={() => {}}
        />
      </ThemeProvider>,
    );
    for (const box of document.querySelectorAll('[data-slot="checkbox"]')) expect(isGlass(box)).toBe(false);
  });
});

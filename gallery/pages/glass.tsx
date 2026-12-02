// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import * as React from "react";
import { cn, GlassButton, GlassSegmented, GlassSwitch, LiquidGlass } from "@nexis/design";
import { Demo, Grid, Page } from "../kit";

// Glass needs something to bend: art with edges in it (stripes, lettering,
// a few bright shapes), not a smooth gradient.
function GlassArt({ a, b, children, className }: { a: number; b: number; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate overflow-hidden rounded-2xl", className)}>
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background: [
            // The brand colour and two turns of its hue, so the art has colour
            // even in a theme whose chart ramp is grey.
            `radial-gradient(circle at ${18 + a * 9}% 32% in oklch, var(--brand), transparent 30%)`,
            `radial-gradient(circle at ${82 - b * 7}% 70% in oklch, oklch(from var(--brand) l c calc(h + 140)), transparent 28%)`,
            `radial-gradient(circle at 55% 12% in oklch, oklch(from var(--brand) l c calc(h - 110)), transparent 22%)`,
            `repeating-linear-gradient(115deg in oklch, color-mix(in oklch, var(--background) 24%, transparent) 0 12px, transparent 12px 40px)`,
            `linear-gradient(150deg in oklch, var(--chart-${a}), color-mix(in oklch, var(--chart-${b}) 60%, var(--background)))`,
          ].join(", "),
        }}
      />
      <div aria-hidden className="absolute inset-0 -z-10 flex flex-col justify-center gap-1 overflow-hidden text-2xl leading-none font-semibold tracking-tight whitespace-nowrap text-background/70 uppercase select-none">
        <span>Ridge Runner Ridge Runner Ridge Runner</span>
        <span className="pl-10">Lap the mountain road · Seed 11</span>
        <span>Ridge Runner Ridge Runner Ridge Runner</span>
      </div>
      {children}
    </div>
  );
}

export function GlassPage() {
  const [view, setView] = React.useState<"library" | "store" | "friends">("library");
  const [hud, setHud] = React.useState(true);
  const [vsync, setVsync] = React.useState(false);
  const [playing, setPlaying] = React.useState(true);
  return (
    <Page
      title="Glass"
      lede="Liquid glass for surfaces and controls that float over imagery: a hero, cover art, a running game, a media overlay. Its backdrop bends at the rim, splits a little by colour and catches light along the edge, all in the theme's colours. The bend needs Chromium (WebView2 on Windows); elsewhere, on Linux and in high contrast it stays a frosted surface. Over plain app chrome, use the ordinary components."
    >
      <Demo title="LiquidGlass" meta="default bends · regular frosts for text · clear for over art" flush>
        <GlassArt a={1} b={3} className="m-4 grid h-64 grid-cols-3 items-center gap-6 p-8">
          <LiquidGlass className="grid h-36 place-items-center text-ui font-medium">default</LiquidGlass>
          <LiquidGlass variant="regular" className="grid h-36 place-items-center text-ui font-medium">
            regular
          </LiquidGlass>
          <LiquidGlass variant="clear" interactive className="grid h-36 place-items-center rounded-full text-ui font-medium">
            clear, press me
          </LiquidGlass>
        </GlassArt>
      </Demo>
      <Grid cols={2}>
        <Demo title="GlassButton" meta="glass · primary · destructive · icon" flush>
          <GlassArt a={2} b={4} className="m-4 flex h-48 flex-wrap content-center items-center justify-center gap-3 p-6">
            <GlassButton>Details</GlassButton>
            <GlassButton variant="primary" icon="play">
              Play
            </GlassButton>
            <GlassButton variant="destructive">Uninstall</GlassButton>
            <GlassButton icon="heart" aria-label="Favourite" />
            <GlassButton size="lg" icon="settings" aria-label="Settings" />
          </GlassArt>
        </Demo>
        <Demo title="GlassSegmented" meta="hold or drag: the thumb lifts into a lens" flush>
          <GlassArt a={4} b={1} className="m-4 grid h-48 place-items-center p-6">
            <GlassSegmented
              label="Section"
              size="lg"
              value={view}
              onChange={setView}
              segments={[
                { id: "library", label: "Library", icon: "library" },
                { id: "store", label: "Store", icon: "store" },
                { id: "friends", label: "Friends", icon: "users" },
              ]}
            />
          </GlassArt>
        </Demo>
      </Grid>
      <Grid cols={2}>
        <Demo title="GlassSwitch" meta="pressed, the thumb turns to a clear lens" flush>
          <GlassArt a={5} b={2} className="m-4 grid h-48 place-items-center p-6">
            <LiquidGlass variant="regular" className="flex w-64 flex-col gap-3 p-4 text-ui">
              <label className="flex items-center justify-between gap-3">
                Show HUD
                <GlassSwitch checked={hud} onCheckedChange={setHud} aria-label="Show HUD" />
              </label>
              <label className="flex items-center justify-between gap-3">
                V-sync
                <GlassSwitch checked={vsync} onCheckedChange={setVsync} aria-label="V-sync" />
              </label>
            </LiquidGlass>
          </GlassArt>
        </Demo>
        <Demo title="Glass over a running game" meta="an in-game bar: the art stays the subject" flush props={false}>
          <GlassArt a={3} b={5} className="m-4 flex h-48 items-end justify-center p-4">
            <LiquidGlass className="flex items-center gap-2 rounded-full p-1.5 pl-4">
              <span className="mr-2 text-ui font-medium">Lap 2 of 3 · 1:42.08</span>
              <GlassButton icon={playing ? "pause" : "play"} aria-label={playing ? "Pause" : "Resume"} onClick={() => setPlaying(!playing)} />
              <GlassButton icon="refresh" aria-label="Restart" />
              <GlassButton icon="expand" aria-label="Full screen" />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
    </Page>
  );
}

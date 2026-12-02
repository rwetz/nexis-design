// Side-by-side evaluation of glass, three ways, on the same moving backdrop:
//   1. Nexis today: translucent fill + backdrop-blur, frost only.
//   2. Nexis + liquid glass: our own port of Glisse's optics (lib/liquid-glass),
//      on Nexis surfaces and controls.
//   3. Glisse itself, for reference.
// Not part of the gallery proper: open /glass-compare.html.
import "./gallery.css";
import "glisse/styles.css";
import { domAnimation, LazyMotion } from "motion/react";
import { StrictMode, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Button as NButton,
  GlassButton,
  GlassSegmented,
  GlassSwitch,
  Icon,
  LiquidGlass,
  Segmented,
  Slider as NSlider,
  Switch as NSwitch,
  ThemeProvider,
  useTheme,
  type LiquidGlassOptions,
} from "@nexis/design";
import { Button as GButton, Glass, Slider as GSlider, Switch as GSwitch, TabBar } from "glisse";

const STYLE = `
.gc-stage { position: relative; overflow: hidden; border-radius: 20px; height: 600px; isolation: isolate; }
.gc-backdrop { position: absolute; inset: -40%; pointer-events: none; }
.gc-backdrop.moving { animation: gc-drift 14s ease-in-out infinite alternate; }
@keyframes gc-drift { from { transform: translate(-6%, -4%) rotate(-3deg); } to { transform: translate(6%, 5%) rotate(3deg); } }
.gc-blob { position: absolute; border-radius: 50%; filter: blur(2px); }
.gc-stripes { position: absolute; inset: 0;
  background: repeating-linear-gradient(115deg, rgb(255 255 255 / .10) 0 14px, transparent 14px 46px); }
.gc-words { position: absolute; inset: 18% 0 0 0; font: 800 88px/0.95 ui-sans-serif, system-ui;
  letter-spacing: -0.04em; color: rgb(255 255 255 / .85); white-space: nowrap; }
.gc-grid { position: absolute; inset: 0;
  background-image: linear-gradient(rgb(0 0 0 / .35) 1px, transparent 1px), linear-gradient(90deg, rgb(0 0 0 / .35) 1px, transparent 1px);
  background-size: 48px 48px; }
html.light .gc-words { color: rgb(0 0 0 / .78); }
`;

function Backdrop({ moving }: { moving: boolean }) {
  return (
    <div className={`gc-backdrop${moving ? " moving" : ""}`} aria-hidden>
      <div className="gc-blob" style={{ left: "22%", top: "20%", width: 420, height: 420, background: "#ff3d7f" }} />
      <div className="gc-blob" style={{ left: "48%", top: "30%", width: 380, height: 380, background: "#2f7bff" }} />
      <div className="gc-blob" style={{ left: "34%", top: "52%", width: 460, height: 340, background: "#ffb020" }} />
      <div className="gc-blob" style={{ left: "60%", top: "56%", width: 300, height: 300, background: "#1ed79a" }} />
      <div className="gc-grid" />
      <div className="gc-stripes" />
      <div className="gc-words">
        <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Refraction Nexis Glisse Refraction</div>
        <div>&nbsp;&nbsp;&nbsp;Frost Edge Light Frost Edge Light</div>
        <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0123456789 ABCDEFGH</div>
        <div>&nbsp;&nbsp;Bend Depth Dispersion Bend</div>
      </div>
    </div>
  );
}

function Column({ title, note, moving, children }: { title: string; note: string; moving: boolean; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-1 flex-col gap-3">
      <header>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{note}</p>
      </header>
      <div className="gc-stage">
        <Backdrop moving={moving} />
        <div className="relative z-10 flex h-full flex-col gap-5 p-5">{children}</div>
      </div>
    </section>
  );
}

const ROWS = ["Open project…", "Recent files", "Toggle terminal", "Settings"];
type Tab = "home" | "search" | "library";
const TABS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search" },
  { id: "library", label: "Library", icon: "library" },
] as const;

function Rows({ selected }: { selected: string }) {
  return (
    <>
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <Icon name="search" /> Type a command…
      </div>
      {ROWS.map((r, i) => (
        <div key={r} className={`rounded-2xl px-3 py-2 text-sm ${i === 0 ? selected : ""}`}>
          {r}
        </div>
      ))}
    </>
  );
}

function NexisControls() {
  const [on, setOn] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <NButton variant="outline">Cancel</NButton>
      <NButton>Continue</NButton>
      <NSwitch checked={on} onCheckedChange={setOn} aria-label="Wi-Fi" />
      <NSlider className="w-28" defaultValue={[60]} />
    </div>
  );
}

// ── 1. Nexis today: the classes the command palette, sonner and pause menu use.
function NexisToday({ moving }: { moving: boolean }) {
  const [tab, setTab] = useState<Tab>("home");
  return (
    <Column title="Nexis today" note="fill + backdrop-blur: frost only" moving={moving}>
      <div className="rounded-4xl border border-border/60 bg-popover/80 p-2 text-popover-foreground shadow-2xl shadow-black/40 backdrop-blur-xl">
        <Rows selected="bg-accent text-accent-foreground" />
      </div>
      <div className="self-start rounded-full border border-border/60 bg-popover/70 p-1 shadow-lg backdrop-blur-md">
        <Segmented label="Tabs" value={tab} onChange={setTab} segments={TABS} />
      </div>
      <div className="rounded-3xl border border-border/60 bg-popover/70 p-4 backdrop-blur-md">
        <NexisControls />
      </div>
      <div className="flex gap-5">
        <div className="size-32 rounded-full border border-white/30 bg-white/5 shadow-xl backdrop-blur-sm" />
        <div className="size-32 rounded-[40px] border border-white/20 bg-black/20 backdrop-blur-md" />
      </div>
    </Column>
  );
}

// ── 2. Nexis surfaces and controls on our own liquid glass.
function NexisLiquid({ moving, tuning }: { moving: boolean; tuning: LiquidGlassOptions }) {
  const [tab, setTab] = useState<Tab>("home");
  const [on, setOn] = useState(true);
  return (
    <Column title="Nexis + liquid glass" note="our port of the optics, Nexis look" moving={moving}>
      <LiquidGlass variant="regular" className="rounded-4xl p-2">
        <Rows selected="bg-(--glass-selection)" />
      </LiquidGlass>
      <GlassSegmented className="self-start" label="Tabs" value={tab} onChange={setTab} segments={TABS} size="lg" />
      <LiquidGlass className="p-4" {...tuning}>
        <div className="flex flex-wrap items-center gap-3">
          <GlassButton>Cancel</GlassButton>
          <GlassButton variant="primary">Continue</GlassButton>
          <GlassSwitch checked={on} onCheckedChange={setOn} aria-label="Wi-Fi" />
          <GlassButton icon="settings" aria-label="Settings" />
        </div>
      </LiquidGlass>
      <div className="flex gap-5">
        <LiquidGlass variant="clear" interactive className="size-32 rounded-full" {...tuning} />
        <LiquidGlass interactive className="size-32 rounded-[40px]" {...tuning} />
      </div>
    </Column>
  );
}

// ── 3. Glisse, stock.
function GlisseRef({ moving }: { moving: boolean }) {
  const [on, setOn] = useState(true);
  return (
    <Column title="Glisse 1.0.0 (reference)" note="the library we took the optics from" moving={moving}>
      <Glass variant="regular" style={{ borderRadius: 32, padding: 8 }}>
        <Rows selected="bg-white/10" />
      </Glass>
      <TabBar
        className="self-start"
        defaultValue="home"
        items={TABS.map((t) => ({ value: t.id, label: t.label, icon: <Icon name={t.icon} /> }))}
      />
      <Glass style={{ borderRadius: 24, padding: 16 }}>
        <div className="flex flex-wrap items-center gap-3">
          <GButton>Cancel</GButton>
          <GButton variant="filled">Continue</GButton>
          <GSwitch checked={on} onCheckedChange={setOn} aria-label="Wi-Fi" />
          <GSlider style={{ width: 112 }} defaultValue={60} />
        </div>
      </Glass>
      <div className="flex gap-5">
        <Glass variant="clear" interactive style={{ width: 128, height: 128, borderRadius: "50%" }} />
        <Glass interactive style={{ width: 128, height: 128, borderRadius: 40 }} />
      </div>
    </Column>
  );
}

function Tune({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-20 text-muted-foreground">{label}</span>
      <NSlider className="w-28" min={min} max={max} step={step} value={[value]} onValueChange={([v]) => onChange(v!)} />
      <span className="w-10 tabular-nums">{value}</span>
    </label>
  );
}

function Page() {
  const { resolvedMode, setMode } = useTheme();
  const [moving, setMoving] = useState(true);
  const [strength, setStrength] = useState(2);
  const [depth, setDepth] = useState(0.3);
  const [dispersion, setDispersion] = useState(0.6);
  const [frost, setFrost] = useState(3);
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedMode;
  }, [resolvedMode]);
  const tuning: LiquidGlassOptions = { strength, depth, dispersion, frost };
  return (
    <main className="min-h-screen bg-background p-8 text-foreground">
      <style>{STYLE}</style>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Glass: Nexis vs liquid glass</h1>
        <NButton variant="outline" onClick={() => setMoving((m) => !m)}>
          {moving ? "Pause backdrop" : "Animate backdrop"}
        </NButton>
        <NButton variant="outline" onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}>
          {resolvedMode === "dark" ? "Light" : "Dark"} mode
        </NButton>
      </div>
      <div className="mb-6 flex flex-wrap gap-x-8 gap-y-2 rounded-2xl border border-border p-4">
        <Tune label="Strength" value={strength} min={0} max={4} step={0.1} onChange={setStrength} />
        <Tune label="Depth" value={depth} min={0.05} max={0.5} step={0.01} onChange={setDepth} />
        <Tune label="Dispersion" value={dispersion} min={0} max={2} step={0.1} onChange={setDispersion} />
        <Tune label="Frost px" value={frost} min={0} max={12} step={0.5} onChange={setFrost} />
      </div>
      <div className="flex gap-5">
        <NexisToday moving={moving} />
        <NexisLiquid moving={moving} tuning={tuning} />
        <GlisseRef moving={moving} />
      </div>
      <p className="mt-6 max-w-3xl text-sm text-muted-foreground">
        The middle column is ours: lib/liquid-glass.ts draws the bezel maps and SVG filter, and LiquidGlass puts them on
        a Nexis surface. The bend needs Chromium (WebView2 on Windows). On macOS, Linux and in high contrast it falls
        back to the frosted surface on the left.
      </p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={domAnimation} strict>
      <ThemeProvider storageKey="nexis-glass-compare" defaultMode="dark">
        <Page />
      </ThemeProvider>
    </LazyMotion>
  </StrictMode>,
);

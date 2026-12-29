// ╔══════════════════════════════════════╗
// ║  @nexis/design · app template        ║
// ║  canvas                              ║
// ╚══════════════════════════════════════╝
//
// Shape: title bar · one zoomable, draggable canvas that owns the window ·
// glass tools floating over it · a glass details card for the selection ·
// settings sheet · first-run welcome · command palette.
// Start here for: node graphs, trees and mind maps, maps, boards, timelines
// you fly through: one picture that is the app (RULES R4.12).
//
// CanvasStage owns the camera and the gestures. Replace NODES and `draw` with
// your own picture; keep the palette's "Go to" commands, which are how the
// keyboard and a screen reader reach what the canvas draws.

import * as React from "react";
import {
  type Bounds,
  Button,
  CanvasStage,
  CommandPalette,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  fmtShortcut,
  GlassBackdrop,
  GlassPanel,
  GlassScope,
  GlassTintControl,
  GlassToolbar,
  GlassToolbarButton,
  GlassToolbarSeparator,
  Icon,
  InterfaceSizeControl,
  KbdHint,
  MOD_KEY,
  NexisMark,
  type Point,
  PropertyList,
  resolveCssColor,
  Segmented,
  SettingRow,
  SettingsGroup,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SHIFT_KEY,
  type StageFrame,
  type StageHandle,
  TitleBar,
  useCommandPaletteShortcut,
  useTheme,
  WindowResizeEdges,
} from "@nexis/design";

const APP_NAME = "My Canvas";

type Node = { id: string; label: string; x: number; y: number; r: number; links: string[] };

const NODES: Node[] = [
  { id: "core", label: "Core", x: 0, y: 0, r: 54, links: ["ui", "data", "sync"] },
  { id: "ui", label: "Interface", x: -260, y: -120, r: 38, links: ["themes", "motion"] },
  { id: "data", label: "Data", x: 250, y: -140, r: 40, links: ["cache", "search"] },
  { id: "sync", label: "Sync", x: 20, y: 250, r: 34, links: ["history"] },
  { id: "themes", label: "Themes", x: -470, y: -210, r: 24, links: [] },
  { id: "motion", label: "Motion", x: -450, y: 10, r: 22, links: [] },
  { id: "cache", label: "Cache", x: 460, y: -250, r: 22, links: [] },
  { id: "search", label: "Search", x: 480, y: -40, r: 26, links: [] },
  { id: "history", label: "History", x: 210, y: 340, r: 22, links: [] },
];

function boundsOf(nodes: readonly Node[], pad = 60): Bounds {
  return {
    minX: Math.min(...nodes.map((n) => n.x - n.r)) - pad,
    minY: Math.min(...nodes.map((n) => n.y - n.r)) - pad,
    maxX: Math.max(...nodes.map((n) => n.x + n.r)) + pad,
    maxY: Math.max(...nodes.map((n) => n.y + n.r)) + pad,
  };
}

export default function App() {
  const theme = useTheme();
  const stage = React.useRef<StageHandle>(null);
  const [nodes, setNodes] = React.useState(NODES);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [hoverId, setHoverId] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  // First run only: remember it with the `store` plugin (BACKEND §4).
  const [welcomeOpen, setWelcomeOpen] = React.useState(true);
  useCommandPaletteShortcut(() => setPaletteOpen((o) => !o));

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "," || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setSettingsOpen((o) => !o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A canvas cannot read CSS variables: resolve them once per palette.
  const colors = React.useMemo(
    () => ({
      node: resolveCssColor("var(--card)"),
      edge: resolveCssColor("var(--border)"),
      text: resolveCssColor("var(--foreground)"),
      ring: resolveCssColor("var(--ring)"),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the palette is what the variables hold
    [theme.paletteEpoch],
  );

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const selected = selectedId ? byId.get(selectedId) : undefined;

  const draw = (ctx: CanvasRenderingContext2D, { camera, fontFamily }: StageFrame) => {
    ctx.lineWidth = 1.5 / camera.k; // a hairline at every zoom
    ctx.strokeStyle = colors.edge;
    for (const n of nodes) {
      for (const id of n.links) {
        const to = byId.get(id);
        if (!to) continue;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const n of nodes) {
      const lit = n.id === selectedId || n.id === hoverId;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = colors.node;
      ctx.fill();
      ctx.strokeStyle = lit ? colors.ring : colors.edge;
      ctx.lineWidth = (lit ? 2.5 : 1) / camera.k;
      ctx.stroke();
      // labels hold their size on screen, and leave when there is no room
      if (n.r * camera.k < 14) continue;
      ctx.fillStyle = colors.text;
      ctx.font = `500 ${12 / camera.k}px ${fontFamily}`;
      ctx.fillText(n.label, n.x, n.y + n.r + 14 / camera.k);
    }
  };

  const hitTest = (p: Point) => [...nodes].reverse().find((n) => Math.hypot(p.x - n.x, p.y - n.y) <= n.r)?.id ?? null;
  const goTo = (id: string) => {
    const n = byId.get(id);
    if (!n) return;
    setSelectedId(id);
    // after the render that opens the details card, so the flight clears it
    requestAnimationFrame(() => stage.current?.flyTo(boundsOf([n], 160)));
  };

  return (
    <div data-app-shell className="flex h-full flex-col bg-background text-foreground">
      <GlassBackdrop />
      <WindowResizeEdges />
      <TitleBar
        className="nexis-shell-header"
        brand={<NexisMark className="size-[18px]" />}
        title={APP_NAME}
        actions={
          <Button variant="ghost" size="icon-sm" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
            <Icon name="settings" />
          </Button>
        }
      />
      <main className="nexis-shell-body relative min-h-0 flex-1 overflow-hidden">
        <CanvasStage
          ref={stage}
          label={`${APP_NAME}: ${nodes.length} nodes. Use the command palette to go to one.`}
          draw={draw}
          bounds={() => boundsOf(nodes)}
          hitTest={hitTest}
          onHover={setHoverId}
          onSelect={setSelectedId}
          onOpen={goTo}
          onDragItem={(id, to) => setNodes((all) => all.map((n) => (n.id === id ? { ...n, ...to } : n)))}
          onZoom={setZoom}
          insets={{ top: 24, bottom: 72, left: 24, right: selected ? 320 : 24 }}
        />
        <GlassScope glass>
          <GlassToolbar aria-label="View" className="absolute bottom-4 left-1/2 -translate-x-1/2">
            <GlassToolbarButton icon="zoom-out" aria-label="Zoom out" onClick={() => stage.current?.zoomBy(1 / 1.4)} />
            <span className="w-12 text-center text-ui tabular-nums">{Math.round(zoom * 100)}%</span>
            <GlassToolbarButton icon="zoom-in" aria-label="Zoom in" onClick={() => stage.current?.zoomBy(1.4)} />
            <GlassToolbarSeparator />
            <GlassToolbarButton onClick={() => stage.current?.fit()}>Fit</GlassToolbarButton>
          </GlassToolbar>
          {selected && (
            <GlassPanel className="absolute top-4 right-4 flex w-72 max-w-[calc(100%-2rem)] flex-col gap-group rounded-3xl p-4">
              <div className="flex items-center justify-between gap-inline">
                <h2 className="min-w-0 truncate text-sm font-semibold">{selected.label}</h2>
                <Button variant="ghost" size="icon-sm" aria-label="Close details" onClick={() => setSelectedId(null)}>
                  <Icon name="close" />
                </Button>
              </div>
              <PropertyList
                items={[
                  { label: "Links", value: String(selected.links.length) },
                  { label: "Position", value: `${Math.round(selected.x)}, ${Math.round(selected.y)}` },
                ]}
              />
            </GlassPanel>
          )}
        </GlassScope>
      </main>

      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent side="right" className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Settings</SheetTitle>
            <SheetDescription>How {APP_NAME} looks.</SheetDescription>
          </SheetHeader>
          <div className="px-gutter pb-section">
            <SettingsGroup title="Appearance">
              <SettingRow label="Mode" align="stretch" className="grid-cols-1">
                <Segmented
                  label="Mode"
                  value={theme.mode}
                  onChange={(m) => theme.setMode(m)}
                  segments={[
                    { id: "light", label: "Light" },
                    { id: "dark", label: "Dark" },
                    { id: "system", label: "System" },
                  ]}
                />
              </SettingRow>
              <SettingRow label="Interface size" align="stretch" className="grid-cols-1">
                <InterfaceSizeControl />
              </SettingRow>
              <SettingRow label="Glass" align="stretch" className="grid-cols-1">
                <GlassTintControl />
              </SettingRow>
            </SettingsGroup>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={welcomeOpen} onOpenChange={setWelcomeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Welcome to {APP_NAME}</DialogTitle>
            <DialogDescription>One line on what this is. Drag to move around, scroll to zoom, double-click to fly in.</DialogDescription>
          </DialogHeader>
          <KbdHint label="Every command" keys={[MOD_KEY, SHIFT_KEY, "P"]} />
          <DialogFooter>
            <Button variant="brand" onClick={() => setWelcomeOpen(false)}>
              Start exploring
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        commands={[
          ...nodes.map((n) => ({ id: `go-${n.id}`, label: `Go to ${n.label}`, group: "Go to", icon: "nodes" as const, run: () => goTo(n.id) })),
          { id: "fit", label: "Fit everything", group: "View", icon: "expand", shortcut: "0", run: () => stage.current?.fit() },
          { id: "reset", label: "Reset positions", group: "View", icon: "undo", run: () => setNodes(NODES) },
          { id: "mode", label: "Toggle light / dark", group: "View", icon: "contrast", run: () => theme.setMode(theme.resolvedMode === "dark" ? "light" : "dark") },
          { id: "settings", label: "Open settings", group: "App", icon: "settings", shortcut: fmtShortcut(MOD_KEY, ","), run: () => setSettingsOpen(true) },
          { id: "welcome", label: "Show the welcome", group: "App", icon: "info", run: () => setWelcomeOpen(true) },
        ]}
      />
    </div>
  );
}

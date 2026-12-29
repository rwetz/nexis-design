// Every snippet in AGENTS.md §3, compiled (`pnpm typecheck`) and mounted
// (`test/render.test.tsx`), so the cheat sheet cannot drift from the API.
// If you change a component's props, this file breaks first — then update
// AGENTS.md to match.
import * as React from "react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
  Alert, AlertDescription, AlertTitle,
  Avatar, Badge, BarChart, Button, CallChip, Calendar, Checkbox, IconWeightProvider, useEdgeFade,
  type Column, Combobox, CommandPalette, DataBoundary, DataTable, DatePicker, dates,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
  Empty, EmptyDescription, ErrorBoundary, EmptyHeader, EmptyTitle,
  Field, fmtShortcut, GlidingTabs, Heatmap, Icon, Input, LineChart, Meter, MOD_KEY, NumberInput,
  Pagination, Panel, PropertyList, ResultArrival, SceneEnter, ViewEnter, ContentEnter, SectionLabel, Segmented,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, SheetContent, SheetHeader, SheetTitle, SHIFT_KEY, Skeleton,
  SidebarNav, Sparkline, Spinner, Stat, StatusBar, StatusDot, StatusItem, Steps, Switch,
  ThoughtLine, Timeline, TitleBar, toast, Toolbar, ToolbarSpacer, Tooltip, TooltipContent, TooltipTrigger,
  Tree, type TreeNode, useCommandPaletteShortcut, useLoad, useTheme, VirtualList, WindowResizeEdges,
  ActiveFilters, CardBadge, EMPTY_FILTERS, RangeInput, type Facet, FilterPanel, type FilterState, PriceTag, ProductCard, Shelf,
  SettingRow, SettingsGroup, SettingsPage, SettingsTree, settingsTreeNodes, type SettingsChapter, ThumbnailCard, ThumbnailGrid,
  CardTilt, CollectionCard, DonutChart, NexisMark, ProportionBar, SkeletonCard, SkeletonGroup, SkeletonRow, SkeletonText,
  LiquidGlass, GlassToolbar, GlassToolbarButton, GlassButton, GlassContextMenu, GlassContextMenuTrigger, GlassContextMenuContent, GlassContextMenuItem, GlassTintControl, InterfaceSizeControl,
  CoverArt, HeroFact, MediaList, keyActions, type KeyBindings, KeybindTable, keyRemap, LaunchButton, MediaHero, PauseMenu, CanvasStage,
} from "../src";

type Row = { id: string; name: string; rps: number };
const rows: Row[] = [{ id: "api", name: "api", rps: 905 }];
const nodes: TreeNode[] = [{ id: "src", label: "src", children: [{ id: "src/a.ts", label: "a.ts" }] }];
const facets: Facet[] = [
  { kind: "range", key: "price", label: "Price", unit: "$" },
  { kind: "options", key: "seller", label: "Seller", options: [{ value: "Acme", count: 4 }] },
];
const SETTINGS: SettingsChapter[] = [{ id: "look", label: "Appearance", mark: "I", groups: [{ id: "theme", label: "Theme", settings: [{ label: "Mode", keywords: ["dark"] }] }] }];

export function Cheatsheet() {
  const [open, setOpen] = React.useState(false);
  const [page, setPage] = React.useState("overview");
  const [range, setRange] = React.useState<"1h" | "24h">("24h");
  const [sel, setSel] = React.useState<string | null>(null);
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set(["src"]));
  const [keys, setKeys] = React.useState<KeyBindings>({ KeyW: "ArrowUp" });
  const [n, setN] = React.useState(8);
  const [choice, setChoice] = React.useState<string | null>("atlas");
  const [day, setDay] = React.useState<dates.CalendarDate | null>(dates.date(2026, 10, 7));
  const [filters, setFilters] = React.useState<FilterState>(EMPTY_FILTERS);
  const [chapter, setChapter] = React.useState<[string, string | null]>(["look", null]);
  const theme = useTheme();
  const fade = useEdgeFade<HTMLDivElement>("x");
  const { state: loaded, reload } = useLoad(async () => rows, []);
  useCommandPaletteShortcut(() => setOpen((o) => !o));

  // Columns
  const columns: Column<Row, "name" | "rps">[] = [
    { key: "name", header: "Service", sortable: true },
    { key: "rps", header: "Req/s", numeric: true, sortable: true, cell: (r) => r.rps.toLocaleString() },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* Chrome */}
      <WindowResizeEdges />
      <TitleBar brand={<Icon name="sparkle" />} title="My App" center={null} actions={null} />
      <SidebarNav
        value={page}
        onChange={setPage}
        sections={[{ title: "Monitor", items: [{ id: "overview", label: "Overview", icon: "home", meta: 3 }] }]}
        collapsed={false}
      />
      <Toolbar>
        <Segmented label="Range" size="sm" value={range} onChange={setRange} segments={[{ id: "1h", label: "1H" }, { id: "24h", label: "24H" }]} />
        <ToolbarSpacer />
        <Button variant="brand" size="sm">
          <Icon name="add" /> New
        </Button>
      </Toolbar>
      <StatusBar left={<StatusItem icon="git-branch">main</StatusItem>} right={<StatusItem live>{n} rows</StatusItem>} />

      {/* Glass and the two settings every app has */}
      <SettingRow label="Interface size" align="stretch"><InterfaceSizeControl /></SettingRow>
      <SettingRow label="Glass" align="stretch"><GlassTintControl /></SettingRow>
      <GlassToolbar aria-label="Edit"><GlassToolbarButton icon="brush" aria-label="Brush" active /></GlassToolbar>
      <GlassButton variant="primary" icon="play" aria-label="Play" />
      <GlassContextMenu><GlassContextMenuTrigger>Cover</GlassContextMenuTrigger><GlassContextMenuContent><GlassContextMenuItem icon="copy">Copy</GlassContextMenuItem></GlassContextMenuContent></GlassContextMenu>
      <LiquidGlass variant="regular" className="rounded-3xl p-4">Caption over art</LiquidGlass>

      {/* Controls */}
      <Button variant="brand" size="sm" onClick={() => toast.success("Saved", { description: "2 changes" })}>Run</Button>
      <Button variant="ghost" size="icon-sm" aria-label="Refresh"><Icon name="refresh" /></Button>
      <Icon name={open ? "check" : "copy"} swap />
      <IconWeightProvider weight="bold"><Icon name="add" /></IconWeightProvider>
      <div ref={fade.ref} style={fade.style} className="flex overflow-x-auto">…</div>
      <Button variant="destructive"><Icon name="delete" /> Delete</Button>
      <Badge variant="success">ok</Badge>
      <StatusDot tone="warning" live />
      <Meter label="cpu" value={0.49} />
      <Spinner />
      <ThoughtLine width={32} />
      <CallChip label="cargo build" startedAtMs={Date.now()} onEnd={() => {}} />
      <Checkbox checked onCheckedChange={() => {}} />
      <Switch checked={false} onCheckedChange={() => {}} />
      <Tooltip>
        <TooltipTrigger asChild><Button variant="ghost">?</Button></TooltipTrigger>
        <TooltipContent>Help</TooltipContent>
      </Tooltip>

      {/* Forms */}
      <Field label="Name" required hint="Lowercase" error={null}>
        <Input defaultValue="pulse" />
      </Field>
      <NumberInput value={n} onChange={setN} min={1} max={64} suffix="ms" />
      <Select defaultValue="a">
        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="a">A</SelectItem></SelectContent>
      </Select>
      <Combobox value={choice} onValueChange={setChoice} clearable placeholder="Project" searchPlaceholder="Search projects"
        options={[{ value: "atlas", label: "Atlas", keywords: ["maps"] }, { value: "press", label: "Press" }]} />
      <DatePicker selected={day} onSelect={setDay} min={dates.today()} />
      <Calendar selected={day} onSelect={setDay} weekStartsOn={1} />
      <Accordion type="single" collapsible>
        <AccordionItem value="a">
          <AccordionTrigger meta="3">General</AccordionTrigger>
          <AccordionContent>…</AccordionContent>
        </AccordionItem>
      </Accordion>
      <Accordion type="multiple" defaultValue={["a", "b"]}>
        <AccordionItem value="a"><AccordionTrigger meta={2}>Seller</AccordionTrigger><AccordionContent>…</AccordionContent></AccordionItem>
      </Accordion>
      <FilterPanel facets={facets} value={filters} onChange={setFilters} />
      <ActiveFilters facets={facets} value={filters} onChange={setFilters} />
      <RangeInput label="Price" unit="$" value={{ min: "", max: "" }} onChange={() => {}} />

      {/* Galleries and catalogues */}
      <ThumbnailGrid min="9rem" maxColumns={6}>
        <ThumbnailCard image={null} title="Dune" meta="Frank Herbert" aspect="portrait" overlay={<CardBadge>New</CardBadge>} />
      </ThumbnailGrid>
      <Shelf title="On sale" meta={12} action={<Button variant="ghost" size="sm">See all</Button>}>
        <ProductCard className="w-44 shrink-0" image={null} eyebrow="Acme" title="Lamp" price={<PriceTag price="$24" was="$30" />}
          badges={<CardBadge>-20%</CardBadge>} action={<Button size="icon-sm" variant="secondary" aria-label="Add to cart"><Icon name="cart" /></Button>} onClick={() => {}} />
      </Shelf>

      {/* Launchers (RULES R4.10) */}
      <MediaHero art={<CoverArt src={null} title="Ridge" icon="rocket" />} eyebrow="Continue playing" title="Ridge" badges={<CardBadge>Racing</CardBadge>}
        actions={<LaunchButton state={{ kind: "play" }} onInstall={() => {}} onPlay={() => {}} />} meta={<HeroFact label="Last played" value="Today" />} variant="page" />
      <LaunchButton state={{ kind: "installing", stage: "Unpacking", frac: 0.42 }} onInstall={() => {}} onPlay={() => {}} labels={{ play: "Open" }} />
      <div className="relative h-96">
        <CanvasStage label="Map" draw={() => false} bounds={() => ({ minX: 0, minY: 0, maxX: 800, maxY: 600 })} hitTest={() => null} insets={{ bottom: 72 }} />
        <PauseMenu title="Ridge" subtitle="Seed 11" onResume={() => {}} items={[
          { id: "resume", label: "Resume", icon: "play", hint: "Esc", run: () => {} },
          { id: "keys", label: "Controls", icon: "keyboard", page: <KeybindTable actions={keyActions([{ label: "Move", keys: ["W", "A", "S", "D"] }])} bindings={keys} onChange={setKeys} compact /> },
          { id: "quit", label: "Quit", exit: true, run: () => {} },
        ]} />
      </div>
      <span hidden>{keyRemap(keys).map.KeyW}</span>
      <KeybindTable actions={keyActions([{ label: "Jump", keys: ["Space"] }])} bindings={keys} onChange={setKeys} layout="grid" />
      <MediaList label="Games" rows={[{ id: "ridge", title: "Ridge" }]} rowKey={(i) => i.id} art={() => <CoverArt src={null} icon="rocket" />} title={(i) => i.title}
        subtitle={() => "Lap the hill road"} onOpen={() => {}} action={() => <Button size="sm">Play</Button>}
        columns={[{ key: "status", header: "Status", width: "8rem", hideBelow: "md", cell: () => <StatusDot tone="info" /> }]} />
      <SidebarNav value="home" onChange={() => {}} sections={[{ items: [{ id: "home", label: "Home", icon: "home" }, { id: "library", label: "Library", icon: "gamepad" }] }, { pin: "end", items: [{ id: "settings", label: "Settings", icon: "settings" }] }]} />
      <GlidingTabs size="lg" label="Sections" value="a" onChange={() => {}} tabs={[{ id: "a", label: "Overview", icon: "info" }]} />
      <h1 className="text-display">Ridge</h1>

      {/* Deep settings (RULES R4.2) */}
      <SettingsTree nodes={settingsTreeNodes(SETTINGS)} chapter={chapter[0]} section={chapter[1]} onSelect={(c, s) => setChapter([c, s])} />
      <SettingsPage title="Appearance" id="look">
        <SettingsGroup title="Theme" id="theme"><SettingRow label="Mode" data-setting="Mode">…</SettingRow></SettingsGroup>
      </SettingsPage>

      {/* Overlays */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="outline">Menu</Button></DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <Icon name="file-add" /> New <DropdownMenuShortcut>{fmtShortcut(MOD_KEY, "N")}</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Recent</DropdownMenuSubTrigger>
            <DropdownMenuSubContent><DropdownMenuItem>~/code</DropdownMenuItem></DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Sheet open={sel !== null} onOpenChange={(o) => !o && setSel(null)}>
        <SheetContent><SheetHeader><SheetTitle>{sel}</SheetTitle></SheetHeader></SheetContent>
      </Sheet>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        commands={[
          { id: "new", label: "New file", group: "File", icon: "file-add", shortcut: fmtShortcut(MOD_KEY, "N"), run: () => {} },
          { id: "mode", label: "Toggle light / dark", group: "View", icon: "contrast", keywords: ["theme"], shortcut: fmtShortcut(MOD_KEY, SHIFT_KEY, "L"),
            run: () => theme.setMode(theme.resolvedMode === "dark" ? "light" : "dark") },
        ]}
      />

      <ErrorBoundary label="Log view" resetKey={sel} onError={() => {}}>
        <p>content</p>
      </ErrorBoundary>

      <DataBoundary state={loaded} onRetry={reload} noun="services" empty={<Empty><EmptyHeader><EmptyTitle>No services</EmptyTitle></EmptyHeader></Empty>}>
        {(data) => <p>{data.length} services</p>}
      </DataBoundary>
      {loaded.status === "ready" ? <Panel title="Loaded" meta={String(loaded.data.length)} actions={<Button size="xs" onClick={reload}>Retry</Button>}>ok</Panel> : <Skeleton className="h-8 w-full" />}

      {/* Navigation */}
      <GlidingTabs label="Request" value="body" onChange={() => {}} tabs={[{ id: "body", label: "Body" }, { id: "auth", label: "Auth", icon: "lock" }]} />
      <Pagination total={20} page={6} onChange={() => {}} />
      <Steps steps={["Account", "Theme", "Done"]} current={1} onSelect={() => {}} />

      {/* Data */}
      <Panel title="Services" meta="8" actions={null} flush>
        <DataTable label="Services" columns={columns} rows={rows} rowKey={(r) => r.id}
          defaultSort={{ key: "rps", dir: "desc" }} selected={sel} onSelect={setSel} density="compact" />
      </Panel>
      <Tree label="Files" nodes={nodes} expanded={expanded} onExpandedChange={setExpanded} selected={sel} onSelect={(id) => setSel(id)} />
      <VirtualList label="Log" count={10000} rowHeight={24} follow className="h-64" renderRow={(i) => <div>line {i}</div>} />
      <PropertyList items={[{ label: "pid", value: "4412", mono: true }]} />
      <Avatar name="Ada Lovelace" size={28} presence="online" />
      <Timeline events={[{ id: "1", time: "12:04", title: "Deployed", detail: "api", tone: "success" }]} />
      <Alert><Icon name="info" /><AlertTitle>Indexing</AlertTitle><AlertDescription>…</AlertDescription></Alert>
      <Empty><EmptyHeader><EmptyTitle>No matches</EmptyTitle><EmptyDescription>Clear the filter.</EmptyDescription></EmptyHeader></Empty>
      <SectionLabel>Danger zone</SectionLabel>

      {/* Charts */}
      <Stat label="p95" value="54 ms" delta={-2} lowerIsBetter trend={[3, 4, 2, 5]} />
      <LineChart label="Latency" values={[1, 3, 2]} compare={[1, 2, 2]} labels={["a", "b", "c"]} format={(v) => `${v}ms`} height={180} />
      <BarChart label="Deploys" bars={[{ label: "Mon", value: 12 }]} highlight={0} />
      <Sparkline values={[1, 3, 2]} width={96} tone="muted" />
      <Heatmap label="Load" rows={[[0, 0.5, 1]]} rowLabels={["Mon"]} />

      {/* Part of a whole, loading, showmanship, brand */}
      <DonutChart label="Build time" parts={[{ label: "Compile", value: 142 }, { label: "Link", value: 48 }]} highlight={0} format={(v) => `${v}s`} />
      <ProportionBar label="Storage" parts={[{ label: "Projects", value: 182 }, { label: "Media", value: 22 }]} highlight={0} legend={false} />
      <SkeletonGroup label="Loading services"><SkeletonRow /><SkeletonText lines={3} /><SkeletonCard aspect="portrait" /></SkeletonGroup>
      <CardTilt foil={false} enter />
      <CollectionCard name="Desk setup" count={4} covers={[null]} tone="var(--terminal-ansi-cyan)" />
      <ProductCard title="Box set" media={<span />} aspect={1.5} onClick={() => {}} />
      <NexisMark className="size-[18px]" />

      {/* Motion moments */}
      <SceneEnter replayKey={page}>…</SceneEnter>
      <ViewEnter replayKey={page}>…</ViewEnter>
      <ContentEnter replayKey={page}>…</ContentEnter>
      <ResultArrival>48.2 tok/s</ResultArrival>
    </div>
  );
}

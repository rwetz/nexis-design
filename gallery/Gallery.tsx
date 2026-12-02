// The gallery shell: title bar, nav, the page, status bar. It is itself built
// only from the package — if something here needs a one-off class to look
// right, that is a gap in the package, not a gallery problem.
import * as React from "react";
import {
  GlassBackdrop,
  Button,
  CommandPalette,
  fmtShortcut,
  Icon,
  type IconName,
  listBuiltinThemes,
  MOD_KEY,
  type PaletteCommand,
  Segmented,
  SHIFT_KEY,
  SidebarNav,
  TitleBar,
  useCommandPaletteShortcut,
  useTheme,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  listNexisThemes,
  listCommunityThemes,
  NexisMark,
  CardTilt,
} from "@nexis/design";
import { APPS, type AppId } from "./apps";
import { DocContext, type DocNav } from "./kit";
import { ChartsPage } from "./pages/charts";
import { ChromePage } from "./pages/chrome";
import { ControlsPage } from "./pages/controls";
import { DataPage } from "./pages/data";
import { FeedbackPage } from "./pages/feedback";
import { FormsPage } from "./pages/forms";
import { FoundationsPage } from "./pages/foundations";
import { IconsPage } from "./pages/icons";
import { LayoutPage } from "./pages/layout";
import { CataloguePage } from "./pages/catalogue";
import { GlassPage } from "./pages/glass";
import { LauncherPage } from "./pages/launcher";
import { RulesPage } from "./pages/rules";
import { MotionPage } from "./pages/motion";
import { NavigationPage } from "./pages/navigation";
import { OverlaysPage } from "./pages/overlays";
import { OverviewPage } from "./pages/overview";
import { ThemesPage } from "./pages/themes";

type PageId =
  | "overview"
  | "foundations"
  | "themes"
  | "controls"
  | "forms"
  | "overlays"
  | "navigation"
  | "data"
  | "charts"
  | "feedback"
  | "layout"
  | "catalogue"
  | "launcher"
  | "glass"
  | "rules"
  | "motion"
  | "chrome"
  | "icons"
  | `app-${AppId}`;

const PAGES: Record<Exclude<PageId, `app-${string}`>, { label: string; icon: IconName; render: () => React.ReactNode }> = {
  overview: { label: "Overview", icon: "home", render: () => <OverviewPage /> },
  rules: { label: "Rules", icon: "checklist", render: () => <RulesPage /> },
  foundations: { label: "Foundations", icon: "layers", render: () => <FoundationsPage /> },
  themes: { label: "Themes", icon: "theme", render: () => <ThemesPage /> },
  controls: { label: "Controls", icon: "check-box", render: () => <ControlsPage /> },
  forms: { label: "Forms", icon: "text", render: () => <FormsPage /> },
  overlays: { label: "Overlays", icon: "more-circle", render: () => <OverlaysPage /> },
  navigation: { label: "Navigation", icon: "sidebar-left", render: () => <NavigationPage /> },
  data: { label: "Data", icon: "table", render: () => <DataPage /> },
  charts: { label: "Charts", icon: "chart-line", render: () => <ChartsPage /> },
  feedback: { label: "Feedback", icon: "notification", render: () => <FeedbackPage /> },
  layout: { label: "Layout", icon: "grid", render: () => <LayoutPage /> },
  catalogue: { label: "Catalogue", icon: "store", render: () => <CataloguePage /> },
  launcher: { label: "Launcher", icon: "play", render: () => <LauncherPage /> },
  glass: { label: "Glass", icon: "contrast", render: () => <GlassPage /> },
  motion: { label: "Motion", icon: "sparkle", render: () => <MotionPage /> },
  chrome: { label: "Window chrome", icon: "computer", render: () => <ChromePage /> },
  icons: { label: "Icons", icon: "star", render: () => <IconsPage /> },
};

type DocId = keyof typeof PAGES;

// The sidebar's sections, in reading order; prev / next follow the same order.
const SECTIONS: { title: string; ids: readonly DocId[] }[] = [
  { title: "Design system", ids: ["overview", "rules", "foundations", "themes", "icons", "motion", "chrome"] },
  { title: "Components", ids: ["controls", "forms", "overlays", "navigation", "data", "charts", "feedback", "layout", "catalogue", "launcher", "glass"] },
];
const DOC_ORDER = SECTIONS.flatMap((s) => s.ids.map((id) => ({ id, section: s.title })));

function readRoute(): PageId {
  const h = location.hash.replace(/^#\/?/, "");
  if (h.startsWith("app/")) {
    const id = h.slice(4) as AppId;
    if (id in APPS) return `app-${id}`;
  }
  return (h in PAGES ? h : "overview") as PageId;
}

function useRoute(): [PageId, (p: PageId) => void] {
  const [route, setRoute] = React.useState<PageId>(readRoute);
  React.useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const go = React.useCallback((p: PageId) => {
    location.hash = p.startsWith("app-") ? `/app/${p.slice(4)}` : `/${p}`;
  }, []);
  return [route, go];
}

export function ThemePicker({ className }: { className?: string }) {
  const { themeId, setThemeId } = useTheme();
  return (
    <Select value={themeId} onValueChange={setThemeId}>
      <SelectTrigger size="sm" className={className} aria-label="Theme">
        <Icon name="theme" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Nexis</SelectLabel>
          {listNexisThemes().map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Community</SelectLabel>
          {listCommunityThemes().map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function ModeSwitch() {
  const { mode, setMode } = useTheme();
  return (
    <Segmented
      label="Appearance"
      size="sm"
      value={mode}
      onChange={setMode}
      segments={[
        { id: "light", icon: "theme-light", title: "Light" },
        { id: "dark", icon: "theme-dark", title: "Dark" },
        { id: "system", icon: "computer", title: "System" },
      ]}
    />
  );
}

export function Gallery() {
  const [route, go] = useRoute();
  const theme = useTheme();
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  useCommandPaletteShortcut(() => setPaletteOpen((o) => !o));

  React.useEffect(() => {
    document.querySelector("[data-gallery-scroll]")?.scrollTo({ top: 0 });
  }, [route]);

  const commands = React.useMemo<PaletteCommand[]>(() => {
    const pages = Object.entries(PAGES).map(([id, p]) => ({
      id: `go-${id}`,
      label: `Go to ${p.label}`,
      group: "Navigate",
      icon: p.icon,
      run: () => go(id as PageId),
    }));
    const apps = (Object.keys(APPS) as AppId[]).map((id) => ({
      id: `app-${id}`,
      label: `Open template: ${APPS[id].label}`,
      group: "Templates",
      icon: APPS[id].icon,
      run: () => go(`app-${id}`),
    }));
    const themes = listBuiltinThemes().map((t) => ({
      id: `theme-${t.id}`,
      label: `Theme: ${t.name}`,
      group: "Theme",
      icon: "theme" as const,
      keywords: [t.description ?? ""],
      run: () => theme.setThemeId(t.id),
    }));
    return [
      ...pages,
      ...apps,
      {
        id: "mode-toggle",
        label: "Toggle light / dark",
        group: "Theme",
        icon: "contrast",
        shortcut: fmtShortcut(MOD_KEY, SHIFT_KEY, "L"),
        run: () => theme.setMode(theme.resolvedMode === "dark" ? "light" : "dark"),
      },
      {
        id: "contrast",
        label: theme.highContrast ? "Turn high contrast off" : "Turn high contrast on",
        group: "Theme",
        icon: "contrast",
        run: () => theme.setContrast(theme.highContrast ? "standard" : "high"),
      },
      ...themes,
    ];
  }, [go, theme]);

  if (route.startsWith("app-")) {
    const id = route.slice(4) as AppId;
    const App = APPS[id].component;
    return (
      <div className="relative h-full">
        <App />
        {!new URLSearchParams(location.search).has("shot") && (
          <Button
            variant="secondary"
            size="xs"
            className="fixed right-40 bottom-10 z-50 shadow-lg"
            onClick={() => go("overview")}
          >
            <Icon name="arrow-right" className="rotate-180" />
            Gallery
          </Button>
        )}
      </div>
    );
  }

  const page = PAGES[route as keyof typeof PAGES];
  const at = DOC_ORDER.findIndex((d) => d.id === route);
  const link = (i: number) => {
    const d = DOC_ORDER[i];
    return d ? { id: d.id, label: PAGES[d.id].label } : undefined;
  };
  const nav: DocNav = {
    route,
    section: DOC_ORDER[at]?.section,
    prev: link(at - 1),
    next: link(at + 1),
    go: (id) => go(id as PageId),
  };

  return (
    <div data-app-shell className="flex h-full flex-col bg-background text-foreground"
      data-gallery-routes={[...Object.keys(PAGES), ...Object.keys(APPS).map((id) => `app/${id}`)].join(" ")}>
      <GlassBackdrop />
      <CardTilt />
      <TitleBar
        controls="preview"
        brand={<NexisMark className="size-[18px]" />}
        title={
          <span>
            Nexis Design <span className="text-muted-foreground">· {page.label}</span>
          </span>
        }
        actions={
          <>
            <ThemePicker className="w-40" />
            <ModeSwitch />
          </>
        }
      />
      <div className="flex min-h-0 flex-1">
        <aside className="m-2 mt-0 flex w-60 shrink-0 flex-col overflow-hidden rounded-2xl bg-sidebar ring-1 ring-foreground/6 dark:ring-foreground/10">
          <div className="shrink-0 px-2 pt-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-8 w-full items-center gap-2 rounded-[10px] bg-muted/70 px-2.5 text-body text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <Icon name="search" size="xs" />
              <span className="flex-1 text-left">Search</span>
              <kbd className="font-mono text-micro">{fmtShortcut(MOD_KEY, SHIFT_KEY, "P")}</kbd>
            </button>
          </div>
          <SidebarNav
            label="Gallery"
            className="min-h-0 w-full flex-1 bg-transparent"
            value={route}
            onChange={go}
            sections={[
              ...SECTIONS.map((s) => ({
                title: s.title,
                items: s.ids.map((id) => ({
                  id: id as PageId,
                  label: PAGES[id].label,
                  icon: PAGES[id].icon,
                  meta: id === "themes" ? listBuiltinThemes().length : undefined,
                })),
              })),
              {
                title: "App templates",
                items: (Object.keys(APPS) as AppId[]).map((id) => ({
                  id: `app-${id}` as PageId,
                  label: APPS[id].label,
                  icon: APPS[id].icon,
                })),
              },
            ]}
            footer={
              <div className="flex items-center gap-2 px-2 py-1 text-caption text-muted-foreground">
                <span className="font-mono">@nexis/design</span>
                <span className="flex-1" />
                <span className="tabular-nums">0.2.0</span>
              </div>
            }
          />
        </aside>
        <main data-gallery-scroll className="min-w-0 flex-1 overflow-y-auto nexis-scrollbar">
          <DocContext.Provider value={nav}>
            <div key={route} className="nexis-scene-enter">
              {page.render()}
            </div>
          </DocContext.Provider>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} />
    </div>
  );
}

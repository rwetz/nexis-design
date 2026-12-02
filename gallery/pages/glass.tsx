// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import * as React from "react";
import {
  cn,
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassHud,
  GlassNowPlaying,
  GlassSidebar,
  GlassSpotlight,
  GlassTabBar,
  GlassChip,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
  GlassDock,
  GlassNotification,
  GlassProgress,
  GlassSheetContent,
  GlassStepper,
  GlassContextMenu,
  GlassContextMenuCheckboxItem,
  GlassContextMenuContent,
  GlassContextMenuItem,
  GlassContextMenuLabel,
  GlassContextMenuQuickAction,
  GlassContextMenuQuickActions,
  GlassContextMenuSeparator,
  GlassContextMenuSub,
  GlassContextMenuSubContent,
  GlassContextMenuSubTrigger,
  GlassContextMenuTrigger,
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuLabel,
  GlassDropdownMenuRadioGroup,
  GlassDropdownMenuRadioItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
  GlassField,
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTrigger,
  GlassSegmented,
  GlassSlider,
  GlassSwitch,
  GlassToolbar,
  GlassToolbarButton,
  GlassToolbarSeparator,
  GlassTintControl,
  GlassTooltipContent,
  FrostedGlass,
  GlassAccordion,
  GlassActionSheet,
  GlassBreadcrumb,
  GlassCheckbox,
  GlassKnob,
  GlassPageControl,
  GlassRadioGroup,
  GlassSpinner,
  GlassBlock,
  ReededGlass,
  Icon,
  LiquidGlass,
  Tooltip,
  TooltipTrigger,
} from "@nexis/design";
import { Demo, Grid, Page } from "../kit";

// Glass needs something to bend: art with edges in it (stripes, lettering,
// a few bright shapes), not a smooth gradient.
function GlassArt({
  a,
  b,
  children,
  className,
}: {
  a: number;
  b: number;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("relative isolate overflow-hidden rounded-2xl", className)}
    >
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
      <div
        aria-hidden
        className="absolute inset-0 -z-10 flex flex-col justify-center gap-1 overflow-hidden text-2xl leading-none font-semibold tracking-tight whitespace-nowrap text-background/70 uppercase select-none"
      >
        <span>Ridge Runner Ridge Runner Ridge Runner</span>
        <span className="pl-10">Lap the mountain road · Seed 11</span>
        <span>Ridge Runner Ridge Runner Ridge Runner</span>
      </div>
      {children}
    </div>
  );
}

// Square cover art for the player: the brand colour, turned by `hue`.
function GlassCover({ hue }: { hue: number }) {
  return (
    <div
      className="size-full"
      style={{
        background: [
          `radial-gradient(circle at 30% 30% in oklch, oklch(from var(--brand) l c calc(h + ${hue})), transparent 60%)`,
          `linear-gradient(140deg in oklch, oklch(from var(--brand) l c calc(h + ${hue + 120})), var(--background))`,
        ].join(", "),
      }}
    />
  );
}

const PATH = ["Library", "Ridge Runner", "Screenshots", "Photo mode"];

export function GlassPage() {
  const [view, setView] = React.useState<"library" | "store" | "friends">(
    "library",
  );
  const [reed, setReed] = React.useState(12);
  const [cloud, setCloud] = React.useState(true);
  const [crossplay, setCrossplay] = React.useState(false);
  const [quality, setQuality] = React.useState<
    "battery" | "balanced" | "performance"
  >("balanced");
  const [gain, setGain] = React.useState(72);
  const [bass, setBass] = React.useState(-3);
  const [slide, setSlide] = React.useState(1);
  const [sheet, setSheet] = React.useState(false);
  const [sheetPicked, setSheetPicked] = React.useState("Open the sheet");
  const [crumb, setCrumb] = React.useState("Screenshots");
  const [hud, setHud] = React.useState(true);
  const [vsync, setVsync] = React.useState(false);
  const [playing, setPlaying] = React.useState(true);
  const [updates, setUpdates] = React.useState(true);
  const [hidden, setHidden] = React.useState(false);
  const [sort, setSort] = React.useState("recent");
  const [tool, setTool] = React.useState<"select" | "brush" | "text">("brush");
  const [volume, setVolume] = React.useState([64]);
  const [query, setQuery] = React.useState("");
  const [picked, setPicked] = React.useState("Right-click the cover");
  const [genres, setGenres] = React.useState<string[]>(["Racing"]);
  const [players, setPlayers] = React.useState(2);
  const [download, setDownload] = React.useState(38);
  const [notice, setNotice] = React.useState(true);
  const [launched, setLaunched] = React.useState("Hover the dock");
  React.useEffect(() => {
    const timer = setInterval(
      () => setDownload((d) => (d >= 100 ? 0 : d + 3)),
      400,
    );
    return () => clearInterval(timer);
  }, []);
  const [tab, setTab] = React.useState<
    "home" | "library" | "friends" | "store"
  >("home");
  const [place, setPlace] = React.useState<
    "recent" | "installed" | "favourites" | "racing" | "coop"
  >("recent");
  const [spotlight, setSpotlight] = React.useState(false);
  const [found, setFound] = React.useState("Nothing picked yet");
  const [track, setTrack] = React.useState(0);
  const [position, setPosition] = React.useState(48);
  const [listening, setListening] = React.useState(false);
  const [level, setLevel] = React.useState(50);
  const [hudShown, setHudShown] = React.useState(false);
  const hudTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const nudge = (delta: number) => {
    setLevel((l) => Math.min(100, Math.max(0, l + delta)));
    setHudShown(true);
    clearTimeout(hudTimer.current);
    hudTimer.current = setTimeout(() => setHudShown(false), 1200);
  };
  React.useEffect(() => {
    if (!listening) return;
    const timer = setInterval(
      () => setPosition((p) => (p >= 214 ? 0 : p + 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [listening]);
  const TRACKS = [
    { title: "Mountain Road", subtitle: "Ridge Runner, Original Score" },
    { title: "Switchbacks", subtitle: "Ridge Runner, Original Score" },
    { title: "Summit at Dusk", subtitle: "Ridge Runner, Original Score" },
  ];
  return (
    <Page
      title="Glass"
      lede="Liquid glass for surfaces and controls that float over imagery: a hero, cover art, a running game, a media overlay. Its backdrop bends at the rim, splits a little by colour and catches light along the edge, all in the theme's colours. The bend needs Chromium (WebView2 on Windows); elsewhere, on Linux and in high contrast it stays a frosted surface. Over plain app chrome, use the ordinary components."
    >
      <Demo
        title="LiquidGlass"
        meta="default bends · regular frosts for text · clear for over art"
        flush
      >
        <GlassArt
          a={1}
          b={3}
          className="m-4 grid h-64 grid-cols-3 items-center gap-6 p-8"
        >
          <LiquidGlass className="grid h-36 place-items-center text-ui font-medium">
            default
          </LiquidGlass>
          <LiquidGlass
            variant="regular"
            className="grid h-36 place-items-center text-ui font-medium"
          >
            regular
          </LiquidGlass>
          <LiquidGlass
            variant="clear"
            interactive
            className="grid h-36 place-items-center rounded-full text-ui font-medium"
          >
            clear, press me
          </LiquidGlass>
        </GlassArt>
      </Demo>
      <Grid cols={2}>
        <Demo
          title="GlassButton"
          meta="glass · primary · destructive · icon"
          flush
        >
          <GlassArt
            a={2}
            b={4}
            className="m-4 flex h-48 flex-wrap content-center items-center justify-center gap-3 p-6"
          >
            <GlassButton>Details</GlassButton>
            <GlassButton variant="primary" icon="play">
              Play
            </GlassButton>
            <GlassButton variant="destructive">Uninstall</GlassButton>
            <GlassButton icon="heart" aria-label="Favourite" />
            <GlassButton size="lg" icon="settings" aria-label="Settings" />
          </GlassArt>
        </Demo>
        <Demo
          title="GlassSegmented"
          meta="hold or drag: the thumb lifts into a lens"
          flush
        >
          <GlassArt
            a={4}
            b={1}
            className="m-4 grid h-48 place-items-center p-6"
          >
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
        <Demo
          title="GlassSwitch"
          meta="pressed, the thumb turns to a clear lens"
          flush
        >
          <GlassArt
            a={5}
            b={2}
            className="m-4 grid h-48 place-items-center p-6"
          >
            <LiquidGlass
              variant="regular"
              className="flex w-64 flex-col gap-3 p-4 text-ui"
            >
              <label className="flex items-center justify-between gap-3">
                Show HUD
                <GlassSwitch
                  checked={hud}
                  onCheckedChange={setHud}
                  aria-label="Show HUD"
                />
              </label>
              <label className="flex items-center justify-between gap-3">
                V-sync
                <GlassSwitch
                  checked={vsync}
                  onCheckedChange={setVsync}
                  aria-label="V-sync"
                />
              </label>
            </LiquidGlass>
          </GlassArt>
        </Demo>
        <Demo
          title="Glass over a running game"
          meta="an in-game bar: the art stays the subject"
          flush
          props={false}
        >
          <GlassArt
            a={3}
            b={5}
            className="m-4 flex h-48 items-end justify-center p-4"
          >
            <LiquidGlass className="flex items-center gap-2 rounded-full p-1.5 pl-4">
              <span className="mr-2 text-ui font-medium">
                Lap 2 of 3 · 1:42.08
              </span>
              <GlassButton
                icon={playing ? "pause" : "play"}
                aria-label={playing ? "Pause" : "Resume"}
                onClick={() => setPlaying(!playing)}
              />
              <GlassButton icon="refresh" aria-label="Restart" />
              <GlassButton icon="expand" aria-label="Full screen" />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
      <Demo
        title="GlassContextMenu"
        meta="right-click: quick actions on top, a list under them"
        flush
      >
        <GlassArt a={2} b={5} className="m-4 grid h-80 place-items-center p-6">
          <GlassContextMenu>
            <GlassContextMenuTrigger asChild>
              <LiquidGlass
                variant="clear"
                className="flex h-48 w-36 flex-col justify-end gap-0.5 rounded-2xl p-3 text-left"
              >
                <span className="text-ui font-semibold">Ridge Runner</span>
                <span className="text-caption text-foreground/70">
                  {picked}
                </span>
              </LiquidGlass>
            </GlassContextMenuTrigger>
            <GlassContextMenuContent className="w-80">
              <GlassContextMenuQuickActions>
                <GlassContextMenuQuickAction
                  icon="play"
                  onSelect={() => setPicked("Playing")}
                >
                  Play
                </GlassContextMenuQuickAction>
                <GlassContextMenuQuickAction
                  icon="heart"
                  onSelect={() => setPicked("Favourited")}
                >
                  Favourite
                </GlassContextMenuQuickAction>
                <GlassContextMenuQuickAction
                  icon="link"
                  onSelect={() => setPicked("Link copied")}
                >
                  Copy link
                </GlassContextMenuQuickAction>
                <GlassContextMenuQuickAction
                  icon="delete"
                  variant="destructive"
                  onSelect={() => setPicked("Removed")}
                >
                  Remove
                </GlassContextMenuQuickAction>
              </GlassContextMenuQuickActions>
              <GlassContextMenuItem
                icon="folder-open"
                shortcut="Ctrl O"
                onSelect={() => setPicked("Opened folder")}
              >
                Show in folder
              </GlassContextMenuItem>
              <GlassContextMenuItem
                icon="settings"
                onSelect={() => setPicked("Properties")}
              >
                Properties
              </GlassContextMenuItem>
              <GlassContextMenuSub>
                <GlassContextMenuSubTrigger icon="library">
                  Add to collection
                </GlassContextMenuSubTrigger>
                <GlassContextMenuSubContent>
                  <GlassContextMenuItem
                    onSelect={() => setPicked("Added to Racing")}
                  >
                    Racing
                  </GlassContextMenuItem>
                  <GlassContextMenuItem
                    onSelect={() => setPicked("Added to Co-op")}
                  >
                    Co-op
                  </GlassContextMenuItem>
                  <GlassContextMenuItem icon="add">
                    New collection
                  </GlassContextMenuItem>
                </GlassContextMenuSubContent>
              </GlassContextMenuSub>
              <GlassContextMenuSeparator />
              <GlassContextMenuLabel>Library</GlassContextMenuLabel>
              <GlassContextMenuCheckboxItem
                checked={updates}
                onCheckedChange={setUpdates}
              >
                Keep up to date
              </GlassContextMenuCheckboxItem>
              <GlassContextMenuCheckboxItem
                checked={hidden}
                onCheckedChange={setHidden}
              >
                Hide from library
              </GlassContextMenuCheckboxItem>
            </GlassContextMenuContent>
          </GlassContextMenu>
        </GlassArt>
      </Demo>
      <Grid cols={2}>
        <Demo title="GlassDropdownMenu" meta="from a glass button" flush>
          <GlassArt
            a={1}
            b={4}
            className="m-4 grid h-48 place-items-center p-6"
          >
            <GlassDropdownMenu>
              <GlassDropdownMenuTrigger asChild>
                <GlassButton icon="filter">Sort</GlassButton>
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent>
                <GlassDropdownMenuLabel>Sort by</GlassDropdownMenuLabel>
                <GlassDropdownMenuRadioGroup
                  value={sort}
                  onValueChange={setSort}
                >
                  <GlassDropdownMenuRadioItem value="recent">
                    Recently played
                  </GlassDropdownMenuRadioItem>
                  <GlassDropdownMenuRadioItem value="name">
                    Name
                  </GlassDropdownMenuRadioItem>
                  <GlassDropdownMenuRadioItem value="size">
                    Size on disk
                  </GlassDropdownMenuRadioItem>
                </GlassDropdownMenuRadioGroup>
                <GlassDropdownMenuSeparator />
                <GlassDropdownMenuItem icon="refresh">
                  Rescan library
                </GlassDropdownMenuItem>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </GlassArt>
        </Demo>
        <Demo
          title="GlassPopover"
          meta="a small glass panel, and a glass tooltip"
          flush
        >
          <GlassArt
            a={3}
            b={1}
            className="m-4 flex h-48 items-center justify-center gap-3 p-6"
          >
            <GlassPopover>
              <GlassPopoverTrigger asChild>
                <GlassButton icon="info">Details</GlassButton>
              </GlassPopoverTrigger>
              <GlassPopoverContent>
                <div className="flex items-center gap-2 font-semibold">
                  <Icon name="gamepad" /> Ridge Runner
                </div>
                <p className="text-foreground/80">
                  Last played today, 3 h 12 m in all. 14.2 GB on disk.
                </p>
              </GlassPopoverContent>
            </GlassPopover>
            <Tooltip>
              <TooltipTrigger asChild>
                <GlassButton icon="star" aria-label="Rate" />
              </TooltipTrigger>
              <GlassTooltipContent>Rate this game</GlassTooltipContent>
            </Tooltip>
          </GlassArt>
        </Demo>
      </Grid>
      <Grid cols={2}>
        <Demo title="GlassToolbar" meta="buttons sharing one capsule" flush>
          <GlassArt
            a={4}
            b={2}
            className="m-4 grid h-48 place-items-center p-6"
          >
            <GlassToolbar>
              <GlassToolbarButton
                icon="cursor"
                aria-label="Select"
                active={tool === "select"}
                onClick={() => setTool("select")}
              />
              <GlassToolbarButton
                icon="brush"
                aria-label="Brush"
                active={tool === "brush"}
                onClick={() => setTool("brush")}
              />
              <GlassToolbarButton
                icon="text"
                aria-label="Text"
                active={tool === "text"}
                onClick={() => setTool("text")}
              />
              <GlassToolbarSeparator />
              <GlassToolbarButton icon="undo" aria-label="Undo" />
              <GlassToolbarButton icon="redo" aria-label="Redo" />
              <GlassToolbarSeparator />
              <GlassToolbarButton icon="download">Export</GlassToolbarButton>
            </GlassToolbar>
          </GlassArt>
        </Demo>
        <Demo
          title="GlassSlider"
          meta="hold the thumb: it swells into a lens · with GlassField"
          flush
        >
          <GlassArt
            a={5}
            b={3}
            className="m-4 flex h-48 flex-col items-center justify-center gap-4 p-6"
          >
            <GlassField
              icon="search"
              placeholder="Search your library"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-72"
              end={
                query && (
                  <GlassToolbarButton
                    icon="close"
                    aria-label="Clear"
                    className="-mr-3 h-7 min-w-7"
                    onClick={() => setQuery("")}
                  />
                )
              }
            />
            <LiquidGlass className="flex w-72 items-center gap-3 rounded-full px-4 py-1">
              <Icon name="minus" size="sm" className="text-foreground/70" />
              <GlassSlider
                label="Volume"
                value={volume}
                onValueChange={setVolume}
              />
              <Icon name="add" size="sm" className="text-foreground/70" />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
      <Grid cols={2}>
        <Demo
          title="GlassDialog"
          meta="a centred dialog, and GlassSheetContent from the bottom"
          flush
        >
          <GlassArt
            a={1}
            b={5}
            className="m-4 flex h-48 items-center justify-center gap-3 p-6"
          >
            <GlassDialog>
              <GlassDialogTrigger asChild>
                <GlassButton variant="destructive">Uninstall…</GlassButton>
              </GlassDialogTrigger>
              <GlassDialogContent>
                <GlassDialogTitle>Uninstall Ridge Runner?</GlassDialogTitle>
                <GlassDialogDescription>
                  This frees 14.2 GB. Your saves stay in the cloud and come back
                  if you install it again.
                </GlassDialogDescription>
                <GlassDialogFooter>
                  <GlassDialogClose asChild>
                    <GlassButton>Keep it</GlassButton>
                  </GlassDialogClose>
                  <GlassDialogClose asChild>
                    <GlassButton variant="destructive">Uninstall</GlassButton>
                  </GlassDialogClose>
                </GlassDialogFooter>
              </GlassDialogContent>
            </GlassDialog>
            <GlassDialog>
              <GlassDialogTrigger asChild>
                <GlassButton icon="users">Invite</GlassButton>
              </GlassDialogTrigger>
              <GlassSheetContent>
                <GlassDialogTitle>Invite to the race</GlassDialogTitle>
                <GlassDialogDescription>
                  Friends online now. They join your lobby when they accept.
                </GlassDialogDescription>
                <div className="flex flex-wrap gap-2">
                  {["Mara", "Jun", "Tobi", "Ines", "Sol"].map((name) => (
                    <GlassChip key={name} icon="user">
                      {name}
                    </GlassChip>
                  ))}
                </div>
                <GlassDialogFooter>
                  <GlassDialogClose asChild>
                    <GlassButton variant="primary">Send invites</GlassButton>
                  </GlassDialogClose>
                </GlassDialogFooter>
              </GlassSheetContent>
            </GlassDialog>
          </GlassArt>
        </Demo>
        <Demo
          title="GlassNotification"
          meta="a banner dropping in over a game"
          flush
        >
          <GlassArt
            a={2}
            b={3}
            className="m-4 flex h-48 flex-col items-center justify-start p-4"
          >
            {notice ? (
              <GlassNotification
                icon="users"
                title="Mara invited you"
                time="now"
                description="Ridge Runner, Lap the mountain road. 3 of 4 seats taken."
                onDismiss={() => setNotice(false)}
                actions={
                  <>
                    <GlassButton
                      size="sm"
                      variant="primary"
                      onClick={() => setNotice(false)}
                    >
                      Join
                    </GlassButton>
                    <GlassButton size="sm" onClick={() => setNotice(false)}>
                      Later
                    </GlassButton>
                  </>
                }
              />
            ) : (
              <GlassButton
                className="my-auto"
                icon="notification"
                onClick={() => setNotice(true)}
              >
                Show again
              </GlassButton>
            )}
          </GlassArt>
        </Demo>
      </Grid>
      <Grid cols={2}>
        <Demo title="GlassChip" meta="filters over a gallery" flush>
          <GlassArt
            a={3}
            b={4}
            className="m-4 flex h-48 flex-wrap content-center items-center justify-center gap-2 p-6"
          >
            {["Racing", "Co-op", "Open world", "Puzzle", "Indie"].map(
              (genre) => (
                <GlassChip
                  key={genre}
                  selected={genres.includes(genre)}
                  icon={genres.includes(genre) ? "check" : undefined}
                  onClick={() =>
                    setGenres((list) =>
                      list.includes(genre)
                        ? list.filter((g) => g !== genre)
                        : [...list, genre],
                    )
                  }
                >
                  {genre}
                </GlassChip>
              ),
            )}
          </GlassArt>
        </Demo>
        <Demo
          title="GlassStepper"
          meta="with GlassProgress, known and unknown"
          flush
          props={["GlassStepper", "GlassProgress"]}
        >
          <GlassArt
            a={4}
            b={5}
            className="m-4 flex h-48 flex-col items-center justify-center gap-4 p-6"
          >
            <div className="flex items-center gap-3 text-ui font-medium">
              Players
              <GlassStepper
                label="Players"
                value={players}
                onValueChange={setPlayers}
                min={1}
                max={4}
                format={(n) => `${n} of 4`}
              />
            </div>
            <LiquidGlass
              variant="regular"
              className="flex w-72 flex-col gap-2 rounded-2xl p-3 text-ui"
            >
              <div className="flex justify-between">
                <span className="font-medium">Downloading update</span>
                <span className="tabular-nums text-foreground/70">
                  {download}%
                </span>
              </div>
              <GlassProgress value={download} label="Update" />
              <span className="text-foreground/70">Verifying files</span>
              <GlassProgress label="Verifying" />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
      <Demo
        title="GlassDock"
        meta="launchers that swell toward the pointer"
        flush
      >
        <GlassArt
          a={5}
          b={1}
          className="m-4 flex h-56 flex-col items-center justify-between p-4"
        >
          <span className="text-caption font-medium text-foreground/80">
            {launched}
          </span>
          <GlassDock
            onSelect={(id) => setLaunched(`Opened ${id}`)}
            items={[
              {
                id: "library",
                label: "Library",
                icon: "library",
                running: true,
              },
              { id: "store", label: "Store", icon: "store" },
              { id: "friends", label: "Friends", icon: "users", running: true },
              { id: "messages", label: "Messages", icon: "messages" },
              { id: "controller", label: "Controller", icon: "gamepad" },
              {
                id: "downloads",
                label: "Downloads",
                icon: "download",
                running: true,
              },
              { id: "settings", label: "Settings", icon: "settings" },
            ]}
          />
        </GlassArt>
      </Demo>
      <Grid cols={2}>
        <Demo
          title="GlassTabBar"
          meta="icons over labels; drag the thumb"
          flush
        >
          <GlassArt
            a={1}
            b={2}
            className="m-4 flex h-56 flex-col items-center justify-end p-4"
          >
            <GlassTabBar
              value={tab}
              onChange={setTab}
              tabs={[
                { id: "home", label: "Home", icon: "home" },
                { id: "library", label: "Library", icon: "library" },
                { id: "friends", label: "Friends", icon: "users", badge: 3 },
                { id: "store", label: "Store", icon: "store" },
              ]}
            />
          </GlassArt>
        </Demo>
        <Demo
          title="GlassSpotlight"
          meta="search over everything; arrows and Enter"
          flush
        >
          <GlassArt
            a={3}
            b={2}
            className="m-4 flex h-56 flex-col items-center justify-center gap-3 p-6"
          >
            <GlassButton icon="search" onClick={() => setSpotlight(true)}>
              Search
            </GlassButton>
            <span className="text-caption font-medium text-foreground/80">
              {found}
            </span>
            <GlassSpotlight
              open={spotlight}
              onOpenChange={setSpotlight}
              placeholder="Search games, friends and settings"
              onSelect={(item) => setFound(`Picked ${item.label}`)}
              items={[
                {
                  id: "ridge",
                  label: "Ridge Runner",
                  icon: "gamepad",
                  group: "Games",
                  hint: "Installed",
                },
                {
                  id: "drift",
                  label: "Drift Line",
                  icon: "gamepad",
                  group: "Games",
                  hint: "Store",
                },
                {
                  id: "harbor",
                  label: "Harbor Lights",
                  icon: "gamepad",
                  group: "Games",
                  hint: "Installed",
                },
                {
                  id: "mara",
                  label: "Mara",
                  icon: "user",
                  group: "Friends",
                  hint: "Online",
                },
                {
                  id: "jun",
                  label: "Jun",
                  icon: "user",
                  group: "Friends",
                  hint: "In Ridge Runner",
                },
                {
                  id: "display",
                  label: "Display and graphics",
                  icon: "computer",
                  group: "Settings",
                  keywords: ["vsync", "resolution"],
                },
                {
                  id: "controls",
                  label: "Controller",
                  icon: "gamepad",
                  group: "Settings",
                  keywords: ["buttons", "input"],
                },
                {
                  id: "downloads",
                  label: "Downloads",
                  icon: "download",
                  group: "Settings",
                },
              ]}
            />
          </GlassArt>
        </Demo>
      </Grid>
      <Demo
        title="GlassSidebar"
        meta="floats over the content, inset from the edge"
        flush
      >
        <GlassArt a={4} b={1} className="m-4 flex h-96 gap-4 p-3">
          <GlassSidebar
            className="h-full"
            value={place}
            onChange={setPlace}
            label="Library"
            header={
              <div className="px-3 pt-2 pb-1 text-sm font-semibold">
                Library
              </div>
            }
            sections={[
              {
                items: [
                  { id: "recent", label: "Recently played", icon: "clock" },
                  {
                    id: "installed",
                    label: "Installed",
                    icon: "download",
                    meta: 12,
                  },
                  {
                    id: "favourites",
                    label: "Favourites",
                    icon: "heart",
                    meta: 4,
                  },
                ],
              },
              {
                title: "Collections",
                items: [
                  { id: "racing", label: "Racing", icon: "library", meta: 3 },
                  { id: "coop", label: "Co-op", icon: "users", meta: 7 },
                ],
              },
            ]}
            footer={
              <GlassButton className="w-full" icon="add">
                New collection
              </GlassButton>
            }
          />
          <div className="flex flex-1 items-end p-4">
            <GlassBadge icon="sparkle" variant="primary">
              {place}
            </GlassBadge>
          </div>
        </GlassArt>
      </Demo>
      <Grid cols={2}>
        <Demo
          title="GlassNowPlaying"
          meta="cover, scrubber and transport"
          flush
        >
          <GlassArt
            a={2}
            b={4}
            className="m-4 grid h-72 place-items-center p-6"
          >
            <GlassNowPlaying
              cover={<GlassCover hue={track * 70} />}
              title={TRACKS[track]!.title}
              subtitle={TRACKS[track]!.subtitle}
              position={position}
              duration={214}
              playing={listening}
              onPlayingChange={setListening}
              onSeek={setPosition}
              onPrevious={() => {
                setTrack((t) => (t + TRACKS.length - 1) % TRACKS.length);
                setPosition(0);
              }}
              onNext={() => {
                setTrack((t) => (t + 1) % TRACKS.length);
                setPosition(0);
              }}
            />
          </GlassArt>
        </Demo>
        <Demo title="GlassHud" meta="a level as it changes, then gone" flush>
          <GlassArt
            a={5}
            b={4}
            className="relative m-4 grid h-72 place-items-center p-6"
          >
            <GlassHud
              visible={hudShown}
              icon={level === 0 ? "mute" : "volume"}
              value={level}
              label="Volume"
            />
            <div className="absolute right-4 bottom-4 flex gap-2">
              <GlassButton
                icon="minus"
                aria-label="Volume down"
                onClick={() => nudge(-10)}
              />
              <GlassButton
                icon="add"
                aria-label="Volume up"
                onClick={() => nudge(10)}
              />
            </div>
          </GlassArt>
        </Demo>
      </Grid>
      <Demo
        title="GlassCard"
        meta="a picture with a glass caption · GlassBadge on top"
        flush
      >
        <div className="grid grid-cols-3 gap-4 p-4">
          {[
            {
              a: 1,
              b: 3,
              title: "Ridge Runner",
              subtitle: "Racing · 2 friends playing",
              badge: "New",
            },
            {
              a: 4,
              b: 2,
              title: "Drift Line",
              subtitle: "Racing · Early access",
              badge: "4K",
            },
            {
              a: 5,
              b: 1,
              title: "Harbor Lights",
              subtitle: "Puzzle · 12 h played",
              badge: "Live",
            },
          ].map((game) => (
            <GlassCard
              key={game.title}
              className="h-64"
              media={
                <GlassArt a={game.a} b={game.b} className="rounded-none" />
              }
              title={game.title}
              subtitle={game.subtitle}
              action={
                <GlassButton
                  size="sm"
                  variant="primary"
                  icon="play"
                  aria-label={`Play ${game.title}`}
                />
              }
            >
              <GlassBadge
                className="absolute top-3 left-3"
                variant={game.badge === "Live" ? "destructive" : "glass"}
              >
                {game.badge}
              </GlassBadge>
            </GlassCard>
          ))}
        </div>
      </Demo>
      <Demo
        title="Textured glass"
        meta="ReededGlass · GlassBlock · FrostedGlass: the whole pane bends"
        flush
        props={["ReededGlass", "GlassBlock", "FrostedGlass"]}
      >
        <GlassArt a={2} b={5} className="m-4 grid h-80 grid-cols-3 gap-4 p-4">
          <ReededGlass
            pitch={reed}
            className="flex items-end justify-center p-3"
          >
            <GlassBadge>Reeded</GlassBadge>
          </ReededGlass>
          <GlassBlock className="flex items-end justify-center p-3">
            <GlassBadge>Glass block</GlassBadge>
          </GlassBlock>
          <FrostedGlass className="flex items-end justify-center p-3">
            <GlassBadge>Frosted</GlassBadge>
          </FrostedGlass>
        </GlassArt>
        <div className="flex items-center gap-3 px-4 pb-4">
          <span className="text-ui text-muted-foreground">Rib width</span>
          <GlassSlider
            label="Rib width"
            className="w-48"
            min={6}
            max={32}
            step={1}
            value={[reed]}
            onValueChange={([next]) => setReed(next!)}
          />
          <span className="text-ui text-muted-foreground tabular-nums">
            {reed}px
          </span>
        </div>
      </Demo>
      <Grid>
        <Demo
          title="GlassCheckbox"
          meta="with GlassRadioGroup"
          flush
          props={["GlassCheckbox", "GlassRadioGroup"]}
        >
          <GlassArt
            a={3}
            b={1}
            className="m-4 grid h-64 place-items-center p-6"
          >
            <LiquidGlass
              variant="regular"
              className="flex items-start gap-8 rounded-3xl p-5"
            >
              <div className="flex flex-col gap-4">
                <GlassCheckbox
                  checked={cloud}
                  onCheckedChange={setCloud}
                  label="Cloud saves"
                  description="Sync progress between devices"
                />
                <GlassCheckbox
                  checked={crossplay}
                  onCheckedChange={setCrossplay}
                  label="Crossplay"
                  description="Match with console players"
                />
              </div>
              <GlassRadioGroup
                label="Graphics"
                value={quality}
                onValueChange={setQuality}
                options={[
                  { id: "battery", label: "Battery" },
                  { id: "balanced", label: "Balanced" },
                  { id: "performance", label: "Performance" },
                ]}
              />
            </LiquidGlass>
          </GlassArt>
        </Demo>
        <Demo
          title="GlassKnob"
          meta="drag up and down, scroll, or arrow keys"
          flush
        >
          <GlassArt
            a={5}
            b={2}
            className="m-4 grid h-64 place-items-center p-6"
          >
            <LiquidGlass
              variant="regular"
              className="flex items-center gap-8 rounded-3xl px-6 py-4"
            >
              <GlassKnob
                label="Gain"
                value={gain}
                onValueChange={setGain}
                format={(v) => `${v}%`}
                size={88}
              />
              <GlassKnob
                label="Bass"
                value={bass}
                onValueChange={setBass}
                min={-12}
                max={12}
                format={(v) => `${v > 0 ? "+" : ""}${v} dB`}
                size={72}
              />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
      <Grid>
        <Demo
          title="GlassPageControl"
          meta="with GlassSpinner"
          flush
          props={["GlassPageControl", "GlassSpinner"]}
        >
          <GlassArt
            a={slide + 1}
            b={((slide + 3) % 5) + 1}
            className="m-4 flex h-56 flex-col items-center justify-between p-4"
          >
            <div className="flex flex-1 items-center gap-6">
              <GlassSpinner label="Loading the library" />
              <GlassSpinner label="Loading" size={32} bare />
            </div>
            <GlassPageControl
              count={5}
              value={slide}
              onValueChange={setSlide}
              label="Featured"
            />
          </GlassArt>
        </Demo>
        <Demo
          title="GlassBreadcrumb"
          meta="the current place is the last crumb"
          flush
        >
          <GlassArt
            a={2}
            b={1}
            className="m-4 flex h-56 flex-col items-center justify-center gap-3 p-6"
          >
            <GlassBreadcrumb
              items={PATH.slice(0, PATH.indexOf(crumb) + 1).map(
                (name, index) => ({
                  id: name,
                  label: name,
                  icon: index === 0 ? ("home" as const) : undefined,
                }),
              )}
              onSelect={(next) => setCrumb(next.id)}
            />
            <GlassButton size="sm" onClick={() => setCrumb("Photo mode")}>
              Go deeper
            </GlassButton>
          </GlassArt>
        </Demo>
      </Grid>
      <Grid>
        <Demo title="GlassAccordion" meta="sections that open in place" flush>
          <GlassArt
            a={4}
            b={3}
            className="m-4 flex h-80 items-start justify-center p-6"
          >
            <GlassAccordion
              className="w-80"
              defaultOpen="controls"
              items={[
                {
                  id: "controls",
                  title: "Controls",
                  icon: "gamepad",
                  content:
                    "Remap buttons, change stick dead zones and turn on hold-to-toggle.",
                },
                {
                  id: "audio",
                  title: "Audio",
                  icon: "volume",
                  content:
                    "Mix music, effects and voice chat apart, and pick an output device.",
                },
                {
                  id: "network",
                  title: "Network",
                  icon: "network",
                  content:
                    "Choose a region, cap bandwidth and see your ping to each server.",
                },
              ]}
            />
          </GlassArt>
        </Demo>
        <Demo
          title="GlassActionSheet"
          meta="actions rising from the bottom, Cancel apart"
          flush
        >
          <GlassArt
            a={1}
            b={4}
            className="m-4 flex h-80 flex-col items-center justify-center gap-3 p-6"
          >
            <GlassButton icon="share" onClick={() => setSheet(true)}>
              Share clip
            </GlassButton>
            <GlassBadge>{sheetPicked}</GlassBadge>
            <GlassActionSheet
              open={sheet}
              onOpenChange={setSheet}
              title="Drift Line · 0:42 clip"
              message="Shared clips keep their game audio."
              actions={[
                { id: "copy", label: "Copy link", icon: "link" },
                { id: "save", label: "Save to library", icon: "download" },
                { id: "send", label: "Send to a friend", icon: "send" },
                {
                  id: "delete",
                  label: "Delete clip",
                  icon: "delete",
                  variant: "destructive",
                },
              ]}
              onAction={(action) => setSheetPicked(`Picked ${action.label}`)}
            />
          </GlassArt>
        </Demo>
      </Grid>
      <Demo
        title="The Glass setting"
        meta="window glass, and clear to tinted for every surface on this page"
        props={["GlassTintControl"]}
      >
        <div className="w-full max-w-md">
          <GlassTintControl />
        </div>
      </Demo>
    </Page>
  );
}

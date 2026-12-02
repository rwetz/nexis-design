// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import * as React from "react";
import {
  cn,
  GlassButton,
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
  GlassTooltipContent,
  Icon,
  LiquidGlass,
  Tooltip,
  TooltipTrigger,
} from "@nexis/design";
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
    const timer = setInterval(() => setDownload((d) => (d >= 100 ? 0 : d + 3)), 400);
    return () => clearInterval(timer);
  }, []);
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
      <Demo title="GlassContextMenu" meta="right-click: quick actions on top, a list under them" flush>
        <GlassArt a={2} b={5} className="m-4 grid h-80 place-items-center p-6">
          <GlassContextMenu>
            <GlassContextMenuTrigger asChild>
              <LiquidGlass variant="clear" className="flex h-48 w-36 flex-col justify-end gap-0.5 rounded-2xl p-3 text-left">
                <span className="text-ui font-semibold">Ridge Runner</span>
                <span className="text-caption text-foreground/70">{picked}</span>
              </LiquidGlass>
            </GlassContextMenuTrigger>
            <GlassContextMenuContent className="w-80">
              <GlassContextMenuQuickActions>
                <GlassContextMenuQuickAction icon="play" onSelect={() => setPicked("Playing")}>
                  Play
                </GlassContextMenuQuickAction>
                <GlassContextMenuQuickAction icon="heart" onSelect={() => setPicked("Favourited")}>
                  Favourite
                </GlassContextMenuQuickAction>
                <GlassContextMenuQuickAction icon="link" onSelect={() => setPicked("Link copied")}>
                  Copy link
                </GlassContextMenuQuickAction>
                <GlassContextMenuQuickAction icon="delete" variant="destructive" onSelect={() => setPicked("Removed")}>
                  Remove
                </GlassContextMenuQuickAction>
              </GlassContextMenuQuickActions>
              <GlassContextMenuItem icon="folder-open" shortcut="Ctrl O" onSelect={() => setPicked("Opened folder")}>
                Show in folder
              </GlassContextMenuItem>
              <GlassContextMenuItem icon="settings" onSelect={() => setPicked("Properties")}>
                Properties
              </GlassContextMenuItem>
              <GlassContextMenuSub>
                <GlassContextMenuSubTrigger icon="library">Add to collection</GlassContextMenuSubTrigger>
                <GlassContextMenuSubContent>
                  <GlassContextMenuItem onSelect={() => setPicked("Added to Racing")}>Racing</GlassContextMenuItem>
                  <GlassContextMenuItem onSelect={() => setPicked("Added to Co-op")}>Co-op</GlassContextMenuItem>
                  <GlassContextMenuItem icon="add">New collection</GlassContextMenuItem>
                </GlassContextMenuSubContent>
              </GlassContextMenuSub>
              <GlassContextMenuSeparator />
              <GlassContextMenuLabel>Library</GlassContextMenuLabel>
              <GlassContextMenuCheckboxItem checked={updates} onCheckedChange={setUpdates}>
                Keep up to date
              </GlassContextMenuCheckboxItem>
              <GlassContextMenuCheckboxItem checked={hidden} onCheckedChange={setHidden}>
                Hide from library
              </GlassContextMenuCheckboxItem>
            </GlassContextMenuContent>
          </GlassContextMenu>
        </GlassArt>
      </Demo>
      <Grid cols={2}>
        <Demo title="GlassDropdownMenu" meta="from a glass button" flush>
          <GlassArt a={1} b={4} className="m-4 grid h-48 place-items-center p-6">
            <GlassDropdownMenu>
              <GlassDropdownMenuTrigger asChild>
                <GlassButton icon="filter">Sort</GlassButton>
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent>
                <GlassDropdownMenuLabel>Sort by</GlassDropdownMenuLabel>
                <GlassDropdownMenuRadioGroup value={sort} onValueChange={setSort}>
                  <GlassDropdownMenuRadioItem value="recent">Recently played</GlassDropdownMenuRadioItem>
                  <GlassDropdownMenuRadioItem value="name">Name</GlassDropdownMenuRadioItem>
                  <GlassDropdownMenuRadioItem value="size">Size on disk</GlassDropdownMenuRadioItem>
                </GlassDropdownMenuRadioGroup>
                <GlassDropdownMenuSeparator />
                <GlassDropdownMenuItem icon="refresh">Rescan library</GlassDropdownMenuItem>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </GlassArt>
        </Demo>
        <Demo title="GlassPopover" meta="a small glass panel, and a glass tooltip" flush>
          <GlassArt a={3} b={1} className="m-4 flex h-48 items-center justify-center gap-3 p-6">
            <GlassPopover>
              <GlassPopoverTrigger asChild>
                <GlassButton icon="info">Details</GlassButton>
              </GlassPopoverTrigger>
              <GlassPopoverContent>
                <div className="flex items-center gap-2 font-semibold">
                  <Icon name="gamepad" /> Ridge Runner
                </div>
                <p className="text-foreground/80">Last played today, 3 h 12 m in all. 14.2 GB on disk.</p>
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
          <GlassArt a={4} b={2} className="m-4 grid h-48 place-items-center p-6">
            <GlassToolbar>
              <GlassToolbarButton icon="cursor" aria-label="Select" active={tool === "select"} onClick={() => setTool("select")} />
              <GlassToolbarButton icon="brush" aria-label="Brush" active={tool === "brush"} onClick={() => setTool("brush")} />
              <GlassToolbarButton icon="text" aria-label="Text" active={tool === "text"} onClick={() => setTool("text")} />
              <GlassToolbarSeparator />
              <GlassToolbarButton icon="undo" aria-label="Undo" />
              <GlassToolbarButton icon="redo" aria-label="Redo" />
              <GlassToolbarSeparator />
              <GlassToolbarButton icon="download">Export</GlassToolbarButton>
            </GlassToolbar>
          </GlassArt>
        </Demo>
        <Demo title="GlassSlider" meta="hold the thumb: it swells into a lens · with GlassField" flush>
          <GlassArt a={5} b={3} className="m-4 flex h-48 flex-col items-center justify-center gap-4 p-6">
            <GlassField
              icon="search"
              placeholder="Search your library"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-72"
              end={query && <GlassToolbarButton icon="close" aria-label="Clear" className="-mr-3 h-7 min-w-7" onClick={() => setQuery("")} />}
            />
            <LiquidGlass className="flex w-72 items-center gap-3 rounded-full px-4 py-1">
              <Icon name="minus" size="sm" className="text-foreground/70" />
              <GlassSlider label="Volume" value={volume} onValueChange={setVolume} />
              <Icon name="add" size="sm" className="text-foreground/70" />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
      <Grid cols={2}>
        <Demo title="GlassDialog" meta="a centred dialog, and GlassSheetContent from the bottom" flush>
          <GlassArt a={1} b={5} className="m-4 flex h-48 items-center justify-center gap-3 p-6">
            <GlassDialog>
              <GlassDialogTrigger asChild>
                <GlassButton variant="destructive">Uninstall…</GlassButton>
              </GlassDialogTrigger>
              <GlassDialogContent>
                <GlassDialogTitle>Uninstall Ridge Runner?</GlassDialogTitle>
                <GlassDialogDescription>This frees 14.2 GB. Your saves stay in the cloud and come back if you install it again.</GlassDialogDescription>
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
                <GlassDialogDescription>Friends online now. They join your lobby when they accept.</GlassDialogDescription>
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
        <Demo title="GlassNotification" meta="a banner dropping in over a game" flush>
          <GlassArt a={2} b={3} className="m-4 flex h-48 flex-col items-center justify-start p-4">
            {notice ? (
              <GlassNotification
                icon="users"
                title="Mara invited you"
                time="now"
                description="Ridge Runner, Lap the mountain road. 3 of 4 seats taken."
                onDismiss={() => setNotice(false)}
                actions={
                  <>
                    <GlassButton size="sm" variant="primary" onClick={() => setNotice(false)}>
                      Join
                    </GlassButton>
                    <GlassButton size="sm" onClick={() => setNotice(false)}>
                      Later
                    </GlassButton>
                  </>
                }
              />
            ) : (
              <GlassButton className="my-auto" icon="notification" onClick={() => setNotice(true)}>
                Show again
              </GlassButton>
            )}
          </GlassArt>
        </Demo>
      </Grid>
      <Grid cols={2}>
        <Demo title="GlassChip" meta="filters over a gallery" flush>
          <GlassArt a={3} b={4} className="m-4 flex h-48 flex-wrap content-center items-center justify-center gap-2 p-6">
            {["Racing", "Co-op", "Open world", "Puzzle", "Indie"].map((genre) => (
              <GlassChip
                key={genre}
                selected={genres.includes(genre)}
                icon={genres.includes(genre) ? "check" : undefined}
                onClick={() => setGenres((list) => (list.includes(genre) ? list.filter((g) => g !== genre) : [...list, genre]))}
              >
                {genre}
              </GlassChip>
            ))}
          </GlassArt>
        </Demo>
        <Demo title="GlassStepper" meta="with GlassProgress, known and unknown" flush props={["GlassStepper", "GlassProgress"]}>
          <GlassArt a={4} b={5} className="m-4 flex h-48 flex-col items-center justify-center gap-4 p-6">
            <div className="flex items-center gap-3 text-ui font-medium">
              Players
              <GlassStepper label="Players" value={players} onValueChange={setPlayers} min={1} max={4} format={(n) => `${n} of 4`} />
            </div>
            <LiquidGlass variant="regular" className="flex w-72 flex-col gap-2 rounded-2xl p-3 text-ui">
              <div className="flex justify-between">
                <span className="font-medium">Downloading update</span>
                <span className="tabular-nums text-foreground/70">{download}%</span>
              </div>
              <GlassProgress value={download} label="Update" />
              <span className="text-foreground/70">Verifying files</span>
              <GlassProgress label="Verifying" />
            </LiquidGlass>
          </GlassArt>
        </Demo>
      </Grid>
      <Demo title="GlassDock" meta="launchers that swell toward the pointer" flush>
        <GlassArt a={5} b={1} className="m-4 flex h-56 flex-col items-center justify-between p-4">
          <span className="text-caption font-medium text-foreground/80">{launched}</span>
          <GlassDock
            onSelect={(id) => setLaunched(`Opened ${id}`)}
            items={[
              { id: "library", label: "Library", icon: "library", running: true },
              { id: "store", label: "Store", icon: "store" },
              { id: "friends", label: "Friends", icon: "users", running: true },
              { id: "messages", label: "Messages", icon: "messages" },
              { id: "controller", label: "Controller", icon: "gamepad" },
              { id: "downloads", label: "Downloads", icon: "download", running: true },
              { id: "settings", label: "Settings", icon: "settings" },
            ]}
          />
        </GlassArt>
      </Demo>
    </Page>
  );
}

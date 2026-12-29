# Changes, and what they ask of apps

Every change that an app would notice gets an entry here, newest first. The
**Apps must** line is the checklist for bringing an existing app up to it
(AGENTS.md §6, "A fix lands everywhere"). Future apps get every entry for
free: `new-app.sh` depends on the release range of the checkout it runs from.

**Versions.** New entries go at the top under `## Unreleased` (a note in
brackets is fine). `pnpm release patch|minor` folds them into one
`## X.Y.Z · date` section, tags `vX.Y.Z` and publishes a GitHub release.
Apps depend on a range, `github:rwetz/nexis-design#semver:^0.3.0`: a patch
(asks nothing of apps) reaches them on `pnpm install`; a minor (has an
**Apps must**) reaches them through `pnpm family-sync`, which opens one PR
per app with the entries it missed and their **Apps must** lines as a
checklist.

`pnpm consumers` lists every app, its pin or range, how far behind it is,
and which package components it still shadows with its own copy.

Every **Apps must** starts the same way: bump the pin, `pnpm install`, then
delete `node_modules/.vite` (or run `pnpm dev --force` once) so Vite does not
keep serving the old package (PITFALLS §17).

The other half is **Apps adopt** (RULES R6.16): **Apps must** is what breaks
if an app ignores it; **Apps adopt** is what the app goes without. Each one
names the component, the job, and `find:` patterns (regular expressions in
backticks) for the hand-rolled version. `pnpm family-sync` lists each app's
matching call sites in its bump PR, and `pnpm adoption <path-to-app>` prints
them for a local checkout. Write one whenever a new component supersedes
something apps build themselves, and backfill it when an app is found
without one (0.6.0's glass shipped with none, and Nexis took the release
without a single glass control).

## Unreleased

### The release workflow attaches installers itself

`scripts/release.yml` passed installers between jobs as artifacts. A private
repo's artifact storage is small and shared by the whole account, so a full one
failed the build at its last step. Each system now uploads straight to the draft
release. It also no longer picks up `linuxdeploy-*.AppImage`, Tauri's own Linux
tools, which sit in the same folder.

**Apps must:** nothing.
**Apps adopt:** the `draft` job and the last two steps of `bundle`, in a private
repo that builds for more than one system.

## 0.7.5 · 2026-12-29

### Changes

### The `nexis-family` crate, and releases Nexis Hub can install

`crates/nexis-family` moved here from nexis-hub, which is private, so public
apps can build with it. It is Rust only; nothing in the npm package changed.
New apps start with it wired. The release template now attaches the installers
themselves instead of a `.tar.gz` of them. The contract is [FAMILY.md](FAMILY.md).

**Apps must:** nothing.

**Apps adopt:** `nexis_family::shared_look` in `lib.rs`, and the
`Collect the installers` step of `scripts/release.yml`.

### `ErrorBoundary` compiles under `noImplicitOverride`

Its lifecycle methods lacked `override`, so an app with that check on (Epoch)
could not move past 0.1.

**Apps must:** nothing.

### Window glass no longer shows outside the rounded corners

On Windows, with window glass on, the backdrop's colours showed in the four
corners outside the 12px radius: it is `position: fixed`, so `#root` does not
clip it. It now has the same radius (SCAFFOLD-ISSUES 41).

**Apps must:** nothing.

### `canvas` template and `CanvasStage`

For an app whose one picture is the app: node graphs, trees, maps, boards.
No template covered that shape; Canopy (a genre tree) needed it first.

- **`canvas` template** (`new-app.sh <name> canvas`, gallery `#/app/canvas`):
  a canvas that owns the window, floating glass tools, a details card, a
  settings sheet, a first-run welcome, and a palette that reaches every node.
- **`CanvasStage`**: pan with a glide, wheel and pinch zoom at the pointer,
  item dragging, click and double click, keyboard, `fit` and `flyTo`. It draws
  only when something changed. The maths is in `lib/camera` (`zoomAt`,
  `fitCamera`, `flyCamera`, `screenToWorld`, `worldToScreen`).
- **Rules:** RULES R4.12 (canvas apps).

**Apps must:** nothing.

**Apps adopt:** `CanvasStage` for a hand-written pan and zoom canvas.
find: `addEventListener\("wheel"`, `onWheel=`

### `KbdHint` labels are readable

Its label was muted text at 70%, about 2.9:1 in light mode. It is plain muted
text now (at least 4.5:1).

**Apps must:** nothing.

### New apps' dev security policy uses their own port

`new-app.sh` left `devCsp` on `localhost:1420` whatever port the app got, so
`pnpm tauri dev` could block its own dev server (SCAFFOLD-ISSUES 27).

**Apps must:** nothing if `devCsp` in `src-tauri/tauri.conf.json` already names
the port in `devUrl`; otherwise make them match.

### Icon `text-columns`

Two columns of text lines (Phosphor's TextColumns), for a toggle that sets
text in columns. `columns` draws two panes, a window layout; this draws a
printed page. From BibleLM's two-columns button (APP-FINDINGS 18).

**Apps must:** nothing.

## 0.7.4 · 2026-12-09

### Changes

### `GlassHud` takes `steps`

The HUD always drew 16 dots, so a control with another number of steps
lit them unevenly: BibleLM's text size (14 steps) jumped two dots on its
fourth. `steps` sets the number of dots; match the control's own.

**Apps must:** nothing.

## 0.7.3 · 2026-12-09

### Changes

### Glass mounts in one pass, and large panels stop bending

Surfaces that mount together (a page of cards, each with a button and a
badge) are now measured together and then written together. One by one,
each write made the next one's measuring lay the page out again: BibleLM's
Gallery spent a third to two thirds of a second per page turn on it.

`GlassPanel` bends only up to `PANEL_BEND_LIMIT` (250,000 device pixels,
about 330 by 330 CSS px at 1.5x): menus and context menus still bend; a
66-book picker, a sheet or a long dialog frosts without it (the picker
bending held BibleLM to 9 to 21 fps). `useLiquidGlass` and `LiquidGlass`
take the same limit as `bendLimit`.

**Apps must:** nothing.

## 0.7.2 · 2026-12-09

### Changes

### `GlassCard`'s caption and `GlassSpotlight`'s pane frost but do not bend

A grid of glass cards made every caption bend the picture under it, and
each bend is filtered again on every frame (BibleLM's Gallery: about 31 fps
at 1.5x density, 60 without). The caption has text on it, so it now
frosts without bending, as the kit's own rule for text on glass says.
GLASS.md says what a bend costs and why an endless animation on a page with
glass is expensive.

`GlassSpotlight`'s pane frosts without bending too: a pane that size, with
text, held a page to about 30 fps while you typed. `GlassPanel` takes
`bend` (on by default, as menus want it) for the same choice in an app.

**Apps must:** nothing.

## 0.7.1 · 2026-12-09

### Changes

### `GlassSpotlight` ranks, and holds still

`GlassSpotlight` now ranks as the command palette does: best match first,
matched letters marked, the best match's group on top (`rankItems` in
`lib/fuzzy.ts`, which `rankCommands` now uses too). Before anything is typed
it lists the items, or `suggestions` (ids, in order) if given, and the
panel only grows while it is open, so it no longer jumps from a bar to 60vh
on the first key. Items take a `glyph` node, an app's own mark, in place of
`icon`. `GlassPanel` passes a caller's `ref` through. The matcher prefers a
word that starts with the whole query ("top" ranks "Go to Topics" first),
in every palette.

**Apps must:** nothing.

### Glass keeps its rim while it changes size

A glass surface that grew or shrank (a Spotlight filtering as you type, a
dragged window) stretched its old rim light over the new shape for 120 ms
after the last change, so its corners smeared into long bent curves. The rim
is now drawn in pieces, four corners and edges that stretch only along their
length (`rimLayers`, painted by `paintLayers`), so it is right at any size
with nothing redrawn. The bend is refit as soon as the size changes, then at
most every 120 ms while it keeps changing, and once more after the last
change (`watchSize`), and drawing it skips the flat middle.

**Apps must:** nothing. A patch: `pnpm install`, then clear `node_modules/.vite`.

### Docs: comparative versioning, BibleLM's findings

`docs/COMPARATIVE-VERSIONING.md`: how a design change is proposed, as two
real versions per component on one page with the pick marked, and what the
first round (BibleLM glass) taught. APP-FINDINGS gets BibleLM 1 to 15.
`.gitattributes` keeps `bin/*` and shell scripts at LF, so
`design-check.test.ts` passes on a Windows checkout.

**Apps must:** nothing.

## 0.7.0 · 2026-12-04

### Changes

### The ordinary components follow the user's Glass setting

R6.17: with window glass on, `Button`, `Switch`, `Checkbox`, `Slider`, the
dropdown and context menus, `PopoverContent`, `TooltipContent`,
`DialogContent`, `AlertDialogContent` and `SheetContent` (right or bottom)
render as liquid glass; off, they are what they were. The body of a glass
dialog, sheet or popover stays ordinary (R6.12) and its footer stays glass;
`DataTable`, `Calendar`, `ColorPicker`, `KeybindTable` and `InputGroup`
keep their controls ordinary. New: `GlassScope` (`glass={false}` keeps a
region ordinary, `glass` turns it on over a scene of the app's own) and
`useGlassFollow()`. Outside a `ThemeProvider` the components read
`data-glass-chrome` on `<html>`. Nothing changes with window glass off.

**Apps must**, if the app has window glass on or offers it: wrap what the
user reads or types at length (an editor, a terminal, a log, a long form) in
`<GlassScope glass={false}>`. If it runs a theme engine of its own, set
`data-glass-chrome` on `<html>` from its Glass setting.

**Apps adopt** the ordinary component in place of a glass twin picked by
hand for the same job, so the user's Off turns it off: `Button` for
`GlassButton`, `Switch`, `Checkbox`, `Slider`, `DropdownMenu`,
`ContextMenu`, `Popover`, `TooltipContent`, `Dialog`, `Sheet`. The twins
with no ordinary component (dock, now playing, HUD, card, spotlight,
textures) stay. find: `<Glass(Button|Switch|Checkbox|Slider)` find:
`<Glass(DropdownMenu|ContextMenu|Popover|Dialog|Sheet)Content` find:
`<GlassTooltipContent`

### Glass reaches apps with a scene behind them, and releases list what to adopt

0.6.0's glass components reached no app: R6.9 kept glass off IDEs and
editors, Nexis's theme engine emitted none of the `--glass*` tokens, and the
bump PR listed only what had been removed. Three changes close that.

- **R6.9: a scene behind the chrome counts as imagery.** An app that draws a
  picture, an animated background or a backdrop behind its panes takes glass
  on its chrome (tab strips, mode switches, toolbars, pane controls and their
  menus); what the user reads or types stays on a `regular` pane or the
  opaque card. R6.10 follows: editors and consoles stay `off` unless they
  draw a scene of their own.
- **R6.15, the theme bridge, and `styles/glass-tokens.css`.** The liquid
  glass tokens moved out of `globals.css` into their own sheet (still
  imported by `globals.css`, so nothing changes for apps on the package's
  `ThemeProvider`). An app with a theme engine of its own imports it, drives
  `--glass-user-tint` from its own setting, and tests that the tokens
  resolve.
- **R6.16, Apps adopt.** `CHANGES.md` entries carry **Apps adopt**
  paragraphs with `find:` patterns; `pnpm family-sync` puts each app's call
  sites in the bump PR, and the new `pnpm adoption <path-to-app>` prints
  them locally.

**Apps must**, if the app runs a theme engine of its own instead of the
package's `ThemeProvider`: import `@nexis/design/styles/glass-tokens.css`
after its own theme variables, set `--glass-user-tint` from its Glass
setting, and add the token test of R6.15. Apps on the package's
`ThemeProvider` need nothing.

**Apps adopt** `GlassSegmented` (a few views or modes) and `GlassTabBar`
(icons over labels, or counts) for a mode switch or tab strip that sits over
a scene (R6.9); the ordinary control stays where there is no scene behind
it. find: `<GlidingTabs\b` find: `<Segmented(Control)?\b` find:
`role="tablist"`

**Apps adopt** `LiquidGlass variant="regular"` (or `useLiquidGlass` on an
element of the app's own) for a hand-rolled frosted pane over a scene: a
translucent fill with a `backdrop-filter` gets the bend, the rim light, the
Glass setting and the fallbacks of R6.14 for free. find: `backdrop-blur`
find: `backdrop-filter`

**Apps adopt** `GlassToolbar` with `GlassToolbarButton` for tools over a
canvas, a game or a scene. find: `role="toolbar"`

**Apps adopt** a heart `Button` (`<Icon name="heart" />`, the icon set's
"favourite"; `star` is a rating; glass when the user has glass on) for
marking an item a favourite over art or a scene, and a **Favourites** entry in `GlassSidebar` or `GlassTabBar` to get
back to them. find: `aria-label=["'{][^"']*[Ff]avou?rite` find:
`name="star"`

## 0.6.0 · 2026-12-02

### Glass components

### Glass, rebuilt as components

`<Glass>` and its presets are replaced by a liquid glass material
(`LiquidGlass`, `useLiquidGlass`) and about forty components made of it,
for surfaces that float over imagery: a game, art, a hero, a canvas. The
backdrop bends at the rim through a ported model of a curved bezel
(Glisse's optics, MIT), splits a little by colour and catches a painted rim
light, all in the theme's colours. docs/GLASS.md, gallery page **Glass**.

- **Components:** `GlassButton`, `GlassSegmented`, `GlassTabBar`,
  `GlassSwitch`, `GlassSlider`, `GlassField`, `GlassToolbar` (+ `Button`,
  `Separator`), `GlassCheckbox`, `GlassRadioGroup`, `GlassChip`,
  `GlassStepper`, `GlassKnob`, `GlassContextMenu` (with quick actions),
  `GlassDropdownMenu`, `GlassPopover`, `GlassTooltipContent`, `GlassDialog`,
  `GlassSheetContent`, `GlassActionSheet`, `GlassNotification`, `GlassHud`,
  `GlassProgress`, `GlassSpinner`, `GlassSidebar`, `GlassSpotlight`,
  `GlassBreadcrumb`, `GlassPageControl`, `GlassAccordion`, `GlassDock`,
  `GlassNowPlaying`, `GlassCard`, `GlassBadge`.
- **Textured glass:** `ReededGlass`, `GlassBlock`, `FrostedGlass`
  (`TexturedGlass`, `useTexturedGlass`), bending across the whole pane,
  tuned against photographs of each.
- **Rules:** R6.9 rewritten (glass goes over imagery, nowhere else, with a
  table of which component for which place), R6.11 (text on glass), R6.12
  (one layer of glass), R6.13 (one showpiece a screen), R6.14 (it must read
  without the bend; nothing near glass blends, tripwired).
- **Kept:** window glass (`glassChrome`, `GlassBackdrop`, `data-app-shell`,
  `--glass`) and the Glass setting (`GlassTintControl`, `glassTint`). The
  setting now pulls the glass components toward opaque too.
- **Gone:** `Glass`, `GlassProps`, `GLASS_PRESETS`, `GLASS_PRESET_NAMES`,
  `GLASS_GUIDE`, `resolveGlass`, `glassVars`, `glassToneColor`,
  `glassToneForeground`, `glassRefractionSupported`, the `GlassTone`,
  `GlassMaterial`, `GlassBlockPattern`, `GlassFilm` and `GlassRimStyle`
  types, and the `.glass-surface` classes. `GlassTexture` is now the
  texture of `TexturedGlass` (`reeded`, `block`, `frosted`).

**Apps must** replace each `<Glass>` with the component for its job (RULES
R6.9): a toolbar over art becomes `GlassToolbar`, a play button
`GlassButton`, a pane with text `<LiquidGlass variant="regular">`, a
decorative pane `ReededGlass`, `GlassBlock` or `FrostedGlass`. A `<Glass>`
over plain chrome (a list, a form, settings) becomes the ordinary component,
or goes. Drop any `.glass-surface` class. Window glass and the Glass setting
need nothing.

## 0.5.0 · 2026-11-28

### Changes

### Interface size is continuous

Auto used to jump between four steps (100, 112, 125, 150%) at window widths
of 1600, 2200 and 3000 px, which suited two screens and few others. It now
fits the window's width *and* height continuously: 100% at 1440×900, the
tighter of the two ratios raised to 0.6, between 90% and 200%, in 2.5%
steps (RULES R2.2). The setting is one slider instead of five segments,
and in Auto it sets a multiplier on Auto (`interfaceAdjust`) so the user's
"a bit bigger" follows them from a laptop to a 4K monitor.

- **`InterfaceSizeControl`**: Auto / Fixed, a 75 to 250% slider that always
  reads the scale on screen, a tick at Auto's own pick, a reset. The
  settings template uses it.
- **`useTheme()`** gains `interfaceAutoScale`, `interfaceAdjust` and
  `setInterfaceAdjust`. `InterfaceScale` is any number now; `INTERFACE_SCALES`
  are quick picks, not the only values. New helpers: `resolveInterfaceScale`,
  `clampInterfaceScale`, `clampInterfaceAdjust`, `stepInterfaceAdjust`,
  `parseInterfaceAdjust`, `INTERFACE_SCALE_RANGE`, `INTERFACE_ADJUST_RANGE`,
  `INTERFACE_STEP`, `AUTO_RANGE`, `REFERENCE_WINDOW`.
- `autoInterfaceScale(width, height?, previous?)` takes the height second
  (it was `(width, previous?)`). `HYSTERESIS` is gone.
- `Ctrl+=` / `Ctrl+-` move 5% (the adjustment in Auto, the size in Fixed);
  `Ctrl+0` resets both.
- `Slider` takes `thumbLabel` and `valueText`, so its thumb has a name.
- Stored fixed sizes (1.125, 1.25, 1.5) still read as they were.

**Apps must** replace a hand-built Interface size row (a `Segmented` over
`INTERFACE_SCALES`) with `<InterfaceSizeControl />` in a `SettingRow` with
`align="stretch"`; an app with no Interface size row adds one under
Appearance. A call to `autoInterfaceScale(w, prev)` passes the height:
`autoInterfaceScale(w, h, prev)`. Anything that picked a font size from the
window's size leaves type to the scale (RULES R2.5).

### Liquid glass

A glass material for surfaces that float over content: `<Glass>`, twelve
presets from almost nothing to fully tinted, any theme token or the
theme's six hues as the tint, and every effect as a prop (docs/GLASS.md,
RULES R6.9, gallery page **Glass**).

- **`Glass`** (`preset`, `tint`, `tone`, `blur`, `saturate`, `edge`,
  `edgeWidth`, `fringe`, `sheen`, `iris`, `film`, `rim`, `rimStyle`,
  `refraction`, `dispersion`, `texture`, `blockSize`, `ditherLevels`,
  `specular`, `animate`, `legible`, `shadow`, `as`). Eighteen presets:
  `clear`, `regular`, `frosted`, `fog`, `tinted`, `solid`, `iridescent`,
  `oil`, `bubble`, `prism`, `reeded`, `ripple`, `frost`, `hammered`,
  `seeded`, `cathedral`, `block` (architectural glass block: stepped
  frames, wavy faces with lit folds, mortar; `blockPattern` cloud, wave,
  clear or diamond; `grout`) and `dither`
  (an ordered Bayer dither of what's behind).
- At 0% tint glass is clear: the pane's wash of light and its saturation
  and brightness lift scale with the tint, and the pointer highlight shows
  only on hover.
- `GLASS_GUIDE`: the good range of every knob, with a line on the rest.
- Edge blur, a hue-shifting fringe on whatever is behind the edge, thin-film
  colour in the rainbow, the theme's hues or the tint's own, a lit, film or
  theme rim, a pointer highlight. Refraction and dispersion (the edge bends
  what's behind and splits it into a rainbow) and the bent textures are
  Chromium only, so WebView2 on Windows; WebKit keeps every other effect.
- **Glass setting**: `useTheme().glassTint` / `setGlassTint` (0 clear as
  designed, 1 fully tinted, `<storageKey>:glass-tint`) and
  `<GlassTintControl />`, in the settings template beside Interface size.
  Reduced transparency, high contrast and Linux take glass to opaque.
- **Window glass:** `useTheme().glassChrome` / `setGlassChrome` (`off`,
  `clear`, `regular`, `frosted`, `tinted`; `<storageKey>:glass-chrome`;
  `defaultGlassChrome` on `ThemeProvider`). The shell becomes a translucent
  sheet over `<GlassBackdrop>` (`mesh`, `bloom`, `image`), its chrome joins
  the sheet, and overlays become blurred glass. `GlassTintControl` shows it
  as a switch above the tint. Every template's root carries
  `data-app-shell` and a `<GlassBackdrop />`; `SidebarNav` has
  `data-slot="sidebar-nav"`.
- `new-app.sh --glass clear|regular|frosted|tinted` scaffolds with window
  glass on. RULES R6.10 and the scaffold skill say which apps want it.
- `.glass-surface` (+ `.glass-clear`, `.glass-regular`, `.glass-frosted`,
  `.glass-tinted`, `.glass-solid`) for one-element glass where `<Glass>`'s
  layers can't go, e.g. on a Radix popover's content.
- `src/styles/glass.css` is imported by `globals.css` (and exported as
  `@nexis/design/styles/glass.css`).

**Apps must** add the **Glass** row (`<GlassTintControl />`) under
Appearance, next to Interface size, and mark the shell's root element
`data-app-shell` with a `<GlassBackdrop />` as its first child, so window
glass works (it draws nothing while off).

## 0.4.0 · 2026-11-27

### Contrast

The launcher page put the brand button and `SidebarNav`'s section labels
in front of the axe check, and both failed WCAG AA.

- **Text on the brand accent is near-black** (`--brand-foreground`, both
  modes): white on the default coral was 2.6:1, dark text is 7.5:1. Every
  `variant="brand"` button changes look. `brandOf()` (now exported) names
  white outright when a theme's accent wants it, so the new default never
  leaks onto a theme.
- **`--muted-foreground` is a step darker in light mode** (`oklch(0.53 …)`,
  was `0.56`): it sat at 4.25–4.4:1 on the muted panels. 4.8:1 now. This
  cleared 244 of the a11y baseline's findings.
- **No more faded muted text:** `SidebarNav` section labels and
  `SettingsTree` meta drop `text-muted-foreground/80`.
- The Themes page swatches take each theme's accent text from `brandOf()`.

**Apps must** check any hand-rolled `text-white` on `bg-brand` (use
`text-brand-foreground`), and any `text-muted-foreground/<n>` on small text.

### Launcher

From Stipple, a game launcher that started on `minimal` because no template
fit, and grew as a tool (a game's options in the toolbar, no library, no
pause). Its pieces are now the package's.

- **`launcher` template** (`new-app.sh <name> launcher`, gallery
  `#/app/launcher`): sidebar, library with a hero and a cover grid, an
  item's page with a launch button and tabs, a running view with a pause
  menu on Esc.
- **New components:** `MediaHero` + `HeroFact`, `LaunchButton`
  (`LaunchState`, `launchFace`), `PauseMenu` (`PauseItem`, `pauseStep`),
  `KeyCapture` + `KeybindTable` (`keyActions`, `keyRemap`, `keyConflicts`,
  `keyCodeLabel`, `keyLabelToCode`, `BINDABLE_KEYS`), `CoverArt`. Gallery
  page **Launcher**.
- **Rules:** RULES R4.10 (launchers: the running thing owns the body; its
  options never sit in the toolbar while it runs; Esc pauses), a `PauseMenu`
  row in the overlay table (R5), a key-binding row in the controls table
  (R7).
- **Scaffolding asks first.** When no template fits an app's shape, the agent
  asks the user whether to add a template to this package before
  scaffolding (AGENTS.md §1, the `nexis-scaffold` skill); `minimal` is for
  one-screen utilities, not "none of the above". `new-app.sh` prints the
  reminder when given `minimal`.
- **Second pass, from Stipple's review.**
  - **`text-display`** (32px, 600, tight leading): a hero's title, once per
    screen (R1.4). `MediaHero` uses it.
  - **Navigation lists places, not things** (RULES R4.11): Home, the
    collection, Search, then Settings pinned to the bottom with
    `SidebarNav`'s new `pin: "end"` section. Never the collection's items.
  - **`MediaList`**: a launcher library as rows (art, title and a line,
    short columns that hide by the list's own width, a hover action,
    sortable headers). A status column is a `StatusDot` and its `toneText`.
  - **`GlidingTabs size="lg"`** for a page's own tabs; **`KeybindTable
    layout="grid"`** (a tile per action) for an item page's Controls tab;
    `KeyCapture size="lg"`.
  - **Icons** `gamepad` and `library`.
  - **`Spinner` runs on the compositor.** The heptagram is a CSS mask and the
    comet a turning conic gradient, so it keeps moving while the main thread
    is busy; the dash-offset version froze exactly while things loaded. It is
    a `span` now (was an `svg`); pass `className` as before.

**Apps must:** bump the pin. An app with its own copy of any of these
(Stipple's `src/launcher/`) deletes it and imports from the package; its
keybind data becomes `KeyAction[]` (`keyActions(info.keys)`) and its remap
`keyRemap`. An app on `minimal` that is really a launcher, store or library
moves its shell onto the `launcher` template's shape (R4.10). A sidebar that
lists the collection's items moves them to the collection's page and keeps
places only (R4.11). A `<Spinner>` given SVG-only props drops them.

## 0.3.0 · 2026-11-26

### Detail pass

- **Concentric corners (RULES R3.6).** Menu, context-menu and menubar
  items were 18px inside a 22px menu with 6px padding; they are now
  `rounded-menu-item` (16px). Palette items are `rounded-palette-item`,
  vertical tabs `rounded-tab-item`, the menubar trigger a pill. All are
  derived from `--radius`. `ProductCard` and `ThumbnailCard` pictures are
  `rounded-2xl`, so a badge pill at their 8px inset sits concentric.
- **Alpha hairlines (R6.7).** The default light theme's `--border`,
  `--input` and `--sidebar-border` were solid; they are the foreground at
  10%, which looks the same on the page and reads the same on a card. The
  generated themes were alpha already. The IDE stylesheet's breakpoint and
  current-line marks use `--destructive` and `--warning` instead of hex.
- **OKLCH gradients (R6.8).** The skeleton sheen, the tilt light, the foil
  and the collection tint interpolate `in oklch`; a tone fading into the
  card gives the card end hue `none`, so it never sweeps through a third
  colour.
- **Icon weight follows text weight (R7.5).** New `IconWeightProvider`.
  `Button`, `Badge`, `Toggle`, `TabsTrigger`, `Segmented` and menu and
  palette contents make their icons Phosphor bold, which matches Inter
  Medium's stem; text at 400 keeps regular icons.
- **Icon swaps blur through (R8.4).** `<Icon swap>` brings a changed glyph
  in out of a short blur. On the sort chevron, the window's maximise and
  restore, and the gallery's add-to-cart.
- **Clipped edges fade (R4.9).** New `useEdgeFade` hook (and
  `edgeFadeStyle`); `Strip` uses it, and the workbench template's tab strip
  fades the edge it clips.
- **Depth in the dark (R6.6).** The dark popover is a step above the card
  (it was equal to it on every theme), and in dark mode panels, cards and
  floating surfaces get a top-edge highlight, the hairline and a deeper
  shadow.

**Apps must:** bump the pin. Replace any hand-set radius on items inside a
rounded menu or list with the matching token, or derive one (outer minus
padding). A hand-built control with `font-medium` text wraps its icons in
`<IconWeightProvider weight="bold">`. Add `swap` to icons that change on a
user action. Move hand-rolled sideways scrollers onto `useEdgeFade`. Any
app CSS gradient gets `in oklch`. Look at a dark theme: a custom
`box-shadow` on a `[data-slot]` panel or menu is now overridden there.

### Neutral `primary`

- **`primary` is a neutral on every theme.** Every theme but the default
  ships its accent as `primary`, and `--brand` is that same colour, so the
  default button, checked checkboxes, radios and switches, the slider's
  range and the selected `GlidingTabs` tab were all a second accent (RULES
  R6.2). `applyTheme` now sets `--primary` to the theme's foreground and
  `--primary-foreground` to its background; the theme's accent reaches
  `--brand` only. The default theme looks the same.
- **Live progress is the accent.** `Progress` and `ThoughtLine` fill with
  `brand` (they were `primary`, so neutral on the default theme).
- **Text on the accent follows the theme.** `--brand-foreground` was white
  on every theme, which is hard to read on a dark theme's light accent.
  `applyTheme` now sets it from the theme (`primaryForeground`, or the
  background when the accent is a separate `ring`), keeping white where
  white reads better. A test holds it to 4.5:1 on every Nexis theme and
  mode, and 3:1 on the community ones: the light variants of Nord, Gruvbox
  and Rose Pine have a mid-tone accent that no text reaches 4.5 on.

**Apps must:** bump the pin. Anything that used `bg-primary` or
`text-primary` to mean "the theme's colour" becomes `bg-brand` or
`text-brand`, if it is one of the three things R6.2 allows; otherwise leave
it neutral. Look at every screen on one non-default theme: default buttons
and checked controls are now neutral there. Nexis takes the same change in
its own `applyTheme`.

### Layout, modal feedback, and identity

- Shared controls align nested corners, rails, peer segment widths and
  avatar stacks. Dialogs keep their titles and actions reachable.
- Gallery and scaffold examples give modal buttons specific names and
  connect feedback to the result.
- The [branding guide](BRANDING.md) documents the canonical icon workflow
  and the BibleLM and Vitrine references. New app READMEs start with a 500×300
  banner generated from the title, heptagram, and the icon background.
  The scaffold also includes
  backend commands, plugin wiring, and the app verification tools.

**Apps must** use the new icon workflow when creating or revising Nexis
launcher artwork. Keep the canonical SVG mark and pick a background plus
mark color with the user.

### Changes

- **Components.** `Combobox`, `DateRangePicker`, multi-select tables and
  trees, virtualized table rows, and time axes and legends for line charts.
- **Optional exports.** `@nexis/design/surface` provides WebGL backgrounds.
  `@nexis/design/ide` provides editor and terminal adapters, and
  `@nexis/design/ide/terminal` supports terminal-only consumers.
- **Tooling.** `settings-deep` uses the shared settings registry. The
  scaffold includes a desktop release workflow. The theme CLI checks both
  variants before writing a file, and Lumen palette exchange has a round-trip test.

**Apps must** bump the pin and reinstall to use the new exports. Install
`ogl` for the surface entry point or `@codemirror/view` for the editor.
Existing apps can copy `scripts/release.yml` into `.github/workflows` and
adapt the platform matrix to their supported targets.

### `vitrine-findings`

- **From moving Vitrine onto the package** (APP-FINDINGS, Vitrine 1 to 8):
  `ProductCard media` (your own picture element) and a numeric `aspect`;
  `Shelf`'s header sits above the strip's hover room, so its arrows click;
  `Shelf enter` staggers by position in CSS, no longer through a `style`
  prop; `CollectionCard tone`; flat `[data-tilt]` cards with no leaning face
  catch the light; `CardTilt` marks the root while mounted and takes `foil`
  and `enter`, and the lift, foil and hop are gated on it; `tiltFor` is
  tested; PITFALLS §17 (stale Vite prebundle).

**Apps must:** Vitrine can drop its workarounds: the `Shelf` header
override, the `style` forwarding added for the stagger, the
`.vitrine-collection` tint rule (use `tone`), its own `[data-tilt="light"]`
rules, and the `:root[data-fun]` overrides (map Calm, Lively and Over the
top onto mounting `CardTilt` and its `foil` and `enter`). Its `ProductCard`
can move onto the package's with `media={<Cover … />}` and a numeric
`aspect`. An app that used `Shelf enter` without `CardTilt` mounted now
needs it mounted.

## 2026-11-10 (`fluid-loader-ci`, merged as `23e14a7`)

- **Loader.** `Spinner` is now the heptagram loader: a comet running along
  the {7/2} star, continuous at the display's refresh rate, vector,
  `currentColor`. `--tick-cadence` and `--tick-steps` are gone; the token is
  `--loader-cadence`. `.nexis-spin` is now a smooth turn.
- **Accordion.** Opening and closing animate their height again. A style
  override made Radix's two height variables refer to each other, so the
  content snapped open. Open is `--dur-window`, close `--dur-panel`, for
  `Collapsible` too.
- **Items.** Media is centred on the row (it sat above centre when a row had
  a description), the description is `text-body` under a `text-sm` title,
  hover is `bg-muted/60` on the house tap duration. The gallery shows rows
  on hairlines, not each in its own outline card (P4, R4.2).
- **Avatars.** Sized in rem, so avatars, initials and presence dots follow
  the interface scale. `AvatarStack` overlaps by a fifth, so every initial
  stays readable, and its "+N" is no longer painted over; it is a named
  group for screen readers (`label`).
- **Brand.** The heptagram replaces the old knot logo: `NexisMark` (inline,
  `currentColor`) in every template's title bar and the gallery, the
  frosted-glass tile `assets/brand/nexis-logo.svg` and `.png`, regenerated
  `templates/icons`, and the scaffold's `AppLogo` and `assets/logo.svg`.
  RULES §17.
- **Skeletons.** A viewport-wide sheen replaces the pulse; `SkeletonText`,
  `SkeletonRow`, `SkeletonCard` and `SkeletonGroup` give the shapes.
- **Charts.** `DonutChart` and `ProportionBar` for part of one whole, and
  RULES §18 for which chart answers which question.
- **Showmanship from Vitrine.** `CardTilt`, `ProductCard tilt`/`foil`,
  `Shelf enter`, `CollectionCard`, `--ease-spring`. Opt-in, RULES R8.3.
- **Settings template.** One registry for nav, search and palette, deep
  links that flash the row, Undo on Save and Discard, labels in the unsaved
  bar.
- **Select.** After a pointer pick the trigger keeps focus without the
  accent ring; the ring itself is one quiet line.
- **Copy.** RULES R10.2 bans synthetic profundity, action-explaining and
  AI-splaining; the hype words are tripwired in shipped and scaffolded text.
- **Explorer grid.** Cards no longer clip at the top of the scroll area.
- **CI.** Typecheck, tests and build on pull requests and pushes to `main`.
- **Propagation.** `pnpm consumers` reports every app's pin and its local
  copies of package components; AGENTS.md §6 "A fix lands everywhere".

**Apps must:** bump the pin. Delete an app-local `spinner.tsx` and import
`Spinner` from `@nexis/design`. Replace any use of `--tick-cadence` or
`--tick-steps`. Delete any local fix that set
`--radix-collapsible-content-height` on an accordion. Rows of `Item`s in
outline cards with gaps become hairline rows (`divide-y`), unless they are
cards on purpose. Replace the app's logo `<img>` with `NexisMark` (or its
legacy app mark, where it was already used) and regenerate its icons from the new tile. Replace
`animate-pulse` placeholders with the `Skeleton` presets. Vitrine: replace
`useCardPhysics`, `.fun-face` and the fan CSS with `CardTilt`,
`ProductCard tilt` and `CollectionCard`, keeping its Showmanship levels as
whether `CardTilt` is mounted. Run the R10.2 tripwire over the app's copy.

- **Vitrine: done** in rwetz/vitrine#3 (on top of #2), 2026-11-10. Still
  behind: BibleLM, Nexis, nexis-press, nexis-lens, nexis-epoch.

## 2026-11-10 (`scaffold-sweep`, merged as `a786979`)

- Scaffold fixes (SCAFFOLD-ISSUES 1 to 26), new components (`ProductCard`,
  `Shelf`, `FilterPanel`, `RangeInput`, `SettingsTree`, settings registry,
  `fetchJson`), collapsed `SidebarNav` names and badges, `ThumbnailCard`
  `aspect`, theme view transitions batched, eight implicit state machines
  made explicit, RULES P1 to P7 and §14 to §16.

**Apps must:** bump the pin. BibleLM: delete its own `SettingsTree`, the
`MutableRefObject` cast, the `div` wrappers around settings rows and its
`fetchData`, and use the package's. Vitrine: replace its `ProductCard`,
`Shelf`, `FilterPanel` with the package's where they match. Every app: no
`useEffect(() => setX(...))` (RULES R14.3) in its own code.

# Components

Everything is exported from the package root (`import { Button } from
"@nexis/design"`) and, shadcn-style, per file (`@nexis/design/ui/button`).
Every one is in the gallery (`pnpm dev`), one page per family, with the theme
and mode pickers in the title bar.

**Origin** says where a component came from: **Nexis** = Nexis's own
`components/ui`, kept in step with it (most are shadcn `radix-luma` with
Nexis's edits); **new** = written for this package because Nexis had no
shared version yet.

## Catalogue

### Controls

| Component | Origin | Notes |
|---|---|---|
| `Button` | Nexis | `default` (neutral, high contrast) · **`brand`** (the accent) · `secondary` · `outline` · `ghost` · `destructive` · `link` · `arrow` (fill wipes in on hover). Sizes `xs sm default lg` + `icon-xs icon-sm icon icon-lg`. |
| `ButtonGroup` | Nexis | joined buttons |
| `Toggle`, `ToggleGroup` | Nexis | pressed state, single/multiple |
| `Segmented` | new | a mode switch whose pill *travels* (gliding rail). For toolbars. |
| `Checkbox` (+ indeterminate), `RadioGroup`, `Switch` | Nexis | the switch thumb squishes while held |
| `Slider` | Nexis | single or range; `thumbLabel` names the thumb, `valueText` speaks the value |
| `InterfaceSizeControl` | new | Settings' Interface size: Auto / Fixed, one slider that reads the scale on screen, Auto's tick, reset (RULES R2.3) |
| `GlassTintControl` | new | Settings' Glass: window glass, and clear to fully tinted for every glass surface, with a live swatch (RULES R6.14) |
| `GlassScope` | new | Keeps a region ordinary under window glass (`glass={false}`), or turns glass on over a scene of the app's own (`glass`); `useGlassFollow()` reads it (RULES R6.17) |
| `Badge` | Nexis + tones | adds `brand success warning info` tones that follow the theme |
| `StatusDot` | new | `tone`, `live` (caret blink) |
| `Kbd`, `KbdGroup`, `KbdHint` | Nexis | key chips; hint fades in where relevant |
| `Meter` | new | a reading with thresholds (warn 75%, danger 90%); never tweens |
| `Progress` | Nexis | work toward done |
| `Spinner` | Nexis | the heptagram loader: a comet round the {7/2} star, continuous, `currentColor` |
| `ThoughtLine` | Nexis | a stream still arriving: live only |
| `CallChip` | Nexis | a long run the user started: elapsed + stop |
| `ErrorBoundary` | new | a render error becomes a message and Try again, not a blank window; `resetKey` retries on navigation |
| `DataBoundary`, `SkeletonRows` | new | RULES R7.3 in one component: loading skeleton, error Alert with Retry, empty state with its action, or the data. Pairs with `useLoad` |
| `useLoad` | new | the `loading / error / ready` status behind RULES R7.3, with `reload` and stale-answer protection |

### Glass

Only over imagery: a game, art, a hero, a canvas (RULES R6.9 to R6.14,
docs/GLASS.md). Every one is new, on the liquid glass in `lib/liquid-glass`.

| Component | Notes |
|---|---|
| `LiquidGlass`, `useLiquidGlass`, `glassClasses`, `usePressLight` | the material: `default` (controls), `regular` (text), `clear` (over pictures) |
| `GlassButton`, `GlassSegmented`, `GlassTabBar`, `GlassSwitch`, `GlassSlider`, `GlassField` | controls; the slider's thumb swells into a lens while held |
| `GlassToolbar`, `GlassToolbarButton`, `GlassToolbarSeparator` | tools over a canvas or a game |
| `GlassCheckbox`, `GlassRadioGroup`, `GlassChip`, `GlassStepper`, `GlassKnob` | choices and levels; the knob drags, scrolls and takes the arrow keys |
| `GlassContextMenu` (+ `QuickActions`, `QuickAction`, `Item`, `CheckboxItem`, `Sub`, `Label`, `Separator`) | right-click menus with a row of quick actions on top |
| `GlassDropdownMenu`, `GlassPopover`, `GlassTooltipContent` | menus and popovers from glass controls |
| `GlassDialog`, `GlassSheetContent`, `GlassActionSheet` | blocking surfaces over a game or art |
| `GlassNotification`, `GlassHud`, `GlassProgress`, `GlassSpinner` | news, levels and progress |
| `GlassSidebar`, `GlassSpotlight`, `GlassBreadcrumb`, `GlassPageControl`, `GlassAccordion` | getting around and showing more |
| `GlassDock`, `GlassNowPlaying`, `GlassCard`, `GlassBadge` | launchers, a player, picture cards |
| `ReededGlass`, `GlassBlock`, `FrostedGlass` (`TexturedGlass`, `useTexturedGlass`) | architectural glass that bends across the whole pane; decoration only |
| `GlassBackdrop` | what window glass sits on (RULES R6.10) |

### Forms

| Component | Origin | Notes |
|---|---|---|
| `Field` | new | label + control + hint/error; wires `id`, `aria-describedby`, `aria-invalid`. `inline` for settings rows. |
| `Input`, `Textarea`, `InputGroup` | Nexis | |
| `Label` | Nexis | |
| `Select` | Nexis | Radix select, grouped; popper, opens below. Up to 12 options |
| `Combobox` | new | typeahead select (Popover + Command) for long or searchable lists; `clearable`, `keywords` |
| `NumberInput` | new | steppers, bounds, unit; commits on blur/Enter; arrows step, Shift×10 |
| `Calendar`, `DatePicker` | new | `CalendarDate` (no time, no zone); always six weeks; arrow/PageUp keys |
| `Accordion` | new | Radix accordion on the shared collapsible keyframes |
| `Collapsible` | Nexis | |

### Overlays

| Component | Origin | Notes |
|---|---|---|
| `DropdownMenu` | Nexis | groups, labels, submenus, checkbox/radio items, shortcuts, destructive items |
| `ContextMenu`, `Menubar` | Nexis | same item vocabulary |
| `Popover`, `HoverCard`, `Tooltip` | Nexis | `TooltipProvider` once at the root |
| `Dialog`, `AlertDialog` | Nexis | `AlertDialogAction variant="destructive"` for the destructive confirm |
| `Sheet` | Nexis | side drawer: details, inspectors |
| `CommandPalette` | new | data-driven over `Command`; fuzzy ranking (`lib/fuzzy`), groups, shortcuts, match highlight; `useCommandPaletteShortcut` binds Mod+Shift+P |
| `Command*` | Nexis | the cmdk primitives, for bespoke pickers |
| `Toaster`, `toast` | Nexis | sonner on the house surfaces; `toast` re-exported |

### Navigation

| Component | Origin | Notes |
|---|---|---|
| `SidebarNav` | new | brand, sections, counts, footer, collapse to an icon rail (labels become accessible names, counts become badges); the selection glides with an accent bar |
| `SettingsTree` | BibleLM | deep settings nav (R4.2): chapters with a mark, groups on a spine, two gliding rails, WAI-ARIA tree keys; pair with `findSettings`/`locateSetting`/`settingsTreeNodes` |
| `Tabs` | Nexis | |
| `GlidingTabs` | Nexis | sub-tabs inside a panel, gliding pill |
| `Breadcrumb` | Nexis | |
| `NexisMark` | new | the heptagram, inline SVG in `currentColor` (RULES §17) |
| `Toolbar`, `ToolbarSpacer`, `ToolbarSeparator` | new | the fixed-height row atop a content area; a `toolbar` size container for narrow widths |
| `Pagination` | new | ellipsis only where it hides two or more pages |
| `Steps` | new | done steps stay clickable; ahead is muted |
| `useGlidingRail`, `RailIndicator` | Nexis | build your own travelling selection; `setContainer` lets two rails share a container; nothing positioned between items and container |

### Data

| Component | Origin | Notes |
|---|---|---|
| `DataTable` | new | columns with `value`/`cell`/`numeric`/`sortable`; three-state sort, stable, blanks last; controlled or in-memory; sticky header; quiet selection |
| `Tree` | new | flat render of visible nodes; full WAI-ARIA keyboard; indent guides |
| `VirtualList` | new | `@tanstack/react-virtual`, full-width rows, `follow` that releases when you scroll up |
| `PropertyList` | new | key/value `<dl>`, `mono` values |
| `Item*` | Nexis | list rows with media, content and actions |
| `Avatar`, `AvatarStack` | new | initials on neutral, presence dot |
| `Timeline` | new | time column, tone dots, `live` newest |
| `Empty*` | Nexis | empty states that say what to do next |
| `Skeleton`, `SkeletonText`, `SkeletonRow`, `SkeletonCard`, `SkeletonGroup` | Nexis | placeholders in the content's shape; one viewport-wide sheen, still under reduced motion; `SkeletonGroup` announces "Loading" |
| `ProductCard`, `PriceTag`, `CardBadge`, `Shelf` | Vitrine | catalogue cards with price, solid badges over art and one action (`tilt`, `foil`, `media` for your own picture element, `aspect` as a name or a ratio); a titled sideways row that lets the page scroll (`enter` hops it in, by position) |
| `CardTilt`, `CollectionCard`, `tiltFor` | Vitrine | one pointer listener that makes `[data-tilt]` cards lean, lift and catch a light (R8.3); `foil` and `enter` props for apps with levels, every effect gated on it being mounted; a collection as a fanned hand of covers (`tone` for its glow) |
| `FilterPanel`, `ActiveFilters`, `RangeInput` | Vitrine | faceted filters (options with counts, numeric ranges that may be empty), chips for what is on |

### Charts

| Component | Origin | Notes |
|---|---|---|
| `Stat` | new | label, display-face number, delta coloured by *good/bad* (`lowerIsBetter`), sparkline |
| `LineChart` | new | main series in the accent, optional muted dashed `compare`, area, hover crosshair + readout, nice gridlines |
| `BarChart` | new | one `highlight`ed bar in the accent |
| `Sparkline` | new | `brand` or `muted` |
| `Heatmap` | new | accent mixed into muted in OKLab |
| `DonutChart`, `ProportionBar`, `foldParts`, `roundedShares` | new | part of one whole (RULES §18): five parts at most, the rest fold into Other; the part that matters in the accent, a foreground ramp for the rest; shares that add to 100 |

### Layout and framing

| Component | Origin | Notes |
|---|---|---|
| `Panel`, `SectionLabel` | new | the titled region; the labelled hairline |
| `Card` | Nexis | things, not regions |
| `ResizablePanelGroup`/`Panel`/`Handle` | Nexis | `react-resizable-panels`; custom resize cursors |
| `ScrollArea`, `ScrollFade` | Nexis | themed scroll; edge fades |
| `Separator` | Nexis | |
| `BranchedMenu` | Nexis | grouped menu whose grouping is drawn |
| `SettingsLayout`, `SettingsPage`, `SettingsGroup`, `SettingRow` | new | the settings screen (RULES R4.2): left-aligned page, label and description beside a fixed control column |
| `PanelSection` | new | a side panel's section: 48px overline header, gutter body (R4.3) |
| `ControlRow` | new | label, control, value with a clamped label column and a fixed value slot; edited dot and double-click reset (R4.4) |
| `ThumbnailGrid`, `ThumbnailCard` | new | a gallery that shares the row, at most N columns; cards lift on hover, neutral selection (R4.5) |
| `Strip` | Press | a sideways row of cards: no scrollbar, wheel scrolls it, faded edges (R4.6) |
| `ColorPicker` | Press | swatch + popover: saturation/value square, hue strip, hex field, swatches, eyedropper |

### Launchers

| Component | Origin | Notes |
|---|---|---|
| `MediaHero`, `HeroFact` | Stipple | wide art with eyebrow, title, `CardBadge`s, a line, the launch row and facts over its lower left, behind `background`-token scrims; `feature` (inset) or `page` (edge to edge) |
| `LaunchButton` | Stipple | one brand button whose label is the state (`LaunchState`: checking, install, installing, play, resume); fixed width, progress fills the button, the stage in a caption under it; `launchFace` is the pure part |
| `PauseMenu` | Stipple | list over a frozen view with pages beside it; arrows glide, Enter picks, Esc closes a page then resumes; exits set apart; `pauseStep` is the pure part |
| `CanvasStage` | Canopy | a zoomable, draggable canvas: pan with a glide, zoom at the pointer, item drag, keys, `fit` and `flyTo`; draws only on change; the maths is `lib/camera` |
| `KeyCapture`, `KeybindTable` | Stipple | rebindable keys: click and press; conflicts flagged on both rows; mouse rows fixed; Reset. `keyActions`, `keyRemap`, `keyConflicts`, `keyCodeLabel`, `keyLabelToCode` |
| `MediaList` | Stipple | a library as rows: art, title and a line, short columns that hide by the list's own width (container queries), a hover action, sortable headers; for things you open, where `DataTable` is for records you compare |
| `CoverArt` | Stipple | a picture that falls back to its icon and title on `bg-muted` when missing or broken |

### Chrome

| Component | Origin | Notes |
|---|---|---|
| `TitleBar` | new | drag region, brand, centre slot, actions, controls; macOS inset |
| `StatusBar`, `StatusItem` | new | facts, left and right; `live` items in tabular figures |
| `WindowControls` | Nexis | min/max/close on Windows/Linux; `preview` for galleries |
| `WindowResizeEdges` | Nexis | Linux-only resize strips (was `ResizeHandles`) |
| `ChromePreviewContext` | new | makes `controls="auto"` draw inert controls outside Tauri |

### Motion moments

`SceneEnter`, `ViewEnter`, `ContentEnter`, `Stagger`, `ResultArrival`, `RunLive`,
`Blink`:
thin wrappers over the CSS classes, with `replayKey` to play again. See
[DESIGN_LANGUAGE.md §5](DESIGN_LANGUAGE.md#5-motion).

`ListPresence` + `PresenceItem`: enter *and* exit for list rows (RULES R8.1),
on the house curves; the one moment built on `motion`, since CSS cannot
animate an element out.

### Lib

`cn` · platform facts (`IN_TAURI`, `IS_MAC`, `USE_CUSTOM_WINDOW_CONTROLS`,
`MOD_KEY`, `fmtShortcut`, …) · `ease`, `dur`, `railSpring` · `formatElapsed`,
`formatBytes`, `formatCompact`, `formatDelta` · `nextSort`, `sortRows`,
`compareValues` · `fuzzyMatch`, `fuzzyFilter` · `fetchData`, `fetchJson`
(a missing data file rejects, PITFALLS §14) · `findSettings`, `locateSetting`,
`settingsTreeNodes` (one settings registry) · `dates` (`CalendarDate`
arithmetic) · `readAppTokens`, `readTerminalTokens`, `resolveCssColor`.

## Behaviour every interactive component carries

- Reachable and operable by keyboard; focus always visible (`ring-ring/30`).
- A role and an accessible name: icon-only buttons label the *button*, the
  glyph is `aria-hidden`.
- State in `data-*` / `aria-*` attributes (`data-state`, `aria-selected`,
  `aria-current`, `aria-sort`), so styles and tests key off the same thing.
- Colours only from tokens; the accent only for the one primary action, the
  selection and live progress.
- Motion from the tokens; nothing animates on live data.

## Known gaps

- No virtualised **table** (the `DataTable` renders every row; page it, or
  use `VirtualList` with your own row layout past ~2,000 rows).
- No multi-select in `DataTable` or `Tree` yet.
- No combobox (typeahead select): `Command` inside a `Popover` is the
  pattern until there is one.
- Charts have no legend component and no time axis formatting beyond labels.
- `Calendar` picks a date, not a range.

## Rules for writing a component

1. **Check Nexis first.** If Nexis has it in `components/ui`, port it here
   unchanged except for imports: the package and Nexis must not drift. If
   you improve it, the improvement goes to Nexis too.
2. Tokens only. If a colour you need has no token, the answer is a token in
   `globals.css` that follows the theme (see how `success` maps to ANSI
   green), not a literal.
3. Icons via `<Icon>`; motion via the tokens; `m` not `motion.*`.
4. `data-slot` on the root; `className` merged last with `cn()`.
5. Pure logic (sorting, paging, date maths, thresholds) in an exported
   function with a test in `test/logic.test.ts`.
6. Export it from `src/index.ts` (a test fails otherwise) and show it in the
   gallery in the same commit; regenerate the screenshots that include it.

## Selection and large data sets

- `Combobox` is a searchable select with a labeled trigger and keyboard
  navigation. Options have a stable `value`, a `label`, optional search
  `keywords` and an optional `disabled` flag.
- `DateRangePicker` takes `value` and `onChange`. Pick two calendar days
  to commit a chronological range. The popover keeps the first pick as a
  draft until the second pick. `min` and `max` bound both dates.
- `DataTable` and `Tree` accept a controlled `selection` set and
  `onSelectionChange`. The table uses checkboxes. Its header checkbox
  selects all supplied rows and preserves selections outside those rows.
  In the tree, Space toggles the focused item and arrows move or expand.
- Set `virtual={{ rowHeight: 36, overscan: 8 }}` on a `DataTable` with a
  bounded height to render a window of fixed-height rows. Long cell content
  clips to the column and row bounds.
- `LineChart` accepts ascending epoch milliseconds via `timestamps`,
  a `formatTime` callback, and a `legend` with primary and comparison labels.

## Optional surface and IDE entry points

Mount `SurfaceLayer` from `@nexis/design/surface` inside a container
with `relative isolate` under `ThemeProvider`. Install `ogl` and pass `kind="aurora"`,
`"particles"`, `"threads"` or `null`. Effects follow the palette, pause
when the document is hidden, and are disabled in high contrast or reduced
motion.

Install `@codemirror/view` and use `buildCodeMirrorTheme(mode)` from
`@nexis/design/ide` as a CodeMirror extension. It reads live CSS variables
and can be reconfigured when the light or dark mode changes. For an xterm
integration, use `buildTerminalTheme()` from `@nexis/design/ide/terminal`
after the DOM is ready and re-read the theme on `paletteEpoch`.

## Theme tooling

Run `nexis-design theme new signal-blue --hue 258` from an app with the
package installed, or invoke `node bin/nexis-design.mjs theme new signal-blue
--hue 258` from a checkout. The command uses Python 3 and writes
`signal-blue.ts` after both variants pass the contrast floors. Use
`--name`, `--chroma`, `--base-hue` or `--out` to adjust the result.

The theme entry exports `exportLumenPalette(name)` and
`importLumenPalette(data)` for Lumen v1 exchange. Export resolves the
active document's five palette roles. Import maps the first two colors to
background and primary and computes readable foregrounds for those roles.

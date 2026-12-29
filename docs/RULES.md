# Rules

The rules every Nexis-family app follows, written so that an agent building
an app has as few decisions left as possible. DESIGN_LANGUAGE.md says what
the family looks like and why; this file says exactly what to do. When the
two disagree, this file wins and the other has a bug.

How to read it:

- Each rule has a number (`R3.2`) so a review, a commit or a test can cite
  it.
- **Must** is a rule. There is no "should": if something is optional it
  isn't here.
- A rule marked **Tripwired** fails `test/design-rules.test.ts` when broken.
  A rule marked **Look** can only be checked on screen, and §12 says how.
- A rule names the one component or token that does the job. If the job has
  no component yet, the rule says what to build, and you build it here, in
  @nexis/design, not in the app.

Status: this ruleset was written in October 2026 after the Press audit
(Press `docs/UX_PLAN.md`, `docs/NEXIS_DESIGN_ISSUES.md`). The code meets
it except where a rule is marked **(planned)**; §13 lists what's left.

---

## How the rules are organised

Four layers, from why to what. The shape follows Apple's Human Interface
Guidelines (principles, then foundations, then patterns, then components),
because it answers the question an agent actually has in the order it has
it: what matters here, what is it made of, what kind of screen is this, and
which component does the job. The content is the family's own.

| Layer | Answers | Sections |
|---|---|---|
| **Principles** (P1 to P7) | What matters, and how to decide when no rule fits | below |
| **Foundations** | What every screen is made of | §1 Type, §2 Interface scale, §3 Space, §6 Colour, §8 Motion, §10 Words, §15 Accessibility, §17 Brand |
| **Patterns** | What kind of screen or moment this is | §4 Layout patterns, §5 Overlays, §16 Feedback and progress, §14 State, §18 Charts |
| **Components** | Which one thing does the job | §7 Controls, §9 Previews, §11 Templates, docs/COMPONENTS.md |
| **Process** | How we know it is true | §12 Checking it, §13 Work to make the rules true |

Rule numbers (`R4.2`) are stable: sections were added, never renumbered, so
an old commit or test that cites a rule still points at it.

## Principles

Each principle is a test a screen must pass, the question to ask when no
rule covers the case, and the rules that carry it out. When two principles
pull apart, the one higher in this list wins.

**P1 Predictable.** What is on screen is one state, and the same action in
the same state does the same thing. A screen never shows two things that
cannot both be true (saving and saved, a selection in a list that no longer
has it). *Ask: can this screen be in a state its code did not name?*
Carried by §14 State, R5.4, R8.2.

**P2 Clear.** Every element says what it is and what it does without
explanation: legible type, verbs on buttons, icons with names, one
expression per idea. *Ask: would someone new know what this does before
clicking it?* Carried by §1, §7, §10, R7.2.

**P3 Hierarchy.** The most important thing reads first, by size, weight and
position, not by colour. One primary action per region. *Ask: squint at the
screen; is the first thing you see the thing that matters?* Carried by R1.4,
R1.5, R6.2, §7 (primary action).

**P4 Deference.** The chrome steps back so the content leads: neutral
surfaces, one accent, hairlines over boxes, no decoration that carries no
meaning. *Ask: if this element were removed, would anyone miss what it
said?* Carried by §6, R3.4, R4.1, R4.2 (rows not cards).

**P5 Consistency.** The same idea looks and behaves the same everywhere in
the family: one overlay per job, one control per idea, the same heights and
spaces. An app learned once is learned for all of them. *Ask: is there
already a component or a rule for this?* Carried by §3, §5, §7, §11.

**P6 Responsive feedback.** Every action answers at once, and work in
progress says how far along it is. Motion marks events, never live data.
*Ask: after a click, how does the person know it worked?* Carried by §8,
§16, R7 (busy, long work).

**P7 Adaptable.** It works at every window size and interface scale, by
keyboard alone, in every theme and high contrast, with reduced motion.
*Ask: does it still work at 1024 px, at 150%, without a mouse, in light
mode?* Carried by §2, R4.7, §12, §15.

---

## 1. Type

**R1.1 One face.** Every app uses **Inter** (variable, `font-sans`) for
everything a person reads: chrome, rows, numbers, headings, prose. There is
no display face and no second sans: Geist and Space Grotesk are gone and
there is no `font-heading`. Tripwired.

**R1.2 Mono is for text you'd copy, not for numbers.** `font-mono` (Geist
Mono until a replacement is chosen) is for code, file paths, hashes, ids,
keyboard input fields and terminal output. Never for numbers in readouts,
tables, sliders, sizes or the status bar. Tripwired: `font-mono` next to
`tabular-nums` fails.

**R1.3 Numbers.** Numbers that change, align or compare use Inter with
`tabular-nums` and are right-aligned in a fixed-width slot (R4.4), so a
changing value never moves the things around it. Units follow the number
with no space for `%`, `°` and `×`, and with a thin space (` `) for
`px`, `ms`, `MB`.

**R1.4 Sizes.** Text sizes come from this list and nowhere else:

| Token | Size | Weight | Use |
|---|---|---|---|
| `text-micro` | 10px | 500 | key chips, counters, badges |
| `text-caption` | 11px | 400 | metadata under a row, hints, the status bar |
| `text-ui` | 12px | 400 | rows, labels, menus, buttons in panels, inputs in panels |
| `text-body` | 13px | 400 | prose, dialog text, settings descriptions |
| `text-sm` | 14px | 500 | panel and section headings, dialog buttons, settings field labels |
| `text-lg` | 18px | 600 | page titles (Settings section, empty state title) |
| `text-2xl` | 24px | 600 | a single big figure (a stat), the start screen's app name |
| `text-display` | 32px | 600 | a hero's title (`MediaHero`), one per screen; tight leading, -0.015em |

Never `text-[Npx]`, never `text-xs` or `text-base`. These are sizes at 100%
interface scale; R2 scales all of them together. Tripwired.

**R1.5 Weights.** 400 for text, 500 for labels and headings in panels, 600
for titles. Nothing else (no 300, no 700+). Tripwired.

**R1.6 Case.** Sentence case everywhere. The one exception is the overline
(`SectionLabel`): uppercase, `text-micro`, tracked `0.06em`, muted. Nothing
else is uppercased.

**R1.7 Line length.** Prose wraps at 68ch (`max-w-prose`). Hints and
descriptions under a control wrap at the control column's width.

---

## 2. Interface scale

The family is used from a 1366×768 laptop to a maximized 4K monitor. A
fixed 12px row is fine on the first and unreadable on the second, so the
whole interface scales together.

**R2.1 One scale for everything.** `ThemeProvider` sets `--ui-scale` on the
root, and `globals.css` makes it the root font size. Every size in rem
(Tailwind's spacing and sizes, the type steps, `Icon`) grows with it, so
type, spacing, icons, radii and hit targets keep their proportions, and
portals (menus, dialogs, popovers) scale with the rest. Not CSS `zoom`:
portals render outside any zoomed container. Not webview zoom: it changes
the window's CSS width, which Auto follows. Sizes that must not scale (1px
hairlines, a canvas) are in px. Nothing reads the window size to pick font
sizes by itself. Read the scale with `useTheme().interfaceScale`.

**R2.2 Auto fits the window.** In Auto (the default) the scale is
continuous: it follows the window's CSS size, width and height both, with
no hand-picked screens. A 1440×900 window is 100%; the scale is the
tighter of `width / 1440` and `height / 900`, raised to 0.6, so a bigger
window shows bigger type *and* more of it. It lands between 90% and 200%,
moves in 2.5% steps (so dragging an edge
doesn't reflow every pixel), and holds its value until the raw value is a
step away. CSS pixels already include the OS's scale factor.

| Window (CSS px) | Auto |
|---|---|
| 1280×800 | 92.5% |
| 1440×900, or a 13" MacBook's 1470×956 | 100% |
| 1920×1080, or a 16" MacBook's 1728×1117 | 112.5% |
| 2560×1440, or 4K at 150% | 132.5% |
| 3840×2160, 4K at 100% | 170% |

A maximised window is a little shorter than its screen (title bar, menu
bar, dock), so it lands a step or so lower.

**R2.3 The setting.** Every app's Settings has **Interface size** under
Appearance: the package's `<InterfaceSizeControl />` in a `SettingRow`
with `align="stretch"` (the settings template has it). It is Auto or
Fixed and one slider that always reads the scale on screen, from 75% to
250%, with a tick where Auto alone would sit. In Auto the slider sets the
user's **adjustment** (`interfaceAdjust`, 0.75 to 1.5), which multiplies
whatever Auto picks, so "a bit bigger" carries from a laptop to a 4K
monitor instead of being one number tuned for one screen. In Fixed it sets
the scale itself. `Ctrl+=` / `Ctrl+-` move it 5% (the adjustment in Auto,
the size in Fixed) and `Ctrl+0` resets to Auto with no adjustment; the
provider binds them unless `interfaceShortcuts={false}`. Stored under
`<storageKey>:ui-size` and `<storageKey>:ui-adjust`, reported through
`onChange`. Read the scale in effect with `useTheme().interfaceScale` and
Auto's own pick with `interfaceAutoScale`.

**R2.4 Content with its own zoom.** A canvas, an image stage, a code editor
or a terminal sizes its content in px (or from its own zoom setting), so the
interface scale leaves it alone; the chrome around it scales. `.zoom-content`
/ `--app-zoom` remain for an app's own Ctrl± content zoom where it has one,
and are separate from this.

**R2.5 Design at 100%, check across the range.** Lay out at 100% and
1280×800. Then look at every screen at 75%, 100%, 150% and 250%, and at the
window sizes in §12. A layout that only works at one scale, or on one
screen, is a bug. Nothing reads the window size to pick a font size of its
own: if a page needs to fit a short window, it changes layout (fold a
sidebar, shrink a hero band), and the scale handles type.

---

## 3. Space

**R3.1 The grid is 4px.** Every padding, gap, margin and fixed size is a
multiple of 4. Half steps (`p-1.5`, `gap-2.5`: 6px, 10px) are allowed only
inside a control's own markup (a menu item's padding, an icon's nudge), so
components may use them and layout may not. Tripwired in templates.

**R3.2 Named spaces.** Layout uses these, not ad hoc numbers:

| Name | Value at 100% | Use | e.g. |
|---|---|---|---|
| `inline` | 8px | between a control and its icon or label; between buttons in a group | `gap-inline` |
| `row` | 4px | between rows in a list or a control stack | `gap-row` |
| `group` | 16px | between groups inside a panel or section | `gap-group` |
| `section` | 32px | between sections of a page | `mt-section` |
| `gutter` | 16px | a panel's inner side padding | `px-gutter` |
| `page` | 32px | a page's padding (Settings, start screen) | `p-page` |

They are `--spacing-*` theme variables, so every spacing utility takes them
(`p-`, `px-`, `gap-`, `mt-`, `w-`), and they scale with R2.

**R3.3 Heights.** Fixed heights are one of these:

| What | Height |
|---|---|
| Title bar | 48px |
| Toolbar, panel header | 48px |
| Status bar | 28px |
| Control in a panel (input, select, button) | 32px |
| Control in a dialog or settings page | 36px |
| Row (list, tree, menu item) | 32px |
| Dense row (tables of data, logs) | 28px |

`TitleBar`, `Toolbar` and `Panel`'s header are 48px; `StatusBar` is 28px.

**R3.4 Panel gutters.** Every side panel has `gutter` on both sides,
and its header row is 48px with the title on the gutter. Content never
touches the panel edge except full-bleed thumbnails strips, which bleed by
exactly the gutter (`-mx-4 px-4`).

**R3.6 Concentric corners.** Something rounded inside something rounded,
near its corner, takes the outer radius minus the padding between them, so
the two curves share a centre. A larger inner radius bulges against the
outer curve; a smaller one pinches. The common pairs are tokens derived
from `--radius`: `rounded-menu-item` (a `rounded-3xl` menu with `p-1.5`),
`rounded-palette-item` (the `rounded-4xl` palette, `p-1` plus its group's
`p-1.5`), `rounded-tab-item` (a vertical `rounded-2xl` tab list, `p-1`). A
pill inside a pill is already concentric. A new pair gets a token, not an
ad hoc number. Card pictures are `rounded-2xl` so a badge pill at their 8px
inset sits concentric; a circular action button in a picture's corner is
the exception, its shape set by R7.1. Tripwired for menus.

---

**R3.5 Nested shapes and alignment.** For two circular arcs that share a
center, the inner radius is `max(0, outer radius − inset)`. Include any
physical border in the inset measured from the outer contour. A ring drawn
outside the contour adds no layout width. Use one spacing value for the
two edges of an inset corner. For a straight text block near a rounded edge,
use the visual gutter instead of forcing a 2:1 padding rule. Give peer
choices equal tracks when content widths make the group look uneven, align
unlike text sizes on their baseline, and keep numbers in tabular columns.
Use a translucent token-based line for quiet separation. Reserve stronger
outlines for focus, selection, and other essential boundaries.

## 4. Layout patterns

Pick the pattern by what the screen is. Each names its component; if you're
hand-building one of these, stop and use (or build) the component.

**R4.1 App shell.** `TitleBar` (48px, brand, then nav, then centred command
search, then actions) → body → `StatusBar`. The status bar shows only when
the current view has facts to show; otherwise it's absent, not empty.

**R4.2 Settings page.** `SettingsLayout` + `SettingsPage` + `SettingsGroup`:

- Left: section nav, 224px, `SidebarNav`, full height, with Back at the
  bottom only when Settings replaced another view.
- Right: the section, **left-aligned**, starting at `--space-page`. Never
  centred in the window: centring makes a wide window look empty and puts
  the content far from the nav it belongs to.
- The section is a column up to 760px wide at 100% (it grows with R2).
  Title (`text-lg`), then an optional one-line description, then groups.
- Each setting is a `SettingRow`: label (`text-sm`, 500) and
  description (`text-body`, muted) on the left, 1fr; the control on the
  right, a fixed 280px column, right-aligned for switches and segmented
  controls, full column width for inputs and selects. Rows are separated by
  a hairline, not boxed in cards.
- Groups have an overline (`SectionLabel`) and `--space-section` above.
- Destructive settings go last, in a group of their own, with a
  `destructive` outline button that opens an `AlertDialog`.
- **The deep case** (more than about eight sections): start with the
  `settings-deep` scaffold and use `SettingsTree` as the nav:
  chapters with a mark, their groups on a spine under each, a search box
  above it that narrows the tree to matching settings (the group as `meta`,
  Enter opens the first). Drive the tree, the search and the palette's
  "Settings: ..." commands from one registry (`findSettings`,
  `locateSetting`, `settingsTreeNodes`), so they never disagree; a palette
  command opens the chapter and flashes the row (`SettingRow` takes `id`
  and `data-*`).

**R4.3 Side panel (inspector).** A column of `PanelSection`s:
header row (overline title + icon-sm actions), body with `--space-gutter`.
Collapsible sections use `Accordion` with no content indent (the column is
too narrow to spend 24px on hierarchy).

**R4.4 Control row.** A labelled control in a panel is a `ControlRow`:

- grid `[label 7rem to 10rem] [control 1fr] [value 3.5rem]`: the label
  column is `clamp(7rem, 38%, 10rem)`, so a narrow panel doesn't crush the
  control and a wide one doesn't strand the label far from it;
- the value readout is right-aligned, tabular (R1.3), and the same width on
  every row, so slider tracks line up down the panel;
- the label wraps to two lines before it truncates; the row keeps its
  height with `min-h-8`.

**R4.5 Galleries.** Thumbnail grids use `ThumbnailGrid` (and `ThumbnailCard`):
`grid-template-columns: repeat(auto-fill, minmax(min, 1fr))` with a min of
9rem for cards and 6rem for swatches, and a max column count so a wide
window gets bigger cards, not twenty columns. Titles get two lines before
truncating. `aspect` fits the picture: `square` (icons, swatches),
`portrait` (covers, posters), `landscape` (screenshots, video). Things with
a price use `ProductCard`; its badges are solid chips (`CardBadge`) because
they sit on artwork.

**R4.6 Horizontal strips.** A sideways-scrolling row of cards uses `Strip`:
no scrollbar, vertical wheel scrolls it, edges fade where
there's more. A titled row among others on a scrolling page is a `Shelf`:
arrows beside the title, and the vertical wheel keeps scrolling the page
(a page of stacked strips must never trap the reader).

**R4.7 Narrow windows.** Below 1024 CSS px (after scale), side panels
become a bottom dock (editors) or a sheet (everything else). A toolbar folds
by its own width with container queries (`Toolbar` is the `toolbar`
container: `@max-3xl/toolbar:hidden`): labels go first, then secondary
actions step aside into a More menu or the command palette. The search field
shrinks (`min-w-0 shrink`) rather than pushing actions off. Nothing ever
overlaps or wraps to a second row.

**R4.8 Forms.** A form is a column of `Field`s.

- Label above the control in dialogs and wizards; `inline` (label left) in
  settings pages. A `Dialog` has at most six fields (R5): more is a page or a
  wizard.
- Validate on blur the first time, then on every change once a field has an
  error, so a message appears when the user leaves the field and disappears
  the moment it is fixed. Never validate an untouched field.
- The error goes in `Field error`, under the control, and says how to fix it
  ("Use lowercase letters, digits and dashes"), never "Invalid".
- The submit button is `brand`, names the verb ("Create project"), and is
  disabled only while busy (`Spinner` in place of its icon, same width), never
  because the form is invalid. Pressing it with errors focuses the first
  invalid field.
- Enter submits a `Dialog`; Escape cancels it, and asks first only when the
  user has unsaved edits.
- Controls by data: a number `NumberInput`, a date `DatePicker`, a colour
  `ColorPicker`, a choice from more than 12 or one people search `Combobox`,
  a choice from 6 to 12 `Select`, 2 to 5 `Segmented`, on/off `Switch`.

**R4.9 Clipped edges fade.** Anything that
scrolls sideways (a `Strip`, a `Shelf`, a tab strip) masks the edge that has
more to show, so a clipped item fades out rather than being cut by a hard
line. `Strip` does it itself; anything else uses `useEdgeFade`. The resting
edge never fades.

**R4.10 Launchers.** A library of things you open, install and run (games,
plugins, models, media) starts from the `launcher` template:

- **Places:** Home, Library, Search, Settings (R4.11).
- **Home:** a `MediaHero` for the thing last used (else a featured one),
  then shelves of wide cards: recently used, favourites, the rest.
- **Library:** a title, then tabs, search and sort on one row, then covers
  in a `ThumbnailGrid` of `ProductCard tilt` with `CoverArt`, or a
  `MediaList` as a list (status as a `StatusDot` with its `toneText`). A
  `FilterPanel` rail beside it from `xl`. A card's `...` menu runs, opens
  and manages it in place.
- **Search:** one wide field over everything a person would look for:
  titles, kinds, the description, and the controls.
- **Item page:** `MediaHero variant="page"` with one `LaunchButton` (its
  label is the state: Install, Installing 42%, Play, Resume), a favourite
  toggle, a manage menu (deletes behind an `AlertDialog`), and `HeroFact`s
  (last used, time spent); then `GlidingTabs size="lg"` (Overview,
  Controls, Options, Records). Overview is the description at reading
  width beside cards (details as label over value, the first few
  controls); no feature bullets. Controls is `KeybindTable layout="grid"`;
  Options is its settings groups as cards.
- **Running:** the thing owns the body; the sidebar and toolbar step aside,
  the title bar keeps a Pause action. **Its options are never in the shell's
  toolbar while it runs:** they are pages in its `PauseMenu` and tabs on its
  page. **Esc pauses** and cannot be rebound; pausing freezes input, time
  and sound; losing window focus and opening the palette pause too.
- **Art is the real output** (R9.1): covers rendered by the thing itself
  where it can (Stipple renders each game), never stock art. Badges on art
  are `CardBadge`. `MediaHero` titles are `text-display` (R1.4).

**R4.11 Primary navigation lists places, not things.** The sidebar is the
app's map: a handful of places (Home, the collection, Search, the app's
other pages), with Settings (and Help, the account) in a `pin: "end"`
section at the bottom. Never the collection's items: games, documents,
projects and channels live on the collection's page, where they can be
searched, sorted and filtered. A recent few may show as a titled section
only in a `workbench` app whose items are where you work (chats, files).
Seven places at most; each a noun with its icon (`home`, `gamepad` or
`library`, `search`, `settings`), never the grid glyph for a collection.

**R4.12 Canvas apps.** An app whose one picture is the app (a node graph, a
tree, a map, a board) uses `CanvasStage` and starts from the `canvas`
template.

- **The canvas owns the body.** No sidebar and no toolbar row: tools float
  over it as glass (R6.9), and the selection's details are one glass card.
- **Reachable without a pointer.** The canvas is one element to a screen
  reader, so everything it draws that can be opened is also a palette
  command ("Go to ..."), and Fit is one key.
- **It rests.** `draw` returns true only while something moves. No endless
  drift: it costs battery, and every glass surface over it is filtered again
  on each frame. Reduced motion lands flights and springs at once.
- **Labels hold their size on screen** and leave when there is no room,
  rather than scaling with the picture. Look.

---

## 5. Overlays: which one

There is one right overlay for each job. Use this table.

| Job | Use | Never |
|---|---|---|
| Name an icon-only control | `Tooltip`, one line, with its shortcut | a tooltip on a control that has a visible label |
| Pick one of a fixed list (≤ 12) | `Select` | a dropdown menu |
| Pick one of a long or searchable list | `Combobox` (Popover + Command) | a select with 40 items |
| Run an action from a list | `DropdownMenu` | a select |
| Adjust something without leaving (a colour, a filter, a gallery) | `Popover`, anchored to its trigger, fits on screen without scrolling the page | a dialog |
| Confirm something destructive | `AlertDialog` | a popover, or no confirmation |
| Pause something running (a game, a session) and reach its options | `PauseMenu` over the frozen view (R4.10) | a `Dialog` (it is a page stack, not a form), a dropdown, options in the toolbar |
| A short task that blocks (save as, rename, export settings) | `Dialog`, one form, ≤ 6 fields | a new window |
| A side panel in a narrow window | `Sheet` | a dialog |
| A tool used alongside the main view for a long time (a detached preview, a second document) | a separate window (Tauri `WebviewWindow`) | a sheet or a dialog |
| Something finished in the background | `toast`, with an action if it can be undone | a dialog |

**R5.1 Menus open away from their trigger, never over it.** `Select`,
`DropdownMenu` and `Popover` use popper positioning: below the trigger,
left edges aligned, the trigger's width at least; above it only when there's
no room below. `Select` defaults to `popper`; tripwired:
`position="item-aligned"` fails.

**R5.2 Every menu has a visible hover.** The highlighted item gets
`bg-muted` (not `bg-accent`, which some themes set equal to the popover).
The current option in a `Select` carries a check at the right and weight
500.

**R5.3 Overlay type matches its trigger.** A select's items are `text-ui`
when its trigger is in a panel, `text-sm` when it's in a dialog or settings
page: the menu uses its trigger's size.

**R5.4 Focus doesn't jump on open.** A sheet or popover that opens from a
pointer click focuses its container, not its first control, so a tooltip
doesn't pop. `SheetContent` and `PopoverContent` do it by default
(`focusSurfaceOnOpen`); `PopoverContent matchAnchorWidth` makes a popover at
least as wide as its trigger.

---

**R5.6 Modal actions.** Name the operation and object on the button when the
label is read alone. Use a clear dismissal such as “Keep branches” or “Close
details.” Put the consequence next to the action and focus the safe choice
in destructive confirmations. When work takes time, make the pending state
visible and prevent duplicate submits. Close only after success or explicit
dismissal. Keep failures and retry in context, and announce a completed
change through the updated view or a toast. Offer Undo when the reversal
is available. A read-only Close control needs no toast.

## 6. Colour

**R6.1 Tokens only.** Colours come from tokens (`bg-card`,
`text-muted-foreground`, `bg-brand`). No hex, no Tailwind palette colours.
Tripwired (exists).

**R6.2 The accent marks three things.** `brand` is for: the one primary
action on a screen (`Button variant="brand"`), the keyboard focus ring, and
live progress (a running export, a meter filling), plus a chart's main data
series. Nothing else. Not selected tabs, nav items, cards or rows; not
links; not decoration; not "edited" or "unsaved" markers. Tripwired: no
`ring-brand`, `border-brand`, `bg-brand/N` tints or brand bars outside
`Badge`'s brand variant and the brand button.

**R6.3 Selection is neutral.** A selected tab, nav item, row or card gets
`bg-muted` (or `ring-2 ring-foreground/60` for a thumbnail) and full
`text-foreground`; unselected items are `text-muted-foreground`. There's no
coloured bar.

**R6.4 No rainbow, no gradients on UI.** Text and icons are one flat token
colour. No per-category colours, no hover gradients, no aurora borders in
chrome. `rainbowAccent`, `RainbowDefs` and `AuroraBorder` are gone from the
package (Nexis keeps its own copy). Tripwired. Glass is a material for surfaces over
imagery, not a colour on text: R6.9 to R6.14, R6.17.

**R6.5 Status is a tone.** `success` / `warning` / `destructive` / `info`
mean status and nothing else. An "edited" marker is a neutral dot
(`bg-foreground/60`), not a status.

**R6.6 Depth in the dark.** A shadow that works on a white page barely
reads on a near-black one, so dark surfaces are lit from above. A floating
surface (menu, popover, select, dialog, sheet) is a step lighter than the
card (`--popover` is the card mixed 3% toward the foreground; `applyTheme`
sets it for a theme whose popover equals its card), and in dark mode panels,
cards and floating surfaces carry a 1px top-edge highlight, the hairline and
a deeper shadow (`globals.css`, keyed on `data-slot`). Light mode keeps its
own shadows.

**R6.7 Hairlines are alpha.** `--border`, `--input` and `--sidebar-border`
are the foreground at a low alpha, never a solid colour, so a line reads the
same on the page, a card and a popover instead of jumping in contrast from
one surface to the next. High contrast is the exception: its borders are
solid on purpose. Tripwired.

**R6.8 Gradients interpolate in OKLCH.** Write `linear-gradient(in oklch …)`
and `radial-gradient(… in oklch, …)`, so a gradient between two hues stays
saturated through the middle instead of greying out as sRGB does. When one
end is a neutral surface, give that end `none` for a hue
(`oklch(from var(--card) l c none / alpha)`), or it sweeps through a third
colour on the way. An `oklab` line kept only as a fallback says so in a
comment. The `ColorPicker`'s fields are the exception: they draw sRGB's own
HSV space. Masks are alpha only and need no method. Tripwired for the
stylesheets.

**R6.9 Glass goes over imagery, nowhere else.** A glass component is for
something that floats over a picture, a video, a running game, a canvas or a
hero: art with something in it to bend. Over plain app chrome (a list, a
table, a form, settings, a dialog over a document) glass has nothing behind
it and reads as a grey box, so the ordinary component does the job; window
glass (R6.10) is how a whole app goes glass. docs/GLASS.md has the
component for each job. Look.

**A scene behind the chrome counts as imagery.** An app that draws a
picture, an animated background or a backdrop behind its own panes (Nexis's
app background, any app with window glass on) has something to bend
everywhere its chrome lets that scene through. There, the chrome's controls
are glass: tab strips, segmented controls, toolbars, the switches and
sliders on a pane that sits over the scene, and the menus opened from them.
What the user reads or types in stays still: a terminal, an editor, a log, a
table or a long form sits on a `regular` pane (R6.11) or on the opaque card,
never on `default` or `clear` glass. The test is the backdrop, not the kind
of app: an IDE with a scene behind it takes glass chrome; a dashboard on a
flat page does not.

| Where it floats | Use | Never |
|---|---|---|
| Actions and tools over art, media, a game or a canvas | `GlassButton`, `GlassToolbar`, `GlassSegmented`, `GlassSlider`, `GlassSwitch` | the ordinary `Button` or `Toolbar` with a translucent class |
| A menu, popover or tooltip opened from a glass control, or by right-clicking art | `GlassContextMenu`, `GlassDropdownMenu`, `GlassPopover`, `GlassTooltipContent` | a glass menu from an ordinary control |
| A dialog or sheet over a game, a player or art | `GlassDialog`, `GlassSheetContent`, `GlassActionSheet` | a glass dialog over a document or a table |
| News over a running thing | `GlassNotification`, `GlassHud` | `toast` over a full-screen game |
| A library, store or launcher's art | `GlassCard` + `GlassBadge`, `GlassDock`, `GlassNowPlaying` | glass on every card in a grid of rows |
| Navigation over a hero or a canvas | `GlassSidebar`, `GlassTabBar`, `GlassBreadcrumb`, `GlassPageControl` | the app's own navigation (`SidebarNav`, `GlidingTabs`) |
| Decoration over art: a partition, a privacy pane | `ReededGlass`, `GlassBlock`, `FrostedGlass` | under text, or over flat colour |
| The chrome of an app with a scene behind it: tab strips, mode switches, toolbars, pane controls, their menus | `GlassTabBar`, `GlassSegmented`, `GlassToolbar`, `GlassSwitch`, `GlassSlider`, `GlassDropdownMenu`, `GlassContextMenu` | an ordinary control with a translucent class over the scene |
| What the user reads or types, in an app with a scene behind it | a `regular` pane (`LiquidGlass variant="regular"`) or the opaque card | `default` or `clear` glass under text |
| Editors, consoles, IDEs, dashboards, data-dense tables with no scene behind them | the ordinary components | any glass component |

Where this table names the twin of a component that follows the user's
setting (`GlassButton`, `GlassSwitch`, `GlassCheckbox`, `GlassSlider`, the
glass menus, popover, tooltip, dialog and sheet), write the ordinary
component: with glass on it renders as that twin (R6.17). Over imagery in an
app with window glass off, wrap it in `<GlassScope glass>`.

**R6.10 Window glass.** The whole window as glass is `glassChrome`
(docs/GLASS.md): the shell's root carries `data-app-shell` and renders
`<GlassBackdrop />`. Nothing else changes in the app: the ordinary
components turn to liquid glass on their own while it is on (R6.17). Media, launchers, galleries and showcase apps may scaffold with
`--glass regular` or `frosted`; dashboards stay `off` unless asked;
editors, consoles and dense tables stay `off` unless the app draws a scene
of its own behind them (R6.9), and then their text still sits on a
`regular` pane or the opaque card. The shell never takes a
`backdrop-filter`.

**R6.11 Text on glass.** Text beyond a label of a word or two sits on
`regular` glass (a panel, a menu, a caption strip), never on `default` or
`clear`, and never on textured glass: put a `regular` pane or a
`GlassBadge` on top. Text and icons on glass stay one flat token (R6.4); a
selected item is `--glass-selection`, the neutral selection (R6.3). Look.

**R6.12 One layer of glass.** Glass never sits on unrelated glass. What
belongs to a glass surface may sit on it (a toolbar's buttons, a badge on a
card, a menu opened from a glass control), but a glass panel on a glass
panel, or a glass control in a glass dialog's body, is one layer too many:
the inner one has nothing to bend but frost. Look.

**R6.13 One showpiece a screen.** Textured glass, the dock and a now-playing
bar are showpieces: at most one on a screen, so the eye has one place to
land (P3). Everyday glass (buttons, toolbars, menus, captions) has no
limit beyond R6.9. Look.

**R6.14 Glass must read without the bend.** The bend, its dispersion and
textured glass's bend are Chromium extras (WebView2 on Windows). On macOS,
on Linux, in high contrast and under reduced transparency the surface is a
frosted (or nearly opaque) pane with its rim, and it must still read: never
use the bend to say anything (a state, a selection). Colours come from the
`--glass` tokens (R6.1), and nothing near glass uses `mix-blend-mode`: a
blending sibling switches off every backdrop filter on the surface in
Chromium. Tripwired for the package (the blend). The user's **Glass** setting
(`<GlassTintControl />`, beside Interface size, every app) holds window
glass and pulls every glass surface toward opaque; the components follow
it on their own.

**R6.15 The theme bridge.** An app that runs a theme engine of its own
instead of the package's `ThemeProvider` (Nexis does) still emits every
token the package's components read, or those components paint with
undefined colours and nobody notices until a release ships without them.
It imports the package's token sheets rather than copying them:
`@nexis/design/styles/glass-tokens.css` for the glass material (it derives
from `--popover` and `--foreground` only, so any shadcn-shaped theme drives
it). It drives `--glass-user-tint` from its own Glass setting. And it has a
test that renders a glass component under its own theme and fails if a
`--glass*` token the component reads resolves to nothing. Components that
read the package's `useTheme()` (`GlassBackdrop`, `GlassTintControl`) are
the app's own job there: it keeps its own backdrop and setting.

**R6.16 A release is adopted, not just installed.** Taking a release that
breaks nothing is not the same as having it. Every CHANGES.md entry that
adds a component which supersedes something apps build by hand carries an
**Apps adopt** paragraph: which component, for which job, and one or more
`find:` patterns (a regular expression in backticks) that match the
hand-rolled version in an app's source. `pnpm family-sync` greps each app
for them and puts the call sites in the bump PR as a checklist under
**Apps adopt**; `pnpm adoption <path-to-app>` prints the same list for a
local checkout. A bump PR is done when every **Apps must** is done and every
**Apps adopt** call site is either replaced or ticked with a reason it
stays (R6.9 decides which). An app's agent reads the list before it calls
the bump finished.

**R6.17 Glass is the user's choice, and the components follow it.** The
user's **Glass** setting (window glass, R6.10) decides whether an app is
glass. With it on, the ordinary components render as liquid glass on their
own; with it off, they are the ordinary components. An app writes `Button`
or `Slider` once and never picks the glass twin for a job the ordinary
component does, or the user's Off stops meaning off. What follows:

| Component | With window glass on |
|---|---|
| `Button` | a glass button; `default` and `brand` tint the glass with their colour, `destructive` with red, the quiet variants let the backdrop through; `link` stays text |
| `Switch`, `Checkbox`, `Slider` | a glass track or box, and a thumb that turns to a lens while held |
| `DropdownMenuContent`, `DropdownMenuSubContent`, `ContextMenuContent`, `ContextMenuSubContent` | a glass menu; the items keep their markup and take the glass selection |
| `PopoverContent`, `TooltipContent` | a glass popover, a glass tooltip |
| `DialogContent`, `AlertDialogContent`, `SheetContent` (right or bottom) | a glass dialog or sheet with a light scrim; a top or left sheet stays the frosted one |

Three things stay ordinary, and the package handles them for you:

- **One layer of glass (R6.12).** The body of a glass dialog, sheet or
  popover is ordinary; its footer (`DialogFooter`, `AlertDialogFooter`,
  `SheetFooter`) belongs to it and stays glass.
- **Dense content.** `DataTable`, `Calendar`, `ColorPicker`, `KeybindTable`
  and an `InputGroup`'s own buttons keep their controls ordinary.
- **No setting, no glass.** With window glass off, nothing turns glass.

What the app does:

- **Mark what the user reads or types at length.** An editor, a terminal, a
  log or a long form sits in `<GlassScope glass={false}>`, on a `regular`
  pane or the opaque card (R6.11).
- **A scene of its own, without window glass.** An app that draws a scene
  behind its chrome (R6.9) wraps that chrome in `<GlassScope glass>`.
- **The twins are for what has no ordinary component.** `GlassDock`,
  `GlassNowPlaying`, `GlassHud`, `GlassCard`, `GlassSpotlight`, textured
  glass and the rest of docs/GLASS.md are still picked by hand, over imagery
  only (R6.9). Never fake glass with a translucent class on an ordinary
  component.
- **A theme engine of its own (R6.15)** sets `data-glass-chrome` on `<html>`
  from its Glass setting (`off` or absent is off); the components read it
  when there is no `ThemeProvider`. Tripwired (`glass-follow.test.tsx`).

---

## 7. Controls: one expression per idea

| Idea | The one expression |
|---|---|
| Primary action | `Button variant="brand"`, one per screen region |
| Secondary action | `Button variant="secondary"` |
| Quiet action in a toolbar or panel | `Button variant="ghost"` |
| Destructive action | `Button variant="destructive"` behind an `AlertDialog` |
| Icon-only action | `Button variant="ghost" size="icon-sm"` (32px) with a `Tooltip`; `icon-xs` (24px) only inside a dense row |
| Hover on anything clickable | `bg-muted/60` fill; text goes to `foreground` |
| Pressed / toggled on | `bg-muted` + `foreground` (`aria-pressed`) |
| Selected in a list, tree, tab or nav | R6.3 |
| Keyboard focus | `ring-2 ring-ring` (the accent), `focus-visible` only |
| Disabled | 50% opacity, no hover, not in the tab order |
| On/off | `Switch` |
| One of 2 to 5, all visible | `Segmented` |
| One of 6 or more | `Select` |
| A number in a range | `Slider` + typed value (R4.4) |
| A number without a range | `NumberInput` |
| A colour | `ColorPicker` |
| A key binding | `KeyCapture` (in a `KeybindTable`): click, press the key | a text input, a `Select` of keys |
| Edited from default | neutral dot after the label (R6.5); double-click the label to reset |
| Busy | `Spinner` in place of the icon; the control keeps its width |
| Long work the user started | `CallChip` in the toolbar |
| Empty | `Empty` with one action |
| Loading content | `Skeleton` in the content's shape |

**R7.1 Hit targets.** Anything clickable is at least 32×32 at 100% scale
(24×24 inside a dense row, with 4px between neighbours).

**R7.2 Icons size with their text.** `xs` (12) beside `text-caption`, `sm`
(14) beside `text-ui` and `text-body`, `md` (16) beside `text-sm` and in
icon buttons, `lg` (20) in empty states. Never mix two icon sizes in one
row.

**R7.3 Four states, every time.** A view that shows data from anywhere
(a file, the backend, a network) is written with all four before it is called
done, and the app can show each one:

| State | Shows | Never |
|---|---|---|
| Loading | `Skeleton` in the shape of the content; the toolbar and nav stay put | a lone `Spinner` in an empty window, a layout that jumps when data lands |
| Empty | `Empty` with one action that fills it ("Open a folder"). When a filter caused it: "No matches" and a button that clears the filter | a blank panel, a table with only headers |
| Error | `Alert variant="destructive"` in place of the content, the message from the error, and a Retry button | a toast for a failed load, a console log, a blank panel |
| Ready | the data | |

A background failure the user did not start (autosave, a poll) is a `toast`;
a failure of something they are looking at is the Error state. Anything that
can throw while rendering external data sits under an `ErrorBoundary`.

**R7.4 Undo before confirm.** A reversible action just happens and offers
Undo in a `toast`. An irreversible one asks first with an `AlertDialog` that
names what is lost and how much ("Delete 3 projects and their files?"), with
a `destructive` button that repeats the verb ("Delete 3 projects"), and the
focus on Cancel.

**R7.5 Icons weigh what their text weighs.** Phosphor's regular stroke is
0.88px at 14px, lighter than Inter at 400; its bold is 1.31px at 14px and
1.5px at 16px, Inter Medium's stem at 13 to 14px. So an icon beside
`font-medium` text is bold and one beside text at 400 is regular. Controls
whose label is `font-medium` (`Button`, `Badge`, `Toggle`, `TabsTrigger`,
`Segmented`, menu and palette items) set this for every icon inside through
`IconWeightProvider`; a hand-built control does the same. `active` (fill)
and an explicit `weight` still win. A nav item's resting text is 400, so its
icon stays regular until it is selected and fills.

---

## 8. Motion

**Planned change:** Ryan wants Canopy's springy feel as the family default. The
recipe and what it would change here are in [BOUNCE.md](BOUNCE.md). Until it lands,
this section stands.

R7 of AGENTS.md stands (motion marks events; live data never animates). In
addition:

**R8.1 Every content swap animates.** When a panel's content changes
because the selection changed, it uses `SceneEnter replayKey`. New list
items enter with `nexis-scene-enter`; removed ones leave with `ListPresence` +
`PresenceItem`. Cards lift 2px on hover. Nothing pops.

**R8.2 Highlights travel.** Menu and list highlights move between items
(the glide rail), never jump.

**R8.3 Showmanship, on content cards only, opt-in.** An app whose content is
things to browse (a shop, a library, a collection) may mount `<CardTilt />`
once: cards marked `data-tilt` (`ProductCard tilt`, `CollectionCard`) lean
toward the pointer, lift on `--ease-spring` and catch a light (the sheen);
`foil` adds a faint foil to the one special card on a shelf (a deal, a
rarity), never to a whole grid; `Shelf enter` hops the pictures in the first
time the shelf scrolls into view. Never on chrome, rows, controls, data or
anything live. Prices and titles never move, only pictures. A scrolling row
leaves room for a lifted card (`Shelf` does). All of it is off under reduced
motion and on touch. An app with levels of showmanship maps them onto
whether `CardTilt` is mounted and its `foil` and `enter` props; every effect
is gated on those, so there is nothing to override. From Vitrine.

**R8.4 An icon that swaps blurs through.** When a user action changes a
glyph (copy to check, add to added, maximise to restore, a sort direction),
mark it `<Icon swap>`: the new glyph comes up out of a 2px blur, fading and
scaling from 60% on `--dur-panel`. Only a change of `name` animates, never
the first glyph and never live data (a `Stat`'s trend arrow stays still).
Off under reduced motion.

---

## 9. Previews

**R9.1 A preview is the real output.** A thumbnail, card or preview of what
an operation will produce is a scaled-down or cropped copy of the real
render at the real settings. It's never a separate render with different
framing, scale or parameters, even if that would look better: a preview
that flatters the result is a bug.

---

## 10. Words

**R10.1** Sentence case, no em dashes (exists, tripwired), no exclamation
marks, no "please". Buttons say the verb ("Export", not "OK"). Hints say
what happens, in one sentence.

**R10.2 Say it plainly, once.** Text a person reads (UI copy, toasts, empty
states, and the AGENTS.md, README and comments a scaffold writes) states the
fact and stops. Three habits of machine-written text are banned:

| Habit | What it looks like | Write instead |
|---|---|---|
| **Synthetic profundity** | An ordinary fact dressed as a revelation: "Your files, finally free.", "Every pixel tells a story.", "This changes everything." | "Files sync in the background." |
| **Action-explaining** | A sentence whose only job is to explain the one before it: "Export your data. This lets you take your data with you." | "Export your data as CSV." |
| **AI-splaining** | Explaining what the reader already knows, or what the control already shows: "A toggle switch lets you turn a setting on or off.", "Click Save to save your changes." | Say what is not obvious, or nothing. |

Also out: filler intensifiers and hype words ("seamless", "effortless",
"powerful", "robust", "unlock", "elevate", "supercharge", "game-changer",
"delve", "dive in", "journey"), framings like "It's not just X, it's Y",
"In other words", "Simply put", "Let's", and a sentence that restates the
heading above it. Tripwired over templates, the scaffold and the package's
shipped strings (`test/design-rules.test.ts`); the habits a pattern cannot
catch are a review item (§12).

**R10.3 Errors say what happened and what to do.** "Couldn't save notes.md.
The disk is full. Free some space and try again." Name the thing, give the
cause when it is known, give the next step. No "Error:", no codes without a
sentence, no stack traces (they go to the log), no blame.

**R10.4 Empty states and first runs** say what the view is for in one
sentence and offer the one action. No tutorials in the empty state.

---

## 11. Templates

**R11.1** Start from the template that matches the app's shape (AGENTS.md
§1). The templates follow every rule in this file; if a template breaks
one, fix the template in the same commit as the rule.

---

## 12. Checking it

**R12.1 Tripwires.** This package's `pnpm test` runs
`test/design-rules.test.ts`. An app runs the same rules, plus the Tauri
wiring checks (docs/BACKEND.md), with `pnpm check` (the package's
`nexis-design-check` bin); `pnpm verify` is check, typecheck and build, and
the scaffold sets both up. The checker reads source: it cannot see a layout.
`pnpm look` (`nexis-design-look`) opens the running app at the sizes below,
dark and light, and reports what is measurable: console errors, a page that
scrolls sideways, elements outside the window, text cut off with no ellipsis,
text under 10px, targets under 24px, controls with no accessible name. A line that must break a rule on purpose carries
`nexis-ok: <rule-id> <why>`. Use it rarely: an app full of them has stopped
following the rules.

**R12.2 Look at it.** Before calling UI work done, run `pnpm look`, then
look at every screen (the probe writes a screenshot per size and mode) at:

| Size (CSS px) | Scale | Stands for |
|---|---|---|
| 1024 × 768 | 100% | the smallest supported window |
| 1440 × 900 | 100% | a laptop |
| 1920 × 1080 | 112.5% | a 1080p monitor, maximized |
| 2560 × 1440 | 125% | 1440p, or 4K at 150% OS scale |
| 3840 × 2160 | 150% | 4K at 100% OS scale |

in dark and light, plus one non-default theme. Look for: anything
overlapping, cut off or truncated where it could fit; empty bands in a wide
window; text under 11px apparent size; two things that should line up and
don't.

**R12.3 Screenshots in the PR.** A change to a component or a template
includes before and after screenshots at 100% and 150%.

---

## 14. State

Most interface bugs are a screen in a state nobody named: a spinner that
never stops because `loading` and `error` were both set, a tab bar whose
active tab was closed, a page 7 of a search that has two pages. They come
from **implicit state machines**: a flow spread over several `useState`s
and booleans that are meant to change together and sometimes don't. These
rules make the machine explicit, so the impossible states cannot be written
down. (P1)

**R14.1 One value per concern.** Each independent thing a screen tracks is
one state variable (the query, the sort, the selected row). Two values that
constrain each other are one concern.

**R14.2 A flow is a union, not flags.** Anything with phases (a request, a
job, a wizard, an install, a connection, a draft being saved) is one
discriminated union with a `kind` (or `phase`, `state`) field, and the data
that only exists in a phase lives inside that phase:

```ts
type Job = { state: "idle" } | { state: "running"; since: number; progress: number } | { state: "failed"; error: string } | { state: "done"; result: Result };
```

Never `loading` + `error` + `data` side by side; never a step index plus a
progress number that means "installing" when the index is 3. Booleans are
fine for one yes/no that constrains nothing else (`follow`, `wrap`).
Examples: the `wizard` template's `Phase`, the `console` template's worker,
`Select`'s highlight.

**R14.3 Never copy state into state.** A value computed from props or other
state is computed while rendering (`useMemo` if it is costly), not stored.
State that must reset when something changes is stored with the thing it
belongs to and compared while rendering (the `explorer` template's page is
kept with its filter key; `SettingsTree`'s open chapters with their
chapter), or reset in the handler that made the change. An effect whose
only job is to set state from other state renders a frame of the old state
and is a bug. Tripwired.

**R14.4 Precedence is written down.** When several props can each decide
what one region shows (`image`, `loading`, `placeholder`), derive a single
value naming the case, in one place, with the order in a comment
(`ThumbnailCard`'s `face`). A component's visual state is one prop with
named values, not several booleans that can contradict each other.

**R14.5 Transitions in one place.** When a state has more than two
transitions, they live in a reducer or a small set of named functions
(`next`, `back`, `close`) beside the type, never spread through `onClick`s.
An updater function (`setX(prev => ...)`) returns the next value and does
nothing else: no calls to other setters inside it (React may run it twice).

**R14.6 No sentinels.** "Nothing" is `null` (or a `{ kind: "none" }`), never
`""`, `-1` or `0`. The type checker then makes every reader handle it, and
the screen gets a designed empty state instead of a crash or a blank.

**R14.7 Test the machine, not the screen.** A reducer or transition
function is plain code: a regression in one gets one table test of the
transition that broke (`test/logic.test.ts`, workbench tabs), not a
rendered-component test.

---

## 15. Accessibility

The rules that make P7 true by default. Most are in the components already;
these say what an app must not undo.

**R15.1 Every control has a name.** A control with no visible text names
itself with `aria-label` (icon buttons, a collapsed `SidebarNav`, a swatch).
The name includes a count shown only as a badge ("Cart, 3").

**R15.2 Keyboard first.** Everything a pointer can do, the keyboard can:
Tab reaches every control in reading order, arrows move inside a composite
(tree, tabs, segmented, menu), Enter and Space act, Escape closes the top
overlay. Every action is also in the `CommandPalette`.

**R15.3 Focus is visible and never lost.** `focus-visible` rings only
(R7). Closing an overlay returns focus to its trigger; removing the focused
row moves focus to its neighbour, not to the page.

**R15.4 Contrast holds in every theme.** Text meets 4.5:1 and large text and
icons 3:1 against their surface, in all 22 themes and high contrast
(`themes.contrast.test.ts`). Never convey state by colour alone: a tone
comes with an icon, a word or a shape.

**R15.5 Reduced motion.** Under `prefers-reduced-motion`, travel becomes an
instant move or a crossfade (`railSpring`, `useReducedMotion`); nothing
that carries meaning depends on the movement.

---

## 16. Feedback and progress

How long something takes decides how it answers (P6).

| Takes | Shows |
|---|---|
| under 100 ms | the result, nothing in between |
| 100 ms to 1 s | the control's own busy state: `Spinner` in place of its icon, the width kept |
| 1 s to 10 s, in place | `Progress` if it can count, `Skeleton` in the content's shape if it is loading content |
| longer, or started and left running | `CallChip` in the toolbar, then a `toast` when it lands |

**R16.1 Answer the click.** A press shows its pressed state at once; a
result that will take time shows the busy state within 100 ms.

**R16.2 Undo beats confirm.** A reversible action happens at once and
offers Undo in its toast. Only an action that cannot be undone asks first,
with an `AlertDialog` naming what will be lost (R5 table).

**R16.3 Say what happened.** A toast says what happened in the past tense
("Exported 3 files"), not that something "was successful". An error says
what failed and what to do next, in the place it happened (under the field,
in the panel), not only in a toast.

**R16.4 Progress is honest.** A determinate bar only moves for real work
done; it never fakes the last 10%. Unknown duration is indeterminate.

---

## 17. Brand

**R17.1 The family mark.** Use the canonical heptagram. In chrome it is an
inline SVG in `currentColor` at 18 px, with the title supplying the app name.

**R17.2 The launcher icon.** Place the SVG heptagram over the tile. Keep its
shape, placement and scale. Change its color and the background composition
to suit the app. Use the same background and mark color for platform icon
exports and the rectangular README banner.
Check the icon at 16, 32 and 128 px.

**R17.3 Confirm the look.** Before finalizing an icon, ask about the
background and the mark color. The frosted glass tile is the scaffold default.
See [BRANDING.md](BRANDING.md) for directions and product references.

**R17.4 Product identity.** An app can own its name, wordmark, typography and
art. The launcher keeps the heptagram for apps presented as part of the
Nexis family. Keep product identity and family affiliation visible in About
and the README.

**R17.5 Which heptagram.** Four forms of one mark, chosen by where it sits:

| Form | Where | Size |
|---|---|---|
| `NexisMark` | The title bar's brand slot, About, a splash: the mark as the app's signature | 18 px in chrome; larger on its own |
| `<Icon name="nexis" />` | Among other icons: a menu item ("About Nexis"), a palette command, a nav or settings row about the family, a status item, a "Part of Nexis" line | Any step, `xs` to `xl`, sized and weighted like its row (R7.2, R7.5) |
| `<Icon name="nexis-woven" />` | Where the mark has room and is the subject: an empty state, the header of an About panel, an onboarding or welcome card | `lg` (20) and up, never smaller |
| The tile (`assets/brand`) | The launcher icon, platform exports, the README banner (R17.2) | Its own sizes |

- **It means Nexis, nothing else.** Never a stand-in for "star",
  "favourite", "magic", "AI", a rating, a bullet or a loading indicator.
  Those ideas have their own names.
- **Once per region.** The title bar's `NexisMark` is the view's mark; a
  second heptagram beside it, or one per row of a list, turns a signature
  into wallpaper.
- **The woven form needs 20 px.** Below that its gaps close into a blur and
  it reads as a smudged `nexis`. Tripwired.
- **Weights follow the row.** Regular rests, bold beside `font-medium`
  text, `active` fills. Thin, light and duotone only at `xl` and up, where
  the difference shows.
- **Colour follows R17.1.** `currentColor` like the icons around it;
  `text-brand` only where the mark itself is the subject, never to make a
  row stand out.
- **An app with its own identity** (R17.4) uses it only where it speaks of
  the family: About, the README, a "Part of Nexis" line. Its own chrome
  carries its own mark.

---

## 18. Charts: which one

Pick the chart by the question the reader is asking, not by what looks
fullest. One accent per chart: the series or part that matters is `brand`,
everything else is muted (R6.2).

| The question | Use | Never |
|---|---|---|
| One number now, and is it better or worse | `Stat` (with `delta`, `lowerIsBetter`) | a gauge |
| How it moved over time | `LineChart`; `compare` for last week or a baseline | bars for a continuous series |
| A trend in a row or a cell | `Sparkline` | a full chart in a table cell |
| Which of these categories is biggest | `BarChart`, sorted, one `highlight` | a pie |
| How one whole splits into 2 to 5 parts | `DonutChart` | more than 5 slices (they fold into Other), a 3D or exploded pie |
| The same split in one line, or several wholes compared | `ProportionBar`, one per whole, stacked | side-by-side donuts |
| When it happens (hour by day) | `Heatmap` | a line per day |
| How full a fixed capacity is | `Meter` | a donut |
| Progress of work | `Progress` (R16) | a chart |

**R18.1 Pie means part of one whole.** A donut is right only when the parts
add up to something the reader cares about (disk by file type, time by
project), there are five or fewer, and the question is "which is the big
one" rather than "how do these compare exactly". To compare sizes closely,
or across wholes, use bars: angles are hard to compare and lengths are not.

**R18.2 Labels, not colour.** Every part and every bar carries its name and
value in text (the legend shows the share, rounded to add to 100), so a
chart reads in grey, in high contrast and to a screen reader (`label` is
required).

**R18.3 Start at zero, keep it flat.** Bars and areas start at zero; no 3D,
no shadows, no gradients in a series; gridlines are the hairline.

**R18.4 No motion on data.** Charts draw once and redraw in place (§8):
a tween shows values that never existed.

---

## 13. Shared defaults

The [scaffold](SCAFFOLDING.md) wires providers, shell, commands and release
checks once. Data templates show loading, empty, error and ready states.
The gallery renders them alongside the shared controls. See
[CHANGES.md](CHANGES.md) for shipped work and [BRANDING.md](BRANDING.md)
for special-purpose app references.

---

## 14. The backend

**R14.1 The Rust half has its own rules**, numbered `B` in
[BACKEND.md](BACKEND.md): commands go through `src/backend.ts`, nothing slow
runs on the main thread, plugins are wired in four places, permissions are
the narrowest that work, data lives in the right place, long jobs report with
events and can be cancelled. `pnpm check` fails on the ones it can see.

**R14.2 The UI works with no backend.** Every view renders in a browser with
`call`'s fallbacks, so it can be built, looked at headless and tested without
a Tauri build.

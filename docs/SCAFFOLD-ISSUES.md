# Scaffold issues

Problems hit while scaffolding apps with `scripts/new-app.sh` and the
`nexis-scaffold` skill, logged so they can be fixed here. Newest app first.
Each entry: what happened, the cause, the fix to make in nexis-design, and
whether the app already carries a local workaround.

Environment: Windows 11, Git Bash for the script, PowerShell for the user,
pnpm 11.22, Node 26.

## Status (2026-11-10, `scaffold-sweep`)

Checked by scaffolding a fresh app with `NEXIS_PATH` from Git Bash, then
`pnpm install` and `pnpm build` (no warnings about the `pnpm` field, no
em dashes in the output). `pnpm tauri dev` was not run (no local Rust
builds), so the icon fix is checked by the files being there, not by a
compile.

| # | Status | Where |
|---|---|---|
| 1 | Fixed | `new-app.sh` writes `file:<relative path>`, checks that `NEXIS_PATH` is a checkout of the package; PITFALLS §16 |
| 2 | Fixed | Placeholder desktop icons ship in `templates/icons/` and are copied in |
| 3 | Fixed | `pnpm icons` runs `tauri icon` and deletes `android/` and `ios/`; both are in `.gitignore` too |
| 4 | Fixed | No `pnpm` block in the generated `package.json` |
| 5 | Fixed | Text rewritten; the em-dash tripwire now reads `new-app.sh` whole, and the templates' comments are clean |
| 6 | Fixed | Skill says one UI face, no `font-heading` |
| 7 | Fixed | `.gitignore` (already written; now also `*.log` and the mobile icon sets) |
| 8 | Fixed | `CLAUDE.md` with `@AGENTS.md` |
| 9 | Fixed | Workspace header on every generated source file (the template banner is replaced), README skeleton in the Ferrite style, brand marks in `docs/brand/` |
| 10 | Fixed | The script prints a `.claude/launch.json` entry; the skill says to add it |
| 11 | Fixed | Skill step 5: `PROJECTS.md` row, launch entry, audit script |
| 12 | Fixed | `Toolbar` is a `toolbar` size container; `explorer` hides Status and Mine as it narrows (both stay in the palette); search shrinks; RULES R4.7 |
| 13 | Fixed | `explorer` has a Table / Grid view switch (`ThumbnailGrid`) |
| 14 | Fixed | `ThumbnailCard` `aspect` (`square`, `portrait`, `landscape`) and an `overlay` slot |
| 15 | Fixed | PITFALLS §16, AGENTS.md §4 |
| 16 | Fixed | Collapsed `SidebarNav` buttons carry `aria-label` (with the count: "Cart, 3"); regression test in `test/render.test.tsx` |
| 17 | Fixed | Collapsed `SidebarNav` shows `meta` as a count badge, or a dot when it is not a short value |
| 18 | Fixed | `cart`, `bag`, `heart`, `store`, `package` |
| 19 | Fixed | `ProductCard`, `PriceTag`, `CardBadge`, `Shelf` (Vitrine's `StoreCard`, `CollectionCard` and `CategoryTile` stay in the app: too specific) |
| 20 | Fixed | "Hero / summary banner" recipe in AGENTS.md §1 |
| 21 | Fixed | Port derived from the name (1420 to 1819), `NEXIS_PORT` overrides; SCAFFOLDING Step 4 |
| 22 | Fixed | SCAFFOLDING Step 4: dev helpers must exit with their parent |
| 23 | Fixed | `FilterPanel`, `ActiveFilters` (Vitrine's version, made generic) |
| 24 | Fixed | `RangeInput` (two optional bounds as text, `rangeBounds` to read them). `NumberInput` is unchanged |
| 25 | Fixed | Cheat sheet shows `type="multiple"` and a numeric `meta` |
| 26 | Fixed | "Catalogue with varied item types" recipe in AGENTS.md §1 |

## Stipple at `games/stipple` (2026-11-17, `minimal` template, `--with store`)

A WebGL2 game collection that uses the design language but is not a family
app (named `stipple`, not `nexis-stipple`). Scaffolded from Git Bash with the
git pin; `pnpm install` and `pnpm verify` were clean apart from the warnings
below. `pnpm tauri dev` was not run (no local Rust builds).

| # | Kind | Issue | Fix in nexis-design |
|---|---|---|---|
| 27 | Template | The generated `AGENTS.md` and README call every app "a Nexis-family desktop app" and link the family. An app that only borrows the design language has to rewrite both. | A `--family=false` flag (or infer it from a name without `nexis-`) that drops the family line and link. |
| 28 | Check | `pnpm verify` on a fresh scaffold warns `command-dynamic` on the template's own `src/backend.ts` (`call<T>(command, ...)`). Every new app starts with a warning it did not cause. | Mark the generic wrapper `nexis-ok: command-dynamic` in the template, or teach the check to skip the `call` definition itself. |
| 29 | Check | `states-missing` (R7.3) warns on an app whose one view is a canvas, not a data view. Stipple has a loading overlay with progress and an error `Alert` with Retry per game, but no `Skeleton` or `Empty`, because it has no list. | Count `Progress` + `Alert` as covering the states when the app has no `DataTable`, `VirtualList` or `useLoad`, or let `nexis-ok: states-missing` sit in `App.tsx` once. |
| 30 | Template | **No settings screen.** Every template but `settings` and `settings-deep` ships without one, so a new app starts with nowhere to put preferences (Stipple's theme toggle lives only in the palette, and its look, view and seed have no home outside the toolbar). Most apps need one regardless of shape. | Every template ships a settings view (a `Sheet`, or a page using `SettingsLayout`, opened with <kbd>Ctrl</kbd>+<kbd>,</kbd> and from the palette) with Appearance (theme, mode, contrast, interface scale) prefilled and wired to the `store` plugin, ready for app sections. |
| 31 | Template | **No welcome screen.** A new app opens straight into its main view with nothing for a first run: no name, no short "what this is", no first action, no keys. Stipple drops a first-time player straight into a game. Most apps need one regardless of shape. | Every template ships a first-run welcome (app mark, one-line tagline, the one or two first actions, the palette shortcut) shown once and remembered in the store, reopenable from the palette. A recipe line in AGENTS.md §1 and the `nexis-scaffold` skill. |

## nexis-wishlist, now Vitrine at `apps/vitrine` (2026-11-05, `explorer` template)

| # | Severity | Issue | Fix in nexis-design | App workaround |
|---|---|---|---|---|
| 1 | Blocker | `NEXIS_PATH=$(pwd) scripts/new-app.sh ...` in Git Bash writes `"@nexis/design": "file:/c/Users/..."` into `package.json`. Windows pnpm cannot read a `/c/...` path: `ERR_PNPM_LINKED_PKG_DIR_NOT_FOUND`. The install then appears to be a network problem (a stream of `UND_ERR_DESTROYED` registry warnings), which hides the real cause. | In `new-app.sh`, convert `NEXIS_PATH` with `cygpath -m` when available, or better, write a path relative to the new app (`file:../nexis-design`). Also fail early with a clear message if the resolved directory does not exist from the app's point of view. | Edited to `file:../nexis-design`. |
| 2 | Blocker | `pnpm tauri dev` fails in the build script: `src-tauri/icons/icon.ico not found; required for generating a Windows Resource file`. The scaffold ships only `icon.png`. The script's "Next" text lists `pnpm tauri icon` as step 2 but it is easy to skip and the failure comes after minutes of Rust compiling. | Have `new-app.sh` run `pnpm tauri icon` itself after install, or ship a placeholder `icon.ico` and `icon.icns` in the template. At minimum, make `tauri.windows.conf.json`/`build.rs` fail early with the instruction. | Ran `pnpm tauri icon src-tauri/icons/icon.png`. |
| 3 | Minor | `pnpm tauri icon` also writes `src-tauri/icons/android/` and `ios/` for a desktop-only app. | Document `--output`, or prune those folders in the scaffold step. Add them to the template `.gitignore` or delete after generation. | Left in place. |
| 4 | Warning | pnpm 11 prints `The "pnpm" field in package.json is no longer read ... pnpm.onlyBuiltDependencies ignored` on every command. The scaffold writes the field in `package.json` and also `allowBuilds` in `pnpm-workspace.yaml`, so it is duplicated. | Drop the `pnpm` block from the template `package.json`; keep `allowBuilds` in `pnpm-workspace.yaml`. | Removed the block. |
| 5 | Docs | The scaffolded `AGENTS.md` contains an em dash after "Read @nexis/design's AGENTS.md (...)", which breaks Nexis rule 13 (no em dashes in docs). | Fix the template text in `new-app.sh`. Run the em-dash tripwire over the generated `AGENTS.md` as well as `src/`. | Rewrote the app's `AGENTS.md`. |
| 6 | Docs | Contradiction on `font-heading`: AGENTS.md rule 6 says there is no `font-heading`; `.claude/skills/nexis-scaffold/SKILL.md` section 4 says "`font-heading` only for titles". | Remove the phrase from the skill. | None needed. |
| 7 | Gap | Scaffold writes no `.gitignore`, so `node_modules/`, `dist/` and `src-tauri/target/` are not ignored. | Add a template `.gitignore` (`node_modules/`, `dist/`, `src-tauri/target/`, `*.log`). | Wrote one. |
| 8 | Gap | Scaffold writes `AGENTS.md` but no paired `CLAUDE.md`. The workspace rule (`Dev/AGENTS.md` rule 9) requires `CLAUDE.md` containing `@AGENTS.md`. | Have `new-app.sh` write `CLAUDE.md` with `@AGENTS.md`. | Wrote it. |
| 9 | Gap | Generated `src/App.tsx` carries the template banner ("@nexis/design: app template / explorer") instead of the workspace file header (Ryan Wetzstein / project name / 2026), and no `README`. The workspace requires the header on every authored source file and a Ferrite-style README (logo, screenshot, badges, mark footer). | Add a `--header` step in `new-app.sh` that writes the workspace header with the project name, and a README skeleton with the brand footer. | Header added by hand on files I wrote; no README yet. |
| 10 | Gap | No dev-preview config. Preview tooling reads `Dev/.claude/launch.json`; a scaffolded app is invisible to it until an entry is added by hand. | Print the launch entry from `new-app.sh`, or add it when `NEXIS_PATH` points inside the Dev workspace. | Added an entry named `wishlist`. |
| 11 | Gap | New apps are not registered in `Dev/PROJECTS.md` (workspace rule 3) and the audit script is not run. | The `nexis-scaffold` skill should include "add a row to `PROJECTS.md` and run `_templates/audit-workspace.ps1`". | Done by hand. |
| 12 | Template | `explorer` toolbar does not adapt at narrow widths: at 800px the search field is truncated ("Search title, author, se") and long Segmented groups crowd out the actions. | Give `Toolbar` a wrapping or overflow-menu behaviour, or have the template hide secondary controls below a breakpoint. | Left as is. |
| 13 | Template | The `explorer` template is a table with pagination and a fixture of 124 rows. A card-grid inventory (the common case for shopping lists, libraries, media) needs `ThumbnailGrid` plus a view switch, and the "Media / gallery" recipe in AGENTS.md section 1 is only a sentence. | Add a `gallery` template, or extend `explorer` with a grid/table `Segmented` switch. This app's `src/App.tsx` is a working reference. | Built by hand. |
| 14 | Docs | `ThumbnailCard` crops every image to a square (`aspect-square object-cover`). Portrait covers (books, posters) lose their top and bottom. | Add an `aspect` prop (`square`, `portrait`, `landscape`) to `ThumbnailCard` and document it. | Left as square. |
| 15 | Docs | The "Gotchas" list has no entry for Windows path handling in `file:` dependencies or for local `NEXIS_PATH` use in Git Bash (issue 1). | Add to `docs/PITFALLS.md` once issue 1 is fixed. | None. |

### Second pass: storefront redesign (same app)

Found while rebuilding the UI as a shop (rail nav, search pill, shelves, cart).

| # | Severity | Issue | Fix in nexis-design |
|---|---|---|---|
| 16 | A11y | `SidebarNav` with `collapsed` renders icon buttons with no accessible name. The label is only in a tooltip, so the buttons read as empty to a screen reader and to `read_page` (`button [ref_4]` with no name). | Set `aria-label={item.label}` on each item button when collapsed. |
| 17 | Gap | `SidebarNav` collapsed hides `meta`, so a count such as Cart (3) cannot show on an icon rail. | Render `meta` as a small dot or count badge on the icon when collapsed. |
| 18 | Gap | The icon registry has no cart, bag, heart, store or package icon. A shopping UI had to use `bookmark-add`, `checklist`, `archive`, `trend-down` instead. | Add `cart`, `bag`, `heart`, `store` and `package` names to `REGISTRY` (one name per idea). |
| 19 | Gap | No portrait product card. `ThumbnailCard` is square (see 14), has no price or secondary line slots with the right type scale, and no overlay slot for a badge or an add button. The app built `ProductCard`, `Shelf`, `StoreCard` and `CategoryTile` in `src/shop.tsx`. | Promote these to the package as `ProductCard`, `Shelf` (a horizontal scroll row with snap), and a tile. Use `src/shop.tsx` as the starting point. |
| 20 | Gap | No hero or banner pattern. A summary banner with a headline number and an overlapping image collage was hand-built in `Home`. | Document a `Hero` recipe or component. |
| 21 | Dev | Every Nexis template pins Vite to port 1420 with `strictPort: true`. Two Nexis apps cannot run side by side, and a leftover Vite from an aborted `pnpm tauri dev` blocks the next start. | Derive the port from the app name, or document `--port` and how to change it in both `vite.config.ts` and `tauri.conf.json`. |
| 22 | Dev | When `pnpm tauri dev` exits (the icon error in 2), `tauri` kills `pnpm dev` but its grandchildren survive: here `server/index.mjs` and `vite` kept running on 8787 and 1420. Not a design-system bug, but the `beforeDevCommand` guidance should mention it. | Add a note to `docs/SCAFFOLDING.md`: long-running dev helpers must exit when their parent does. |

### Third pass: dynamic categories and filters

| # | Severity | Issue | Fix in nexis-design |
|---|---|---|---|
| 23 | Gap | No faceted filter panel. Shop-style browsing (sort radios, collapsible filter sections with counts, a price range, a clear-all) was hand-built from `Accordion`, `Checkbox`, `RadioGroup` and `Input` in `src/filters.tsx`, with the data logic in `src/facets.ts`. Every inventory, library or catalogue app will need it. | Add a `FilterPanel` component (sections, counts, range, clear) to the package. The derived-facets logic in `facets.ts` is app-specific, but the panel is not. |
| 24 | Gap | No numeric range input. A min and max price had to use two text `Input`s with `inputMode="decimal"`. `NumberInput` cannot be empty, so it cannot represent "no minimum". | Add an optional empty state to `NumberInput`, or a `RangeInput`. |
| 25 | Docs | `Accordion` with `type="multiple"` and `AccordionTrigger meta` worked well, but the cheat sheet shows only `type="single"`. | Add the multiple example and the `meta` count to the cheat sheet. |
| 26 | Template | The `explorer` template has no notion of per-type fields or dynamic columns, so an app with several product types must build its own attribute layer. `docs/PRODUCTS.md` in nexis-wishlist describes one approach (categories own fields, fields become filters). | Consider a short recipe in AGENTS.md section 1 for "catalogue with varied item types". |

### Not issues, for the record

- `pnpm dev` here starts both the Node API and Vite, so Tauri's
  `beforeDevCommand` (`pnpm dev`) brings up the API too. `pnpm tauri dev`
  therefore works against the local server once icons exist.
- All components and prop names used (`ThumbnailGrid`, `ThumbnailCard`,
  `Segmented`, `Select`, `Sheet`, `Dialog`, `AlertDialog`, `DataTable`,
  `Sparkline`, `PropertyList`) matched the cheat sheet. `tsc` and `vite build`
  passed on the first full build after adding the missing `AlertDialogTrigger`
  import (my mistake, not a design-system issue).

## nexis-lumen (workbench, 2026-12-07)

| # | Kind | Issue | Suggested fix |
|---|---|---|---|
| 27 | Bug | `new-app.sh` set Vite's dev port to 1620 but left `devCsp` in `tauri.conf.json` on `localhost:1420`, so `pnpm tauri dev` would block the dev server. | Template the CSP port from the same value as the Vite port. |
| 28 | Bug | `pnpm look` defaults to port 1420, not the app's dev port. | Read the port from `vite.config.ts` or `tauri.conf.json` `devUrl`. |
| 29 | Bug | `pnpm look` found no Chromium on Windows with Edge installed; needed `CHROMIUM=.../msedge.exe`. | Probe the default Edge path on Windows. |
| 30 | Check | `no-rainbow` flags the word "aurora" in generator names and shader comments (false positive). | Match colour lists, not names; or allow the word outside class strings. |
| 31 | Check | Content colours (82 preset palette hex values) trip the token rule. Moved them to `palettes.json`. | Document "content colours go in JSON" in RULES. |
| 32 | Docs | Adding a plugin with `plugins.<name>` config in `tauri.conf.json` (deep-link) makes `generate_context!` need `serde_json`, which the template Cargo.toml lacks; `cargo check` fails in CI. | Add `serde_json` to the template, or list it in the "new plugin" recipe. |
| 33 | Bug | Window corners did not round on the first launch of the desktop build: the corner showed square behind the close button. Seen on Windows 11 in nexis-lumen. | Check the rounding and transparency setup on first window show (`tauri.windows.conf.json`, the window effects or shadow applied at startup). Rounding may only apply after a resize or refocus. |
| 34 | Bug | (Worked around in nexis-lumen with a `Select` listing each category and its count.) A `Segmented` with many segments (12 palette categories in a `max-w-2xl` dialog) is wider than its dialog card: the last segment clips at the card edge, with no fade or scroll cue, even inside an `overflow-x-auto` wrapper. | Have `Segmented` scroll with edge fades, or wrap, or switch to a `Select` past a set width. Add a "many options" note to the cheat sheet. |
| 35 | Gap | Icon picks were unclear in the first pass: `tools` reads as a briefcase, the `nexis` glyph at button size reads as a gear, and the set has no sliders/adjust or palette icon, so "Controls" and "Palette" tabs fall back to near misses (`gauge`, `brush`). | Add `sliders` and `palette` icons, and a cheat-sheet table of "idea -> icon" for common app actions (open, save, export, share, presets). |
| 36 | Docs | Content placed between `PanelSection`s in an inspector (a bare button row) is wider than the sections around it, because the section owns the inset. Easy to miss until someone looks. | Note in the cheat sheet that everything in an inspector goes inside a `PanelSection` (or give `PanelSection` an untitled form). |
| 37 | Bug | `GlassScope glass={false}` does not make a `Dialog` solid when window glass is on: `styles/glass.css` styles every `[data-slot="dialog-content"]` (and select, popover, sheet) under `html[data-glass-chrome]` with `!important`, so the solid branch of `DialogContent` still renders at 55% with blur. Text dialogs over a bright scene stay hard to read. nexis-lumen works around it with a `data-solid` attribute and an override in `styles.css`. | Scope the glass.css rule to glass surfaces only (a `data-glass-surface` attribute set by `GlassDialogContent` and friends), so the solid branch stays solid. Then remove the Lumen override. |

Fixed 2026-12-28: 27 (`devCsp` takes the app's port).

## nexis-canopy (canvas, 2026-12-28)

First app from the `canvas` template, scaffolded with `NEXIS_PATH`. `pnpm
install` and `pnpm verify` were clean apart from the `command-dynamic` warning
(28 under Stipple). `pnpm tauri dev` was not run.

| # | Kind | Issue | Suggested fix |
|---|---|---|---|
| 38 | Gap | No template fitted a zoomable canvas app. Fixed: the `canvas` template and `CanvasStage`. | Done |
| 39 | Bug | `SettingRow` goes to one column by the window's width, so in a `Sheet` (384px) on a wide window its label and control overlap. The `canvas` template works around it with `className="grid-cols-1"`. | Make the row follow its container (a container query) instead of `max-sm:`. |
| 40 | Test | The scaffold tests in `test/design-check.test.ts` skip on Windows, so a new template is only checked for real in CI. | Run them through Git Bash when it is present. |
| 41 | Bug | First desktop run, Windows 11: `GlassBackdrop` colours showed outside the four rounded corners. It is `position: fixed`, so the mask on `#root` does not clip it. Probably also what 33 saw. | Fixed in `styles/globals.css`: the backdrop gets the window radius. |
| 42 | Bug | Open. On Windows and Linux (`data-chrome="borderless"`) `#root` has an opaque `--background`, which paints over the backdrop (`z-index: -1`), so window glass shows no backdrop: only the corners of 41 gave it away. The browser gallery is not borderless, so it looks right there. | Make `#root` transparent while `data-glass-chrome` is set. It changes how every app with window glass looks, so decide by eye first; a canvas app may want `glassChrome="off"` or a plain backdrop. |
| 43 | Bug | Open. The Glass setting (Off, Clear, Regular, Frosted, Tinted) changes nothing in an app whose whole window is a canvas: it styles the window backdrop, which the canvas covers, while `GlassToolbar`, `GlassPanel` and `GlassSegmented` always use their own fill. A user picks Clear and sees no change. | Canopy gives floating glass a fill and blur per choice in `src/styles.css` (its "Glass" part). Move that into `styles/glass.css`, then into the other apps with glass over a scene. |

## nexis-hub (launcher, 2026-12-28)

| # | Kind | Issue | Fix in nexis-design |
|---|---|---|---|
| HUB-1 | Bug | `scripts/release.yml` attached one `desktop-<os>.tar.gz` per system instead of the installers, so a release had nothing a person could double-click and Hub found no installer. | Fixed in 0.7.5: it attaches the installers themselves. |
| HUB-2 | Bug | Open. `pnpm look` with no URL opens port 1420, but each app has its own port since #21. | Read the port from the app's `vite.config.ts`, or have `new-app.sh` write the URL into the `look` script. |
| HUB-3 | Bug | Open. On Windows without Playwright's Chromium, `pnpm look` fails and prints every folder on PATH. It works with `CHROMIUM` set to Edge. | Try the standard Edge and Chrome install paths in `bin/chromium-path.mjs`, and shorten the message. |
| HUB-4 | Minor | Open. A fresh app logs a 404 for `/favicon.ico`, which `pnpm look` counts as an error. | `<link rel="icon" href="data:," />` in the generated `index.html`. |
| HUB-5 | Gap | Open. The `launcher` template assumes the item runs inside the window. An app that opens other programs deletes the running view, the pause menu and the key bindings. | Say so in the template's header, or add a recipe. |
| HUB-6 | Look | Open. Covers drawn from `--chart-*` are grey in the default theme. Hub uses the `--terminal-ansi-*` hues. | Do the same in the template's `Art`. |
| HUB-7 | Gap | Open. Hub left the `launcher` template: its sidebar, cards and pages read as a game library. | For a launcher of programs, start from Hub's shelf (`src/app/Shelf.tsx`, `places.ts`). |
| HUB-8 | Look | Open. In light mode the glass (`--glass-base`) turns grey over a coloured background. Hub overrides it in `styles.css`. | Mix light glass from `--popover` in `globals.css`. |
| HUB-9 | Bug | The release template passed installers through artifact storage. For private repos that is small and shared by the account, so a full one failed Stipple's build at its last step. | Fixed: each system uploads to the draft release itself. |
| HUB-10 | Bug | `find … *.AppImage` also attached `linuxdeploy-*.AppImage`, Tauri's own tools, to Canopy's release. | Fixed: the template leaves them out. |

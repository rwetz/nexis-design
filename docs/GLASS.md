# Liquid glass

Glass is for things that float over imagery: a game, cover art, a hero, a
video, a canvas. Its backdrop bends at the rim, splits a little by colour
and catches light along its edge, in the theme's own colours. Over plain
app chrome (a list, a form, settings) it has nothing to bend, so the
ordinary components are used there instead. Rules: RULES R6.9 (where glass
goes) and R6.10 (window glass). Every component is live on the gallery's
**Glass** page (`pnpm dev`, then `#/glass`).

```tsx
import { GlassButton, GlassToolbar, GlassToolbarButton, LiquidGlass } from "@nexis/design";

<GlassToolbar aria-label="Edit"><GlassToolbarButton icon="brush" aria-label="Brush" active /></GlassToolbar>
<GlassButton variant="primary" icon="play" aria-label="Play" />
<LiquidGlass variant="regular" className="rounded-3xl p-4">Caption over art</LiquidGlass>
```

## The material

`LiquidGlass` is a surface; `useLiquidGlass(ref, options)` puts the same
material on an element of yours, and `glassClasses(variant)` gives its fill,
frost and edge. Shape it with a border radius: the bend and the rim light
follow it.

| Variant | What it is | Use it for |
|---|---|---|
| `default` | A light frost; it bends | controls: buttons, toolbars, segmented controls, a dock |
| `regular` | A heavy frost; bends only when asked | anything with text: panels, menus, popovers, sheets, cards' captions |
| `clear` | Barely frosted; bent at the rim | over pictures and video, where what's behind must show: a thumb, a lens, a play button over art |

Options: `frost` (blur, px), `saturate`, `bend`, `disabled`, and the optics
`depth`, `maxDepth`, `strength`, `dispersion`, `shine` (DEFAULT_OPTICS is
tuned; leave them unless the surface is a showpiece). `usePressLight()`
lights the glass under the pointer while pressed.

Every colour is a token in `globals.css`, from the active theme: `--glass`,
`--glass-active`, `--glass-clear`, `--glass-clear-active`, `--glass-edge`,
`--glass-selection`, `--glass-light`, `--glass-rim-shine`. Light mode's
glass is smoky (darker than the page), so it reads as a material over
bright art rather than a white wash.

## Which component, for which job

| Job | Component |
|---|---|
| An action over art | `GlassButton` (`variant` default, primary, destructive; `icon`) |
| Tools over a canvas or a game | `GlassToolbar`, `GlassToolbarButton`, `GlassToolbarSeparator` |
| One of a few views or modes | `GlassSegmented`; with icons over labels and counts, `GlassTabBar` |
| On or off | `GlassSwitch`, `GlassCheckbox` |
| One of a set | `GlassRadioGroup`, `GlassChip` (filters) |
| A level | `GlassSlider` (the thumb swells into a lens), `GlassKnob`, `GlassStepper` |
| Search or a field over art | `GlassField`; everything at once, `GlassSpotlight` |
| A right-click menu, with quick actions on top | `GlassContextMenu` (`…QuickActions`, `…Item`, `…Sub`) |
| A menu from a glass control | `GlassDropdownMenu`, `GlassPopover`, `GlassTooltipContent` |
| A blocking question or task | `GlassDialog`; from the bottom or the side, `GlassSheetContent`; a list of actions, `GlassActionSheet` |
| Something happened | `GlassNotification`; a level as it changes, `GlassHud` |
| Work in progress | `GlassProgress` (known or not), `GlassSpinner` |
| Launchers over a desktop or a game | `GlassDock` |
| Getting around over a hero or a canvas | `GlassSidebar`, `GlassTabBar`, `GlassBreadcrumb`, `GlassPageControl` |
| A player | `GlassNowPlaying` |
| A picture with a title | `GlassCard`, with a `GlassBadge` on it |
| More in place | `GlassAccordion` |
| A decorative pane over art | `ReededGlass`, `GlassBlock`, `FrostedGlass` |

## Textured glass

`ReededGlass`, `GlassBlock` and `FrostedGlass` (or `TexturedGlass
texture=…`, `useTexturedGlass`) bend across the whole pane, the way the
architectural glass does: reeded ribs show a squeezed, flipped slice each;
a glass block is a pillow lens with ripples, a bevel and mortar; frosted is
a heavy, milky blur with a fine grain. They were tuned against photographs
of each. Knobs: `pitch` (rib or block size, fitted so whole ones fill the
pane), `strength`, `dispersion`, `smear`, `ripple`, `frost`, `saturate`.
They are decoration: one per screen, and never under text directly (put a
`GlassBadge` or a `regular` pane on top).

## Window glass (glass chrome)

The whole window as glass: `useTheme().glassChrome` is `off`, `clear`,
`regular`, `frosted` or `tinted`. On, the shell (the template's root,
marked `data-app-shell`) becomes a translucent sheet over
`<GlassBackdrop>`; the title bar, sidebar and status bar join that sheet
with lit hairlines; and the ordinary components turn to liquid glass on
their own (RULES R6.17): `Button`, `Switch`, `Checkbox`, `Slider`, the
dropdown and context menus, popovers, tooltips, dialogs and sheets. A select
or a hover card, which has no liquid twin, frosts. Cards stay solid, so data
reads as it did.

The user decides: with window glass off, every one of them is ordinary
again. `<GlassScope glass={false}>` keeps a region ordinary while glass is on
(an editor, a log, a long form); `<GlassScope glass>` turns it on over a
scene the app draws itself. The body of a glass dialog, sheet or popover is
ordinary (one layer of glass), its footer glass; `DataTable`, `Calendar`,
`ColorPicker`, `KeybindTable` and `InputGroup` keep their controls ordinary. Every template carries `data-app-shell` and a
`<GlassBackdrop />` (drawn only while window glass is on).

- **Scaffold with it on:** `scripts/new-app.sh nexis-<thing> <template>
  --glass regular` sets `defaultGlassChrome` on the app's `ThemeProvider`.
  The user can still change or turn it off in Settings, Glass.
- **The backdrop:** `<GlassBackdrop kind="mesh" />` (the theme's six hues,
  soft; the default), `kind="bloom"` (soft blobs), or `kind="image"
  src={…}` (blurred).
- **An app shell of your own** marks its root `data-app-shell` and renders
  `<GlassBackdrop />` inside it.
- The shell never takes a `backdrop-filter` (it would blind every glass
  surface inside it); the backdrop is soft already.

| App | Window glass |
|---|---|
| Media, launchers, players, galleries, a creative tool's canvas chrome | `regular` or `frosted` |
| Showcase, onboarding, a wizard, a lock or splash screen | `clear` or `regular` |
| Dashboards and monitors | `off`, or `tinted` if the user asks for glass |
| Editors, IDEs, consoles, data-dense tables | `off` (dense text wants a still, opaque ground) |

## The Glass setting

`useTheme().glassTint` (0 … 1) moves every glass surface toward opaque,
like the OS's own Clear / Tinted choice: it sets `--glass-user-tint`, and
`globals.css` mixes the glass fills toward the popover by that much.
Settings shows it as `<GlassTintControl />` under Appearance, beside
Interface size (with the window glass choice); the settings template has
it. Stored under `<storageKey>:glass-tint`. Reduced transparency (the OS
setting), high contrast and Linux take glass to nearly opaque whatever it
says.

## Engines

| | Windows (WebView2) | macOS (WKWebView) | Linux (WebKitGTK) |
|---|---|---|---|
| Fill, frost, rim light, press light | yes | yes | no blur; nearly opaque |
| The bend, dispersion, textured glass's bend | yes | no: a frosted pane, the pattern painted on | no |

The bend is an SVG filter named in `backdrop-filter`. WebKit can't take
`url()` there, so it is only added where `refractsBackdrop()` says so;
everywhere else the surface keeps its frost and rim, and must read without
the bend. Linux drops backdrop filters (WebKitGTK repaints them on every
scroll). High contrast takes the bend and the rim light off.

## How it's built

`src/lib/liquid-glass.ts` (the optics are ported from Glisse,
github.com/0kzh/glisse, MIT, which follows kube.io's write-up; only the
math and the filter graph are taken): for a rounded rectangle of a given
size it draws the pull across, the pull down and the rim's light as small
grey maps, and builds an SVG filter that displaces the backdrop by them,
once per colour at slightly different strengths. Filters are shared by
every surface of the same size and released when the last one goes. The
rim light is painted (`rimLayers`) as the surface's background images, so
frost never blurs it and every webview shows it: four corners and edges that
stretch only along their length, so a surface that changes size keeps a true
rim without a redraw. The bend is refit at once when the size changes, then at
most every 120 ms while it keeps changing (`watchSize`). `src/lib/glass-textures.ts`
does the same for reeded and block, with maps that repeat per rib or cell,
and a fine noise for frosted. `src/styles/glass.css` holds window glass and
the user's setting.

Things it learned the hard way:

- **Every bending surface is filtered again on every frame that changes
  what is under it**, and the cost grows with its area and the screen's
  pixel density. Twelve bending captions over a gallery held BibleLM's
  Gallery to about 31 fps at 1.5x density, idle and scrolling; without the
  bend, 60. Bend controls, not panels with text (`GlassCard`'s caption no
  longer bends), and keep endless animations (a looping underline, a
  shimmer) off pages with glass: one forces a new frame, and every bend
  with it, all the time.
- **A large panel does not bend.** `GlassPanel` stops bending past
  `PANEL_BEND_LIMIT` (`bendLimit` on any glass surface): what it costs grows
  with the area, what it shows does not.
- **Fit surfaces together.** `useLiquidGlass` measures every surface that
  mounts in one commit before writing any; a measure after a write lays the
  page out again, once per surface.
- **A fading ancestor cuts glass off from its backdrop.** An element with
  opacity under 1 is its own backdrop root, so menus and dialogs scale on
  the positioner (a transform is fine) and fade only the glass panel inside.
- **No `mix-blend-mode` near glass.** A blending sibling puts the surface in
  its own render pass, and Chromium's backdrop filter then sees nothing.
- **Greys, not red and green.** Chromium's wide-gamut colour conversion
  shifts a red/green displacement map; a grey comes through unchanged, so
  each direction gets its own map.

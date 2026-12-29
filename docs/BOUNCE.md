# Bounce: the Canopy feel

**Status: wanted as the default for every Nexis app, not built into the package
yet.** Ryan's words on 2026-12-28, after using Canopy: "I'd love to make it default
for Nexis apps, I absolutely love the UI on Canopy." Until it lands, the rules in
RULES §8 stand for other apps. Canopy is the reference: run it and copy from it.

## The feel

One soft overshoot on everything that is pressed, opened or moved: it goes a little
past where it is going, then settles. Closing is quick and does not bounce. Things
that move between places travel there; they never vanish and reappear. Live data
does not bounce, unless the app is about it (Canopy's sound line).

## The values

| What | Value | In Canopy |
|---|---|---|
| Panels and bars opening, text swapping | spring, stiffness 420, damping 21 (`BOUNCE`) | `src/bounce.tsx` |
| Larger things: a docked card, a resize | spring, stiffness 260, damping 19 (`SOFT`) | `src/bounce.tsx` |
| The same feel in CSS | `--bounce`, a `linear()` curve peaking at 1.23 | `src/styles.css` |
| A panel in | from scale 0.8 and 18px lower | `Pop` |
| A panel out | to scale 0.85 and clear, 130ms | `Pop` |
| Control, pointer over | scale 1.035, 620ms | `src/styles.css` |
| Control, pressed | scale 0.92, 90ms in, springs back | `src/styles.css` |
| Icon in a hovered button | turns -9 degrees, scale 1.14, 700ms | `src/styles.css` |
| Dialogs, popovers, selects opening | from scale 0.86, 560ms | `src/styles.css` |
| List rows arriving | up 14px from scale 0.94, 640ms, 35ms apart, 12 at most | `.canopy-rise` |
| Dragging | scale 1.05, leans up to 7 degrees with speed (stiffness 320, damping 14) | `src/Card.tsx` |
| Letting go | keeps the speed of the throw, springs to the nearest place | `src/Card.tsx` |

## What went with it

Part of why the interface feels good, and worth keeping together:

- **The room rearranges.** Move the playing card to a corner and the other panels
  spring to the free side; the toolbar slides over (`src/App.tsx`).
- **Drop targets show while dragging**, and the nearest one lights up.
- **Flat, bright content under quiet glass.** Colour belongs to the content.
- **Dark by default.**

## Learned the hard way

- Do not fade glass in: glass inside a half-clear parent loses its backdrop. Scale
  and move it, and fade only on the way out.
- Dragging and layout moves need `LazyMotion features={domMax}`; the package's
  rule says `domAnimation`.
- After a drag, swallow the click, or letting go presses what is underneath.
- Reduced motion: `<MotionConfig reducedMotion="user">` for motion, a
  `prefers-reduced-motion: no-preference` query around the CSS. Things then just
  appear.

## To make it the default

1. **Settle the rules it overturns:** R8.1 ("Nothing pops"), R8.3 (`--ease-spring`
   never on controls or chrome), and `domAnimation` in AGENTS.md §2. Decide what
   stays calm: probably tables, editors, terminals and long lists.
2. **Use the curve that exists.** `--ease-spring` in `globals.css` is nearly the same
   as `--bounce`. Keep one. Put `BOUNCE` and `SOFT` in `src/lib/motion.ts`.
3. **Move the CSS into the package** and `Pop` into a component. Glass controls
   already have a spring of their own, so replace it rather than stack on it.
4. **Templates and scaffold** in the same change, so new apps start with it.
5. **Look at it in a dense app** (Nexis, Atlas) before releasing: a busy tool may
   want less than Canopy. Then `CHANGES.md` with **Apps must** and **Apps adopt**,
   and each app on its own branch.
6. **Delete Canopy's copy** when it takes the release.

# Comparative versioning

How a design change to a component is proposed in Nexis and the apps on it:
**two real versions of each component, side by side on one page, one marked
as the proposer's pick with a line on why.** The user chooses; nobody argues
a single take in prose. Named by the user on 2026-12-08 and first run in
BibleLM (glass, 11 pairs). This is a working method, still open for
discussion (see the end).

## Why

A design choice is easier to judge looking at both than reading about one.
A single proposal invites a yes or a list of tweaks; a pair invites a choice,
and the choice says more about what the user wants than any brief. Building
both also keeps the proposer honest: a weak B shows up on the page.

## The page

- **One HTML page per round**, served by the app's dev server and never built
  into the app. In BibleLM: `compare.html` at the root, `src/compare/main.tsx`
  (the app's `ThemeProvider`, fonts and themes, its own `storageKey` so the
  page never touches the user's settings) and `src/compare/ComparePage.tsx`.
  Open it at `/compare.html` under `pnpm dev`.
- **Real components, not mockups.** Each version is the component that would
  ship, in the app's own source (BibleLM: `src/glass/`), so the winner is
  wired in without a rewrite. The loser can be deleted or kept for later.
- **The app's real content.** Real art behind glass, real titles, real
  counts. A pair judged over placeholder grey is judged on nothing.
- **Each pair says:** a number, the component, where it goes, A and B each
  with a one-line note on what it is, the pick ringed and marked, and a
  "Why A." line under them. Actions do nothing but say what they would do
  (a small toast), so the page needs no app state.
- **Theme switch on the page**, so each pair is seen in light and dark.
- **The page must scroll.** The package's base CSS holds the body still
  (`overflow: hidden`, since an app scrolls in its panes), so a page of pairs
  needs `html, body { height: auto; overflow: visible auto; }` in its own
  stylesheet (APP-FINDINGS BibleLM 11).
- **Also list what was not compared, and why**, at the end of the page, so a
  missing component reads as a decision, not an oversight.

## Recording the choice

The plan doc for the change gets a table with both the pick and the choice:

| # | Component | A | B | Preferred | Chosen |
|---|---|---|---|---|---|
| 8 | The palette | `SpotlightPalette` | today's `Palette` | B (keep today's) | **A** |

Then the chosen versions are wired into the app, each step ticked with an
"as built" note, and the CHANGELOG says which version went in.

## What the first round taught

BibleLM glass, 2026-12-08: the user took the pick on 10 of 11 pairs.

- **Don't make "keep what exists" the pick when the user has asked for the
  new thing.** The one pair overridden was the palette, where the pick was
  "keep today's non-glass palette". The user had asked for glass; offer
  today's version as the B, not the pick.
- **A chosen version can still be wrong in use.** The kit's `GlassSpotlight`
  won its pair on looks, then in the app it listed every command for "t"
  (no ranking) and smeared its rim as it grew while typing (APP-FINDINGS
  BibleLM 12 and 13). A pair on the page is seen still; say in the note what
  a version does when used (typed into, resized, filled with 200 items), or
  make the page let you use it.
- **Pairs over the app's art found real problems early**, such as glass over
  fine engraving line work bending it (BibleLM's Atlas shelf).

## Open questions (for the next discussion)

- A **"neither"** answer per pair, with a line on what is missing.
- **Pairs that differ on one axis only** (placement, or material, not both),
  so a choice says which axis mattered.
- Whether the **Chosen** column belongs in a shared template for plan docs.
- Whether the comparison page should be a **kit template** (a
  `ComparisonPage` and `Pair` in the package), so every app runs a round the
  same way.
- How to show **behaviour**, not just looks: a "try it" mode per pair, or a
  short recording.

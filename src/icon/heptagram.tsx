// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * The Nexis heptagram drawn as an icon: registry art, reached as
 * `<Icon name="nexis" />` or `<Icon name="nexis-woven" />`, so it takes the
 * size scale, `active` and `IconWeightProvider` like a Phosphor glyph.
 *
 * Both are the brand's {7/2} heptagram, point down, on Phosphor's 256 grid
 * with Phosphor's strokes (thin 8, light 12, regular 16, bold 24) and round
 * joins, so they sit in a row of vendor icons without looking pasted in.
 *
 * - `nexis`: the star as one line. Reads down to 12px; the glyph for chrome,
 *   menus and anywhere the mark sits beside text.
 * - `nexis-woven`: the same star with the brand's over-under weave, each
 *   line passing over the next and under the one before. Needs room for the
 *   gaps: 20px and up.
 *
 * `fill` is the solid form (the star's silhouette for `nexis`, the brand
 * mark itself for `nexis-woven`), which is what `active` swaps to.
 * `duotone` lays the line over the silhouette at 20%. The full brand mark
 * for a title bar or splash is `NexisMark`, not these.
 *
 * Which form goes where, and what the mark may never stand in for, is
 * RULES R17.5.
 */

import * as React from "react";
import type { ArtProps } from "./icon";

const STROKE = { thin: 8, light: 12, regular: 16, bold: 24 } as const;

// Centre and radius of the stroke's centre line, fitted so the outer edge of
// a regular stroke spans 24 to 232 like Phosphor's own glyphs.
const CX = 128;
const CY = 122.5;
const R = 100;

const round = (n: number) => Math.round(n * 100) / 100;

/** The seven points, clockwise from the bottom one. */
const POINTS = Array.from({ length: 7 }, (_, k) => {
  const a = Math.PI / 2 + (k * 2 * Math.PI) / 7;
  return [round(CX + R * Math.cos(a)), round(CY + R * Math.sin(a))] as const;
});

/** The seven lines of the {7/2} star: point k to point k + 2. */
const EDGES = POINTS.map((_, k) => [POINTS[k]!, POINTS[(k + 2) % 7]!] as const);

const STAR = `M${[0, 2, 4, 6, 1, 3, 5].map((k) => POINTS[k]!.join(",")).join("L")}Z`;

// The brand mark (NexisMark) on the 1024 grid; a quarter of it fills the
// 256 grid edge to edge, 24 to 232, the same box as the line versions.
const MARK =
  "M324.54 100.98l187.45 90.3l187.38-90.27c7.11 29.43 13.57 58.99 20.3 88.5L741.9 287l-75.91-36.61c-4.02-1.94-4.08-6.89-5.02-11.08c-2.07-9.24-6.17-32-9.57-39.41L512 267.05L372.61 199.9c-5.19 11.35-7.76 35.71-12.3 49.39l-78.22 37.72Zm93.2 135.83l78.63 37.88L197.42 418.71L229 458.36l-19.44 85.05L90.71 394.35Zm188.48 .01L933.29 394.35L814.4 543.47l-19.37-85.13l31.55-39.64L527.63 274.71ZM332.84 368.27c-.08 5.31-.84 6.49-1.94 11.08c-5.59 23.3-10.57 46.82-15.91 70.17L259.67 691.77l50.68 .01l54.53 68.39l-190.63-.01l63.04-276.9c2.58-11.34 5.24-22.72 7.82-34.08c2.94-12.97 7.85-30.35 9.47-43.02c5.86-2.5 11.61-5.34 17.29-8.17c19.59-9.75 42.22-19.07 60.97-29.72Zm358.32 .34l78.22 37.7c1.99 13.53 6.73 30.98 9.89 44.72c22.06 95.8 42.9 191.96 65.69 287.61c.58 2.44 4.06 16.35 4.06 17.7c0 2.98 1.33 3.82-3.14 3.82l-186.76 .01l54.53-68.39h51.31c-2.71-6.83-3.84-14.24-5.54-21.36c-23.09-96.78-43.14-194.23-66.3-290.98c-1.07-4.46-1.82-5.7-1.96-10.83ZM305.56 554.38L511.99 813.32L718.38 554.46c3.56 8.31 8.23 33.2 10.55 43.46c2.29 10.15 6.11 32.06 9.72 40.58L512 922.8L285.28 638.42c3.39-7.59 8.4-33.47 10.59-43.13c2.47-10.93 5.88-31.38 9.69-40.91Zm127.02 137.4H591.44l-54.53 68.38H487.08Z";

function Frame({ size = "1em", weight: _weight, children, ...props }: ArtProps & { children: React.ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 256 256" fill="currentColor" {...props}>
      {children}
    </svg>
  );
}

const line = (sw: number) =>
  ({ fill: "none", stroke: "currentColor", strokeWidth: sw, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

/** The heptagram as one line. */
export function HeptagramArt(props: ArtProps) {
  const weight = props.weight ?? "regular";
  if (weight === "fill") {
    return (
      <Frame {...props}>
        <path d={STAR} {...line(STROKE.regular)} fill="currentColor" />
      </Frame>
    );
  }
  const sw = weight === "duotone" ? STROKE.regular : STROKE[weight];
  return (
    <Frame {...props}>
      {weight === "duotone" && <path d={STAR} opacity={0.2} />}
      <path d={STAR} {...line(sw)} />
    </Frame>
  );
}

/**
 * The heptagram woven: line k is cut where line k - 1 crosses over it. Each
 * line of a {7/2} star crosses exactly two others, its neighbours k - 1 and
 * k + 1, so "over the next, under the one before" alternates all the way
 * round, as the brand mark does.
 */
export function HeptagramWovenArt(props: ArtProps) {
  const weight = props.weight ?? "regular";
  const id = React.useId().replace(/:/g, "");
  if (weight === "fill") {
    return (
      <Frame {...props}>
        <path d={MARK} transform="scale(0.25)" fillRule="evenodd" />
      </Frame>
    );
  }
  const sw = weight === "duotone" ? STROKE.regular : STROKE[weight];
  // The gap each side of the line passing over: about 0.4 of a stroke, the
  // brand mark's proportion, and never under 6 so it still opens at 20px.
  const cut = sw + 2 * Math.max(6, sw * 0.4);
  return (
    <Frame {...props}>
      <defs>
        {EDGES.map((_, k) => {
          const [a, b] = EDGES[(k + 6) % 7]!;
          return (
            <mask key={k} id={`${id}-${k}`} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
              <rect width="256" height="256" fill="white" />
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="black" strokeWidth={cut} strokeLinecap="butt" />
            </mask>
          );
        })}
      </defs>
      {weight === "duotone" && <path d={STAR} opacity={0.2} />}
      {EDGES.map(([a, b], k) => (
        <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...line(sw)} mask={`url(#${id}-${k})`} />
      ))}
    </Frame>
  );
}

// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

import { cn } from "../../lib/utils";
import { useTheme } from "../../theme/ThemeProvider";

export type GlassBackdropKind = "mesh" | "bloom" | "image";

export type GlassBackdropProps = {
  /** `mesh` (the theme's six hues, soft), `bloom` (soft blobs), or `image` (`src`, blurred). */
  kind?: GlassBackdropKind;
  src?: string;
  /** Draw it even while glass chrome is off (a page that is glass on its own). */
  always?: boolean;
  className?: string;
};

const BLOOMS = [
  { hue: "magenta", style: { top: "-15%", left: "-10%", width: "55%", height: "60%" } },
  { hue: "cyan", style: { top: "5%", right: "-10%", width: "45%", height: "55%" } },
  { hue: "yellow", style: { bottom: "-20%", right: "10%", width: "55%", height: "55%" } },
  { hue: "blue", style: { bottom: "-10%", left: "5%", width: "40%", height: "45%" } },
] as const;

/**
 * What a glass shell sits on (docs/GLASS.md): a fixed layer behind the
 * whole window, drawn in the theme's own hues, so glass chrome has
 * something to be glass over. Renders nothing while glass chrome is off,
 * so every template carries one and costs nothing until it's turned on.
 */
export function GlassBackdrop({ kind = "mesh", src, always = false, className }: GlassBackdropProps) {
  const { glassChrome } = useTheme();
  if (glassChrome === "off" && !always) return null;
  return (
    <div aria-hidden data-slot="glass-backdrop" data-kind={kind} className={cn("nexis-glass-backdrop", className)}>
      {kind === "bloom" &&
        BLOOMS.map((b) => <span key={b.hue} style={{ ...b.style, background: `var(--terminal-ansi-${b.hue})` }} />)}
      {kind === "image" && src && <img src={src} alt="" />}
    </div>
  );
}

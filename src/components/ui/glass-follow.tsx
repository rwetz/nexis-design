// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * The ordinary components follow the user's Glass setting (RULES R6.17).
 * With window glass on, `Button`, `Switch`, `Slider`, `Checkbox`, the menus,
 * popovers, tooltips, dialogs and sheets render as liquid glass; with it off
 * they are the ordinary components. An app writes `Slider` once and the user
 * decides.
 *
 * `GlassScope` overrides the setting for what it wraps: `glass={false}` keeps
 * a reading or typing pane, an editor or a table ordinary while the rest of
 * the window is glass; `glass` turns glass on where an app draws a scene of
 * its own behind its chrome without window glass (R6.9).
 */
import * as React from "react";
import { useGlassChromeSetting } from "../../theme/ThemeProvider";

type Scope = "auto" | "on" | "off";

const GlassScopeContext = React.createContext<Scope>("auto");

/** Turns following off (`glass={false}`) or on (`glass`) for everything inside. */
export function GlassScope({ glass = true, children }: { glass?: boolean; children?: React.ReactNode }) {
  return <GlassScopeContext.Provider value={glass ? "on" : "off"}>{children}</GlassScopeContext.Provider>;
}

/** Hands the decision back to the user's setting, under a scope that had fixed it. */
export function GlassScopeAuto({ children }: { children?: React.ReactNode }) {
  return <GlassScopeContext.Provider value="auto">{children}</GlassScopeContext.Provider>;
}

// Outside a ThemeProvider (an app with a theme engine of its own, R6.15) the
// setting is read from `data-glass-chrome` on <html>, which that engine sets.
function subscribe(onChange: () => void) {
  if (typeof MutationObserver === "undefined") return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-glass-chrome"] });
  return () => observer.disconnect();
}
const attributeOn = () => {
  const value = document.documentElement.getAttribute("data-glass-chrome");
  return value !== null && value !== "off";
};
const serverOff = () => false;

/** Whether an ordinary component renders as glass here. */
export function useGlassFollow(): boolean {
  const scope = React.useContext(GlassScopeContext);
  const setting = useGlassChromeSetting();
  const attribute = React.useSyncExternalStore(subscribe, attributeOn, serverOff);
  if (scope === "on") return true;
  if (scope === "off") return false;
  return setting === undefined ? attribute : setting !== "off";
}

const GlassSurfaceContext = React.createContext(false);

/**
 * The body of a glass surface: what sits on it stays ordinary, one layer of
 * glass (R6.12). `GlassBelongs` inside it (a dialog's footer) is part of the
 * surface and follows again.
 */
export function GlassBody({ children }: { children?: React.ReactNode }) {
  return (
    <GlassSurfaceContext.Provider value>
      <GlassScope glass={false}>{children}</GlassScope>
    </GlassSurfaceContext.Provider>
  );
}

/** Controls that belong to the glass surface they sit on, such as a dialog's footer buttons. */
export function GlassBelongs({ children }: { children?: React.ReactNode }) {
  const onSurface = React.useContext(GlassSurfaceContext);
  return onSurface ? <GlassScope glass>{children}</GlassScope> : <>{children}</>;
}

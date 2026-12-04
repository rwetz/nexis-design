// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * The family's theme engine, as a provider.
 *
 * Tracks Nexis's `modules/theme/ThemeProvider.tsx` feature for feature —
 * theme id + light/dark/system mode, high contrast on top of any theme, the
 * interface scale (RULES R2), the palette epoch for canvas readers,
 * and the View Transition crossfade — with one difference: Nexis persists
 * through its own settings store, which no other app has. Here persistence is
 * `localStorage` under `storageKey`, and an app that keeps preferences
 * somewhere else passes the values in as props and listens on `onChange`.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { IS_LINUX } from "../lib/platform";
import { applyTheme, clearTheme } from "./applyTheme";
import {
  autoInterfaceScale,
  clampInterfaceAdjust,
  type InterfaceScale,
  type InterfaceSize,
  parseInterfaceAdjust,
  parseInterfaceSize,
  resolveInterfaceScale,
  stepInterfaceAdjust,
  stepInterfaceScale,
} from "./interfaceScale";
import { getBuiltinTheme, getDefaultTheme, migrateThemeId } from "./themes";
import { DEFAULT_THEME_ID, type Theme } from "./types";

export type { Theme };
export type ThemeModePref = "light" | "dark" | "system";
export type ContrastPref = "system" | "standard" | "high";

export function isContrastPref(v: unknown): v is ContrastPref {
  return v === "system" || v === "standard" || v === "high";
}

function isModePref(v: unknown): v is ThemeModePref {
  return v === "light" || v === "dark" || v === "system";
}

/**
 * Run a theme-changing state update inside a View Transition so the whole
 * window crossfades between palettes instead of hard-cutting.
 *
 * Disabled on Linux: WebKitGTK's view-transition path captures a full-page
 * GPU snapshot, which on the NVIDIA proprietary driver kills the web process
 * — the window dies on every theme switch. The crossfade is cosmetic, so
 * Linux gets an instant swap. See docs/PITFALLS.md §3.
 */
let pendingTransition: (() => void)[] | null = null;

function withViewTransition(mutate: () => void): void {
  type Transition = { ready?: Promise<unknown>; finished?: Promise<unknown>; updateCallbackDone?: Promise<unknown> };
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => Transition | undefined;
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || IS_LINUX || typeof doc.startViewTransition !== "function") {
    mutate();
    return;
  }
  // Changes made in the same tick (a scheme sets theme and mode together)
  // share one transition. Two would abort each other: the browser skips the
  // first and rejects its promises ("Transition was skipped"), which BibleLM
  // logged on every scheme change (APP-FINDINGS 11).
  if (pendingTransition) {
    pendingTransition.push(mutate);
    return;
  }
  const batch = [mutate];
  pendingTransition = batch;
  const run = () => {
    pendingTransition = null;
    flushSync(() => batch.forEach((m) => m()));
  };
  let t: Transition | undefined;
  try {
    t = doc.startViewTransition(run);
  } catch {
    run();
    return;
  }
  // The crossfade is cosmetic: a skipped or interrupted one is not an error.
  const ignore = () => {};
  t?.ready?.catch(ignore);
  t?.finished?.catch(ignore);
  t?.updateCallbackDone?.catch(ignore);
}

const SYSTEM_CONTRAST_QUERY = "(prefers-contrast: more)";
const SYSTEM_FORCED_QUERY = "(forced-colors: active)";

function readSystemHighContrast(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return (
    window.matchMedia(SYSTEM_CONTRAST_QUERY).matches ||
    window.matchMedia(SYSTEM_FORCED_QUERY).matches
  );
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode, quota — the preference just does not persist */
  }
}

/**
 * Glass chrome (docs/GLASS.md): the whole window as glass. Off is the
 * ordinary opaque shell; the rest make the shell a translucent sheet over
 * a backdrop and the overlays real blurred glass, from clear to tinted.
 */
export const GLASS_CHROMES = ["off", "clear", "regular", "frosted", "tinted"] as const;
export type GlassChrome = (typeof GLASS_CHROMES)[number];
export function isGlassChrome(v: unknown): v is GlassChrome {
  return (GLASS_CHROMES as readonly unknown[]).includes(v);
}

/** Glass tint, 0 … 1, rounded to a percent. */
export function clampGlassTint(v: number): number {
  return Math.round(Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0)) * 100) / 100;
}

/** Parses a stored glass tint; anything unreadable is 0 (clear, as designed). */
export function parseGlassTint(v: string | null): number {
  if (v === null || v.trim() === "") return 0;
  return clampGlassTint(Number(v));
}

export type ThemePrefs = {
  mode: ThemeModePref;
  themeId: string;
  contrast: ContrastPref;
  interfaceSize: InterfaceSize;
  /** The multiplier on Auto (1 when absent, for prefs written before 0.5). */
  interfaceAdjust?: number;
  /** Glass, 0 clear (as designed) … 1 fully tinted (0 when absent). */
  glassTint?: number;
  /** Glass chrome ("off" when absent). */
  glassChrome?: GlassChrome;
};

type ThemeProviderProps = {
  children: React.ReactNode;
  /** Mode on first launch, before anything is stored. */
  defaultMode?: ThemeModePref;
  /** Theme on first launch. */
  defaultThemeId?: string;
  /**
   * Prefix for the localStorage keys. Give each app its own so two apps
   * served from one origin in development do not share a theme.
   */
  storageKey?: string;
  /** User themes (e.g. loaded from `.nexis-theme` files) to resolve ids against. */
  customThemes?: Theme[];
  /** Called after any preference changes, for apps that persist elsewhere. */
  onChange?: (prefs: ThemePrefs) => void;
  /**
   * Ctrl/Cmd += / - / 0 step the interface size and reset it to Auto
   * (RULES R2.3). Turn off only if the app binds those keys to something
   * that must win, and offer the setting anyway.
   */
  interfaceShortcuts?: boolean;
  /**
   * Glass chrome before the user picks one: "off" (the default), or a
   * material for an app scaffolded with `--glass` (docs/GLASS.md).
   */
  defaultGlassChrome?: GlassChrome;
};

export type ThemeProviderState = {
  mode: ThemeModePref;
  resolvedMode: "dark" | "light";
  themeId: string;
  theme: Theme;
  contrast: ContrastPref;
  /** High contrast is in effect (the preference, or the OS under "system"). */
  highContrast: boolean;
  customThemes: Theme[];
  /**
   * Bumped once the theme's CSS variables are actually on the document.
   *
   * Redundant for anything styled in CSS. It exists for consumers that read
   * colours back out through a computed-style probe because their target
   * cannot see custom properties — a `<canvas>`, a WebGL terminal. The theme
   * id changes during the render that requests a new theme, while the
   * variables only land in an effect afterwards; probing on the id reads the
   * previous palette. Key on this instead.
   */
  paletteEpoch: number;
  setMode: (mode: ThemeModePref) => void;
  setThemeId: (id: string) => void;
  setContrast: (contrast: ContrastPref) => void;
  /** The user's interface size: Auto (fits the window) or a fixed scale. */
  interfaceSize: InterfaceSize;
  /** The scale in effect now: Auto times the adjustment, or the fixed size. */
  interfaceScale: InterfaceScale;
  /** What Auto would pick for this window, before the adjustment. */
  interfaceAutoScale: InterfaceScale;
  /** The user's multiplier on Auto (1 is none, 0.75 to 1.5). */
  interfaceAdjust: number;
  setInterfaceSize: (size: InterfaceSize) => void;
  setInterfaceAdjust: (adjust: number) => void;
  /**
   * Glass (docs/GLASS.md): 0 shows every glass surface as designed (clear),
   * 1 tints them all fully. Like the OS's own Clear / Tinted choice.
   */
  glassTint: number;
  setGlassTint: (tint: number) => void;
  /** The whole window as glass, or off (docs/GLASS.md). */
  glassChrome: GlassChrome;
  setGlassChrome: (chrome: GlassChrome) => void;
};

const ThemeProviderContext = createContext<ThemeProviderState | null>(null);

/**
 * The keys 0.1.x used (inherited from nexis-atlas). Read as a fallback so an
 * app upgrading keeps its users' theme; never written.
 */
const LEGACY_MODE_KEY = "atlas-ui-theme-shadow";
const LEGACY_THEME_KEY = "atlas-ui-theme-id-shadow";

export function ThemeProvider({
  children,
  defaultMode = "system",
  defaultThemeId = DEFAULT_THEME_ID,
  storageKey = "nexis-design",
  customThemes = [],
  onChange,
  interfaceShortcuts = true,
  defaultGlassChrome = "off",
}: ThemeProviderProps) {
  const K = {
    mode: `${storageKey}:mode`,
    theme: `${storageKey}:theme`,
    contrast: `${storageKey}:contrast`,
    size: `${storageKey}:ui-size`,
    adjust: `${storageKey}:ui-adjust`,
    glass: `${storageKey}:glass-tint`,
    chrome: `${storageKey}:glass-chrome`,
  };

  const [mode, setModeState] = useState<ThemeModePref>(() => {
    const v = read(K.mode) ?? read(LEGACY_MODE_KEY);
    return isModePref(v) ? v : defaultMode;
  });
  const [themeId, setThemeIdState] = useState<string>(() =>
    migrateThemeId(read(K.theme) ?? read(LEGACY_THEME_KEY) ?? defaultThemeId),
  );
  const [contrast, setContrastState] = useState<ContrastPref>(() => {
    const v = read(K.contrast);
    return isContrastPref(v) ? v : "system";
  });
  const [systemHighContrast, setSystemHighContrast] = useState(readSystemHighContrast);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window === "undefined"
      ? true
      : window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [paletteEpoch, setPaletteEpoch] = useState(0);
  const [interfaceSize, setInterfaceSizeState] = useState<InterfaceSize>(() => parseInterfaceSize(read(K.size)));
  const [glassChrome, setGlassChromeState] = useState<GlassChrome>(() => {
    const v = read(K.chrome);
    return isGlassChrome(v) ? v : defaultGlassChrome;
  });
  const [glassTint, setGlassTintState] = useState<number>(() => parseGlassTint(read(K.glass)));
  const [interfaceAdjust, setInterfaceAdjustState] = useState<number>(() => parseInterfaceAdjust(read(K.adjust)));
  const [autoScale, setAutoScale] = useState<InterfaceScale>(() =>
    typeof window === "undefined" ? 1 : autoInterfaceScale(window.innerWidth, window.innerHeight),
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onSystem);
    return () => mq.removeEventListener("change", onSystem);
  }, []);

  // macOS "Increase contrast" and Windows high-contrast themes, live.
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const a = window.matchMedia(SYSTEM_CONTRAST_QUERY);
    const b = window.matchMedia(SYSTEM_FORCED_QUERY);
    const update = () => setSystemHighContrast(readSystemHighContrast());
    a.addEventListener("change", update);
    b.addEventListener("change", update);
    return () => {
      a.removeEventListener("change", update);
      b.removeEventListener("change", update);
    };
  }, []);

  const resolvedMode: "dark" | "light" =
    mode === "system" ? (systemDark ? "dark" : "light") : mode;

  const theme = useMemo(
    () =>
      customThemes.find((t) => t.id === themeId) ??
      getBuiltinTheme(themeId) ??
      getDefaultTheme(),
    [customThemes, themeId],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolvedMode);
    root.style.colorScheme = resolvedMode;
  }, [resolvedMode]);

  useEffect(() => {
    // The default theme has no colours of its own — globals.css supplies
    // them — so it is the absence of a theme, not an application of one.
    if (theme.id === DEFAULT_THEME_ID) clearTheme();
    else applyTheme(theme, resolvedMode);
    document.documentElement.dataset.theme = theme.id;
    // Strictly after applyTheme: the epoch promises the variables are there.
    setPaletteEpoch((n) => n + 1);
  }, [theme, resolvedMode]);

  // High contrast is an attribute, not variables: themes write their palette
  // as *inline* custom properties on <html>, which no stylesheet rule on
  // :root can beat. globals.css re-declares the tokens on <body> under this
  // attribute, and everything (portals included) inherits from <body>.
  const highContrast = contrast === "high" || (contrast === "system" && systemHighContrast);
  useEffect(() => {
    if (!highContrast) return;
    const root = document.documentElement;
    root.setAttribute("data-contrast", "high");
    return () => root.removeAttribute("data-contrast");
  }, [highContrast]);

  // Auto fits the window's CSS size (width and height). The scale is the root
  // font size, so applying it never changes the window's CSS size and can't
  // feed back on itself. Tracked in fixed mode too, so Settings can show what
  // Auto would pick.
  useEffect(() => {
    let frame = 0;
    const measure = () => setAutoScale((prev) => autoInterfaceScale(window.innerWidth, window.innerHeight, prev));
    // At once on mount (nothing is left pending if the tree goes away);
    // once a frame while the window is being resized.
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, []);
  const interfaceScale: InterfaceScale = resolveInterfaceScale(interfaceSize, autoScale, interfaceAdjust);
  // Before paint, so a large window never shows one frame at 100%.
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--ui-scale", String(interfaceScale));
  }, [interfaceScale]);

  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--glass-user-tint", String(glassTint));
  }, [glassTint]);
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (glassChrome === "off") root.removeAttribute("data-glass-chrome");
    else root.setAttribute("data-glass-chrome", glassChrome);
    return () => root.removeAttribute("data-glass-chrome");
  }, [glassChrome]);

  useEffect(() => {
    onChange?.({ mode, themeId, contrast, interfaceSize, interfaceAdjust, glassTint, glassChrome });
    // onChange is deliberately not a dependency: an inline arrow would fire
    // this on every render of the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, themeId, contrast, interfaceSize, interfaceAdjust, glassTint, glassChrome]);

  const setMode = useCallback(
    (next: ThemeModePref) => {
      withViewTransition(() => setModeState(next));
      write(K.mode, next);
    },
    [K.mode],
  );

  const setThemeId = useCallback(
    (id: string) => {
      withViewTransition(() => setThemeIdState(id));
      write(K.theme, id);
    },
    [K.theme],
  );

  const setContrast = useCallback(
    (next: ContrastPref) => {
      setContrastState(next);
      write(K.contrast, next);
    },
    [K.contrast],
  );

  const setInterfaceSize = useCallback(
    (next: InterfaceSize) => {
      setInterfaceSizeState(next);
      write(K.size, String(next));
    },
    [K.size],
  );

  const setGlassChrome = useCallback(
    (next: GlassChrome) => {
      withViewTransition(() => setGlassChromeState(next));
      write(K.chrome, next);
    },
    [K.chrome],
  );

  const setGlassTint = useCallback(
    (next: number) => {
      const v = clampGlassTint(next);
      setGlassTintState(v);
      write(K.glass, String(v));
    },
    [K.glass],
  );

  const setInterfaceAdjust = useCallback(
    (next: number) => {
      const v = clampInterfaceAdjust(next);
      setInterfaceAdjustState(v);
      write(K.adjust, String(v));
    },
    [K.adjust],
  );

  // Ctrl/Cmd += and - step by 5%: the adjustment in Auto (so it stays fitted
  // to the window), the size itself when fixed. Ctrl/Cmd 0 goes back to Auto
  // with no adjustment.
  const scaleRef = useRef({ interfaceSize, interfaceAdjust });
  scaleRef.current = { interfaceSize, interfaceAdjust };
  useEffect(() => {
    if (!interfaceShortcuts) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const dir = e.key === "=" || e.key === "+" ? 1 : e.key === "-" || e.key === "_" ? -1 : 0;
      const { interfaceSize: size, interfaceAdjust: adjust } = scaleRef.current;
      if (dir !== 0) {
        if (size === "auto") setInterfaceAdjust(stepInterfaceAdjust(adjust, dir));
        else setInterfaceSize(stepInterfaceScale(size, dir));
      } else if (e.key === "0") {
        setInterfaceSize("auto");
        setInterfaceAdjust(1);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [interfaceShortcuts, setInterfaceSize, setInterfaceAdjust]);

  const value = useMemo<ThemeProviderState>(
    () => ({
      mode,
      resolvedMode,
      themeId,
      theme,
      contrast,
      highContrast,
      customThemes,
      paletteEpoch,
      setMode,
      setThemeId,
      setContrast,
      interfaceSize,
      interfaceScale,
      interfaceAutoScale: autoScale,
      interfaceAdjust,
      setInterfaceSize,
      setInterfaceAdjust,
      glassTint,
      setGlassTint,
      glassChrome,
      setGlassChrome,
    }),
    [
      mode,
      resolvedMode,
      themeId,
      theme,
      contrast,
      highContrast,
      customThemes,
      paletteEpoch,
      setMode,
      setThemeId,
      setContrast,
      interfaceSize,
      interfaceScale,
      autoScale,
      interfaceAdjust,
      setInterfaceSize,
      setInterfaceAdjust,
      glassTint,
      setGlassTint,
      glassChrome,
      setGlassChrome,
    ],
  );

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

/** Window glass from the nearest `ThemeProvider`, or undefined outside one (an app with its own engine). */
export function useGlassChromeSetting(): GlassChrome | undefined {
  return useContext(ThemeProviderContext)?.glassChrome;
}

export function useTheme(): ThemeProviderState {
  const ctx = useContext(ThemeProviderContext);
  if (!ctx) throw new Error("useTheme must be used within a <ThemeProvider>");
  return ctx;
}

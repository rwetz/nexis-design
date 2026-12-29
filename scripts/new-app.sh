#!/usr/bin/env bash
# Scaffold a new Nexis-family app (Tauri v2 + React 19 + Tailwind v4) from
# one of the templates.
#
#   scripts/new-app.sh <name> [template] [dir] [--with plugin,plugin] [--glass material]
#
#   name      package name, e.g. nexis-pulse (family apps are nexis-<thing>)
#   template  dashboard | workbench | settings | settings-deep | explorer | console | wizard | launcher | canvas | minimal
#             (default: minimal)
#   dir       where to create it (default: ../<name>, next to this checkout)
#   --with    Tauri plugins to wire end to end (npm dep, Cargo dep, lib.rs,
#             capability): store dialog fs opener notification
#             clipboard-manager process http sql global-shortcut.
#             See docs/BACKEND.md. (updater is manual: it panics at startup
#             without a signing key.)
#   --glass   start the app with window glass on (docs/GLASS.md): clear,
#             regular, frosted or tinted. The shell becomes a translucent
#             sheet over the theme's backdrop and overlays become glass;
#             users can still turn it off in Settings, Glass.
#
# The app depends on @nexis/design from git at the release range of this
# checkout's version, e.g. github:rwetz/nexis-design#semver:^0.3.0 (pin a
# commit instead with NEXIS_REV=<rev>). NEXIS_PATH=<path> depends on
# a local checkout instead, written as a path relative to the new app and
# installed as a copy: re-run `pnpm install` after changing the checkout (a
# `link:` brings a second @types/react and fails typechecking).
#
# The dev port is derived from the name, so two apps can run side by side;
# NEXIS_PORT=<port> overrides it.
#
# Afterwards: cd <dir> && pnpm install && pnpm tauri dev
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
with=""
glass="off"
args=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --with) with="${2:-}"; shift 2 ;;
    --with=*) with="${1#--with=}"; shift ;;
    --glass) glass="${2:-}"; shift 2 ;;
    --glass=*) glass="${1#--glass=}"; shift ;;
    *) args+=("$1"); shift ;;
  esac
done
name="${args[0]:-}"
template="${args[1]:-minimal}"
if [[ -z "$name" ]]; then
  sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
fi
if [[ ! "$name" =~ ^[a-z][a-z0-9-]*$ ]]; then
  echo "error: '$name' is not a valid package name (lowercase letters, digits and -)" >&2
  exit 1
fi
case "$glass" in
  off|clear|regular|frosted|tinted) ;;
  *) echo "error: --glass takes clear, regular, frosted or tinted (not '$glass')" >&2; exit 1 ;;
esac
case "$template" in
  settings-deep) src="$here/templates/settings.tsx" ;;
  dashboard|workbench|settings|explorer|console|wizard|launcher|canvas|minimal) src="$here/templates/$template.tsx" ;;
  *) echo "error: unknown template '$template'" >&2; exit 1 ;;
esac
if [[ "$template" == "minimal" ]]; then
  # minimal is for one-screen utilities, not a fallback for "none of the
  # above": an app that starts there invents its shell alone (Stipple did).
  echo "note: minimal is for one-screen utilities. If no template fits this app's shape," >&2
  echo "      ask whether to add a template to nexis-design first (AGENTS.md section 1)." >&2
fi
# Plugin table: name | cargo features | the .plugin(...) expression | permissions.
# Every entry is wired in four places, and the check script (nexis-design-check)
# fails when any of the four is missing.
plugin_known="store dialog fs opener notification clipboard-manager process http sql global-shortcut"
if [[ -n "$with" ]]; then
  for p in ${with//,/ }; do
    case " $plugin_known " in
      *" $p "*) ;;
      *) echo "error: unknown plugin '$p' (known: $plugin_known)" >&2; exit 1 ;;
    esac
  done
fi
dir="${args[2]:-$here/../$name}"
if [[ -e "$dir" ]]; then
  echo "error: $dir already exists" >&2
  exit 1
fi

# Git Bash paths (/c/Users/...) mean nothing to Windows node and pnpm; hand
# them a mixed path (C:/Users/...) instead. A no-op elsewhere.
native() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi
}

if [[ -n "${NEXIS_PATH:-}" ]]; then
  if [[ ! -f "$NEXIS_PATH/package.json" ]] || ! grep -q '"name": "@nexis/design"' "$NEXIS_PATH/package.json"; then
    echo "error: NEXIS_PATH=$NEXIS_PATH is not a checkout of @nexis/design" >&2
    exit 1
  fi
  nexis_abs="$(native "$(cd "$NEXIS_PATH" && pwd)")"
fi
# Default: the release range of this checkout's version (#semver:^0.3.0), so
# the app takes patch releases on install. NEXIS_REV=<rev> pins a commit.
version="$(node -p 'require(process.argv[1]).version' "$here/package.json")"
case "$version" in
  0.*) range="^0.$(echo "$version" | cut -d. -f2).0" ;;
  *) range="^$(echo "$version" | cut -d. -f1).0.0" ;;
esac
rev="${NEXIS_REV:-semver:$range}"

# Display name: nexis-pulse -> Pulse. Identifier: app.nexis.pulse.
short="${name#nexis-}"
display="$(node -e 'console.log(process.argv[1].split(/-+/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" "))' "$short")"
ident="app.nexis.$(echo "$short" | tr -d '-')"
year="$(date +%Y)"
# 1420 is Tauri's default; spread apps over 1420..1819 by name.
port="${NEXIS_PORT:-$((1420 + $(printf '%s' "$name" | cksum | cut -d' ' -f1) % 400))}"

mkdir -p "$dir/src" "$dir/src-tauri/src" "$dir/src-tauri/capabilities" "$dir/src-tauri/icons" "$dir/public" "$dir/docs/brand"
dir="$(cd "$dir" && pwd)"
dir_native="$(native "$dir")"

if [[ -n "${NEXIS_PATH:-}" ]]; then
  # Relative, so the app installs from any shell and on any machine with the
  # same layout (file:../nexis-design).
  dep="file:$(node -e 'const p=require("node:path");const real=require("node:fs").realpathSync;console.log(p.relative(real(process.argv[1]),real(process.argv[2])).split(p.sep).join("/"))' "$dir_native" "$nexis_abs")"
else
  dep="github:rwetz/nexis-design#$rev"
fi

# The workspace's file header for an authored source file.
header() {
  local c="$1" w=38
  printf '%s ╔%s╗\n' "$c" "$(printf '═%.0s' $(seq $w))"
  printf '%s ║  %-*s║\n' "$c" $((w - 2)) "Ryan Wetzstein"
  printf '%s ║  %-*s║\n' "$c" $((w - 2)) "$display"
  printf '%s ║  %-*s║\n' "$c" $((w - 2)) "$year"
  printf '%s ╚%s╝\n' "$c" "$(printf '═%.0s' $(seq $w))"
}

# ── package.json: the design package plus exactly its peers ─────────────────
WITH="$with" DEP="$dep" NAME="$name" HERE="$(native "$here")" OUT="$dir_native/package.json" node --input-type=module -e '
import { readFileSync, writeFileSync } from "node:fs";
const self = JSON.parse(readFileSync(process.env.HERE + "/package.json", "utf8"));
const dev = self.devDependencies;
const pick = (ks) => Object.fromEntries(ks.map((k) => [k, dev[k] ?? self.peerDependencies[k]]));
const pkg = {
  name: process.env.NAME,
  private: true,
  version: "0.1.0",
  type: "module",
  packageManager: self.packageManager,
  scripts: {
    dev: "vite",
    build: "tsc --noEmit && vite build",
    preview: "vite preview",
    tauri: "tauri",
    // Regenerate the desktop icons from src-tauri/icons/icon.png, without
    // the Android and iOS sets a desktop app does not use.
    icons: "tauri icon src-tauri/icons/icon.png && node -e \"for (const d of [\x27android\x27, \x27ios\x27]) require(\x27fs\x27).rmSync(\x27src-tauri/icons/\x27 + d, { recursive: true, force: true })\"",
    // Cursors are CSS url()s resolved against the document, so the PNGs
    // must be in public/ (docs/ASSETS.md).
    postinstall: "nexis-design-assets",
    // The family rules plus the Tauri wiring (docs/RULES.md R12.1), then the
    // typecheck and bundle. Run it before calling anything done.
    check: "nexis-design-check",
    // Open the running app at the five sizes in RULES R12.2, dark and light.
    look: "nexis-design-look",
    verify: "nexis-design-check && tsc --noEmit && vite build",
  },
  dependencies: {
    "@nexis/design": process.env.DEP,
    ...Object.fromEntries(Object.entries(self.peerDependencies).filter(([key]) =>
      !["ogl", "@codemirror/view"].includes(key))),
  },
  devDependencies: {
    "@tauri-apps/cli": "^2.12.0",
    ...pick(["@tailwindcss/vite", "@vitejs/plugin-react", "@types/react", "@types/react-dom", "typescript", "vite", "playwright-core"]),
  },
};
for (const p of (process.env.WITH || "").split(",").filter(Boolean)) pkg.dependencies["@tauri-apps/plugin-" + p] = "^2";
writeFileSync(process.env.OUT, JSON.stringify(pkg, null, 2) + "\n");
'

# pnpm >= 11 reads build approvals here, not from package.json (PITFALLS §6);
# without it esbuild never installs.
cat > "$dir/pnpm-workspace.yaml" <<'YAML'
allowBuilds:
  esbuild: true
YAML

cat > "$dir/.gitignore" <<'IGN'
node_modules/
dist/
*.log
public/cursors/
src-tauri/target/
src-tauri/gen/
src-tauri/icons/android/
src-tauri/icons/ios/
IGN

cat > "$dir/tsconfig.json" <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "skipLibCheck": true,
    "noEmit": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
JSON

{ header "//"; cat <<TS

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Tauri expects a fixed dev port (devUrl in src-tauri/tauri.conf.json: change
// both together) and must not have Vite watching its own build output.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: { port: $port, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } },
});
TS
} > "$dir/vite.config.ts"

# ── index.html: paint the right background before the bundle loads ─────────
cat > "$dir/index.html" <<HTML
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>$display</title>
    <script>
      // No-flash bootstrap (docs/SCAFFOLDING.md step 5). The key is the
      // ThemeProvider's storageKey + ":mode".
      (function () {
        try {
          var m = localStorage.getItem("$name:mode") || "system";
          var dark = m === "dark" || (m === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
          document.documentElement.classList.add(dark ? "dark" : "light");
          document.documentElement.style.backgroundColor = dark ? "oklch(0.148 0.004 228.8)" : "#fff";
        } catch (e) {}
      })();
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
HTML

{ header ' *' | sed '1s#^ [*]#/*#'; echo ' */'; cat <<'CSS'

/* The design system. It scans its own components (@source inside); your
 * src/ is scanned automatically. Embedding a terminal or editor? Import
 * globals.ide.css instead. */
@import "@nexis/design/styles/globals.css";

/* App-specific rules only below this line. Anything general belongs
 * upstream in @nexis/design. */
CSS
} > "$dir/src/styles.css"

glass_prop=""
if [[ "$glass" != "off" ]]; then glass_prop=" defaultGlassChrome=\"$glass\""; fi
{ header "//"; cat <<TSX

import "./styles.css";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { domAnimation, LazyMotion } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary, IN_TAURI, ThemeProvider, Toaster, TooltipProvider, USE_CUSTOM_WINDOW_CONTROLS } from "@nexis/design";
import App from "./App";

// Windows/Linux: the OS hands us a transparent, undecorated window and the
// stylesheet paints 12px corners onto #root under this flag.
if (USE_CUSTOM_WINDOW_CONTROLS) document.documentElement.dataset.chrome = "borderless";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={domAnimation} strict>
      <ThemeProvider storageKey="$name"$glass_prop>
        <TooltipProvider delayDuration={300}>
          <ErrorBoundary label="The app" className="h-full">
            <App />
          </ErrorBoundary>
          <Toaster position="bottom-right" />
        </TooltipProvider>
      </ThemeProvider>
    </LazyMotion>
  </StrictMode>,
);

// The window starts hidden (tauri.conf.json "visible": false) and is shown
// after React has painted: never a blank or white frame. setTimeout, not
// requestAnimationFrame: rAF does not fire in a hidden window.
if (IN_TAURI) {
  const show = () => getCurrentWindow().show().catch(console.error);
  setTimeout(show, 50);
  setTimeout(show, 500);
}
TSX
} > "$dir/src/main.tsx"

# The family heptagram in currentColor for app chrome (RULES §17).
{ header "//"; cat <<'TSX'

import { NexisMark } from "@nexis/design";

export function AppLogo({ className }: { className?: string }) {
  return <NexisMark className={className} />;
}
TSX
} > "$dir/src/AppLogo.tsx"

# The one door to Rust (docs/BACKEND.md). Outside Tauri there is no backend, so
# a browser, a test and the headless screenshots get the fallback instead of a
# crash. Errors from Rust arrive as strings; they leave here as Errors.
cat > "$dir/src/backend.ts" <<'TS'
import { invoke } from "@tauri-apps/api/core";
import { IN_TAURI } from "@nexis/design";

/**
 * Call a Rust command. In a browser (no Tauri) it resolves `fallback` when one
 * is given, and rejects with a plain message when not, so a view can show
 * its error state instead of dying.
 */
export async function call<T>(command: string, args?: Record<string, unknown>, fallback?: T): Promise<T> {
  if (!IN_TAURI) {
    if (fallback !== undefined) return fallback;
    throw new Error(`"${command}" needs the desktop app`);
  }
  try {
    return await invoke<T>(command, args);
  } catch (e) {
    throw e instanceof Error ? e : new Error(String(e));
  }
}

export type AppInfo = { name: string; version: string };
export const appInfo = () => call<AppInfo>("app_info", undefined, { name: "browser", version: "0.0.0" });
TS

# The template, with its name, title and logo made this app's.
# A template whose title is an expression (launcher) has no literal: keep going.
title="$( { grep -o 'title="[^"]*"' "$src" || true; } | head -1 | sed 's/title="//; s/"$//')"
{
  header "//"
  echo "//"
  echo "// Started from the @nexis/design \`$template\` template."
  # Drop the template's own 4-line banner box.
  # The template uses the generated AppLogo wrapper (RULES §17).
  tail -n +5 "$src" | sed \
    -e "s#<NexisMark className=\"\([^\"]*\)\" />#<AppLogo className=\"\1\" />#g" \
    -e "/^  NexisMark,\$/d"
} > "$dir/src/App.tsx"
node --input-type=module - "$dir_native/src/App.tsx" "$title" "$display" "$template" <<'JS'
import { readFileSync, writeFileSync } from "node:fs";
const [, , path, title, display, template] = process.argv;
let source = readFileSync(path, "utf8");
if (title) source = source.replace(`title="${title}"`, `title="${display}"`);
if (source.includes("<AppLogo")) {
  source = source.replace(/^import /m, 'import { AppLogo } from "./AppLogo";\nimport ');
}
if (template === "settings-deep") source = source.replace("deep = false", "deep = true");
source = source.replace(/const APP_NAME = "My (?:Launcher|Canvas)";/, `const APP_NAME = ${JSON.stringify(display)};`);
writeFileSync(path, source);
JS

mkdir -p "$dir/.github/workflows"
cp "$here/scripts/release.yml" "$dir/.github/workflows/release.yml"

# ── src-tauri ───────────────────────────────────────────────────────────────
crate="$(echo "$name" | tr '-' '_')"
# Nexis Hub's shared look and recent work (docs/FAMILY.md).
if [[ -n "${NEXIS_PATH:-}" ]]; then
  family="path = \"$nexis_abs/crates/nexis-family\""
else
  family='git = "https://github.com/rwetz/nexis-design", branch = "main"'
fi
cat > "$dir/src-tauri/Cargo.toml" <<TOML
[package]
name = "$name"
version = "0.1.0"
edition = "2021"

[lib]
name = "${crate}_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-os = "2"
serde = { version = "1", features = ["derive"] }
nexis-family = { $family, features = ["tauri"] }
TOML

{ header "//"; cat <<'RS'

fn main() {
    tauri_build::build()
}
RS
} > "$dir/src-tauri/build.rs"

{ header "//"; cat <<RS

// Prevents an extra console window on Windows in release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    ${crate}_lib::run()
}
RS
} > "$dir/src-tauri/src/main.rs"

{ header "//"; cat <<'RS'

mod commands;

#[cfg(target_os = "linux")]
fn is_nvidia() -> bool {
    std::path::Path::new("/proc/driver/nvidia/version").exists()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    {
        // NVIDIA + Wayland: WebKitGTK's DMA-BUF renderer crashes at first
        // paint. Forcing Mesa's EGL keeps it alive *and* keeps window alpha
        // (the 12px transparent corners); disabling DMA-BUF is the fallback
        // that keeps it alive but paints the corners black.
        // @nexis/design docs/PITFALLS.md §2: do not re-litigate.
        if is_nvidia() && std::env::var_os("APP_KEEP_HW_ACCEL").is_none()
            && std::env::var_os("__EGL_VENDOR_LIBRARY_FILENAMES").is_none()
        {
            const MESA: &str = "/usr/share/glvnd/egl_vendor.d/50_mesa.json";
            if std::path::Path::new(MESA).exists() {
                std::env::set_var("__EGL_VENDOR_LIBRARY_FILENAMES", MESA);
            } else {
                std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1"); // alive > pretty
            }
        }
        // KWin otherwise draws a server-side title bar over our own.
        if std::env::var_os("GTK_CSD").is_none() {
            std::env::set_var("GTK_CSD", "1");
        }
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_os::init())
        // Start in the look Nexis Hub shares, if it shares one.
        .plugin(nexis_family::shared_look("__STORAGE_KEY__"))
        // Every #[tauri::command] must be listed here, or invoke() fails at
        // runtime. `nexis-design-check` compares this list with the frontend.
        .invoke_handler(tauri::generate_handler![commands::app_info])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
RS
} | sed "s/__STORAGE_KEY__/$name/" > "$dir/src-tauri/src/lib.rs"

cat > "$dir/src-tauri/src/commands.rs" <<'RS'
// The app's Rust commands. Each is `#[tauri::command]`, takes owned/serde
// arguments, and returns a serde type or `Result<T, String>` (the Err string
// becomes the Error that src/backend.ts throws). Register it in
// `generate_handler!` in lib.rs and call it with `call("name")` from the
// frontend. Long work belongs on a thread or an async fn, with progress as
// events (docs/BACKEND.md).
use serde::Serialize;

#[derive(Serialize)]
pub struct AppInfo {
    name: String,
    version: String,
}

#[tauri::command]
pub fn app_info() -> AppInfo {
    AppInfo {
        name: env!("CARGO_PKG_NAME").into(),
        version: env!("CARGO_PKG_VERSION").into(),
    }
}
RS

window_base='"title": "'"$display"'", "width": 1280, "height": 820, "minWidth": 720, "minHeight": 480, "visible": false'
cat > "$dir/src-tauri/tauri.conf.json" <<JSON
{
  "\$schema": "https://schema.tauri.app/config/2",
  "productName": "$display",
  "version": "0.1.0",
  "identifier": "$ident",
  "build": {
    "beforeDevCommand": "pnpm dev",
    "devUrl": "http://localhost:$port",
    "beforeBuildCommand": "pnpm build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [{ "label": "main", $window_base, "titleBarStyle": "Overlay", "hiddenTitle": true }],
    "security": {
      "csp": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: asset: http://asset.localhost; font-src 'self' data:; connect-src ipc: http://ipc.localhost; object-src 'none'; base-uri 'self'",
      "devCsp": "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: ws://localhost:$port http://localhost:$port ipc: http://ipc.localhost asset: http://asset.localhost"
    }
  },
  "bundle": { "active": true, "targets": "all", "icon": ["icons/32x32.png", "icons/128x128.png", "icons/128x128@2x.png", "icons/icon.icns", "icons/icon.ico"] }
}
JSON
# Platform overrides REPLACE the windows array, so each repeats the sizes
# (docs/PITFALLS.md §1).
for os in windows linux; do
  cat > "$dir/src-tauri/tauri.$os.conf.json" <<JSON
{
  "app": {
    "windows": [{ "label": "main", $window_base, "decorations": false, "transparent": true, "shadow": false }]
  }
}
JSON
done

cat > "$dir/src-tauri/capabilities/default.json" <<'JSON'
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "What the window chrome needs, and nothing else yet.",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "core:window:allow-start-dragging",
    "core:window:allow-start-resize-dragging",
    "core:window:allow-minimize",
    "core:window:allow-toggle-maximize",
    "core:window:allow-internal-toggle-maximize",
    "core:window:allow-is-maximized",
    "core:window:allow-is-fullscreen",
    "core:window:allow-close",
    "core:window:allow-show",
    "core:window:allow-set-focus",
    "os:default"
  ]
}
JSON

# Wire the requested plugins in all three Rust-side places: Cargo.toml,
# lib.rs and the capability file (the JS dependency is in package.json
# already). One table, so the four never disagree; nexis-design-check fails
# when they do.
WITH="$with" DIR="$dir_native" node --input-type=module -e '
import { readFileSync, writeFileSync } from "node:fs";
const wanted = (process.env.WITH || "").split(",").filter(Boolean);
if (wanted.length) {
  const dir = process.env.DIR + "/src-tauri";
  // One table: how each plugin is registered, what it needs in Cargo.toml and
  // which permissions the capability gets. Every identifier here was read
  // from the published plugin source (permissions/default.toml and
  // autogenerated/), not remembered; `tauri_build` rejects an unknown one.
  const TABLE = {
    store: { init: "tauri_plugin_store::Builder::new().build()" },
    dialog: {},
    fs: { perms: ["fs:default", "fs:allow-appdata-write-recursive"] },
    opener: {},
    notification: {},
    process: {},
    "clipboard-manager": { perms: ["clipboard-manager:allow-read-text", "clipboard-manager:allow-write-text"] },
    // No URL is allowed until the app names one: the placeholder fails
    // nexis-design-check until it is replaced.
    http: { perms: [{ identifier: "http:default", allow: [{ url: "https://REPLACE_ME.invalid/*" }] }] },
    sql: { cargo: (p) => `tauri-plugin-${p} = { version = "2", features = ["sqlite"] }`, init: "tauri_plugin_sql::Builder::new().build()", perms: ["sql:default", "sql:allow-execute"] },
    "global-shortcut": { init: "tauri_plugin_global_shortcut::Builder::new().build()", perms: ["global-shortcut:allow-register", "global-shortcut:allow-unregister", "global-shortcut:allow-is-registered"] },
  };
  const init = (p) => TABLE[p].init ?? `tauri_plugin_${p.replace(/-/g, "_")}::init()`;
  const perms = (p) => TABLE[p].perms ?? [`${p}:default`];
  const cargoLine = (p) => (TABLE[p].cargo ? TABLE[p].cargo(p) : `tauri-plugin-${p} = "2"`);

  const cargo = readFileSync(dir + "/Cargo.toml", "utf8").trimEnd();
  writeFileSync(dir + "/Cargo.toml", cargo + "\n" + wanted.map(cargoLine).join("\n") + "\n");

  const lib = readFileSync(dir + "/src/lib.rs", "utf8");
  const anchor = "        .plugin(tauri_plugin_os::init())\n";
  if (!lib.includes(anchor)) throw new Error("new-app.sh: lib.rs anchor moved");
  writeFileSync(dir + "/src/lib.rs", lib.replace(anchor, anchor + wanted.map((p) => `        .plugin(${init(p)})\n`).join("")));

  const capPath = dir + "/capabilities/default.json";
  const cap = JSON.parse(readFileSync(capPath, "utf8"));
  cap.permissions.push(...wanted.flatMap(perms));
  writeFileSync(capPath, JSON.stringify(cap, null, 2) + "\n");
}
'

# Placeholder icons, the full desktop set, so `pnpm tauri dev` builds on the
# first try (Windows needs icon.ico before it compiles anything). Replace
# icon.png and run `pnpm icons`.
cp "$here/assets/brand/nexis-logo.png" "$dir/src-tauri/icons/icon.png"
mkdir -p "$dir/assets" && cp "$here/assets/brand/nexis-logo.svg" "$dir/assets/logo.svg"
node "$here/bin/nexis-design.mjs" brand banner "$display" --out "$dir_native/assets/banner.svg" >/dev/null
cp "$here/templates/icons/"* "$dir/src-tauri/icons/"

# The workspace's brand mark, for the README footer.
cp "$here/docs/brand/heptagram-white.svg" "$here/docs/brand/heptagram-black.svg" "$dir/docs/brand/"

cat > "$dir/AGENTS.md" <<MD
# $display

A Nexis-family desktop app: Tauri v2 + React 19 + Tailwind v4 on
[@nexis/design](https://github.com/rwetz/nexis-design), started from the
\`$template\` template. Plugins wired: ${with:-none}.

Read these before changing UI, in this order. They are in the installed package:

1. \`node_modules/@nexis/design/AGENTS.md\`: the rules (§2) and the API cheat
   sheet (§3, compile-checked: copy prop names from it).
2. \`node_modules/@nexis/design/docs/RULES.md\`: numbered rules, layout
   patterns, which overlay to use, the control for each idea, sizes to check.
3. \`node_modules/@nexis/design/docs/BACKEND.md\`: Rust commands, plugins,
   capabilities, persistence, long jobs.
4. \`node_modules/@nexis/design/docs/BRANDING.md\`: confirm the icon background
   and heptagram color with the user. Keep \`AppLogo\` as the shared mark
   and reuse the background and color in \`assets/banner.svg\`.

In short: colours only from tokens, one accent (\`brand\`), icons only via
\`<Icon name>\`, Inter only, sizes from the type list, selection is neutral,
every action in the \`CommandPalette\`, no emoji, no em dashes in text, window
and backend APIs only behind \`IN_TAURI\` (use \`src/backend.ts\`).

## Layout of this app

- \`src/App.tsx\`: the app, from the template. Replace the fixture data at the
  bottom with the real source; keep the shell (title bar, status bar, palette).
- \`src/backend.ts\`: the one door to Rust. \`call("command", args, fallback)\`.
  Works in a browser (returns the fallback) so headless checks still run.
- \`src/AppLogo.tsx\`: the shared Nexis heptagram in chrome.
- \`src-tauri/src/commands.rs\`: Rust commands. A new one is three edits: the
  fn with \`#[tauri::command]\`, its name in \`generate_handler![…]\` in
  \`lib.rs\`, and a \`call("name")\` in the frontend.
- \`src-tauri/capabilities/default.json\`: what the window may do. A new
  plugin is four edits (npm dep, Cargo dep, \`.plugin(…)\` in lib.rs, a
  permission here). \`pnpm check\` fails if one is missing.

## Definition of done

\`\`\`bash
pnpm verify      # nexis-design-check (rules + Tauri wiring), tsc, vite build
\`\`\`

Then run it and look: \`pnpm dev\` in a browser (headless screenshots work, the
backend returns its fallbacks) or \`pnpm tauri dev\`. With \`pnpm dev\` running,
\`pnpm look\` opens it at 1024x768 up to 3840x2160, dark and light, and reports
console errors, sideways scroll, clipped text, small targets and unnamed
controls; open its screenshots too. Then every screen on one other theme and
high contrast.
Every list has a loading, an empty and an error state. Report what you
verified by looking and what you could not (native chrome per OS, the Rust
build without WebKitGTK).

First run: \`pnpm install && pnpm tauri icon src-tauri/icons/icon.png && pnpm tauri dev\`.
MD

printf '@AGENTS.md\n' > "$dir/CLAUDE.md"

cat > "$dir/README.md" <<MD
<p align="center">
  <img src="assets/banner.svg" alt="$display logo" width="500">
</p>

<h1 align="center">$display</h1>

<p align="center">One sentence on what $display does. Part of the <a href="https://github.com/rwetz/nexis-design">Nexis</a> family.</p>

<p align="center">
  <img src="docs/main.png" alt="$display's main screen">
</p>

## Features

-

## Install

### Download

Not released yet.

### From source

\`\`\`bash
pnpm install
pnpm tauri dev
\`\`\`

## Development

| Command | |
|---|---|
| \`pnpm dev\` | The UI in a browser at http://localhost:$port (Tauri APIs off) |
| \`pnpm tauri dev\` | The desktop app |
| \`pnpm build\` | Typecheck and bundle |
| \`pnpm icons\` | Regenerate the app icons from \`src-tauri/icons/icon.png\` |

## Keys

| Keys | |
|---|---|
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> | Command palette |

## License

Choose one.

---

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/heptagram-white.svg">
    <img src="docs/brand/heptagram-black.svg" alt="heptagram" width="48">
  </picture>
</p>
MD

echo "Created $display ($name) from the '$template' template in $dir"
echo
echo "Next:"
echo "  cd $dir"
echo "  pnpm install"
echo "  pnpm tauri dev"
echo
echo "Branding: confirm the icon background and heptagram color with the user."
echo "Starter icon and README banner are ready. See docs/BRANDING.md in @nexis/design."
echo
echo "Preview entry for a .claude/launch.json:"
echo "  { \"name\": \"$short\", \"runtimeExecutable\": \"pnpm\", \"runtimeArgs\": [\"--dir\", \"$dir_native\", \"dev\"], \"port\": $port }"

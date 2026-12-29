# Joining the family

What Nexis apps share on one computer. It is all small JSON files in
`<local data dir>/nexis/` (`%LOCALAPPDATA%\nexis\` on Windows), next to the
link channel Nexis and Epoch use. Every app works without Hub installed.

Add the crate, pinned by commit. `new-app.sh` does this for new apps:

```toml
nexis-family = { git = "https://github.com/rwetz/nexis-design", rev = "<commit>", features = ["tauri"] }
```

## The shared look

One line in `lib.rs`, with the app's own `ThemeProvider` `storageKey`:

```rust
.plugin(nexis_family::shared_look("nexis-lumen"))
```

At launch the plugin copies `look.json` into the webview's storage before the
app reads it. Each look is applied once: a theme picked inside the app
afterwards stays until the shared look changes.

An app with themes of its own (BibleLM) takes only what suits it:
`shared_look_only("biblelm", &["mode", "contrast", "ui-size", "ui-adjust"])`.

Nexis keeps its theme in its own settings store, not in `ThemeProvider`, so it
needs its own reader (`nexis_family::read_look`).

## Recent work

Call this when the app opens something, off the main thread:

```rust
if let Some(dir) = nexis_family::family_dir() {
    let _ = nexis_family::remember(&dir, "nexis-lumen", nexis_family::Recent {
        title: "Aurora 12".into(),
        subtitle: "3840 x 2160".into(),
        at: now_unix_seconds,
        open: vec![path],
    });
}
```

`open` is the list of arguments that makes the app open it again, so the app
must accept them at launch. Hub passes them straight to the program, never
through a shell.

## Being installable

- An entry in Hub's `src/catalog.json`: `product` is `productName`, `exe` the
  main binary's name.
- A **published** (not draft) GitHub release with `*_x64-setup.exe`, and
  `*_x64_en-US.msi` if the app ever shipped one. `scripts/release.yml` builds
  and attaches them to a draft.
- The version is the same in `package.json`, `Cargo.toml`, `tauri.conf.json`
  and the tag, or Hub offers the same update forever.
- Hub doesn't sign in to GitHub, so it can't see a private repo's releases.
  Those apps publish their installers to the public
  [nexis-releases](https://github.com/rwetz/nexis-releases) under the tag
  `<app id>-v<version>`: `node scripts/publish.mjs <app id>` in nexis-hub.

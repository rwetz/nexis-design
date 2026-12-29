// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

//! What Nexis apps share on one machine. Everything is a small JSON file in
//! `<local data dir>/nexis/`, the folder the link channel already uses:
//!
//! * `look.json`: the look Hub publishes. An app adds
//!   `.plugin(nexis_family::shared_look("nexis-lumen"))` and starts with it.
//! * `recents/<app>.json`: what the user last worked on in that app. An app
//!   calls [`remember`] when it opens something; Hub lists them all.
//!
//! No app needs Hub to be installed: a missing or broken file means "nothing
//! shared", never an error the user sees. The contract is docs/FAMILY.md.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::io;
use std::path::{Path, PathBuf};

/// `<local data dir>/nexis`.
pub fn family_dir() -> Option<PathBuf> {
    Some(dirs::data_local_dir()?.join("nexis"))
}

/// Write beside the target, then rename, so a reader never sees half a file.
fn write_json<T: Serialize>(path: &Path, value: &T) -> io::Result<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension(format!("{}.tmp", std::process::id()));
    std::fs::write(&tmp, serde_json::to_vec_pretty(value)?)?;
    std::fs::rename(&tmp, path)
}

// ── The shared look ─────────────────────────────────────────────────────────

/// The `ThemeProvider` preferences of @nexis/design, by storage-key suffix.
/// Anything else in the file is ignored.
pub const LOOK_KEYS: [&str; 7] =
    ["mode", "theme", "contrast", "ui-size", "ui-adjust", "glass-tint", "glass-chrome"];

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Look {
    /// Changes when the values do. An app applies each id once, so a theme
    /// picked inside the app afterwards stays until the shared look changes.
    pub id: String,
    pub values: BTreeMap<String, String>,
}

impl Look {
    pub fn new(values: BTreeMap<String, String>) -> Self {
        let values: BTreeMap<_, _> = values
            .into_iter()
            .filter(|(k, v)| LOOK_KEYS.contains(&k.as_str()) && v.len() <= 64)
            .collect();
        let mut h = DefaultHasher::new();
        values.hash(&mut h);
        Self { id: format!("{:016x}", h.finish()), values }
    }

    /// Only these of its values, for an app with themes of its own.
    pub fn only(mut self, keys: &[&str]) -> Self {
        self.values.retain(|k, _| keys.contains(&k.as_str()));
        Self::new(self.values)
    }
}

pub fn read_look(dir: &Path) -> Option<Look> {
    let raw: Look = serde_json::from_slice(&std::fs::read(dir.join("look.json")).ok()?).ok()?;
    // Rebuilt, not trusted: drops unknown keys.
    Some(Look::new(raw.values))
}

/// Publish a look, or stop sharing one with `None`.
pub fn write_look(dir: &Path, look: Option<&Look>) -> io::Result<()> {
    let path = dir.join("look.json");
    match look {
        Some(look) => write_json(&path, look),
        None => match std::fs::remove_file(path) {
            Err(e) if e.kind() != io::ErrorKind::NotFound => Err(e),
            _ => Ok(()),
        },
    }
}

/// The script that puts a look into the webview's storage before the app's
/// own code reads it. JSON strings are valid JavaScript literals.
pub fn look_script(storage_key: &str, look: &Look) -> String {
    let key = serde_json::to_string(storage_key).unwrap_or_default();
    let look = serde_json::to_string(look).unwrap_or_default();
    format!(
        "(function(){{try{{var k={key},l={look},s=window.localStorage;\
         if(s.getItem(k+':family-look')===l.id)return;\
         for(var n in l.values)s.setItem(k+':'+n,l.values[n]);\
         s.setItem(k+':family-look',l.id);}}catch(e){{}}}})();"
    )
}

/// Start the app in the look Hub shares. `storage_key` is the app's
/// `ThemeProvider` `storageKey`. Read once, at launch.
#[cfg(feature = "tauri")]
pub fn shared_look<R: tauri::Runtime>(storage_key: &str) -> tauri::plugin::TauriPlugin<R> {
    shared_look_only(storage_key, &LOOK_KEYS)
}

/// [`shared_look`], taking only `keys` (of [`LOOK_KEYS`]): an app whose themes
/// are its own leaves out `theme` and the glass.
#[cfg(feature = "tauri")]
pub fn shared_look_only<R: tauri::Runtime>(storage_key: &str, keys: &[&str]) -> tauri::plugin::TauriPlugin<R> {
    let script = family_dir()
        .and_then(|d| read_look(&d))
        .map(|look| look_script(storage_key, &look.only(keys)))
        .unwrap_or_default();
    tauri::plugin::Builder::new("nexis-family").js_init_script(script).build()
}

// ── Recent work ─────────────────────────────────────────────────────────────

const MAX_RECENTS: usize = 20;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Recent {
    pub title: String,
    /// One line under the title: a folder, a size, a run's name.
    #[serde(default)]
    pub subtitle: String,
    /// When it was last opened, Unix seconds.
    pub at: u64,
    /// The arguments that make the app open it: `["C:\\code\\atlas"]`, or
    /// `["--link", "nexis-epoch://open?…"]`. Never a shell line.
    pub open: Vec<String>,
}

impl Recent {
    fn valid(&self) -> bool {
        !self.title.trim().is_empty()
            && (1..=4).contains(&self.open.len())
            && self.open.iter().all(|a| !a.is_empty() && a.len() < 4096 && !a.contains('\0'))
    }
}

/// App ids are the repo name in lower case; they become a file name.
fn valid_app(app: &str) -> bool {
    !app.is_empty()
        && app.len() <= 64
        && app.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

fn recents_path(dir: &Path, app: &str) -> Option<PathBuf> {
    valid_app(app).then(|| dir.join("recents").join(format!("{app}.json")))
}

/// Newest first. Entries that make no sense are dropped.
pub fn recents(dir: &Path, app: &str) -> Vec<Recent> {
    let Some(bytes) = recents_path(dir, app).and_then(|p| std::fs::read(p).ok()) else {
        return Vec::new();
    };
    let mut items: Vec<Recent> = serde_json::from_slice(&bytes).unwrap_or_default();
    items.retain(Recent::valid);
    items.sort_by_key(|r| std::cmp::Reverse(r.at));
    items.truncate(MAX_RECENTS);
    items
}

/// Record that `app` opened something. The same `open` moves to the top.
pub fn remember(dir: &Path, app: &str, item: Recent) -> io::Result<()> {
    let path = recents_path(dir, app)
        .filter(|_| item.valid())
        .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidInput, "not a valid app id or recent"))?;
    let mut items = recents(dir, app);
    items.retain(|r| r.open != item.open);
    items.insert(0, item);
    items.truncate(MAX_RECENTS);
    write_json(&path, &items)
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Tmp(PathBuf);
    impl Tmp {
        fn new(name: &str) -> Self {
            let d = std::env::temp_dir().join(format!("nexis-family-{name}-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&d);
            Self(d)
        }
    }
    impl Drop for Tmp {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    fn recent(title: &str, at: u64, open: &str) -> Recent {
        Recent { title: title.into(), subtitle: String::new(), at, open: vec![open.into()] }
    }

    #[test]
    fn a_look_round_trips_without_unknown_keys() {
        let tmp = Tmp::new("look");
        let values = [("mode", "dark"), ("evil", "x")].map(|(k, v)| (k.to_string(), v.to_string()));
        let look = Look::new(values.into());
        assert_eq!(look.values.len(), 1);
        assert!(look.clone().only(&["theme"]).values.is_empty());
        write_look(&tmp.0, Some(&look)).unwrap();
        assert_eq!(read_look(&tmp.0), Some(look));
        write_look(&tmp.0, None).unwrap();
        write_look(&tmp.0, None).unwrap(); // stopping twice is fine
        assert_eq!(read_look(&tmp.0), None);
    }

    #[test]
    fn the_script_keeps_hostile_values_inside_strings() {
        let look = Look::new([("theme".to_string(), "\");alert(1)//".to_string())].into());
        assert!(look_script("nexis-lumen", &look).contains(r#""\");alert(1)//""#));
    }

    #[test]
    fn recents_deduplicate_order_and_cap() {
        let tmp = Tmp::new("recents");
        for i in 0..25 {
            remember(&tmp.0, "nexis-lumen", recent("wall", i, &format!("{i}.json"))).unwrap();
        }
        remember(&tmp.0, "nexis-lumen", recent("again", 99, "10.json")).unwrap();
        let got = recents(&tmp.0, "nexis-lumen");
        assert_eq!(got.len(), MAX_RECENTS);
        assert_eq!((got[0].title.as_str(), got[1].at), ("again", 24));
        assert_eq!(got.iter().filter(|r| r.open == ["10.json"]).count(), 1);
    }

    #[test]
    fn bad_app_ids_and_broken_files_share_nothing() {
        let tmp = Tmp::new("bad");
        for app in ["", "..", "a/b", "a\\b", "Nexis"] {
            assert!(remember(&tmp.0, app, recent("x", 1, "x")).is_err(), "{app}");
        }
        std::fs::create_dir_all(tmp.0.join("recents")).unwrap();
        std::fs::write(tmp.0.join("recents/nexis.json"), "{ not json").unwrap();
        assert!(recents(&tmp.0, "nexis").is_empty());
    }
}

//! Shared native window services. Tao and Tauri implement the same window handle trait.
//! The host owns the event loop and dispatches tasks to the window thread.
mod accent;
mod frame;
pub mod message;
pub mod placement;
pub mod session;
pub mod single_instance;

pub use accent::system_accent;
pub use frame::{Job, SnapLayouts, WindowExt};

use std::{
    ffi::OsString,
    fs::{self, File},
    io::{self, Write},
    path::{Path, PathBuf},
    process,
    sync::atomic::{AtomicU64, Ordering},
};

#[cfg(windows)]
pub(crate) fn hwnd(
    window: &(impl raw_window_handle::HasWindowHandle + ?Sized),
) -> io::Result<isize> {
    use raw_window_handle::RawWindowHandle;
    match window.window_handle().map_err(io::Error::other)?.as_raw() {
        RawWindowHandle::Win32(handle) => Ok(handle.hwnd.get()),
        _ => Err(io::Error::from(io::ErrorKind::Unsupported)),
    }
}

#[cfg(windows)]
pub(crate) fn check_thread(hwnd: isize) -> io::Result<()> {
    use windows_sys::Win32::{
        System::Threading::GetCurrentThreadId, UI::WindowsAndMessaging::GetWindowThreadProcessId,
    };
    // SAFETY: the OS validates the handle and no output buffer is requested.
    if unsafe { GetWindowThreadProcessId(hwnd as _, std::ptr::null_mut()) == GetCurrentThreadId() }
    {
        Ok(())
    } else {
        Err(io::Error::other(
            "expected a live window on its owning thread",
        ))
    }
}

#[cfg(windows)]
pub(crate) fn see_through(hwnd: isize, on: bool) -> io::Result<()> {
    check_thread(hwnd)?;
    use windows_sys::Win32::Graphics::{
        Dwm::{DwmEnableBlurBehindWindow, DWM_BB_BLURREGION, DWM_BB_ENABLE, DWM_BLURBEHIND},
        Gdi::{CreateRectRgn, DeleteObject},
    };
    // SAFETY: on the thread that owns the window; the region is made here, and deleted once
    // DWM has taken it.
    unsafe {
        let region = if on {
            let value = CreateRectRgn(0, 0, -1, -1);
            if value.is_null() {
                return Err(io::Error::last_os_error());
            }
            value
        } else {
            std::ptr::null_mut()
        };
        let blur = DWM_BLURBEHIND {
            dwFlags: DWM_BB_ENABLE | if on { DWM_BB_BLURREGION } else { 0 },
            fEnable: i32::from(on),
            hRgnBlur: region,
            fTransitionOnMaximized: 0,
        };
        // A window that refuses stays as it was: the next change asks again.
        let result = DwmEnableBlurBehindWindow(hwnd as _, &blur);
        if !region.is_null() {
            DeleteObject(region);
        }
        if result < 0 {
            return Err(io::Error::other(format!("DWM error {result:#x}")));
        }
    }

    Ok(())
}

/// The temporary file of one write: `<path>.<process id>-<count>.tmp`, in the folder of `path` so
/// the rename stays on one volume. Each write has a name of its own, so two writes of one file (two
/// threads, or two running copies of the app) never share, truncate or rename each other's file.
fn temporary_path(path: &Path) -> PathBuf {
    static WRITES: AtomicU64 = AtomicU64::new(0);
    let mut name: OsString = path.as_os_str().to_owned();
    name.push(format!(
        ".{}-{}.tmp",
        process::id(),
        WRITES.fetch_add(1, Ordering::Relaxed)
    ));
    PathBuf::from(name)
}

/// Writes `bytes` to a temporary file next to `path` and renames it over `path`, so a crash never
/// leaves half a file. The folder is made when it is not there yet. A write that fails leaves no
/// temporary file behind (one a crash leaves is a stray file, never read as the real one).
pub fn write_atomically(path: &Path, bytes: &[u8]) -> io::Result<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let temporary = temporary_path(path);
    let written = File::create(&temporary).and_then(|mut file| {
        file.write_all(bytes)?;
        file.sync_all()
    });
    written
        .and_then(|()| fs::rename(&temporary, path))
        .inspect_err(|_| {
            let _ = fs::remove_file(&temporary);
        })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::shell::tests::names_in;

    #[test]
    fn every_write_has_a_temporary_name_of_its_own() {
        let path = Path::new("data").join("window.json");
        let (first, second) = (temporary_path(&path), temporary_path(&path));
        assert_ne!(
            first, second,
            "two writes of one file must not share a file"
        );
        for temporary in [&first, &second] {
            assert_eq!(
                temporary.parent(),
                path.parent(),
                "renamed in place, on one volume"
            );
            let name = temporary.file_name().unwrap().to_string_lossy();
            assert!(
                name.starts_with("window.json.") && name.ends_with(".tmp"),
                "{name}"
            );
            assert!(
                name.contains(&std::process::id().to_string()),
                "another process writing the same file has another name: {name}"
            );
        }
    }

    #[test]
    fn a_write_replaces_the_file_and_leaves_nothing_else() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("a").join("state");
        write_atomically(&file, b"one").unwrap();
        write_atomically(&file, b"two").unwrap();
        assert_eq!(fs::read(&file).unwrap(), b"two");
        assert_eq!(names_in(file.parent().unwrap()), ["state"]);
    }

    #[test]
    fn a_write_that_cannot_replace_the_file_removes_its_temporary_one() {
        let dir = tempfile::tempdir().unwrap();
        let blocked = dir.path().join("state");
        fs::create_dir(&blocked).unwrap();
        assert!(write_atomically(&blocked, b"one").is_err());
        assert_eq!(names_in(dir.path()), ["state"]);
    }
}

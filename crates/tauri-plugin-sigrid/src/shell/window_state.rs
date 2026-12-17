//! Tauri adapter for monitor geometry and window placement.
pub(crate) use super::native::placement::{load_state, save_state, state_to_save, WindowState};
use super::native::placement::{place, Rect, Screen};
use tauri::{PhysicalPosition, PhysicalSize, Runtime, WebviewWindow};

/// Where the window is now; only meaningful while it is neither maximized nor minimized.
pub(crate) fn measure<R: Runtime>(window: &WebviewWindow<R>) -> Option<WindowState> {
    let (at, size) = (window.outer_position().ok()?, window.inner_size().ok()?);
    Some(WindowState {
        x: at.x,
        y: at.y,
        width: size.width,
        height: size.height,
        maximized: false,
    })
}

/// Puts the window where it was (`saved`), inside the monitors there are now, and gives back the
/// place it got. `minimum` is in logical pixels.
pub(crate) fn restore<R: Runtime>(
    window: &WebviewWindow<R>,
    saved: WindowState,
    minimum: (f64, f64),
) -> tauri::Result<WindowState> {
    let mut monitors = window.available_monitors()?;
    if let Some(primary) = window.primary_monitor()? {
        monitors.sort_by_key(|monitor| monitor.position() != primary.position());
    }
    let rect = |at: PhysicalPosition<i32>, size: PhysicalSize<u32>| Rect {
        x: at.x,
        y: at.y,
        width: size.width,
        height: size.height,
    };
    let screens: Vec<(Screen, f64)> = monitors
        .iter()
        .map(|monitor| {
            let work = monitor.work_area();
            let screen = Screen {
                work: rect(work.position, work.size),
                full: rect(*monitor.position(), *monitor.size()),
            };
            (screen, monitor.scale_factor())
        })
        .collect();
    let (outer, inner) = (window.outer_size()?, window.inner_size()?);
    let frame = (
        outer.width.saturating_sub(inner.width),
        outer.height.saturating_sub(inner.height),
    );
    let state = place(saved, &screens, frame, minimum);
    // The position first: on a monitor of another scale Windows changes the size.
    window.set_position(PhysicalPosition::new(state.x, state.y))?;
    window.set_size(PhysicalSize::new(state.width, state.height))?;
    if state.maximized {
        window.maximize()?;
    }
    Ok(state)
}

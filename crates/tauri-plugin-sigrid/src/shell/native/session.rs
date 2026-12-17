//! Optional Windows session notifications. The app decides what to save.
//! A query can be cancelled. Keep callbacks short and synchronous, as Windows
//! can terminate the process immediately after the final notification.

use raw_window_handle::HasWindowHandle;
use std::io;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Event {
    /// Save a recoverable draft. Another application can still cancel the shutdown.
    Preparing,
    /// Resume work after a cancelled shutdown.
    Cancelled,
    /// Finish saving before the host processes WM_ENDSESSION.
    Ending,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Coverage {
    Unsupported,
    MainWindow,
    MainAndTao,
}

/// Watch one main window per UI thread until it is destroyed. Call on the owning thread.
/// Tao 0.37 can exit from its private event target before the main window receives
/// WM_ENDSESSION. If the class changes, callers can detect reduced coverage.
pub fn watch(
    window: &impl HasWindowHandle,
    notify: impl Fn(Event) + 'static,
) -> io::Result<Coverage> {
    #[cfg(windows)]
    {
        let handle = super::hwnd(window)?;
        super::check_thread(handle)?;
        win::attach(handle as _, notify)
    }
    #[cfg(not(windows))]
    {
        let _ = (window, notify);
        Ok(Coverage::Unsupported)
    }
}

/// Both windows may receive each message. Deliver a transition once, even when re-entered.
#[cfg(any(windows, test))]
#[derive(Default)]
struct Session(Option<Event>);

#[cfg(any(windows, test))]
impl Session {
    fn transition(&mut self, next: Event) -> bool {
        if self.0 == Some(next)
            || self.0 == Some(Event::Ending)
            || (next == Event::Cancelled && self.0 != Some(Event::Preparing))
        {
            return false;
        }
        self.0 = Some(next);
        true
    }
}

#[cfg(windows)]
mod win {
    use super::*;
    use std::{cell::RefCell, rc::Rc};
    use windows_sys::Win32::{
        Foundation::{HWND, LPARAM, LRESULT, WPARAM},
        System::Threading::GetCurrentThreadId,
        UI::{
            Shell::{DefSubclassProc, RemoveWindowSubclass, SetWindowSubclass},
            WindowsAndMessaging::{
                EnumThreadWindows, GetClassNameW, WM_ENDSESSION, WM_NCDESTROY, WM_QUERYENDSESSION,
            },
        },
    };

    const ID: usize = 0x5347_5345;
    struct Watch {
        main: HWND,
        target: HWND,
        callback: Rc<dyn Fn(Event)>,
        session: Session,
    }

    thread_local! {
        static WATCH: RefCell<Option<Watch>> = const { RefCell::new(None) };
    }

    unsafe extern "system" fn find_tao(hwnd: HWND, data: LPARAM) -> i32 {
        let mut name = [0u16; 64];
        // SAFETY: EnumThreadWindows calls synchronously with a pointer to our target variable.
        unsafe {
            let len = GetClassNameW(hwnd, name.as_mut_ptr(), name.len() as i32);
            if name[..len.max(0) as usize]
                .iter()
                .copied()
                .eq("Tao Thread Event Target".encode_utf16())
            {
                *(data as *mut HWND) = hwnd;
                return 0;
            }
        }
        1
    }

    pub(super) fn attach(main: HWND, callback: impl Fn(Event) + 'static) -> io::Result<Coverage> {
        if WATCH.with(|slot| slot.borrow().is_some()) {
            return Err(io::Error::from(io::ErrorKind::AlreadyExists));
        }
        let mut target: HWND = std::ptr::null_mut();
        // SAFETY: only windows on this UI thread are considered. No user pointer is retained.
        unsafe {
            if SetWindowSubclass(main, Some(proc), ID, 0) == 0 {
                return Err(io::Error::other("could not watch the main window"));
            }
            EnumThreadWindows(
                GetCurrentThreadId(),
                Some(find_tao),
                (&raw mut target) as LPARAM,
            );
            if target == main
                || (!target.is_null() && SetWindowSubclass(target, Some(proc), ID, 0) == 0)
            {
                target = std::ptr::null_mut();
            }
        }
        WATCH.with(|slot| {
            slot.replace(Some(Watch {
                main,
                target,
                callback: Rc::new(callback),
                session: Session::default(),
            }))
        });
        Ok(if target.is_null() {
            Coverage::MainWindow
        } else {
            Coverage::MainAndTao
        })
    }

    unsafe extern "system" fn proc(
        hwnd: HWND,
        msg: u32,
        wp: WPARAM,
        lp: LPARAM,
        _: usize,
        _: usize,
    ) -> LRESULT {
        // Never unwind into user32. Drop the borrow before the callback or the next window procedure.
        let _ = std::panic::catch_unwind(|| {
            if msg == WM_NCDESTROY {
                // SAFETY: the subclass only runs on the thread that installed it.
                unsafe { RemoveWindowSubclass(hwnd, Some(proc), ID) };
                let removed = WATCH.with(|slot| {
                    let mut current = slot.borrow_mut();
                    let watch = current.as_mut()?;
                    if hwnd == watch.main {
                        current.take()
                    } else {
                        watch.target = std::ptr::null_mut();
                        None
                    }
                });
                if let Some(watch) = removed {
                    if !watch.target.is_null() {
                        // SAFETY: the target has not received WM_NCDESTROY on this thread yet.
                        unsafe { RemoveWindowSubclass(watch.target, Some(proc), ID) };
                    }
                }
                return;
            }
            let event = match msg {
                WM_QUERYENDSESSION => Event::Preparing,
                WM_ENDSESSION if wp != 0 => Event::Ending,
                WM_ENDSESSION => Event::Cancelled,
                _ => return,
            };
            let notify = WATCH.with(|slot| {
                let mut current = slot.borrow_mut();
                let watch = current.as_mut()?;
                watch
                    .session
                    .transition(event)
                    .then(|| watch.callback.clone())
            });
            if let Some(callback) = notify {
                callback(event);
            }
        });
        // SAFETY: pass the original message through, including the answer to WM_QUERYENDSESSION.
        unsafe { DefSubclassProc(hwnd, msg, wp, lp) }
    }

    #[test]
    fn hooks_end_with_their_window_and_the_next_one_can_register() {
        use std::{ptr::null_mut, sync::mpsc};
        use windows_sys::{
            core::w,
            Win32::UI::WindowsAndMessaging::{CreateWindowExW, DestroyWindow, SendMessageW},
        };
        for _ in 0..2 {
            let (send, receive) = mpsc::channel();
            // SAFETY: only the test's own invisible static control receives these synthetic messages.
            unsafe {
                let hwnd = CreateWindowExW(
                    0,
                    w!("STATIC"),
                    w!("session test"),
                    0,
                    0,
                    0,
                    10,
                    10,
                    null_mut(),
                    null_mut(),
                    null_mut(),
                    std::ptr::null(),
                );
                assert!(!hwnd.is_null());
                attach(hwnd, move |event| {
                    let _ = send.send(event);
                })
                .unwrap();
                assert_eq!(
                    attach(hwnd, |_| {}).unwrap_err().kind(),
                    io::ErrorKind::AlreadyExists
                );
                SendMessageW(hwnd, WM_QUERYENDSESSION, 0, 0);
                SendMessageW(hwnd, WM_ENDSESSION, 0, 0);
                SendMessageW(hwnd, WM_ENDSESSION, 1, 0);
                assert_ne!(DestroyWindow(hwnd), 0);
            }
            assert_eq!(
                receive.try_iter().collect::<Vec<_>>(),
                [Event::Preparing, Event::Cancelled, Event::Ending]
            );
            assert!(WATCH.with(|slot| slot.borrow().is_none()));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{Event::*, Session};

    #[test]
    fn both_windows_report_only_one_query_and_cancellation_can_be_retried() {
        let mut session = Session::default();
        for (event, delivered) in [
            (Cancelled, false),
            (Preparing, true),
            (Preparing, false),
            (Cancelled, true),
            (Cancelled, false),
            (Preparing, true),
            (Ending, true),
            (Ending, false),
            (Preparing, false),
        ] {
            assert_eq!(session.transition(event), delivered);
        }
    }

    #[test]
    fn an_end_without_a_query_is_delivered() {
        assert!(Session::default().transition(Ending));
    }
}

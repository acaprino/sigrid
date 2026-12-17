//! The operating system's accent colour, read as `#rrggbb` so an app can feed the person's desktop
//! colour into Sigrid's theme palette. On Windows it reads DWM's `AccentColor` value from the
//! current user's registry; on other targets it returns `None`.

/// Converts a Windows DWM `AccentColor` DWORD (`0xAABBGGRR`, little-endian ABGR) into `#rrggbb`.
#[cfg(any(windows, test))]
fn abgr_to_hex(abgr: u32) -> String {
    let red = abgr & 0xff;
    let green = (abgr >> 8) & 0xff;
    let blue = (abgr >> 16) & 0xff;
    format!("#{red:02x}{green:02x}{blue:02x}")
}

/// Reads the operating system's accent colour as lowercase `#rrggbb`, or `None` when unavailable.
pub fn system_accent() -> Option<String> {
    #[cfg(windows)]
    {
        win::read_accent().map(abgr_to_hex)
    }
    #[cfg(not(windows))]
    {
        None
    }
}

#[cfg(windows)]
mod win {
    use windows_sys::Win32::System::Registry::{RegGetValueW, HKEY_CURRENT_USER, RRF_RT_REG_DWORD};

    fn wide(text: &str) -> Vec<u16> {
        text.encode_utf16().chain([0]).collect()
    }

    pub(super) fn read_accent() -> Option<u32> {
        let key = wide(r"Software\Microsoft\Windows\DWM");
        let value = wide("AccentColor");
        let mut data: u32 = 0;
        let mut size = u32::try_from(std::mem::size_of::<u32>()).ok()?;
        // SAFETY: the two strings end in a zero and outlive the call; `data` is a live 4-byte buffer.
        let code = unsafe {
            RegGetValueW(
                HKEY_CURRENT_USER,
                key.as_ptr(),
                value.as_ptr(),
                RRF_RT_REG_DWORD,
                std::ptr::null_mut(),
                (&raw mut data).cast(),
                &raw mut size,
            )
        };
        (code == 0 && size == 4).then_some(data)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn windows_dwm_abgr_converts_to_lowercase_rgb_hex() {
        assert_eq!(abgr_to_hex(0xffd4_7800), "#0078d4");
        assert_eq!(abgr_to_hex(0xff00_0000), "#000000");
        assert_eq!(abgr_to_hex(0xffff_ffff), "#ffffff");
        assert_eq!(abgr_to_hex(0x8048_1de1), "#e11d48");
    }
}

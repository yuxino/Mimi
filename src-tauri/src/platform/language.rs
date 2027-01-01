//! Native UI language selection shared by shell menus and OS adapters.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum NativeUiLanguage {
    Chinese,
    TraditionalChinese,
    English,
    Japanese,
    German,
    French,
    Korean,
    Thai,
    Russian,
    Spanish,
    PortugueseBrazil,
    Italian,
    Vietnamese,
    Indonesian,
    Turkish,
    Polish,
    Dutch,
    Ukrainian,
    Arabic,
    Malay,
}

impl NativeUiLanguage {
    pub(crate) const fn default_target_language(self) -> crate::core::models::TargetLanguage {
        use crate::core::models::TargetLanguage;
        match self {
            Self::Chinese => TargetLanguage::SimplifiedChinese,
            Self::TraditionalChinese => TargetLanguage::TraditionalChinese,
            Self::English => TargetLanguage::English,
            Self::Japanese => TargetLanguage::Japanese,
            Self::German => TargetLanguage::German,
            Self::French => TargetLanguage::French,
            Self::Korean => TargetLanguage::Korean,
            Self::Thai => TargetLanguage::Thai,
            Self::Russian => TargetLanguage::Russian,
            Self::Spanish => TargetLanguage::Spanish,
            Self::PortugueseBrazil => TargetLanguage::Portuguese,
            Self::Italian => TargetLanguage::Italian,
            Self::Vietnamese => TargetLanguage::Vietnamese,
            Self::Indonesian => TargetLanguage::Indonesian,
            Self::Turkish => TargetLanguage::Turkish,
            Self::Polish => TargetLanguage::Polish,
            Self::Dutch => TargetLanguage::Dutch,
            Self::Ukrainian => TargetLanguage::Ukrainian,
            Self::Malay => TargetLanguage::Malay,
            Self::Arabic => TargetLanguage::Arabic,
        }
    }
}

pub(crate) fn effective_native_ui_language(
    override_language: Option<&str>,
    system_language: Option<&str>,
) -> NativeUiLanguage {
    let language = match override_language {
        Some("zh") | Some("zh-TW") | Some("en") | Some("ja") | Some("de") | Some("fr")
        | Some("ko") | Some("th") | Some("ru") | Some("es") | Some("pt-BR") | Some("it")
        | Some("vi") | Some("id") | Some("tr") | Some("pl") | Some("nl") | Some("uk")
        | Some("ar") | Some("ms") => override_language,
        _ => system_language,
    }
    .unwrap_or("en")
    .split(['.', '@'])
    .next()
    .unwrap_or("en")
    .to_ascii_lowercase()
    .replace('_', "-");
    let base = language.split('-').next().unwrap_or("en");
    match base {
        "zh" => {
            let subtags: Vec<_> = language.split('-').skip(1).collect();
            let traditional = if subtags.contains(&"hant") {
                true
            } else if subtags.contains(&"hans") {
                false
            } else {
                subtags
                    .iter()
                    .any(|subtag| matches!(*subtag, "tw" | "hk" | "mo"))
            };
            if traditional {
                NativeUiLanguage::TraditionalChinese
            } else {
                NativeUiLanguage::Chinese
            }
        }
        "ja" => NativeUiLanguage::Japanese,
        "de" => NativeUiLanguage::German,
        "fr" => NativeUiLanguage::French,
        "ko" => NativeUiLanguage::Korean,
        "th" => NativeUiLanguage::Thai,
        "ru" => NativeUiLanguage::Russian,
        "es" => NativeUiLanguage::Spanish,
        "pt" => NativeUiLanguage::PortugueseBrazil,
        "it" => NativeUiLanguage::Italian,
        "vi" => NativeUiLanguage::Vietnamese,
        "id" | "in" => NativeUiLanguage::Indonesian,
        "tr" => NativeUiLanguage::Turkish,
        "pl" => NativeUiLanguage::Polish,
        "nl" => NativeUiLanguage::Dutch,
        "uk" => NativeUiLanguage::Ukrainian,
        "ms" => NativeUiLanguage::Malay,
        "ar" => NativeUiLanguage::Arabic,
        _ => NativeUiLanguage::English,
    }
}

/// Reads the operating-system language code when the preference follows the system.
#[cfg(target_os = "macos")]
pub(crate) fn system_language_code() -> Option<String> {
    use objc2::msg_send;
    use objc2::runtime::AnyClass;
    use objc2_foundation::{NSArray, NSString};
    unsafe {
        let locale_class = AnyClass::get(c"NSLocale")?;
        // The formatting locale's base language drops scripts such as Hant
        // and can differ from the user's preferred interface language.
        let languages: *mut NSArray<NSString> = msg_send![locale_class, preferredLanguages];
        languages
            .as_ref()?
            .firstObject()
            .map(|language| language.to_string())
    }
}

#[cfg(target_os = "windows")]
pub(crate) fn system_language_code() -> Option<String> {
    use windows_sys::Win32::Globalization::GetUserDefaultLocaleName;

    // Windows defines LOCALE_NAME_MAX_LENGTH as 85 UTF-16 code units,
    // including the trailing null terminator.
    let mut buffer = [0_u16; 85];
    let length =
        unsafe { GetUserDefaultLocaleName(buffer.as_mut_ptr(), i32::try_from(buffer.len()).ok()?) };
    if length <= 1 {
        return None;
    }
    String::from_utf16(&buffer[..usize::try_from(length - 1).ok()?]).ok()
}

#[cfg(target_os = "linux")]
pub(crate) fn system_language_code() -> Option<String> {
    ["LC_ALL", "LC_MESSAGES", "LANG"]
        .into_iter()
        .filter_map(|name| std::env::var(name).ok())
        .find(|value| !value.is_empty())
}

#[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
pub(crate) fn system_language_code() -> Option<String> {
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn arabic_regions_and_posix_locales_share_the_same_interface() {
        for locale in ["ar", "ar-SA", "ar-EG", "AR_AE.UTF-8", "ar_MA.UTF-8@arabic"] {
            assert_eq!(
                effective_native_ui_language(None, Some(locale)),
                NativeUiLanguage::Arabic
            );
            assert_eq!(
                effective_native_ui_language(Some("en"), Some(locale)),
                NativeUiLanguage::English
            );
        }
    }

    #[test]
    fn posix_locales_strip_charset_and_modifier_before_chinese_script_detection() {
        assert_eq!(
            effective_native_ui_language(None, Some("zh_TW.UTF-8")),
            NativeUiLanguage::TraditionalChinese
        );
        assert_eq!(
            effective_native_ui_language(None, Some("zh_HK.UTF-8@euro")),
            NativeUiLanguage::TraditionalChinese
        );
        assert_eq!(
            effective_native_ui_language(None, Some("zh-Hant-TW")),
            NativeUiLanguage::TraditionalChinese
        );
        assert_eq!(
            effective_native_ui_language(None, Some("zh_CN.UTF-8")),
            NativeUiLanguage::Chinese
        );
        assert_eq!(
            effective_native_ui_language(None, Some("zh-Hans-CN")),
            NativeUiLanguage::Chinese
        );
        assert_eq!(
            effective_native_ui_language(Some("zh-TW"), Some("zh_CN.UTF-8")),
            NativeUiLanguage::TraditionalChinese
        );
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn native_system_language_preserves_the_full_preferred_ui_language() {
        use objc2::{msg_send, runtime::AnyClass};
        use objc2_foundation::{NSArray, NSString};

        // Read the OS UI preference rather than its region-formatting locale.
        // The language code alone loses Chinese scripts and regional variants.
        let class = AnyClass::get(c"NSLocale").unwrap();
        let languages: *mut NSArray<NSString> = unsafe { msg_send![class, preferredLanguages] };
        let expected = unsafe { languages.as_ref() }
            .and_then(|languages| languages.firstObject())
            .map(|language| language.to_string());
        assert_eq!(system_language_code(), expected);
    }
}

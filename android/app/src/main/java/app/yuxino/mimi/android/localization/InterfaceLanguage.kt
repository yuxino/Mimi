package app.yuxino.mimi.android.localization

import android.content.Context
import android.content.res.Configuration
import android.os.Build
import android.os.LocaleList
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Spinner
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.app.LocaleManagerCompat
import androidx.core.os.LocaleListCompat
import app.yuxino.mimi.android.R
import java.util.Locale
import java.util.concurrent.CopyOnWriteArraySet

/** AppCompat owns persistence before API 33; Android owns it from API 33 onward. */
internal object InterfaceLanguage {
    val tags = listOf(
        "", "zh-Hans", "zh-Hant", "en", "ja", "de", "ko", "fr", "th", "ru",
        "es", "pt-BR", "it", "vi", "id", "tr", "pl", "nl", "uk", "ar", "ms",
    )
    private val labelIds = listOf(
        R.string.settings_language_system, R.string.settings_language_chinese,
        R.string.settings_language_traditional, R.string.lang_en, R.string.lang_ja,
        R.string.settings_language_german, R.string.lang_ko, R.string.settings_language_french,
        R.string.settings_language_thai, R.string.settings_language_russian,
        R.string.settings_language_spanish, R.string.settings_language_portuguese_br,
        R.string.settings_language_italian, R.string.settings_language_vietnamese,
        R.string.settings_language_indonesian, R.string.settings_language_turkish,
        R.string.settings_language_polish, R.string.settings_language_dutch,
        R.string.settings_language_ukrainian, R.string.settings_language_arabic,
        R.string.settings_language_malay,
    )
    private val listeners = CopyOnWriteArraySet<() -> Unit>()

    fun bind(activity: AppCompatActivity, picker: Spinner) {
        // Restoring an old view selection after a system language change would write it back.
        picker.isSaveFromParentEnabled = false
        picker.adapter = ArrayAdapter(activity, R.layout.mimi_spinner_item,
            labelIds.map(activity::getString)).apply {
            setDropDownViewResource(R.layout.mimi_spinner_dropdown)
        }
        var selected = indexOf(AppCompatDelegate.getApplicationLocales()[0])
        picker.setSelection(selected)
        picker.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                if (position == selected) return
                try {
                    AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(tags[position]))
                    selected = position
                    listeners.forEach { it() }
                } catch (_: RuntimeException) {
                    picker.setSelection(selected)
                    Toast.makeText(activity, R.string.settings_language_failed, Toast.LENGTH_LONG).show()
                }
            }
            override fun onNothingSelected(parent: AdapterView<*>?) = Unit
        }
    }

    fun addListener(listener: () -> Unit) { listeners.add(listener) }
    fun removeListener(listener: () -> Unit) { listeners.remove(listener) }

    /** Match desktop's script/region rules for Chinese, Portuguese and Indonesian. */
    fun indexOf(locale: Locale?): Int {
        if (locale == null) return 0
        val tag = when (locale.language) {
            "zh" -> if (locale.script == "Hant" || (locale.script != "Hans" && locale.country in setOf("TW", "HK", "MO")))
                "zh-Hant" else "zh-Hans"
            "pt" -> "pt-BR"
            "in" -> "id"
            else -> locale.language
        }
        return tags.indexOf(tag).coerceAtLeast(0)
    }

    fun effectiveTagForLocale(locale: Locale?): String {
        val index = indexOf(locale)
        return if (index > 0) tags[index] else "en"
    }

    fun defaultTargetLanguageForLocale(locale: Locale?): String = when (effectiveTagForLocale(locale)) {
        "zh-Hans" -> "zh"
        "zh-Hant" -> "zh_tw"
        "ja" -> "ja"
        "de" -> "de"
        "ko" -> "ko"
        "fr" -> "fr"
        "th" -> "th"
        "ru" -> "ru"
        "es" -> "es"
        "pt-BR" -> "pt"
        "it" -> "it"
        "vi" -> "vi"
        "id" -> "id"
        "tr" -> "tr"
        "pl" -> "pl"
        "nl" -> "nl"
        "uk" -> "uk"
        "ar" -> "ar"
        "ms" -> "ms"
        else -> "en"
    }

    fun defaultTargetLanguage(context: Context): String {
        val resolved = context(context).resources.configuration.locales
        return defaultTargetLanguageForLocale(if (resolved.isEmpty) Locale.getDefault() else resolved[0])
    }

    /** Window/service resources can diverge from activity locales on every API level. */
    fun context(context: Context): Context {
        val applicationLocales = if (Build.VERSION.SDK_INT >= 33)
            LocaleManagerCompat.getApplicationLocales(context) else AppCompatDelegate.getApplicationLocales()
        val locales = if (applicationLocales.isEmpty) LocaleManagerCompat.getSystemLocales(context)
            else applicationLocales
        if (locales.isEmpty || locales.toLanguageTags() == context.resources.configuration.locales.toLanguageTags()) return context
        return context.createConfigurationContext(Configuration(context.resources.configuration).apply {
            setLocales(LocaleList.forLanguageTags(locales.toLanguageTags()))
        })
    }
}

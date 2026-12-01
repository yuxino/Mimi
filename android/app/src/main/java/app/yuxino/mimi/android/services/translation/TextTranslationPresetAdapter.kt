package app.yuxino.mimi.android.services.translation

import android.content.Context
import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.services.presentation.translationPresetIcon
import app.yuxino.mimi.android.services.setup.TextTranslationPreset
import app.yuxino.mimi.android.services.setup.TextTranslationPresets

internal class TextTranslationPresetAdapter(
    context: Context,
    private val presets: List<TextTranslationPreset> = TextTranslationPresets.entries,
) : TranslationIconAdapter(
    context,
    listOf(context.getString(R.string.translation_preset_custom)) + presets.map { it.label },
) {
    override fun iconResource(position: Int): Int = translationPresetIcon(presets.getOrNull(position - 1)?.id)
}

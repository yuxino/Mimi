package app.yuxino.mimi.android.services.translation

import android.content.Context
import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.provider.HTTP_ASR_PRESETS
import app.yuxino.mimi.android.services.presentation.translationPresetIcon

/** Same icon row as the text-translation preset picker. Unknown ids keep the generic mark. */
internal class HttpAsrPresetAdapter(context: Context) : TranslationIconAdapter(
    context,
    listOf(context.getString(R.string.translation_preset_custom)) + HTTP_ASR_PRESETS.map { it.label },
) {
    override fun iconResource(position: Int): Int =
        translationPresetIcon(HTTP_ASR_PRESETS.getOrNull(position - 1)?.id)
}

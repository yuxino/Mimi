package app.yuxino.mimi.android.services.translation

import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.provider.HTTP_ASR_PRESETS
import app.yuxino.mimi.android.services.presentation.translationPresetIcon
import org.junit.Assert.assertEquals
import org.junit.Test

class HttpAsrPresetIconTest {
    @Test fun httpSpeechPresetsReuseExistingBrandMarksOrTheGenericPresetIcon() {
        val expected = mapOf(
            "openai" to R.drawable.ic_provider_openai,
            "siliconflow" to R.drawable.ic_provider_siliconflow,
            "openrouter" to R.drawable.ic_provider_openrouter,
            "groq" to R.drawable.ic_service_languages,
            "fasterWhisperLocal" to R.drawable.ic_service_languages,
        )
        assertEquals(expected.keys, HTTP_ASR_PRESETS.map { it.id }.toSet())
        for (preset in HTTP_ASR_PRESETS) {
            assertEquals(preset.id, expected.getValue(preset.id), translationPresetIcon(preset.id))
        }
        assertEquals(R.drawable.ic_service_languages, translationPresetIcon(null))
    }
}

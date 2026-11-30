package app.yuxino.mimi.android.provider.runtime

import app.yuxino.mimi.android.provider.ServiceProvider
import app.yuxino.mimi.android.provider.TextTranslationProvider
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class ProviderLanguageCatalogTest {
    @Test fun productionAlibabaUsesPcAudio3InsteadOfTheLegacyAndroidAsrCatalog() {
        val sources = ServiceProvider.DASHSCOPE.sourcesForTranslation(TextTranslationProvider.NONE)
        assertEquals(31, sources.size) // Audio3's 30 languages plus Automatic.
        for (code in listOf("nl", "el", "hu", "ro", "bg", "hr", "sk")) assertTrue(code in sources)
        for (code in listOf("yue", "tr", "uk", "is")) assertFalse(code in sources)
        assertEquals("nl" to "unused", ServiceProvider.DASHSCOPE.normalize("nl", "unused", TextTranslationProvider.NONE))
        assertEquals(25, ServiceProvider.DASHSCOPE.sources.size) // PC Lite intersection plus Automatic.
        assertFalse("no" in ServiceProvider.DASHSCOPE.sources)
    }

    @Test fun oldEmptyAndUnknownLanguagePreferencesNormalizeBeforeStarting() {
        for ((source, target) in listOf("" to "", "unknown" to "unknown", "yue" to "yue")) {
            val normalized = ServiceProvider.DASHSCOPE.normalize(source, target)
            assertTrue(ServiceProvider.DASHSCOPE.supportsPair(normalized.first, normalized.second))
            assertFalse(ServiceProvider.DASHSCOPE.supportsPair(source, target))
        }
    }

    @Test fun independentTranslationIntersectsAsrWithTheSelectedTextProvider() {
        val provider = ServiceProvider.DASHSCOPE
        val catalogs = JSONObject(requireNotNull(javaClass.getResourceAsStream("/translation-contracts.json"))
            .bufferedReader().use { it.readText() }).getJSONObject("textLanguageCatalogs")
        for ((route, key) in listOf(
            TextTranslationProvider.DEEPL to "deepL",
            TextTranslationProvider.DEEPLX to "deepLX",
        )) {
            val sourceArray = catalogs.getJSONObject(key).getJSONArray("sourceLanguages")
            val targetArray = catalogs.getJSONObject(key).getJSONArray("targetLanguages")
            val sourceCatalog = (0 until sourceArray.length()).map(sourceArray::getString)
            val targetCatalog = (0 until targetArray.length()).map(targetArray::getString)
            val recognition = provider.sourcesForTranslation(TextTranslationProvider.NONE)
            assertEquals(recognition.filter { it == "auto" || it in sourceCatalog }, provider.sourcesForTranslation(route))
            assertEquals(listOf("original") + targetCatalog, provider.targetsForTranslation(route))
            for (source in provider.sourcesForTranslation(route)) {
                val (from, to) = provider.normalize(source, "fr", route)
                assertTrue(provider.supportsPair(from, to, route))
            }
        }
        assertEquals("fr" to "fr", provider.normalize("fr", "fr", TextTranslationProvider.OPENAI_COMPATIBLE))
        assertFalse(provider.supportsPair("yue", "unused", TextTranslationProvider.NONE))
    }

    @Test fun selectedOriginalTargetRetainsTheCompleteRecognizerCatalogWithATranslatorConfigured() {
        for (provider in listOf(ServiceProvider.DASHSCOPE, ServiceProvider.XAI, ServiceProvider.OPENAI, ServiceProvider.AZURE, ServiceProvider.GEMINI)) {
            val xaiMode = if (provider == ServiceProvider.XAI) "asrMt" else "voice"
            val speechMode = if (provider.supportsSpeechTranslationMode) "asrMt" else "simultaneous"
            // OpenAI and Azure expose yue, not th, in their conservative realtime hint catalog.
            val recognizerOnlySource = if (provider in listOf(ServiceProvider.OPENAI, ServiceProvider.AZURE)) "yue" else "th"
            val translated = provider.sourcesForTranslation(TextTranslationProvider.DEEPLX,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode, target = "zh")
            val original = provider.sourcesForTranslation(TextTranslationProvider.DEEPLX,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode, target = "original")
            assertEquals(provider.sourcesForTranslation(TextTranslationProvider.NONE,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode), original)
            assertFalse("${provider.id}: translated catalog unexpectedly accepts $recognizerOnlySource", recognizerOnlySource in translated)
            assertTrue("${provider.id}: original catalog must retain $recognizerOnlySource", recognizerOnlySource in original)
            assertEquals(recognizerOnlySource to "original", provider.normalize(recognizerOnlySource, "original", TextTranslationProvider.DEEPLX,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode))
            val targets = provider.targetsForLanguageSelection(recognizerOnlySource, TextTranslationProvider.DEEPLX,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode)
            assertTrue("original" in targets)
            assertTrue("zh" in targets)
            val normalized = provider.normalize(recognizerOnlySource, "zh", TextTranslationProvider.DEEPLX,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode)
            assertEquals("zh", normalized.second)
            assertTrue(provider.supportsPair(normalized.first, normalized.second, TextTranslationProvider.DEEPLX,
                xaiSpeechMode = xaiMode, speechTranslationMode = speechMode))
        }
    }

    @Test fun originalLiteSourceCanReturnToTranslationAndRetainsTheSelectedQwenModel() {
        val provider = ServiceProvider.DASHSCOPE
        assertFalse("no" in provider.sourcesForTranslation(TextTranslationProvider.BUILTIN, target = "zh"))
        assertTrue("no" in provider.sourcesForTranslation(TextTranslationProvider.BUILTIN, target = "original"))
        assertEquals("no" to "original", provider.normalize("no", "original"))
        assertTrue("en" in provider.targetsForLanguageSelection("no", TextTranslationProvider.BUILTIN))
        val normalized = provider.normalize("no", "en")
        assertEquals("en", normalized.second)
        assertTrue(provider.supportsPair(normalized.first, normalized.second))
        for (model in listOf("flash", "plus")) {
            assertTrue("ro" in provider.targetsForLanguageSelection("no", TextTranslationProvider.BUILTIN, qwenMtModel = model))
            assertEquals("no" to "ro", provider.normalize("no", "ro", qwenMtModel = model))
        }
    }

    @Test fun sourceDependentTranslationDirectionsRemainFiltered() {
        val volcano = ServiceProvider.VOLCANO.targetsForLanguageSelection("ko", TextTranslationProvider.BUILTIN)
        assertTrue("zh" in volcano)
        assertFalse("ja" in volcano)
        val tencent = ServiceProvider.TENCENT.targetsForLanguageSelection("ru", TextTranslationProvider.BUILTIN)
        assertTrue("zh" in tencent)
        assertFalse("ja" in tencent)
    }
}

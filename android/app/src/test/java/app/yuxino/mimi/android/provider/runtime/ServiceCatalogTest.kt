package app.yuxino.mimi.android.provider.runtime

import app.yuxino.mimi.android.provider.DEFAULT_SERVICE_PROVIDER
import app.yuxino.mimi.android.provider.pickerEntry
import app.yuxino.mimi.android.provider.isValidSpeechModelOverride
import app.yuxino.mimi.android.provider.ORDERED_SERVICE_PROVIDERS
import app.yuxino.mimi.android.provider.SERVICE_PROVIDER_GROUPS
import app.yuxino.mimi.android.provider.ServiceConfiguration
import app.yuxino.mimi.android.provider.ServiceProvider
import app.yuxino.mimi.android.provider.TextTranslationProvider
import app.yuxino.mimi.android.services.setup.TextTranslationPresets
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class ServiceCatalogTest {
    private fun config(provider:ServiceProvider, vararg pairs:Pair<String,String>) = ServiceConfiguration(provider,mapOf("apiKey" to "test-key") + pairs)

    @Test fun modelCatalogFetchCoversBuiltInSpeechModelOverrides() {
        for (provider in listOf(ServiceProvider.OPENAI, ServiceProvider.GEMINI, ServiceProvider.XAI,
                ServiceProvider.DASHSCOPE, ServiceProvider.OPENROUTER_REALTIME)) {
            assertTrue(provider.supportsProviderModelCatalog)
        }
        assertFalse(ServiceProvider.TENCENT.supportsProviderModelCatalog)
        assertFalse(ServiceProvider.BAIDU.supportsProviderModelCatalog)
        assertFalse(ServiceProvider.OPENROUTER_REALTIME_ASR.supportsProviderModelCatalog)
    }

    @Test fun scribeIsNotASimultaneousTranslationModel() {
        assertFalse(isValidSpeechModelOverride("elevenlabs/scribe-v3-live", allowNamespaced = true))
        assertTrue(isValidSpeechModelOverride("google/gemini-live-duplex-1", allowNamespaced = true))
    }

    @Test fun catalogHasAllDesktopServicesAndPreservesExistingIds() {
        assertEquals(12,ServiceProvider.entries.size)
        assertEquals("openRouter", ServiceProvider.OPENROUTER.wireProvider)
        val openRouterSources = ServiceProvider.OPENROUTER.sources
        assertTrue(openRouterSources.contains("en") && openRouterSources.contains("zh") && openRouterSources.contains("auto"))
        assertTrue(openRouterSources.all { it == "auto" || (it.length == 2 && it.all { ch -> ch in 'a'..'z' }) })
        assertFalse(openRouterSources.contains("yue") || openRouterSources.contains("zh_tw") || openRouterSources.contains("en-US"))
        assertEquals(ServiceProvider.CUSTOM_HTTP, ServiceProvider.fromId("customOpenAIHttpASR"))
        assertEquals(ServiceProvider.DASHSCOPE,ServiceProvider.fromId("dashscope"))
        assertEquals(ServiceProvider.OPENAI,ServiceProvider.fromId("openai"))
        assertFalse(ServiceProvider.TENCENT.configured(mapOf("apiKey" to "irrelevant")))
        assertFalse(ServiceProvider.AZURE.configured(mapOf("apiKey" to "only-a-key")))
    }
    @Test fun switchingFromAutoToExplicitProviderChoosesSupportedDifferentLanguages() {
        for(p in ServiceProvider.entries.filter { !it.defaultsToOriginalCaptions }) {
            val (source,target)=p.normalize("auto","zh")
            assertTrue(source in p.sources); assertTrue(target in p.targets); assertTrue(p.supportsPair(source, target))
            val pair=p.normalize("ko","ko"); assertTrue(pair.first in p.sources); assertTrue(pair.second in p.targets)
        }
        for (p in listOf(ServiceProvider.OPENROUTER, ServiceProvider.CUSTOM_HTTP, ServiceProvider.OPENROUTER_REALTIME_ASR)) {
            assertEquals(listOf("original"), p.targets)
            assertEquals("auto" to "zh", p.normalize("auto", "zh", TextTranslationProvider.NONE))
            assertTrue(p.supportsPair("auto", "zh", TextTranslationProvider.NONE))
            val targets = p.targetsForTranslation(TextTranslationProvider.OPENAI_COMPATIBLE)
            assertTrue(p.id, "zh" in targets && "en" in targets && "original" in targets)
            assertEquals("en" to "zh", p.normalize("en", "zh", TextTranslationProvider.OPENAI_COMPATIBLE))
            assertTrue(p.supportsPair("en", "zh", TextTranslationProvider.OPENAI_COMPATIBLE))
            val deepLTargets = p.targetsForTranslation(TextTranslationProvider.DEEPL)
            assertTrue(p.id, "zh" in deepLTargets && "original" in deepLTargets)
            assertEquals("en" to "zh", p.normalize("en", "zh", TextTranslationProvider.DEEPL))
        }
        assertEquals("auto" to "zh",ServiceProvider.OPENAI.normalize("en","zh"))
        assertTrue(ServiceProvider.VOLCANO.sources.contains("ko"))
        assertFalse(ServiceProvider.VOLCANO.supportsPair("ko", "ja"))
    }
    @Test fun genericTextTargetsStaySeparateFromSpeechAndStrictTranslationCatalogs() {
        val cases = JSONObject(requireNotNull(javaClass.getResourceAsStream("/translation-contracts.json"))
            .bufferedReader().use { it.readText() }).getJSONArray("requests")
        val expectedTargets = (0 until cases.length()).map(cases::getJSONObject)
            .filter { it.getString("provider") == "openaiCompatible" && !it.isNull("expected") }
            .map { it.getString("target") }.toSet() + "original"
        for (route in listOf(TextTranslationProvider.OPENAI_COMPATIBLE, TextTranslationProvider.CHAT_MOCK)) {
            val targets = ServiceProvider.DASHSCOPE.targetsForTranslation(route)
            assertEquals(expectedTargets, targets.toSet())
            assertTrue(targets.contains("original"))
            for (target in targets) assertEquals("auto" to target, ServiceProvider.DASHSCOPE.normalize("auto", target, route))
            assertEquals("ja" to "zh_tw", ServiceProvider.DASHSCOPE.normalize("ja", "zh_tw", route))
            // The runtime shares PC's Audio3 source catalog and same-language behavior.
            assertEquals("fr" to "fr", ServiceProvider.DASHSCOPE.normalize("fr", "fr", route))
            for (provider in ServiceProvider.entries.filter { it != ServiceProvider.DASHSCOPE && !it.defaultsToOriginalCaptions }) {
                assertEquals(provider.targets, provider.targetsForTranslation(route))
            }
            for (provider in listOf(ServiceProvider.OPENROUTER, ServiceProvider.CUSTOM_HTTP, ServiceProvider.OPENROUTER_REALTIME_ASR)) {
                assertEquals(expectedTargets, provider.targetsForTranslation(route).toSet())
                assertEquals("ja" to "zh_tw", provider.normalize("ja", "zh_tw", route))
            }
        }
        assertTrue(ServiceProvider.DASHSCOPE.targetsForTranslation(TextTranslationProvider.BUILTIN).contains("original"))
        assertFalse(ServiceProvider.DASHSCOPE.targetsForTranslation(TextTranslationProvider.BUILTIN).contains("yue"))
        assertEquals("auto" to "fr", ServiceProvider.DASHSCOPE.normalize("auto", "fr"))

    }

    @Test fun selectedQwenModelControlsAndroidLanguageChoicesAndNormalization() {
        val provider = ServiceProvider.DASHSCOPE
        assertFalse("ro" in provider.targetsForTranslation(TextTranslationProvider.BUILTIN, qwenMtModel = "lite"))
        for (model in listOf("flash", "plus")) {
            assertTrue("ro" in provider.targetsForTranslation(TextTranslationProvider.BUILTIN, qwenMtModel = model))
            assertTrue("no" in provider.sourcesForTranslation(TextTranslationProvider.BUILTIN, qwenMtModel = model))
            assertEquals("auto" to "ro", provider.normalize("auto", "ro", qwenMtModel = model))
            assertTrue(provider.supportsPair("auto", "ro", qwenMtModel = model))
        }
    }

    @Test fun credentialsDoNotLeakThroughObjectDiagnostics() {
        assertFalse(config(ServiceProvider.GEMINI,"apiKey" to "do-not-print").toString().contains("do-not-print"))
    }

    @Test fun providerGroupsAndPresetsUseOneInternationalFirstOrderWithoutDroppingAnyService() {
        assertEquals(listOf("cloud", "moreCloud", "custom"), SERVICE_PROVIDER_GROUPS.map { it.id })
        assertEquals(listOf(ServiceProvider.OPENAI, ServiceProvider.GEMINI, ServiceProvider.XAI, ServiceProvider.OPENROUTER, ServiceProvider.AZURE),
            SERVICE_PROVIDER_GROUPS.first().providers)
        assertEquals(listOf(ServiceProvider.CUSTOM_HTTP), SERVICE_PROVIDER_GROUPS.last().providers)
        assertEquals(ServiceProvider.OPENAI, DEFAULT_SERVICE_PROVIDER)
        assertEquals(ServiceProvider.entries.map { it.pickerEntry }.toSet(), ORDERED_SERVICE_PROVIDERS.toSet())
        assertEquals(ServiceProvider.OPENROUTER, ServiceProvider.OPENROUTER_REALTIME.pickerEntry)
        assertEquals(ServiceProvider.OPENROUTER, ServiceProvider.OPENROUTER_REALTIME_ASR.pickerEntry)
        assertEquals(ServiceProvider.OPENROUTER_REALTIME, ServiceProvider.fromId("openRouterRealtime"))
        assertEquals(ServiceProvider.OPENROUTER_REALTIME_ASR, ServiceProvider.fromId("openRouterRealtimeAsr"))
        assertEquals("openRouterRealtimeAsr", ServiceProvider.OPENROUTER_REALTIME_ASR.wireProvider)
        assertFalse(ServiceProvider.OPENROUTER_REALTIME_ASR.isHttpAsr)
        assertTrue(ServiceProvider.OPENROUTER_REALTIME_ASR.defaultsToOriginalCaptions)
        assertEquals(ServiceProvider.OPENROUTER, ServiceProvider.fromId("openrouter"))
        assertEquals(ORDERED_SERVICE_PROVIDERS.distinct(), ORDERED_SERVICE_PROVIDERS)
        assertEquals(
            listOf(ServiceProvider.OPENAI, ServiceProvider.GEMINI, ServiceProvider.XAI, ServiceProvider.OPENROUTER, ServiceProvider.AZURE),
            ORDERED_SERVICE_PROVIDERS.take(5),
        )
        assertEquals(
            listOf("openai", "gemini", "openrouter", "deepseek", "ollama", "lmStudio"),
            TextTranslationPresets.entries.map { it.id }.take(6),
        )
    }
}

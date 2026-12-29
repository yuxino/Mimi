package app.yuxino.mimi.android.settings

import app.yuxino.mimi.android.provider.ServiceConfiguration
import app.yuxino.mimi.android.provider.ServiceProvider
import app.yuxino.mimi.android.provider.TextTranslationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SettingsStoreOriginalTextTest {
    @Test fun regionalLiveTranslateNeedsAWorkspaceOrValidOverride() {
        fun ready(workspace: String, endpoint: String) = SettingsStore.speechEndpointReady(
            ServiceConfiguration(ServiceProvider.DASHSCOPE, mapOf("apiKey" to "synthetic"),
                alibabaRealtimeMode = "liveTranslate", alibabaWorkspaceId = workspace, speechEndpointOverride = endpoint))
        assertFalse(ready(" ", " "))
        assertTrue(ready("workspace", ""))
        assertTrue(ready("", "wss://ws.ap-southeast-1.maas.aliyuncs.com/api-ws/v1/realtime"))
        assertFalse(ready("workspace", "http://remote.test"))
    }

    @Test fun alibabaLiveTranslateUsesOriginalTargetAndIgnoresRetainedTextProvider() {
        val speech = ServiceConfiguration(ServiceProvider.DASHSCOPE, emptyMap(), alibabaRealtimeMode = "liveTranslate")
        for (translation in listOf(TextTranslationProvider.BUILTIN, TextTranslationProvider.NONE, TextTranslationProvider.DEEPLX)) {
            assertTrue(SettingsStore.originalTextOnly(speech, translation, "original"))
            assertFalse(SettingsStore.originalTextOnly(speech, translation, "fr"))
        }
    }

    @Test fun independentModesKeepOriginalTargetAndDisabledTranslationBehavior() {
        val configurations = listOf(
            ServiceConfiguration(ServiceProvider.DASHSCOPE, emptyMap()),
            ServiceConfiguration(ServiceProvider.OPENAI, emptyMap(), speechTranslationMode = "asrMt"),
            ServiceConfiguration(ServiceProvider.GEMINI, emptyMap(), speechTranslationMode = "asrMt"),
            ServiceConfiguration(ServiceProvider.AZURE, emptyMap(), speechTranslationMode = "asrMt"),
            ServiceConfiguration(ServiceProvider.XAI, emptyMap(), xaiSpeechMode = "asrMt"),
        )
        for (speech in configurations) {
            assertTrue(speech.provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.OPENAI_COMPATIBLE, "original"))
            assertFalse(speech.provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.OPENAI_COMPATIBLE, "fr"))
            assertTrue(speech.provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.NONE, "fr"))
        }
        assertTrue(SettingsStore.originalTextOnly(configurations.last(), TextTranslationProvider.BUILTIN, "fr"))
        for (provider in listOf(ServiceProvider.OPENROUTER, ServiceProvider.CUSTOM_HTTP, ServiceProvider.OPENROUTER_REALTIME_ASR)) {
            val speech = ServiceConfiguration(provider, emptyMap())
            assertTrue(provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.NONE, "fr"))
            assertTrue(provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.BUILTIN, "fr"))
            assertTrue(provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.OPENAI_COMPATIBLE, "original"))
            assertFalse(provider.id, SettingsStore.originalTextOnly(speech, TextTranslationProvider.OPENAI_COMPATIBLE, "fr"))
        }
    }

    @Test fun simultaneousModesIgnoreStaleOriginalTargetAndDisabledTextProvider() {
        for (provider in ServiceProvider.entries.filter { it != ServiceProvider.DASHSCOPE && !it.defaultsToOriginalCaptions }) {
            val speech = ServiceConfiguration(provider, emptyMap())
            for (translation in listOf(TextTranslationProvider.BUILTIN, TextTranslationProvider.NONE)) {
                assertFalse(provider.id, SettingsStore.originalTextOnly(speech, translation, "original"))
            }
        }
    }
}

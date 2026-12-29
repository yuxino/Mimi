package app.yuxino.mimi.android.presets

import app.yuxino.mimi.android.presets.LanguagePreset.Proposal
import app.yuxino.mimi.android.presets.LanguagePreset.Result
import app.yuxino.mimi.android.provider.ServiceProvider
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class LanguagePresetTest {
    @get:Rule val temp = TemporaryFolder()

    private fun parse(wire: String) = LanguagePreset.parse(wire.toByteArray())

    @Test fun supportedPairsMatchDesktopExportExactly() {
        val root = File(checkNotNull(System.getProperty("mimi.repositoryRoot")))
        val desktop = root.resolve("src/windows/settings/services/languages/osuPresets.json")
        val keys = JSONObject(desktop.readText()).keySet()
        val android = listOf(ServiceProvider.GEMINI, ServiceProvider.OPENAI).flatMap { provider ->
            provider.targets.map { target -> "${provider.wireProvider} $target" }
        }
        assertEquals(keys, android.toSet())
    }

    @Test fun exactProviderAndLanguage() {
        for (provider in listOf(ServiceProvider.GEMINI, ServiceProvider.OPENAI)) {
            for (target in provider.targets) {
                val preset = requireNotNull(parse(provider.wireProvider + " " + target))
                assertEquals(provider, preset.provider)
                assertEquals(target, preset.target)
            }
        }
    }

    @Test fun malformedAndUnrelatedValuesFailClosed() {
        listOf("", "openAIRealtime", "openAIRealtime ", "openAIRealtime th", "openAIRealtime pt-BR",
            "googleGeminiLive pt", "googleGeminiLive zh_TW", "googleGeminiLive TH",
            "googleGeminiLive th ", "googleGeminiLive th\n", "googleGeminiLive  th",
            "googleGeminiLive th\u0000", "googleGeminiLive th model=x", "appleSpeech zh",
            "azureOpenAIRealtime en", "gemini zh", "openAIRealtime zh key=x", "googleGeminiLive ../zh",
            "https://example.invalid", "googleGeminiLive 自动", "x".repeat(33)).forEach {
            assertNull(parse(it))
        }
        assertNull(LanguagePreset.parse(byteArrayOf(-1, 0)))
    }

    @Test fun noWriteOnPreviewDismissOrReplay() {
        val dir = temp.root
        val preview = Proposal(dir, requireNotNull(parse("googleGeminiLive th")))
        assertFalse(preview.exists())
        assertTrue(dir.list()!!.isEmpty())
        preview.cancel()
        assertEquals(Result.CANCELLED, preview.confirm())
        assertTrue(dir.list()!!.isEmpty())
    }

    @Test fun addOnceWithoutReplacingOtherRecordsOrSwitching() {
        val dir = temp.root
        val active = dir.resolve("active").apply { writeText("synthetic-existing-service") }
        val preset = requireNotNull(parse("openAIRealtime ja"))
        val first = Proposal(dir, preset)
        val stale = Proposal(dir, preset)
        assertEquals(Result.ADDED, first.confirm())
        assertEquals(Result.CANCELLED, first.confirm())
        val before = dir.listFiles()!!.single { it != active }
        before.writeText("preserve")
        assertEquals(Result.DUPLICATE, stale.confirm())
        assertEquals("preserve", before.readText())
        assertTrue(Proposal(dir, preset).exists())
        assertEquals(Result.ADDED, Proposal(dir, requireNotNull(parse("googleGeminiLive ja"))).confirm())
        assertEquals(setOf("ja"), LanguagePreset.savedTargets(dir, ServiceProvider.GEMINI))
        assertEquals(setOf("ja"), LanguagePreset.savedTargets(dir, ServiceProvider.OPENAI))
        assertEquals(emptySet<String>(), LanguagePreset.savedTargets(dir, ServiceProvider.AZURE))
        assertEquals("synthetic-existing-service", active.readText())
        assertEquals(3, dir.list()!!.size)
    }

    @Test fun failedWriteIsNotReportedAsSaved() {
        val file = temp.newFile()
        assertEquals(Result.FAILED, Proposal(file, requireNotNull(parse("openAIRealtime pt"))).confirm())
    }
}

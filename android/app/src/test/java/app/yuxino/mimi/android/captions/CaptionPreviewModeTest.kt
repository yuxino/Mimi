package app.yuxino.mimi.android.captions

import org.junit.Assert.assertEquals
import org.junit.Test

class CaptionPreviewModeTest {
    private val chinese = "这是一条示例字幕。"
    private val english = "This is a sample subtitle."

    @Test
    fun filteringKeepsTheBilingualSampleSource() {
        for (mode in listOf(CaptionDisplayMode.ORIGINAL, CaptionDisplayMode.TRANSLATION, CaptionDisplayMode.BILINGUAL)) {
            val preview = CaptionPreviewMode(mode, originalOnly = false)
            assertEquals(mode, preview.displayMode)
            assertEquals(mode.name, english, preview.sampleSource(chinese, chinese) { english })
        }
    }

    @Test
    fun sourceOnlyServiceKeepsItsOwnSampleEvenWhenTheStringsMatch() {
        for (mode in CaptionDisplayMode.entries) {
            val preview = CaptionPreviewMode(mode, originalOnly = true)
            assertEquals(CaptionDisplayMode.ORIGINAL, preview.displayMode)
            assertEquals(chinese, preview.sampleSource(chinese, chinese) { error("No translation requested") })
        }
    }

    @Test
    fun distinctJapaneseExamplesNeedNoReplacement() {
        val original = "これは字幕の表示例です。"
        for (mode in CaptionDisplayMode.entries) {
            val preview = CaptionPreviewMode(mode, originalOnly = false)
            assertEquals(original, preview.sampleSource(original, "字幕の表示例です。") { error("Already distinct") })
        }
    }
}

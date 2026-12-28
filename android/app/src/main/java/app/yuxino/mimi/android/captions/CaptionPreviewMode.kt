package app.yuxino.mimi.android.captions

/** A display filter hides a row of the same pair. A source-only service has no pair. */
internal class CaptionPreviewMode(mode: CaptionDisplayMode, private val originalOnly: Boolean) {
    val displayMode = if (originalOnly) CaptionDisplayMode.ORIGINAL else mode

    fun sampleSource(original: String, translated: String, alternate: () -> String): String =
        if (!originalOnly && original == translated) alternate() else original
}

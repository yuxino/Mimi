package app.yuxino.mimi.android.presets

internal class OversizedPresetImage : IllegalArgumentException()

/** Keep encoded input and native QR decoding bounded; never resample untrusted images. */
internal object PresetImageLimits {
    const val MAX_FILE_MIB = 4
    const val MAX_EDGE = 2048
    private const val MAX_FILE_BYTES = MAX_FILE_MIB * 1024 * 1024
    private const val MIN_EDGE = 21

    fun requireRoomFor(currentBytes: Int, count: Int) {
        require(currentBytes >= 0 && count > 0)
        if (currentBytes > MAX_FILE_BYTES - count) throw OversizedPresetImage()
    }

    fun requireDimensions(width: Int, height: Int) {
        if (width > MAX_EDGE || height > MAX_EDGE) throw OversizedPresetImage()
        require(width >= MIN_EDGE && height >= MIN_EDGE)
    }
}

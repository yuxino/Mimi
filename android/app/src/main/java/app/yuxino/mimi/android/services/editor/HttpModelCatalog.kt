package app.yuxino.mimi.android.services.editor

/** Main-thread state for a single editor. Only model IDs are cached. */
internal class HttpModelCatalog {
    private var revision = 0L
    private var active: Long? = null
    private var models = emptyList<String>()
    private var expiresAt = 0L
    val loading get() = active != null

    fun cached(now: Long): List<String> = if (now < expiresAt) models else emptyList()

    fun begin(): Long? {
        if (loading) return null
        return (++revision).also { active = it }
    }

    fun invalidate(clearCache: Boolean = true) {
        ++revision
        if (clearCache) {
            models = emptyList()
            expiresAt = 0L
        }
    }

    // Keep a single in-flight request even if the draft changes mid-fetch.
    // Never queue requests containing obsolete credentials behind it.
    fun finish(request: Long, result: List<String>?, now: Long): Boolean {
        if (active != request) return false
        active = null
        if (request != revision) return false
        if (result != null) {
            models = result
            expiresAt = now + 5 * 60_000L
        }
        return true
    }
}

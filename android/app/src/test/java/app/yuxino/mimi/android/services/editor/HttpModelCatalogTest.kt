package app.yuxino.mimi.android.services.editor

import org.junit.Assert.*
import org.junit.Test

class HttpModelCatalogTest {
    @Test fun staleResultsNeverPopulateANewDraftOrDismissANewerRequest() {
        val state = HttpModelCatalog()
        val first = state.begin()!!
        state.invalidate()
        assertNull(state.begin())
        assertFalse(state.finish(first, listOf("old"), 10))
        assertTrue(state.cached(11).isEmpty())
        val next = state.begin()!!
        assertFalse(state.finish(first, listOf("late"), 11))
        assertTrue(state.loading)
        assertTrue(state.finish(next, listOf("current"), 12))
        assertFalse(state.loading)
        assertEquals(listOf("current"), state.cached(13))
    }

    @Test fun cacheExpiresAndSurvivesModelEditsAndTransientErrorsOnly() {
        val state = HttpModelCatalog()
        val models = listOf("first", "second")
        state.finish(state.begin()!!, models, 1)
        state.invalidate(clearCache = false)
        state.finish(state.begin()!!, null, 2)
        assertEquals(models, state.cached(3))
        assertTrue(state.cached(300001).isEmpty())
        state.finish(state.begin()!!, models, 400000)
        state.invalidate()
        assertTrue(state.cached(400001).isEmpty())
        state.finish(state.begin()!!, models, 500000)
        state.finish(state.begin()!!, emptyList(), 500001)
        assertTrue(state.cached(500002).isEmpty())
    }
}

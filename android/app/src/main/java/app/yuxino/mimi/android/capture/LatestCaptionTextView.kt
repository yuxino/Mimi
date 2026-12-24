package app.yuxino.mimi.android.capture

import android.content.Context
import android.annotation.SuppressLint
import android.graphics.Canvas
import android.graphics.Paint
import android.view.ViewTreeObserver
import android.widget.TextView

/** A bounded compact viewport following the latest lines without discarding text. */
// Shared by the preview and system overlay, which has no AppCompat Activity/theme.
@SuppressLint("AppCompatCustomView")
internal class LatestCaptionTextView(context: Context) : TextView(context) {
    init {
        // Reserve both bearings before wrapping so an outline at either edge
        // stays inside the row. Dragging opacity must never change line breaks.
        val bearing = (resources.displayMetrics.density + .5f).toInt().coerceAtLeast(1)
        setPaddingRelative(bearing, 0, bearing, 0)
        // Avoid a single punctuation mark on the last visible line. Android
        // balances whole words and script-specific break opportunities.
        breakStrategy = android.graphics.text.LineBreaker.BREAK_STRATEGY_BALANCED
    }

    var followsLatest = true
    var outlineColor: Int = 0
        set(value) {
            if (field != value) { field = value; invalidate() }
        }

    override fun onDraw(canvas: Canvas) {
        // Outline the existing shaped glyphs at their exact baseline. Re-layout or
        // a second TextView would desynchronize the two layers during streaming.
        val lines = layout
        if (outlineColor != 0 && lines != null && lines.lineCount > 0 && text.isNotEmpty()) {
            val ink = lines.paint
            val previousColor = ink.color
            val previousStyle = ink.style
            val previousJoin = ink.strokeJoin
            val previousWidth = ink.strokeWidth
            val checkpoint = canvas.save()
            try {
                canvas.translate(compoundPaddingLeft.toFloat(), (baseline - lines.getLineBaseline(0)).toFloat())
                ink.style = Paint.Style.STROKE
                ink.strokeJoin = Paint.Join.ROUND
                ink.strokeWidth = (textSize * .085f).coerceIn(1f, 2f * resources.displayMetrics.density)
                ink.color = outlineColor
                lines.draw(canvas)
            } finally {
                ink.color = previousColor
                ink.style = previousStyle
                ink.strokeJoin = previousJoin
                ink.strokeWidth = previousWidth
                canvas.restoreToCount(checkpoint)
            }
        }
        super.onDraw(canvas)
    }
    private val followLatest = ViewTreeObserver.OnPreDrawListener {
        // Reconcile in this frame. Cancelling the whole window draw here can
        // starve painting while streaming text keeps requesting new layouts.
        followTail()
        true
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        viewTreeObserver.addOnPreDrawListener(followLatest)
    }

    override fun onDetachedFromWindow() {
        viewTreeObserver.removeOnPreDrawListener(followLatest)
        super.onDetachedFromWindow()
    }

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
        super.onLayout(changed, left, top, right, bottom)
        followTail()
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        super.onMeasure(widthMeasureSpec, heightMeasureSpec)
        val textLayout = layout ?: return
        if (!followsLatest || textLayout.lineCount == 0 || android.view.View.MeasureSpec.getMode(heightMeasureSpec) == android.view.View.MeasureSpec.EXACTLY) return
        // TextView's maxLines measures the first lines. A tail can contain a
        // taller fallback font, so size the viewport for the actual last lines.
        val first = (textLayout.lineCount - maxLines).coerceAtLeast(0)
        val tailHeight = textLayout.getLineBottom(textLayout.lineCount - 1) - textLayout.getLineTop(first) +
            compoundPaddingTop + compoundPaddingBottom
        setMeasuredDimension(measuredWidth, resolveSize(tailHeight, heightMeasureSpec))
    }

    override fun onPreDraw(): Boolean {
        // TextView brings the first line into view after setText/measurement.
        // Finish that native reconciliation before following our newest line,
        // so it cannot reset the viewport after our observer already ran.
        super.onPreDraw()
        followTail()
        return true
    }

    private fun followTail(): Boolean {
        val textLayout = layout ?: return false
        val visibleHeight = height - compoundPaddingTop - compoundPaddingBottom
        if (visibleHeight <= 0) return false
        // Align a whole line, rather than cutting through the preceding line's
        // glyphs because the first line includes extra font padding.
        val firstVisibleLine = if (followsLatest) (textLayout.lineCount - maxLines).coerceAtLeast(0) else 0
        val tail = textLayout.getLineTop(firstVisibleLine)
        if (scrollY == tail) return false
        scrollTo(0, tail)
        return true
    }
}

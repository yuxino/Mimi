package app.yuxino.mimi.android.ui.layout

import android.content.Context
import android.util.AttributeSet
import android.view.Gravity
import android.widget.LinearLayout

/** Keep the selection and label together where they fit. Stack for long names and larger text. */
class LabeledPickerRow @JvmOverloads constructor(context: Context, attrs: AttributeSet? = null) : LinearLayout(context, attrs) {
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val heading = getChildAt(0)
        val picker = getChildAt(1)
        val natural = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
        heading.measure(natural, natural)
        picker.measure(natural, natural)
        val gap = (8 * resources.displayMetrics.density).toInt()
        val inline = heading.measuredWidth + gap + picker.measuredWidth <= MeasureSpec.getSize(widthMeasureSpec)
        orientation = if (inline) HORIZONTAL else VERTICAL
        gravity = Gravity.CENTER_VERTICAL
        (heading.layoutParams as LayoutParams).apply {
            width = if (inline) LayoutParams.WRAP_CONTENT else LayoutParams.MATCH_PARENT
            marginEnd = if (inline) gap else 0
        }
        (picker.layoutParams as LayoutParams).apply {
            width = if (inline) 0 else LayoutParams.MATCH_PARENT
            weight = if (inline) 1f else 0f
        }
        super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    }
}

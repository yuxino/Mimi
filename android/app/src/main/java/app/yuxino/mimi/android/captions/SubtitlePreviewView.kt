package app.yuxino.mimi.android.captions

import android.content.Context
import android.os.Build
import android.util.AttributeSet
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.capture.OverlayPlacement
import app.yuxino.mimi.android.localization.InterfaceLanguage
import app.yuxino.mimi.android.settings.SettingsStore

/** A scaled view of the actual native caption window; never starts capture or a provider. */
class SubtitlePreviewView @JvmOverloads constructor(context: Context, attrs: AttributeSet? = null) : LinearLayout(context, attrs) {
    private val labels = LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL }
    private var heightLimit = Int.MAX_VALUE
    private val previewLabel = TextView(context)
    private val exampleLabel = TextView(context)
    internal val stage = CaptionPreviewStage(context)
    internal var frame: View = View(context)
        private set
    private var identity = ""
    private var currentStyle: CaptionFrameStyle? = null
    private var displayMode = CaptionDisplayMode.BILINGUAL
    private lateinit var source: TextView
    private lateinit var translation: TextView
    private lateinit var status: TextView

    init {
        orientation = VERTICAL
        previewLabel.textSize = 15f
        previewLabel.typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL)
        previewLabel.setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
        exampleLabel.textSize = 12f
        exampleLabel.setTextColor(ContextCompat.getColor(context, R.color.mimi_muted))
        exampleLabel.setPaddingRelative(dp(8), dp(3), dp(8), dp(3))
        exampleLabel.setBackgroundResource(R.drawable.mimi_surface)
        labels.addView(previewLabel, LayoutParams(0, -2, 1f))
        labels.addView(exampleLabel)
        addView(labels)
        addView(stage, LayoutParams(-1, dp(156)).apply { topMargin = dp(8) })
        configure(16, android.graphics.Color.WHITE, 100, 80, "zh", false)
    }

    fun configure(fontSize: Int, color: Int, opacity: Int, backgroundAlpha: Int, targetLang: String,
                  immersive: Boolean, originalOnly: Boolean = false, mode: CaptionDisplayMode = CaptionDisplayMode.BILINGUAL,
                  widthPercent: Int = 92, live: Boolean = false, alignment: CaptionAlignment = CaptionAlignment.CENTER,
                  heightPercent: Int = SettingsStore.DEFAULT_OVERLAY_HEIGHT,
                  backgroundColor: Int = CaptionColorMath.DEFAULT_BG_COLOR) {
        val preview = CaptionPreviewMode(mode, originalOnly)
        displayMode = preview.displayMode
        val localized = InterfaceLanguage.context(context.applicationContext)
        val nextIdentity = "$immersive|${localized.resources.configuration.locales}"
        if (identity != nextIdentity) {
            identity = nextIdentity
            frame = if (immersive) CompactCaptionView(localized) else CaptionPanelView(localized)
            stage.replaceFrame(frame)
            when (val current = frame) {
                is CaptionPanelView -> { source = current.source; translation = current.translation; status = current.status }
                is CompactCaptionView -> { source = current.source; translation = current.translation; status = current.status }
            }
        }
        val style = CaptionFrameStyle(fontSize, color, opacity.coerceIn(20, 100), backgroundAlpha, displayMode, alignment, SettingsStore.subtitleDividers(context), backgroundColor)
        currentStyle = style
        applyFrameStyle(style)
        (frame as? CaptionPanelView)?.setPreviewState(live, SettingsStore.overlayAdjustable(context))
        stage.configure(widthPercent, heightPercent, immersive)
        previewLabel.setText(if (live) R.string.home_title else R.string.preview_label)
        exampleLabel.visibility = if (live) GONE else VISIBLE
        exampleLabel.setText(R.string.preview_example)
        if (!live) {
            val original = context.getString(when (targetLang) {
                "en" -> R.string.preview_zh
                "th", "ru", "es", "pt", "pt-BR", "it", "vi", "id", "ms", "tr", "pl", "nl", "uk", "de", "fr", "ko",
                "ar", "ar-AE", "ar-EG", "ar-SA" -> R.string.preview_en
                else -> R.string.preview_source
            })
            val translated = context.getString(when (targetLang) {
                "en" -> R.string.preview_en
                "ja" -> R.string.preview_ja
                "th" -> R.string.preview_th
                "ru" -> R.string.preview_ru
                "es" -> R.string.preview_es
                "pt", "pt-BR" -> R.string.preview_pt_br
                "it" -> R.string.preview_it
                "vi" -> R.string.preview_vi
                "id" -> R.string.preview_id
                "ms" -> R.string.preview_ms
                "tr" -> R.string.preview_tr
                "pl" -> R.string.preview_pl
                "nl" -> R.string.preview_nl
                "uk" -> R.string.preview_uk
                "ar", "ar-AE", "ar-EG", "ar-SA" -> R.string.preview_ar
                "de" -> R.string.preview_de
                "fr" -> R.string.preview_fr
                "ko" -> R.string.preview_ko
                else -> R.string.preview_zh
            })
            val sampleSource = preview.sampleSource(original, translated) {
                context.getString(if (translated == context.getString(R.string.preview_en)) R.string.preview_zh else R.string.preview_en)
            }
            showContent(CaptionFrameContent(sampleSource, translated, timestamp = if (SettingsStore.subtitleTimestamps(context)) "13:08:42" else ""))
        }
    }

    internal fun limitHeight(pixels: Int) { heightLimit = pixels.coerceAtLeast(0) }

    /** Preview the drag immediately. Only the settings control commits on release. */
    internal fun previewAdjustment(id: Int, value: Int) {
        val style = currentStyle ?: return
        when (id) {
            R.id.font_size -> applyFrameStyle(style.copy(fontSize = value))
            R.id.overlay_width -> stage.configure(widthPercent = value)
            R.id.overlay_height -> stage.configure(heightPercent = value)
            R.id.overlay_bg_alpha -> applyFrameStyle(style.copy(backgroundAlpha = value))
            R.id.overlay_opacity -> applyFrameStyle(style.copy(opacity = value))
        }
    }

    private fun applyFrameStyle(style: CaptionFrameStyle) {
        when (val current = frame) {
            is CaptionPanelView -> current.applyStyle(style)
            is CompactCaptionView -> current.applyStyle(style, true)
        }
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val labelLimit = MeasureSpec.getSize(widthMeasureSpec) / 2
        if (exampleLabel.maxWidth != labelLimit) exampleLabel.maxWidth = labelLimit
        labels.measure(widthMeasureSpec, MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED))
        // Keep sliders fixed as font/height changes. Reserve space from the
        // viewport, independently of whichever example happens to be showing.
        val target = dp((resources.configuration.screenHeightDp / 5).coerceIn(116, 192))
        val stageHeight = (heightLimit - labels.measuredHeight - dp(8)).coerceIn(0, target)
        (stage.layoutParams as LayoutParams).height = stageHeight
        super.onMeasure(widthMeasureSpec, heightMeasureSpec)
    }

    internal fun showContent(content: CaptionFrameContent) {
        when (val current = frame) {
            is CaptionPanelView -> current.showContent(content, displayMode)
            is CompactCaptionView -> current.showContent(content, displayMode)
        }
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}

/** Measure the entire real frame before scaling it uniformly into a fixed stage. */
internal class CaptionPreviewStage(context: Context) : ViewGroup(context) {
    private var widthPercent = 92
    private var heightPercent = SettingsStore.DEFAULT_OVERLAY_HEIGHT
    private var immersive = false
    internal var frameScale = 1f
        private set
    private var offsetX = 0f
    private var offsetY = 0f
    private val visibleBounds = android.graphics.Rect()

    init {
        clipChildren = false
        clipToPadding = false
        setBackgroundResource(R.drawable.caption_preview_scene)
        outlineProvider = object : android.view.ViewOutlineProvider() {
            override fun getOutline(view: View, outline: android.graphics.Outline) {
                outline.setRoundRect(0, 0, view.width, view.height, dp(14).toFloat())
            }
        }
        clipToOutline = true
    }
    fun replaceFrame(frame: View) { removeAllViews(); addView(frame) }
    fun configure(widthPercent: Int = this.widthPercent, heightPercent: Int = this.heightPercent,
                  immersive: Boolean = this.immersive) {
        this.widthPercent = widthPercent; this.heightPercent = heightPercent; this.immersive = immersive
        // Match WindowManager's touch-through opacity without changing the frame style.
        alpha = if (immersive) .8f else 1f
        requestLayout()
    }
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val width = MeasureSpec.getSize(widthMeasureSpec)
        val height = resolveSize(dp(156), heightMeasureSpec)
        setMeasuredDimension(width, height)
        val frame = getChildAt(0) ?: return
        // An activity can occupy only part of the display. The floating service
        // uses the application display frame, so the preview must do the same.
        val wm = context.applicationContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val availableWidth: Int
        val availableHeight: Int
        if (Build.VERSION.SDK_INT >= 30) {
            val metrics = wm.currentWindowMetrics
            val insets = metrics.windowInsets.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            availableWidth = OverlayPlacement.availableExtent(metrics.bounds.width(), insets.left, insets.right)
            availableHeight = OverlayPlacement.availableExtent(metrics.bounds.height(), insets.top, insets.bottom)
        } else {
            getWindowVisibleDisplayFrame(visibleBounds)
            availableWidth = if (!visibleBounds.isEmpty) visibleBounds.width() else resources.displayMetrics.widthPixels
            availableHeight = if (!visibleBounds.isEmpty) visibleBounds.height() else resources.displayMetrics.heightPixels
        }
        val nativeWidth = OverlayPlacement.windowWidth(availableWidth, widthPercent, dp(if (immersive) 160 else 176), dp(8))
        val exactWidth = MeasureSpec.makeMeasureSpec(nativeWidth, MeasureSpec.EXACTLY)
        frame.measure(exactWidth, MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED))
        if (frame is CaptionPanelView) {
            val nativeHeight = captionPanelHeight(availableHeight, heightPercent, frame.chromeHeight(),
                frame.minimumReadingHeight())
            frame.measure(exactWidth, MeasureSpec.makeMeasureSpec(nativeHeight, MeasureSpec.EXACTLY))
        }
        val inset = if (height > dp(136)) dp(8) else dp(3)
        frameScale = minOf(1f, (width - inset * 2).coerceAtLeast(1).toFloat() / frame.measuredWidth.coerceAtLeast(1),
            (height - inset * 2).coerceAtLeast(1).toFloat() / frame.measuredHeight.coerceAtLeast(1))
        offsetX = (width - frame.measuredWidth * frameScale) / 2
        offsetY = (height - frame.measuredHeight * frameScale) / 2
    }
    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
        getChildAt(0)?.let {
            it.pivotX = 0f; it.pivotY = 0f; it.scaleX = frameScale; it.scaleY = frameScale
            val x = offsetX.toInt(); val y = offsetY.toInt()
            it.layout(x, y, x + it.measuredWidth, y + it.measuredHeight)
        }
    }
    // This is a preview: decorative adjustment controls must never navigate.
    override fun onInterceptTouchEvent(event: android.view.MotionEvent) = true
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}

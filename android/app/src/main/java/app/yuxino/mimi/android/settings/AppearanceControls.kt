package app.yuxino.mimi.android.settings

import android.content.Context
import android.graphics.Typeface
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.ContextCompat
import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.captions.CaptionAlignment
import app.yuxino.mimi.android.captions.CaptionColorMath
import app.yuxino.mimi.android.captions.CaptionColorPalette
import app.yuxino.mimi.android.captions.CaptionColorPickerDialog
import app.yuxino.mimi.android.captions.CaptionDisplayMode
import app.yuxino.mimi.android.ui.HelpUi
import app.yuxino.mimi.android.ui.layout.LabeledPickerRow
import com.google.android.material.button.MaterialButton
import com.google.android.material.materialswitch.MaterialSwitch

/** Native caption-page controls; never starts a provider or capture. */
internal class AppearanceControls(
    context: Context,
    private val requestImmersive: (Boolean) -> Unit,
) : LinearLayout(context) {
    private val main = Handler(Looper.getMainLooper())
    private var observing: (() -> Unit)? = null
    private var syncing = false
    var previewAdjustment: ((Int, Int) -> Unit)? = null
    private val refreshers = mutableListOf<() -> Unit>()
    private val styles = LinearLayout(context).apply {
        id = R.id.appearance_panel; orientation = VERTICAL
    }
    private val colorIndices = listOf(1, 0, 2, 3, 4)

    init {
        orientation = VERTICAL
        picker(R.id.display_mode, R.string.settings_display_mode, CaptionDisplayMode.entries.map { context.getString(it.label) },
            { (if (SettingsStore.originalTextOnly(context)) CaptionDisplayMode.ORIGINAL else SettingsStore.displayMode(context)).ordinal },
            { SettingsStore.setDisplayMode(context, CaptionDisplayMode.entries[it]) }).also { spinner ->
            refreshers.add { spinner.isEnabled = !SettingsStore.originalTextOnly(context) }
        }
        slider(R.id.font_size, R.id.font_size_value, R.string.settings_font, 12, 24,
            { SettingsStore.fontSize(context) }, { SettingsStore.setFontSize(context, it) }, R.string.settings_font_value, styles)
        slider(R.id.overlay_width, R.id.overlay_width_value, R.string.settings_width, 55, 100,
            { SettingsStore.overlayWidthPercent(context) }, { SettingsStore.setOverlayWidthPercent(context, it) }, parent = styles)
        val height = slider(R.id.overlay_height, R.id.overlay_height_value, R.string.settings_height, 10, 70,
            { SettingsStore.overlayHeightPercent(context) }, { SettingsStore.setOverlayHeightPercent(context, it) }, parent = styles)
        picker(R.id.caption_alignment, R.string.settings_alignment, CaptionAlignment.entries.map { context.getString(it.label) },
            { SettingsStore.captionAlignment(context).ordinal }, { SettingsStore.setCaptionAlignment(context, CaptionAlignment.entries[it]) }, styles)
        colorPalette(styles)
        val backgroundColorRow = backgroundColorPalette(styles)
        val background = slider(R.id.overlay_bg_alpha, R.id.overlay_bg_alpha_value, R.string.settings_background, 0, 100,
            { SettingsStore.overlayBgAlpha(context) }, { SettingsStore.setOverlayBgAlpha(context, it) }, parent = styles)
        val opacity = slider(R.id.overlay_opacity, R.id.overlay_opacity_value, R.string.settings_opacity, 20, 100,
            { SettingsStore.overlayOpacity(context) }, { SettingsStore.setOverlayOpacity(context, it) }, parent = styles)
        val modeRow = LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL }
        modeRow.addView(helpHeading(R.string.settings_immersive, R.string.settings_immersive_help, "immersive-help").apply { id = R.id.immersive_heading }, LayoutParams(0, -2, 1f))
        val immersive = MaterialSwitch(context).apply {
            id = R.id.immersive_subtitles
            minimumHeight = dp(48)
            contentDescription = context.getString(R.string.settings_immersive)
            trackTintList = ContextCompat.getColorStateList(context, R.color.mimi_switch_track)
            thumbTintList = ContextCompat.getColorStateList(context, R.color.mimi_switch_thumb)
            setOnCheckedChangeListener { _, enabled ->
                if (!syncing) { sync(); save { requestImmersive(enabled) } }
            }
        }
        modeRow.addView(immersive, LayoutParams(-2, -2))
        addView(modeRow, LayoutParams(-1, -2).apply { topMargin = dp(20) })
        refreshers.add {
            immersive.isChecked = SettingsStore.immersiveSubtitles(context)
            backgroundColorRow.alpha = if (immersive.isChecked) 0.45f else 1f
            for (i in 0 until backgroundColorRow.childCount) backgroundColorRow.getChildAt(i).isEnabled = !immersive.isChecked
            background.isEnabled = !immersive.isChecked
            opacity.isEnabled = !immersive.isChecked
            height.isEnabled = !immersive.isChecked
        }
        addView(View(context).apply { setBackgroundColor(color(R.color.mimi_border)) },
            LayoutParams(-1, dp(1)).apply { topMargin = dp(24); bottomMargin = dp(16) })
        addView(label(R.string.caption_style_controls).apply {
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        }, LayoutParams(-1, -2))
        addView(styles, LayoutParams(-1, -2))
        val more = LinearLayout(context).apply { orientation = VERTICAL }
        styles.addView(View(context).apply { setBackgroundColor(color(R.color.mimi_border)) },
            LayoutParams(-1, dp(1)).apply { topMargin = dp(24) })
        styles.addView(more, LayoutParams(-1, -2))
        slider(R.id.history_lines, R.id.history_lines_value, R.string.settings_history, 0, 6,
            { SettingsStore.historyLines(context) }, { SettingsStore.setHistoryLines(context, it) },
            R.string.settings_history_value, more)
        toggle(more, R.id.subtitle_dividers, R.string.settings_dividers, R.string.settings_dividers_help,
            { SettingsStore.subtitleDividers(context) }, { SettingsStore.setSubtitleDividers(context, it) })
        toggle(more, R.id.subtitle_timestamps, R.string.settings_timestamps, R.string.settings_timestamps_help,
            { SettingsStore.subtitleTimestamps(context) }, { SettingsStore.setSubtitleTimestamps(context, it) })
        more.addView(MaterialButton(context, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            id = R.id.reset_position; setText(R.string.settings_reset); isAllCaps = false; isSingleLine = false
            minimumHeight = dp(48); setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
            setOnClickListener { save {
                SettingsStore.clearOverlayPosition(context)
                Toast.makeText(context, R.string.settings_reset_done, Toast.LENGTH_SHORT).show()
            } }
        }, LayoutParams(-2, -2).apply { gravity = Gravity.END; topMargin = dp(12) })
        sync()
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        observing = SettingsStore.observeAppearance(context) { main.post { if (isAttachedToWindow) sync() } }
        sync()
    }
    override fun onDetachedFromWindow() {
        observing?.invoke(); observing = null
        main.removeCallbacksAndMessages(null)
        super.onDetachedFromWindow()
    }
    fun sync() {
        syncing = true
        try {
            refreshers.forEach { it() }
        } finally { syncing = false }
    }
    private fun colorPalette(parent: LinearLayout) {
        parent.addView(label(R.string.settings_color), LayoutParams(-1, -2).apply { topMargin = dp(20) })
        val row = CaptionColorPalette(context).apply { id = R.id.translation_color }
        val names = listOf(R.string.settings_color_white, R.string.settings_color_teal, R.string.settings_color_yellow,
            R.string.settings_color_green, R.string.settings_color_pink)
        for ((position, index) in colorIndices.withIndex()) {
            val button = colorSwatchButton(
                tag = "caption-color-$index",
                description = context.getString(R.string.settings_color) + " · " + context.getString(names[position]),
                tooltip = context.getString(names[position]),
            ) { save { SettingsStore.setTranslationColorIndex(context, index) } }
            row.addView(button)
            refreshers.add {
                button.isSelected = !SettingsStore.hasCustomTranslationColor(context) &&
                    SettingsStore.translationColorIndex(context) == index
                button.setImageDrawable(swatchDrawable(SettingsStore.COLOR_PRESETS[index].toInt(), button.isSelected))
            }
        }
        val customButton = colorSwatchButton(
            tag = "caption-color-custom",
            description = context.getString(R.string.settings_color) + " · " + context.getString(R.string.settings_color_custom),
            tooltip = context.getString(R.string.settings_color_custom),
        ) {
            CaptionColorPickerDialog.show(
                context,
                context.getString(R.string.settings_color),
                SettingsStore.translationColor(context),
            ) { chosen -> save { SettingsStore.setTranslationColorCustom(context, chosen) } }
        }
        row.addView(customButton)
        refreshers.add {
            val isCustom = SettingsStore.hasCustomTranslationColor(context)
            customButton.isSelected = isCustom
            customButton.setImageDrawable(
                if (isCustom) swatchDrawable(SettingsStore.translationColor(context), selected = true)
                else customSwatchPlusDrawable(),
            )
        }
        parent.addView(row, LayoutParams(-1, -2).apply { topMargin = dp(8) })
    }

    private fun backgroundColorPalette(parent: LinearLayout): CaptionColorPalette {
        parent.addView(label(R.string.settings_bg_color), LayoutParams(-1, -2).apply { topMargin = dp(20) })
        val row = CaptionColorPalette(context).apply { id = R.id.overlay_bg_color }
        val names = listOf(
            R.string.settings_bg_color_black,
            R.string.settings_bg_color_charcoal,
            R.string.settings_bg_color_slate,
            R.string.settings_bg_color_warm,
            R.string.settings_bg_color_white,
        )
        for ((index, argb) in CaptionColorMath.BG_COLOR_PRESETS.withIndex()) {
            val button = colorSwatchButton(
                tag = "caption-bg-color-$index",
                description = context.getString(R.string.settings_bg_color) + " · " + context.getString(names[index]),
                tooltip = context.getString(names[index]),
            ) { save { SettingsStore.setOverlayBgColor(context, argb) } }
            row.addView(button)
            refreshers.add {
                button.isSelected = SettingsStore.overlayBgColor(context) == argb
                button.setImageDrawable(swatchDrawable(argb, button.isSelected))
            }
        }
        val customButton = colorSwatchButton(
            tag = "caption-bg-color-custom",
            description = context.getString(R.string.settings_bg_color) + " · " + context.getString(R.string.settings_color_custom),
            tooltip = context.getString(R.string.settings_color_custom),
        ) {
            CaptionColorPickerDialog.show(
                context,
                context.getString(R.string.settings_bg_color),
                SettingsStore.overlayBgColor(context),
            ) { chosen -> save { SettingsStore.setOverlayBgColor(context, chosen) } }
        }
        row.addView(customButton)
        refreshers.add {
            val current = SettingsStore.overlayBgColor(context)
            val isCustom = CaptionColorMath.BG_COLOR_PRESETS.none { it == current }
            customButton.isSelected = isCustom
            customButton.setImageDrawable(
                if (isCustom) swatchDrawable(current, selected = true)
                else customSwatchPlusDrawable(),
            )
        }
        parent.addView(row, LayoutParams(-1, -2).apply { topMargin = dp(8) })
        return row
    }

    private fun colorSwatchButton(tag: String, description: String, tooltip: String, onClick: () -> Unit): ImageButton =
        ImageButton(context).apply {
            this.tag = tag
            contentDescription = description
            tooltipText = tooltip
            isFocusable = true
            pointerIcon = android.view.PointerIcon.getSystemIcon(context, android.view.PointerIcon.TYPE_HAND)
            val background = android.util.TypedValue()
            context.theme.resolveAttribute(android.R.attr.selectableItemBackgroundBorderless, background, true)
            setBackgroundResource(background.resourceId)
            setPadding(dp(8), dp(8), dp(8), dp(8))
            setOnClickListener { onClick() }
        }

    private fun swatchDrawable(argb: Int, selected: Boolean): android.graphics.drawable.Drawable {
        val swatch = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL
            setSize(dp(22), dp(22))
            setColor(argb)
            setStroke(dp(1), color(R.color.mimi_muted))
        }
        val ring = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL
            setSize(dp(32), dp(32))
            setColor(android.graphics.Color.TRANSPARENT)
            if (selected) setStroke(dp(2), color(R.color.mimi_text))
        }
        return android.graphics.drawable.LayerDrawable(arrayOf(ring, swatch)).apply {
            setLayerInset(1, dp(5), dp(5), dp(5), dp(5))
        }
    }

    private fun customSwatchPlusDrawable(): android.graphics.drawable.Drawable {
        val base = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL
            setSize(dp(22), dp(22))
            setColor(color(R.color.mimi_surface))
            setStroke(dp(1), color(R.color.mimi_muted))
        }
        val ring = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL
            setSize(dp(32), dp(32))
            setColor(android.graphics.Color.TRANSPARENT)
        }
        val plus = requireNotNull(ContextCompat.getDrawable(context, R.drawable.ic_add))
        return android.graphics.drawable.LayerDrawable(arrayOf(ring, base, plus)).apply {
            setLayerInset(1, dp(5), dp(5), dp(5), dp(5))
            setLayerInset(2, dp(9), dp(9), dp(9), dp(9))
        }
    }
    private fun save(action: () -> Unit) {
        try { action() }
        catch (_: RuntimeException) { Toast.makeText(context, R.string.service_save_failed, Toast.LENGTH_LONG).show() }
        sync()
    }
    private fun toggle(parent: LinearLayout, id: Int, title: Int, help: Int, read: () -> Boolean, write: (Boolean) -> Unit) {
        val row = LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL }
        row.addView(helpHeading(title, help, "caption-option-$id"), LayoutParams(0, -2, 1f))
        val toggle = MaterialSwitch(context).apply {
            this.id = id; minimumHeight = dp(48); contentDescription = context.getString(title)
            trackTintList = ContextCompat.getColorStateList(context, R.color.mimi_switch_track)
            thumbTintList = ContextCompat.getColorStateList(context, R.color.mimi_switch_thumb)
            setOnCheckedChangeListener { _, value -> if (!syncing) save { write(value) } }
        }
        row.addView(toggle, LayoutParams(-2, -2))
        parent.addView(row, LayoutParams(-1, -2).apply { topMargin = dp(12) })
        refreshers.add { toggle.isChecked = read() }
    }
    private fun slider(id: Int, valueId: Int, title: Int, low: Int, high: Int, read: () -> Int, write: (Int) -> Unit,
        format: Int = R.string.settings_percent_value, parent: LinearLayout = this): SeekBar {
        val heading = LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL; isBaselineAligned = false }
        val label = if (id == R.id.history_lines) helpHeading(title, R.string.settings_history_help, "history-help").apply { this.id = R.id.history_heading } else label(title)
        heading.addView(label, LayoutParams(0, -2, 1f))
        val value = TextView(context).apply { this.id = valueId; textSize = 16f; setTextColor(color(R.color.mimi_muted)) }
        heading.addView(value, LayoutParams(-2, -2).apply { marginStart = dp(12) })
        parent.addView(heading, LayoutParams(-1, -2).apply { topMargin = dp(20) })
        val seek = SeekBar(context).apply {
            this.id = id; min = low; max = high
            contentDescription = context.getString(title)
            progressTintList = ContextCompat.getColorStateList(context, R.color.mimi_text)
            thumbTintList = progressTintList
            progressBackgroundTintList = ContextCompat.getColorStateList(context, R.color.mimi_border)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                private var tracking = false

                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    if (!fromUser || syncing) return
                    value.text = if (id == R.id.history_lines && progress == 0) context.getString(R.string.settings_history_off)
                        else context.getString(format, progress)
                    if (tracking) previewAdjustment?.invoke(id, progress)
                    else save { write(progress) }
                }

                override fun onStartTrackingTouch(seekBar: SeekBar?) {
                    tracking = true
                }

                override fun onStopTrackingTouch(seekBar: SeekBar?) {
                    tracking = false
                    if (!syncing && seekBar != null) save { write(seekBar.progress) }
                    previewAdjustment?.invoke(id, read())
                }
            })
        }
        parent.addView(seek, LayoutParams(-1, dp(48)))
        refreshers.add {
            seek.progress = read()
            value.text = if (id == R.id.history_lines && seek.progress == 0) context.getString(R.string.settings_history_off)
                else context.getString(format, seek.progress)
        }
        return seek
    }
    private fun picker(id: Int, title: Int, items: List<String>, read: () -> Int, write: (Int) -> Unit, parent: LinearLayout = this): Spinner {
        val row = LabeledPickerRow(context).apply { isBaselineAligned = false }
        parent.addView(row, LayoutParams(-1, -2).apply { topMargin = dp(16) })
        row.addView(if (id == R.id.display_mode) helpHeading(title, R.string.settings_display_mode_help, "display-mode-help")
            else label(title).apply { minHeight = dp(40); gravity = Gravity.CENTER_VERTICAL }, LayoutParams(-1, -2))
        val spinner = Spinner(context).apply {
            this.id = id; contentDescription = context.getString(title)
            background = ContextCompat.getDrawable(context, R.drawable.settings_field)
            adapter = ArrayAdapter(context, R.layout.mimi_spinner_item, items).apply {
                setDropDownViewResource(R.layout.mimi_spinner_dropdown)
            }
            setPopupBackgroundResource(R.color.mimi_bg)
            setSelection(read())
            onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
                override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, itemId: Long) {
                    if (!syncing && position != read() && isEnabled) save { write(position) }
                }
                override fun onNothingSelected(parent: AdapterView<*>?) = Unit
            }
        }
        row.addView(spinner, LayoutParams(-1, -2))
        refreshers.add { if (spinner.selectedItemPosition != read()) spinner.setSelection(read()) }
        return spinner
    }
    private fun helpHeading(title: Int, help: Int, tag: String): View =
        (context as? androidx.appcompat.app.AppCompatActivity)?.let { activity ->
            HelpUi.heading(activity, activity.getString(title), activity.getString(help), 16f, tag)
        } ?: label(title)
    private fun label(title: Int) = TextView(context).apply {
        setText(title); textSize = 16f; setTypeface(typeface, Typeface.NORMAL); setTextColor(color(R.color.mimi_text))
    }
    private fun color(id: Int) = ContextCompat.getColor(context, id)
    private fun dp(value: Int) = (value * resources.displayMetrics.density + 0.5f).toInt()
}

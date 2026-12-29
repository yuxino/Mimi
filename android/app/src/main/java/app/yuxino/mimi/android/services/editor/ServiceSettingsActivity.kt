package app.yuxino.mimi.android.services.editor

import android.os.Bundle
import android.os.SystemClock
import androidx.core.widget.doAfterTextChanged
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.ViewModelProvider
import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.capture.MimiService
import app.yuxino.mimi.android.capture.knownProviderErrorResource
import app.yuxino.mimi.android.provider.*
import app.yuxino.mimi.android.services.presentation.serviceProviderIcon
import app.yuxino.mimi.android.services.setup.ServiceSetups
import app.yuxino.mimi.android.services.setup.TextTranslationSetupPage
import app.yuxino.mimi.android.services.setup.openServiceSetup
import app.yuxino.mimi.android.services.setup.openTextTranslationSetup
import app.yuxino.mimi.android.services.setup.providerHelp
import app.yuxino.mimi.android.services.setup.speechProviderName
import app.yuxino.mimi.android.services.translation.HttpAsrPresetAdapter
import app.yuxino.mimi.android.services.translation.TextTranslationSettings
import app.yuxino.mimi.android.settings.SettingsStore
import app.yuxino.mimi.android.ui.HelpUi
import app.yuxino.mimi.android.ui.layout.ControlScrollView
import app.yuxino.mimi.android.ui.layout.applySystemBarInsets
import com.google.android.material.button.MaterialButton
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout

class ServiceSettingsActivity : AppCompatActivity() {
    private val inputs = linkedMapOf<String, Pair<TextInputLayout,TextInputEditText>>()
    private lateinit var provider: ServiceProvider
    private lateinit var saved: ServiceConfiguration
    private var storageUnavailable = false
    private var profileId: String? = null
    private lateinit var nameInput: TextInputEditText
    private var alibabaMode: android.widget.Spinner? = null
    private var endpointInput: Pair<TextInputLayout, TextInputEditText>? = null
    private var workspaceInput: Pair<TextInputLayout, TextInputEditText>? = null
    private var speechModelInput: Pair<TextInputLayout, TextInputEditText>? = null
    private var speechModelHeading: View? = null
    private var speechModelFetchButton: MaterialButton? = null
    private var sourceTranscriptionInput: Pair<TextInputLayout, TextInputEditText>? = null
    private var sourceTranscriptionHeading: View? = null
    private var sourceTranscriptionFetchButton: MaterialButton? = null
    private val providerModels = HttpModelCatalog()
    private val providerButtons = mutableMapOf<String, MaterialButton>()
    private var fetchingSlot: String? = null
    private var openRouterModeButton: MaterialButton? = null
    private var requestedMode: ServiceProvider? = null
    private var modeDialog: androidx.appcompat.app.AlertDialog? = null
    private var activeSpeechModelSlot: String? = null
    private var translationModelDraft: String = ""
    private var recognitionModelDraft: String = ""
    private var sourceTranscriptionDraft: String = ""
    private var updatingSpeechModelField = false
    private var moreButton: ImageButton? = null
    private var translationSettings: TextTranslationSettings? = null
    private var speechSettings: SpeechModeSettings? = null
    private lateinit var draftHolder: ServiceEditorDraftViewModel
    private lateinit var status: android.widget.TextView
    private var sessionBlocked = false
    private var setupKey: MaterialButton? = null
    private var httpPreset: android.widget.Spinner? = null
    private var httpPresetSelection = 0
    private var httpCustomPreset = false
    private var syncingHttpPreset = false
    private var httpPresetKeyButton: MaterialButton? = null
    private var httpPresetGuideButton: MaterialButton? = null
    private var removeSpeechKey: MaterialButton? = null
    private var forgetSpeechKey = false
    private var httpModelFetchButton: MaterialButton? = null
    private val httpModels = HttpModelCatalog()
    private var modelDialog: androidx.appcompat.app.AlertDialog? = null
    private val httpModelExecutor = java.util.concurrent.Executors.newSingleThreadExecutor { action ->
        Thread(action, "mimi-speech-model-list").apply { isDaemon = true }
    }
    private val sessionListener: () -> Unit = { runOnUiThread { refreshSessionUi() } }
    private fun dp(value:Int)=ServiceSettingsUi.dp(this,value)
    private val speechModelHelp get() = if (provider == ServiceProvider.OPENROUTER_REALTIME)
        R.string.speech_openrouter_realtime_model_help else R.string.speech_model_override_help
    private val speechModelError get() = when {
        provider != ServiceProvider.OPENROUTER_REALTIME -> R.string.speech_model_override_invalid
        translationModelDraft.trim() == ServiceProvider.OPENROUTER_REALTIME_ASR.defaultRecognitionModel -> R.string.openrouter_scribe_wrong_mode
        else -> R.string.speech_openrouter_realtime_model_help
    }
    private fun isValidSpeechModelOverrideForProvider(value: String): Boolean =
        isValidSpeechModelOverride(value, allowNamespaced = provider == ServiceProvider.OPENROUTER_REALTIME)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        profileId = intent.getStringExtra("profileId")
        draftHolder = ViewModelProvider(this)[ServiceEditorDraftViewModel::class.java]
        val profile = runCatching { profileId?.let { id -> SettingsStore.profiles(this).firstOrNull { it.id == id } ?: error("profile_missing") } }
            .getOrElse { storageUnavailable = true; null }
        provider = profile?.provider ?: (if (storageUnavailable) draftHolder.providerFor(profileId) else null)
            ?: ServiceProvider.fromId(intent.getStringExtra("provider").orEmpty())
        saved = runCatching {
            profileId?.let { SettingsStore.profileConfiguration(this, it) }
                ?: ServiceConfiguration(provider, emptyMap(), alibabaRealtimeMode = "liveTranslate",
                    xaiSpeechMode = if (provider == ServiceProvider.XAI) "asrMt" else "voice")
        }.getOrElse { storageUnavailable = true; ServiceConfiguration(provider, emptyMap()) }
        val restoredMode = draftHolder.providerFor(profileId)
        if (restoredMode != null && provider.canSwitchOpenRouterModeTo(restoredMode)) {
            saved = saved.forOpenRouterMode(restoredMode)
            provider = restoredMode
        }
        val editorDraft = draftHolder.restore(profileId, provider)
        httpCustomPreset = editorDraft?.httpCustomPreset ?: false
        forgetSpeechKey = editorDraft?.forgetSpeechKey ?: false
        translationModelDraft = editorDraft?.speechTranslationModel ?: saved.speechModelOverrides.translation
        recognitionModelDraft = editorDraft?.speechRecognitionModel ?: saved.speechModelOverrides.recognition
        sourceTranscriptionDraft = editorDraft?.speechSourceTranscriptionModel ?: saved.speechModelOverrides.sourceTranscription
        val root=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
        val header=LinearLayout(this).apply { gravity=Gravity.CENTER_VERTICAL; minimumHeight=dp(64); setPadding(dp(12),dp(8),dp(12),dp(8)) }
        header.addView(ImageButton(this).apply {
            id=R.id.back; setImageResource(R.drawable.ic_back); setBackgroundColor(android.graphics.Color.TRANSPARENT)
            imageTintList=ContextCompat.getColorStateList(context,R.color.mimi_text)
            contentDescription=getString(R.string.settings_back); setOnClickListener { finish() }
        },LinearLayout.LayoutParams(dp(48),dp(48)))
        header.addView(android.widget.ImageView(this).apply {
            setImageResource(serviceProviderIcon(provider))
            scaleType=android.widget.ImageView.ScaleType.FIT_CENTER
            importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }, LinearLayout.LayoutParams(dp(28),dp(28)).apply { marginEnd=dp(10) })
        val helpHeading = HelpUi.heading(this, speechProviderName(this, provider), getString(providerHelp(provider).setup), 21f, "speech-help")
        helpHeading.findViewWithTag<ImageButton>("speech-help").apply {
            setOnClickListener {
                val help = providerHelp(provider)
                val message = android.text.SpannableStringBuilder(getString(if (provider == ServiceProvider.DASHSCOPE) R.string.profiles_alibaba_help else help.setup))
                help.setupLinks.forEach { link ->
                    message.append("\n\n")
                    val start = message.length
                    message.append(getString(link.label))
                    message.setSpan(object : android.text.style.ClickableSpan() {
                        override fun onClick(widget: View) { openHelp(link.url) }
                    }, start, message.length, android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                }
                message.append("\n\n").append(getString(R.string.guide_local_save))
                HelpUi.showDetails(this@ServiceSettingsActivity, speechProviderName(this@ServiceSettingsActivity, provider), message,
                    listOf(R.string.guide_official to { openHelp(help.documentation) },
                        R.string.guide_billing to { openHelp(help.billing) }))
            }
        }
        header.addView(helpHeading, LinearLayout.LayoutParams(0, -2, 1f))
        if (profile != null) {
            moreButton = ImageButton(this).apply {
                tag = "profile-more"; contentDescription = getString(R.string.navigation_more)
                setImageResource(androidx.appcompat.R.drawable.abc_ic_menu_overflow_material)
                imageTintList = ContextCompat.getColorStateList(context, R.color.mimi_muted)
                val typed = android.util.TypedValue()
                theme.resolveAttribute(android.R.attr.selectableItemBackgroundBorderless, typed, true)
                setBackgroundResource(typed.resourceId); setPadding(dp(12), dp(12), dp(12), dp(12))
                setOnClickListener {
                    if (MimiService.isSessionBusy) return@setOnClickListener
                    ServiceSettingsUi.showProfileMenu(this@ServiceSettingsActivity, profile) { deleted ->
                        if (deleted) finish()
                        else Toast.makeText(this@ServiceSettingsActivity, R.string.profiles_duplicated, Toast.LENGTH_SHORT).show()
                    }
                }
            }
            header.addView(moreButton, LinearLayout.LayoutParams(dp(48), dp(48)))
        }
        root.addView(header,LinearLayout.LayoutParams(-1,-2))
        val scroll=ControlScrollView(this).apply { isFillViewport=true }
        val content=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(24),dp(12),dp(24),dp(24)) }
        status=ServiceSettingsUi.label(this,"",16f).apply {
            visibility=View.GONE; accessibilityLiveRegion=View.ACCESSIBILITY_LIVE_REGION_POLITE
        }
        if (MimiService.isSessionBusy) { status.setText(R.string.service_stop_first); status.visibility=View.VISIBLE }
        if (storageUnavailable) { status.text=getString(R.string.guide_storage_unavailable); status.visibility=View.VISIBLE }
        content.addView(status,LinearLayout.LayoutParams(-1,-2).apply { bottomMargin=dp(16) })
        nameInput = field(content, "profile-name", getString(R.string.profiles_name), false).second.apply {
            tag = "profile-name"; setText(editorDraft?.name ?: profile?.name ?: speechProviderName(this@ServiceSettingsActivity, provider))
            filters = arrayOf(android.text.InputFilter.LengthFilter(80))
        }
        if (provider.pickerEntry == ServiceProvider.OPENROUTER) {
            openRouterModeButton = MaterialButton(this, null, com.google.android.material.R.attr.materialButtonOutlinedStyle).apply {
                tag = "openrouter-edit-mode"
                isAllCaps = false
                isSingleLine = false
                setText(when (provider) {
                    ServiceProvider.OPENROUTER -> R.string.speech_recognition_label
                    ServiceProvider.OPENROUTER_REALTIME_ASR -> R.string.speech_recognition_realtime_label
                    else -> R.string.speech_translation_simultaneous
                })
                setOnClickListener { chooseOpenRouterMode() }
            }
            content.addView(openRouterModeButton, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(16) })
        }
        if (provider == ServiceProvider.DASHSCOPE) {
            content.addView(HelpUi.heading(this, getString(R.string.profiles_alibaba_mode), getString(R.string.profiles_alibaba_help), 18f, "alibaba-mode-help"))
            alibabaMode = android.widget.Spinner(this).apply {
                tag = "alibaba-mode"; background = null
                adapter = android.widget.ArrayAdapter(this@ServiceSettingsActivity, R.layout.mimi_spinner_item,
                    listOf(getString(R.string.profiles_alibaba_asr_mt), getString(R.string.profiles_alibaba_live))).apply { setDropDownViewResource(R.layout.mimi_spinner_dropdown) }
                contentDescription = getString(R.string.profiles_alibaba_mode)
                setSelection(editorDraft?.alibabaMode ?: if (saved.usesAlibabaLiveTranslate) 1 else 0)
            }
            content.addView(alibabaMode, LinearLayout.LayoutParams(-1, dp(56)).apply { bottomMargin = dp(16) })
            workspaceInput = field(content, "alibaba-workspace", getString(R.string.profiles_alibaba_workspace), false).also { it.second.setText(editorDraft?.workspace ?: saved.alibabaWorkspaceId) }
        }
        if (provider.supportsSpeechEndpointOverride) {
            endpointInput = field(content, "speech-endpoint-override", getString(R.string.speech_endpoint_override_label), false).also { (box, edit) ->
                box.helperText = getString(R.string.speech_endpoint_override_help)
                edit.setText(editorDraft?.speechEndpointOverride ?: saved.speechEndpointOverride)
                edit.doAfterTextChanged {
                    box.error = null
                    speechSettings?.invalidate()
                    providerModels.invalidate()
                }
            }
        }
        val fieldInsertAt = content.childCount
        provider.fields.forEach { field ->
            val title = when {
                provider.isHttpAsr && field.id == "endpoint" -> getString(R.string.speech_http_endpoint)
                provider.isHttpAsr && field.id == "model" -> getString(R.string.speech_recognition_model_label)
                field.id == "endpoint" -> getString(R.string.guide_field_endpoint)
                field.id == "deployment" -> getString(R.string.guide_field_deployment)
                field.id == "transcriptionDeployment" -> getString(R.string.guide_field_transcription)
                else -> field.label
            }
            val pair=field(content,field.id,title,field.secret)
            if(field.secret) {
                if(saved.value(field.id).isNotBlank()) {
                    ServiceSettingsUi.fieldLabel(pair.first,getString(R.string.translation_saved_field,title))
                    pair.first.placeholderText=getString(R.string.service_secret_saved)
                }
            } else pair.second.setText(saved.value(field.id))
            editorDraft?.speechValues?.get(field.id)?.let { pair.second.setText(it) }
            if (provider == ServiceProvider.OPENROUTER && field.id == "model" && pair.second.text.isNullOrBlank()) {
                pair.second.setText(OPENROUTER_SPEECH_MODEL)
            }
            if (provider == ServiceProvider.CUSTOM_HTTP && field.id == "endpoint") pair.first.placeholderText = "https://api.openai.com/v1"
            if (provider.isHttpAsr && field.id == "model") pair.first.placeholderText = if (provider == ServiceProvider.OPENROUTER) OPENROUTER_SPEECH_MODEL else "whisper-large-v3-turbo"
            inputs[field.id]=pair
            val keyField = when (provider) {
                ServiceProvider.TENCENT -> "secretKey"
                ServiceProvider.BAIDU -> "appKey"
                else -> "apiKey"
            }
            if (provider == ServiceProvider.CUSTOM_HTTP && field.id == "apiKey") {
                removeSpeechKey = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                    tag = "speech-remove-key"; setText(R.string.translation_remove_key)
                    textSize = 16f; isAllCaps = false; isSingleLine = false; minimumHeight = dp(48)
                    setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
                    setOnClickListener {
                        if (!isEnabled) return@setOnClickListener
                        forgetSpeechKey = true
                        inputs["apiKey"]?.second?.setText("")
                        updateCustomHttpKeyUi()
                    }
                }
                content.addView(removeSpeechKey, LinearLayout.LayoutParams(-2, -2).apply { gravity = Gravity.END; bottomMargin = dp(8) })
                pair.second.addTextChangedListener(object : android.text.TextWatcher {
                    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                        if (!s.isNullOrBlank()) forgetSpeechKey = false
                        updateCustomHttpKeyUi()
                    }
                    override fun afterTextChanged(s: android.text.Editable?) = Unit
                })
            }
            if (field.id == keyField && provider != ServiceProvider.CUSTOM_HTTP) {
                val setup = if (provider == ServiceProvider.OPENROUTER) null else ServiceSetups.entries.firstOrNull { it.id == provider.wireProvider }
                if (provider == ServiceProvider.OPENROUTER || setup != null) {
                    setupKey = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
                        tag = "speech-setup-key"; setText(R.string.translation_setup_get_key)
                        textSize = 16f; isAllCaps = false; isSingleLine = false; minimumHeight = dp(48)
                        setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
                        contentDescription = "${if (provider == ServiceProvider.OPENROUTER) getString(R.string.speech_openrouter_name) else setup!!.label}: ${getString(R.string.translation_setup_get_key)}"
                        setOnClickListener {
                            if (!isEnabled) return@setOnClickListener
                            if (provider == ServiceProvider.OPENROUTER) openTextTranslationSetup(this@ServiceSettingsActivity, "openrouter", TextTranslationSetupPage.API_KEY)
                            else openServiceSetup(this@ServiceSettingsActivity, setup!!.id, TextTranslationSetupPage.API_KEY)
                        }
                    }
                    content.addView(setupKey, LinearLayout.LayoutParams(-2, -2).apply { gravity = Gravity.END; bottomMargin = dp(8) })
                }
            }
        }
        if (provider.isHttpAsr) addHttpModelFetchButton(content)
        if (provider == ServiceProvider.OPENROUTER_REALTIME_ASR) {
            content.addView(android.widget.TextView(this).apply {
                text = provider.defaultRecognitionModel
                textSize = 16f
                setTextIsSelectable(true)
                contentDescription = getString(R.string.speech_recognition_model_label)
            })
            content.addView(android.widget.TextView(this).apply {
                text = getString(R.string.speech_openrouter_realtime_asr_model_help)
                textSize = 14f
            })
        }
        if (provider == ServiceProvider.CUSTOM_HTTP) {
            addHttpPreset(content, fieldInsertAt, editorDraft?.speechValues?.get("endpoint") ?: saved.value("endpoint"))
            updateCustomHttpKeyUi()
        }
        if (provider == ServiceProvider.XAI || provider.supportsSpeechTranslationMode) {
            speechSettings = SpeechModeSettings(this, saved, editorDraft, ::speechProbeConfiguration, ::updateSpeechMode)
            content.addView(speechSettings!!.view, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(12) })
            inputs.values.forEach { (_, edit) -> edit.addTextChangedListener(object : android.text.TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) { speechSettings?.invalidate() }
                override fun afterTextChanged(s: android.text.Editable?) = Unit
            }) }
        }
        if (provider.supportsSpeechModelOverride) {
            val heading = HelpUi.heading(
                this,
                getString(R.string.speech_translation_model_label),
                getString(speechModelHelp),
                18f,
                "speech-model-help",
            )
            speechModelHeading = heading
            content.addView(heading, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) })
            val modelField = field(content, "speech-model", getString(R.string.speech_translation_model_label), false)
            modelField.second.filters = arrayOf(android.text.InputFilter.LengthFilter(128))
            modelField.second.addTextChangedListener(object : android.text.TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                    if (updatingSpeechModelField) return
                    val value = s?.toString().orEmpty()
                    if (activeSpeechModelSlot == "recognition") recognitionModelDraft = value
                    else translationModelDraft = value
                    modelField.first.error = if (isValidSpeechModelOverrideForProvider(value)) null else getString(speechModelError)
                    speechSettings?.invalidate()
                }
                override fun afterTextChanged(s: android.text.Editable?) = Unit
            })
            speechModelInput = modelField
            if (provider.supportsProviderModelCatalog) {
                val fetch = providerModelFetchButton("speech-model-catalog") {
                    fetchProviderModelList(activeSpeechModelSlot ?: "translation", modelField)
                }
                speechModelFetchButton = fetch
                content.addView(fetch, LinearLayout.LayoutParams(-2, -2).apply { gravity = Gravity.END })
            }
            provider.defaultSourceTranscriptionModel?.let { defaultSourceModel ->
                val sourceHeading = HelpUi.heading(
                    this,
                    getString(R.string.speech_source_transcription_model_label),
                    getString(speechModelHelp),
                    18f,
                    "speech-source-transcription-help",
                )
                sourceTranscriptionHeading = sourceHeading
                content.addView(sourceHeading, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(4) })
                val sourceField = field(content, "speech-source-transcription-model", getString(R.string.speech_source_transcription_model_label), false)
                sourceField.first.placeholderText = "${getString(R.string.speech_model_placeholder_prefix)}$defaultSourceModel"
                sourceField.second.filters = arrayOf(android.text.InputFilter.LengthFilter(128))
                sourceField.second.setText(sourceTranscriptionDraft)
                sourceField.second.addTextChangedListener(object : android.text.TextWatcher {
                    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                        val value = s?.toString().orEmpty()
                        sourceTranscriptionDraft = value
                        sourceField.first.error = if (isValidSpeechModelOverrideForProvider(value)) null else getString(speechModelError)
                        speechSettings?.invalidate()
                    }
                    override fun afterTextChanged(s: android.text.Editable?) = Unit
                })
                sourceTranscriptionInput = sourceField
                if (provider.supportsProviderModelCatalog) {
                    val fetch = providerModelFetchButton("speech-source-transcription-catalog") {
                        fetchProviderModelList("sourceTranscription", sourceField)
                    }
                    sourceTranscriptionFetchButton = fetch
                    content.addView(fetch, LinearLayout.LayoutParams(-2, -2).apply { gravity = Gravity.END })
                }
            }
        }
        if ((provider in listOf(ServiceProvider.DASHSCOPE, ServiceProvider.XAI) || provider.supportsSpeechTranslationMode || provider.defaultsToOriginalCaptions) && !storageUnavailable) {
            translationSettings = runCatching { TextTranslationSettings(this, profileId, editorDraft?.translation, provider) }.getOrElse {
                storageUnavailable = true; status.setText(R.string.guide_storage_unavailable); status.visibility = View.VISIBLE; null
            }
            translationSettings?.let { content.addView(it.view, LinearLayout.LayoutParams(-1,-2).apply { topMargin=dp(12) }) }
        }
        if (provider == ServiceProvider.DASHSCOPE) translationSettings?.let { translation ->
            lateinit var field: Pair<TextInputLayout, TextInputEditText>
            val button = providerModelFetchButton("qwen-mt-model-catalog") {
                fetchProviderModelList("qwenMt", field)
            }
            field = translation.addQwenCatalogButton(button) { providerModels.invalidate() }
            providerButtons["qwenMt"] = button
            field.second.doAfterTextChanged { providerModels.invalidate() }
        }
        if (provider.supportsProviderModelCatalog) {
            inputs["apiKey"]?.second?.doAfterTextChanged {
                inputs["apiKey"]?.first?.error = null
                providerModels.invalidate()
            }
            speechModelInput?.second?.doAfterTextChanged { providerModels.invalidate() }
            sourceTranscriptionInput?.second?.doAfterTextChanged { providerModels.invalidate() }
            speechModelFetchButton?.let { providerButtons["primary"] = it }
            sourceTranscriptionFetchButton?.let { providerButtons["sourceTranscription"] = it }
        }
        alibabaMode?.onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: View?, position: Int, id: Long) { updateSpeechMode() }
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) = Unit
        }
        updateSpeechMode()
        scroll.addView(content); root.addView(scroll,LinearLayout.LayoutParams(-1,0,1f))
        val footer=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(24),dp(8),dp(24),dp(12)) }
        footer.addView(MaterialButton(this).apply {
            id=R.id.save; text=getString(R.string.profiles_save); isSingleLine=false
            setPadding(paddingLeft,dp(12),paddingRight,dp(12)); setOnClickListener { save() }
        },LinearLayout.LayoutParams(-1,-2))
        root.addView(footer); setContentView(root); applySystemBarInsets()
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    }
    private fun chooseOpenRouterMode() {
        if (MimiService.isSessionBusy || storageUnavailable) return
        var selected = provider
        val modes = ServiceSettingsUi.openRouterModes(this, selected) { selected = it }
        modes.setPadding(dp(20), 0, dp(20), 0)
        modeDialog = com.google.android.material.dialog.MaterialAlertDialogBuilder(this)
            .setTitle(R.string.speech_openrouter_name)
            .setView(ControlScrollView(this).apply { addView(modes) })
            .setNegativeButton(android.R.string.cancel, null)
            .setPositiveButton(android.R.string.ok) { _, _ ->
                if (selected != provider && !MimiService.isSessionBusy && !storageUnavailable) {
                    // Rebuild just this editor. onStop transfers its RAM-only draft;
                    // Back still discards it and only Save may update the repository.
                    requestedMode = selected
                    recreate()
                }
            }.show()
    }

    private fun addHttpPreset(content: LinearLayout, index: Int, savedEndpoint: String) {
        val block = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; tag = "http-asr-preset" }
        block.addView(ServiceSettingsUi.label(this, getString(R.string.translation_preset), 16f),
            LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(8) })
        val spinner = android.widget.Spinner(this).apply {
            tag = "http-asr-preset-spinner"; background = null; minimumHeight = dp(56); isSaveEnabled = false
            adapter = HttpAsrPresetAdapter(this@ServiceSettingsActivity)
            contentDescription = getString(R.string.translation_preset)
        }
        val key = presetLinkButton("http-asr-preset-key", R.string.translation_setup_get_key) { preset ->
            if (preset.apiKeyUrl.isNotBlank()) openHelp(preset.apiKeyUrl)
        }
        val guide = presetLinkButton("http-asr-preset-guide", R.string.translation_setup_guide) { preset ->
            if (preset.guideUrl.isNotBlank()) openHelp(preset.guideUrl)
        }
        httpPresetKeyButton = key
        httpPresetGuideButton = guide
        spinner.onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: View?, position: Int, id: Long) {
                if (syncingHttpPreset || position != spinner.selectedItemPosition) return
                applyPendingHttpPreset()
            }
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) = Unit
        }
        inputs["endpoint"]?.second?.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                if (syncingHttpPreset) return
                syncHttpPresetSelection(s?.toString().orEmpty())
                updateCustomHttpKeyUi()
            }
            override fun afterTextChanged(s: android.text.Editable?) = Unit
        })
        httpPreset = spinner
        syncHttpPresetSelection(savedEndpoint)
        block.addView(spinner, LinearLayout.LayoutParams(-1, dp(56)).apply { bottomMargin = dp(4) })
        block.addView(LinearLayout(this).apply {
            gravity = Gravity.END; addView(key); addView(guide)
        }, LinearLayout.LayoutParams(-1, -2))
        content.addView(block, index, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(8) })
    }
    private fun syncHttpPresetSelection(endpointValue: String) {
        val spinner = httpPreset ?: return
        val matched = if (httpCustomPreset) null else httpAsrPresetForEndpoint(endpointValue)
        httpPresetSelection = if (matched == null) 0 else HTTP_ASR_PRESETS.indexOf(matched) + 1
        if (spinner.selectedItemPosition != httpPresetSelection) {
            syncingHttpPreset = true
            spinner.setSelection(httpPresetSelection)
            syncingHttpPreset = false
        }
        syncHttpPresetLinks()
    }
    private fun syncHttpPresetLinks() {
        val preset = HTTP_ASR_PRESETS.getOrNull(httpPresetSelection - 1)
        httpPresetKeyButton?.apply {
            visibility = if (preset?.apiKeyUrl?.isNotBlank() == true) View.VISIBLE else View.GONE
            contentDescription = preset?.let { "${it.label}: $text" }
        }
        httpPresetGuideButton?.apply {
            visibility = if (preset?.guideUrl?.isNotBlank() == true) View.VISIBLE else View.GONE
            contentDescription = preset?.let { "${it.label}: $text" }
        }
    }
    private fun applyPendingHttpPreset() {
        val spinner = httpPreset ?: return
        if (syncingHttpPreset) return
        val position = spinner.selectedItemPosition
        if (position == httpPresetSelection) {
            syncHttpPresetLinks()
            return
        }
        httpPresetSelection = position
        val preset = HTTP_ASR_PRESETS.getOrNull(position - 1)
        httpCustomPreset = preset == null
        syncHttpPresetLinks()
        if (preset == null) return
        syncingHttpPreset = true
        if (!sameCustomHttpEndpoint(inputs["endpoint"]?.second?.text.toString(), preset.endpoint)) {
            inputs["apiKey"]?.second?.setText("")
        }
        inputs["endpoint"]?.let { (layout, edit) -> edit.setText(preset.endpoint); layout.error = null }
        inputs["model"]?.let { (layout, edit) -> edit.setText(preset.model); layout.error = null }
        syncingHttpPreset = false
        updateCustomHttpKeyUi()
    }
    private fun addHttpModelFetchButton(container: LinearLayout) {
        val fetch = MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            tag = "speech-model-list"; setText(R.string.speech_fetch_models)
            textSize = 16f; isAllCaps = false; isSingleLine = false; minimumHeight = dp(48)
            setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
            setOnClickListener { if (isEnabled) fetchHttpModelList() }
        }
        listOf("endpoint", "apiKey", "model").forEach { field ->
            inputs[field]?.second?.doAfterTextChanged { httpModels.invalidate(clearCache = field != "model") }
        }
        httpModelFetchButton = fetch
        container.addView(fetch, LinearLayout.LayoutParams(-2, -2).apply {
            gravity = Gravity.END
            bottomMargin = dp(4)
        })
    }

    private fun showHttpModelDialog(models: List<String>) {
        val current = inputs["model"]?.second?.text?.toString()?.trim().orEmpty()
        val checked = models.indexOf(current)
        modelDialog = androidx.appcompat.app.AlertDialog.Builder(this)
            .setTitle(R.string.speech_models_choose)
            .setSingleChoiceItems(models.toTypedArray(), checked) { dialog, which ->
                if (MimiService.isSessionBusy || storageUnavailable) return@setSingleChoiceItems
                val choice = models.getOrNull(which) ?: return@setSingleChoiceItems
                inputs["model"]?.let { (layout, edit) -> edit.setText(choice); layout.error = null }
                dialog.dismiss()
            }
            .setNeutralButton(R.string.session_history_refresh) { _, _ -> fetchHttpModelList(force = true) }
            .setNegativeButton(android.R.string.cancel, null)
            .show()
    }

    private fun providerModelFetchButton(tag: String, onFetch: () -> Unit): MaterialButton =
        MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            this.tag = tag
            setText(R.string.speech_fetch_models)
            textSize = 16f
            isAllCaps = false
            isSingleLine = false
            minimumHeight = dp(48)
            setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
            setOnClickListener { if (isEnabled) onFetch() }
        }

    private fun fetchProviderModelList(
        slot: String,
        field: Pair<TextInputLayout, TextInputEditText>,
    ) {
        if (providerModels.loading || storageUnavailable || MimiService.isSessionBusy || !field.second.isShown) return
        val key = inputs["apiKey"]?.second?.text?.toString()?.trim().orEmpty()
            .ifBlank { saved.value("apiKey") }
        if (key.isBlank()) {
            inputs["apiKey"]?.let { (layout, edit) ->
                layout.error = getString(R.string.service_required)
                edit.requestFocus()
            }
            return
        }
        val endpoint = validatedEndpoint() ?: return
        val request = providerModels.begin() ?: return
        fetchingSlot = if (slot in providerButtons) slot else "primary"
        refreshSessionUi()
        val started = SystemClock.elapsedRealtime()
        httpModelExecutor.execute {
            var error = ""
            val result = runCatching {
                val network = NativeRuntimeNetwork.providerCatalogSnapshot(provider.wireProvider, slot, endpoint)
                val response = NativeRuntimeConfiguration.exchange(org.json.JSONObject()
                    .put("operation", "provider_model_catalog")
                    .put("speechEndpointOverride", endpoint)
                    .put("provider", provider.wireProvider)
                    .put("slot", slot)
                    .put("apiKey", key)
                    .put("network", network))
                error = response.optString("error")
                response.optJSONArray("models")?.let { models ->
                    (0 until models.length()).map { models.getString(it) }
                }
            }.getOrNull()
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                val now = SystemClock.elapsedRealtime()
                val current = providerModels.finish(request, null, now)
                fetchingSlot = null
                if (!lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.STARTED)) return@runOnUiThread
                refreshSessionUi()
                if (!current || storageUnavailable || MimiService.isSessionBusy || !field.second.isShown) return@runOnUiThread
                if (result.isNullOrEmpty()) {
                    showCatalogError(result, error, now - started)
                    return@runOnUiThread
                }
                val selected = field.second.text?.toString()?.trim().orEmpty()
                modelDialog = androidx.appcompat.app.AlertDialog.Builder(this)
                    .setTitle(R.string.speech_models_choose)
                    .setSingleChoiceItems(result.toTypedArray(), result.indexOf(selected)) { dialog, which ->
                        if (!MimiService.isSessionBusy && !storageUnavailable && field.second.isShown) {
                            if (slot == "qwenMt") translationSettings?.selectQwenModel(result[which])
                            else field.second.setText(result[which])
                        }
                        dialog.dismiss()
                    }
                    .setNeutralButton(R.string.session_history_refresh) { _, _ -> fetchProviderModelList(slot, field) }
                    .setNegativeButton(android.R.string.cancel, null)
                    .show()
            }
        }
    }

    private fun fetchHttpModelList(force: Boolean = false) {
        if (httpModels.loading || storageUnavailable || MimiService.isSessionBusy) return
        applyPendingHttpPreset()
        if (!force) {
            val cached = httpModels.cached(SystemClock.elapsedRealtime())
            if (cached.isNotEmpty()) return showHttpModelDialog(cached)
        }
        val endpoint = if (provider == ServiceProvider.OPENROUTER) OPENROUTER_SPEECH_ENDPOINT
            else inputs["endpoint"]?.second?.text?.toString()?.trim().orEmpty()
        if (endpoint.isEmpty()) {
            Toast.makeText(this, R.string.speech_models_unavailable, Toast.LENGTH_LONG).show()
            return
        }
        val draftKey = inputs["apiKey"]?.second?.text?.toString()?.trim().orEmpty()
        val apiKey = when {
            provider == ServiceProvider.OPENROUTER -> ""
            draftKey.isNotEmpty() -> draftKey
            !forgetSpeechKey && sameCustomHttpEndpoint(saved.value("endpoint"), endpoint) -> saved.value("apiKey")
            else -> ""
        }
        val request = httpModels.begin() ?: return
        val started = SystemClock.elapsedRealtime()
        refreshSessionUi()
        httpModelExecutor.execute {
            var error = ""
            val result = runCatching {
                val response = NativeRuntimeConfiguration.exchange(
                    org.json.JSONObject().put("operation", "speech_model_catalog")
                        .put("endpoint", endpoint).put("apiKey", apiKey)
                        .put("network", NativeRuntimeNetwork.speechCatalogSnapshot(endpoint))
                )
                error = response.optString("error")
                response.optJSONArray("models")?.let { models ->
                    (0 until models.length()).map { models.getString(it) }
                }
            }.getOrNull()
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                val now = SystemClock.elapsedRealtime()
                val current = httpModels.finish(request, result, now)
                if (!lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.STARTED)) return@runOnUiThread
                refreshSessionUi()
                if (!current || MimiService.isSessionBusy || storageUnavailable) return@runOnUiThread
                if (!result.isNullOrEmpty()) return@runOnUiThread showHttpModelDialog(result)
                showCatalogError(result, error, now - started)
            }
        }
    }

    private fun showCatalogError(result: List<String>?, error: String, elapsed: Long) {
        val message = when {
            error == "custom_speech_authentication_failed" -> getString(R.string.translation_check_auth, elapsed)
            error == "custom_speech_setup_timeout" -> getString(R.string.translation_check_timeout, elapsed)
            else -> knownProviderErrorResource(error)?.let { getString(it) }
                ?: getString(if (result != null && (error.isEmpty() || error == "null"))
                    R.string.speech_models_empty else R.string.speech_models_unavailable)
        }
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
    }

    private fun sameCustomHttpEndpoint(savedEndpoint: String, draftEndpoint: String): Boolean {
        fun canonical(value: String): String {
            val trimmed = value.trim().trimEnd('/').removeSuffix("/audio/transcriptions")
            val schemeEnd = trimmed.indexOf("://")
            if (schemeEnd < 0) return trimmed
            val hostEnd = trimmed.indexOf('/', schemeEnd + 3).let { if (it < 0) trimmed.length else it }
            return trimmed.substring(0, hostEnd).lowercase(java.util.Locale.ROOT) + trimmed.substring(hostEnd)
        }
        val previous = canonical(savedEndpoint)
        val current = canonical(draftEndpoint)
        return previous.isNotEmpty() && previous == current
    }
    private fun updateCustomHttpKeyUi() {
        if (provider != ServiceProvider.CUSTOM_HTTP) return
        val (layout, edit) = inputs["apiKey"] ?: return
        val currentEndpoint = inputs["endpoint"]?.second?.text?.toString().orEmpty()
        val hasSavedKey = !forgetSpeechKey && saved.value("apiKey").isNotBlank() &&
            sameCustomHttpEndpoint(saved.value("endpoint"), currentEndpoint)
        val blankInput = edit.text.isNullOrBlank()
        ServiceSettingsUi.fieldLabel(layout, if (hasSavedKey && blankInput) getString(R.string.translation_saved_field, "API Key") else "API Key")
        layout.placeholderText = if (hasSavedKey && blankInput) getString(R.string.service_secret_saved) else getString(R.string.translation_key_optional)
        removeSpeechKey?.visibility = if (hasSavedKey) View.VISIBLE else View.GONE
    }
    private fun presetLinkButton(tag: String, label: Int, click: (HttpAsrPreset) -> Unit) =
        MaterialButton(this, null, com.google.android.material.R.attr.borderlessButtonStyle).apply {
            this.tag = tag; setText(label); textSize = 16f; isAllCaps = false; isSingleLine = false; minimumHeight = dp(48)
            setTextColor(ContextCompat.getColor(context, R.color.mimi_text))
            setOnClickListener {
                if (!isEnabled) return@setOnClickListener
                applyPendingHttpPreset()
                val preset = HTTP_ASR_PRESETS.getOrNull(httpPresetSelection - 1) ?: return@setOnClickListener
                click(preset)
            }
        }
    private fun field(container:LinearLayout, tag:String, title:String, secret:Boolean):Pair<TextInputLayout,TextInputEditText> {
        val box=TextInputLayout(this).apply {
            hint=title; if(secret) endIconMode=TextInputLayout.END_ICON_PASSWORD_TOGGLE
            isSaveEnabled=false
        }
        val edit=TextInputEditText(box.context).apply {
            this.tag="credential-$tag"; isSaveEnabled=false; importantForAutofill=View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS
            inputType=if(secret) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD else InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            isSingleLine=true; textSize=16f; typeface=android.graphics.Typeface.DEFAULT
            if (secret) transformationMethod = android.text.method.PasswordTransformationMethod.getInstance()
        }
        box.addView(edit,LinearLayout.LayoutParams(-1,-2))
        ServiceSettingsUi.addField(this,container,box,edit,title,dp(18))
        return box to edit
    }
    override fun finish() {
        if (::draftHolder.isInitialized) draftHolder.clearDraft()
        super.finish()
    }
    override fun onDestroy() {
        if (isFinishing && ::draftHolder.isInitialized) draftHolder.clearDraft()
        translationSettings?.dispose(); speechSettings?.dispose(); httpModelExecutor.shutdownNow(); super.onDestroy()
    }
    override fun onStart() { super.onStart(); MimiService.addStateListener(sessionListener); refreshSessionUi() }
    private fun dismissModelDialogs() {
        httpModels.invalidate()
        providerModels.invalidate()
        modeDialog?.dismiss()
        modeDialog = null
        modelDialog?.dismiss()
        modelDialog = null
    }
    override fun onStop() {
        dismissModelDialogs()
        MimiService.removeStateListener(sessionListener)
        if (::draftHolder.isInitialized && ::nameInput.isInitialized) {
            if (isFinishing) draftHolder.clearDraft()
            else {
                applyPendingHttpPreset()
                val previous = draftHolder.restore(profileId, provider)
                val fields = inputs.mapValues { (_, field) -> field.second.text.toString() }
                val drafts = if (provider.pickerEntry == ServiceProvider.OPENROUTER)
                    previous?.speechValues.orEmpty() + fields else fields
                draftHolder.remember(profileId, requestedMode ?: provider, ServiceEditorDraft(
                    nameInput.text.toString(), drafts,
                    workspaceInput?.second?.text?.toString(), alibabaMode?.selectedItemPosition,
                    // An unavailable credential store must not erase the previous
                    // route drafts; all storage/session guards still disable saves.
                    translationSettings?.editorDraft() ?: previous?.translation,
                    speechSettings?.selectedPosition?.takeIf { provider == ServiceProvider.XAI },
                    speechSettings?.selectedPosition?.takeIf { provider.supportsSpeechTranslationMode },
                    translationModelDraft,
                    recognitionModelDraft,
                    sourceTranscriptionDraft,
                    httpCustomPreset,
                    forgetSpeechKey,
                    endpointInput?.second?.text?.toString(),
                ))
            }
        }
        translationSettings?.dispose()
        speechSettings?.dispose()
        provider.fields.filter { it.secret }.forEach { field ->
            inputs[field.id]?.second?.transformationMethod = android.text.method.PasswordTransformationMethod.getInstance()
        }
        super.onStop()
    }
    private fun refreshSessionUi() {
        val running = MimiService.isSessionBusy
        nameInput.isEnabled = !running && !storageUnavailable
        moreButton?.isEnabled = !running
        alibabaMode?.isEnabled = !running && !storageUnavailable
        endpointInput?.second?.isEnabled = !running && !storageUnavailable
        workspaceInput?.second?.isEnabled = !running && !storageUnavailable
        speechModelInput?.second?.isEnabled = !running && !storageUnavailable
        sourceTranscriptionInput?.second?.isEnabled = !running && !storageUnavailable
        inputs.values.forEach { (_, edit) -> edit.isEnabled = !running && !storageUnavailable }
        httpPreset?.isEnabled = !running && !storageUnavailable
        val presetEditing = !running && !storageUnavailable
        if (!presetEditing) dismissModelDialogs()
        httpPresetKeyButton?.isEnabled = presetEditing
        httpPresetGuideButton?.isEnabled = presetEditing
        httpModelFetchButton?.isEnabled = presetEditing && !httpModels.loading
        httpModelFetchButton?.setText(if (httpModels.loading) R.string.speech_fetching_models else R.string.speech_fetch_models)
        openRouterModeButton?.isEnabled = presetEditing
        providerButtons.forEach { (slot, button) ->
            button.isEnabled = presetEditing && !providerModels.loading
            button.setText(if (slot == fetchingSlot) R.string.speech_fetching_models else R.string.speech_fetch_models)
        }
        removeSpeechKey?.isEnabled = presetEditing
        setupKey?.isEnabled = !running && !storageUnavailable
        translationSettings?.setEditingEnabled(!running && !storageUnavailable)
        speechSettings?.setEditingEnabled(!running && !storageUnavailable)
        findViewById<View>(R.id.save).isEnabled = !running && !storageUnavailable
        if (running) { status.setText(R.string.service_stop_first); status.visibility = View.VISIBLE }
        else if (sessionBlocked && !storageUnavailable && status.text == getString(R.string.service_stop_first)) status.visibility = View.GONE
        sessionBlocked = running
    }
    private fun openHelp(url: String) {
        try { startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url))) }
        catch (_: android.content.ActivityNotFoundException) { Toast.makeText(this, R.string.guide_no_browser, Toast.LENGTH_SHORT).show() }
    }
    private fun validatedSpeechModelOverrides(): SpeechModelOverrides? {
        // A Realtime model may remain in the draft while editing HTTP or Scribe.
        // Neither of those modes accepts a speech override.
        if (!provider.supportsSpeechModelOverride) return SpeechModelOverrides()
        val modelOverrides = SpeechModelOverrides(translationModelDraft, recognitionModelDraft, sourceTranscriptionDraft).normalized()
        val activeModelText = if (activeSpeechModelSlot == "recognition") recognitionModelDraft else translationModelDraft
        val activeModelValid = isValidSpeechModelOverrideForProvider(activeModelText)
        val sourceModelVisible = activeSpeechModelSlot != "recognition" && sourceTranscriptionInput != null
        val sourceModelValid = isValidSpeechModelOverrideForProvider(sourceTranscriptionDraft)
        val allModelsValid = isValidSpeechModelOverrideForProvider(modelOverrides.translation) &&
            isValidSpeechModelOverrideForProvider(modelOverrides.recognition) &&
            isValidSpeechModelOverrideForProvider(modelOverrides.sourceTranscription)
        speechModelInput?.first?.error = if (activeModelValid) null else getString(speechModelError)
        if (sourceModelVisible) {
            sourceTranscriptionInput?.first?.error = if (sourceModelValid) null else getString(speechModelError)
        }
        if (!activeModelValid || (sourceModelVisible && !sourceModelValid) || !allModelsValid) {
            if (activeModelValid && (!sourceModelVisible || sourceModelValid)) {
                status.setText(speechModelError)
                status.visibility = View.VISIBLE
            } else {
                status.visibility = View.GONE
            }
            return null
        }
        return modelOverrides
    }

    private fun updateSpeechMode() {
        val live = alibabaMode?.selectedItemPosition == 1
        workspaceInput?.let { ServiceSettingsUi.fieldVisible(it.first, live) }
        val integrated = live || provider == ServiceProvider.XAI && speechSettings?.speechMode == "voice" ||
            provider.supportsSpeechTranslationMode && speechSettings?.speechMode != "asrMt"
        if (provider == ServiceProvider.AZURE) inputs["deployment"]?.let {
            ServiceSettingsUi.fieldVisible(it.first, integrated)
            if (!integrated) it.first.error = null
        }
        speechModelInput?.let { (layout, edit) ->
            val usesRecognition = (provider == ServiceProvider.DASHSCOPE && !live) ||
                (provider == ServiceProvider.XAI && speechSettings?.speechMode == "asrMt") ||
                (provider.supportsSpeechTranslationMode && speechSettings?.speechMode == "asrMt")
            val nextSlot = if (usesRecognition) "recognition" else "translation"
            val defaultModel = if (usesRecognition) provider.defaultRecognitionModel else provider.defaultTranslationModel
            val visible = defaultModel != null
            speechModelHeading?.visibility = if (visible) View.VISIBLE else View.GONE
            ServiceSettingsUi.fieldVisible(layout, visible)
            speechModelFetchButton?.visibility = if (visible) View.VISIBLE else View.GONE
            if (defaultModel != null) {
                val title = getString(if (usesRecognition) R.string.speech_recognition_model_label else R.string.speech_translation_model_label)
                (speechModelHeading as? android.view.ViewGroup)?.let { heading ->
                    (heading.getChildAt(0) as? android.widget.TextView)?.text = title
                    heading.findViewWithTag<ImageButton>("speech-model-help")?.let { button ->
                        HelpUi.bind(this, button, title, getString(speechModelHelp))
                    }
                }
                ServiceSettingsUi.fieldLabel(layout, title)
                layout.placeholderText = "${getString(R.string.speech_model_placeholder_prefix)}$defaultModel"
                if (activeSpeechModelSlot != nextSlot) {
                    providerModels.invalidate()
                    activeSpeechModelSlot = nextSlot
                    val value = if (usesRecognition) recognitionModelDraft else translationModelDraft
                    updatingSpeechModelField = true
                    edit.setText(value)
                    updatingSpeechModelField = false
                    layout.error = if (isValidSpeechModelOverrideForProvider(value)) null else getString(speechModelError)
                }
            }
            sourceTranscriptionInput?.let { (sourceLayout, _) ->
                val showSource = !usesRecognition && provider.defaultSourceTranscriptionModel != null
                sourceTranscriptionHeading?.visibility = if (showSource) View.VISIBLE else View.GONE
                ServiceSettingsUi.fieldVisible(sourceLayout, showSource)
                sourceTranscriptionFetchButton?.visibility = if (showSource) View.VISIBLE else View.GONE
                if (showSource) {
                    sourceLayout.error = if (isValidSpeechModelOverrideForProvider(sourceTranscriptionDraft)) null else getString(speechModelError)
                }
            }
        }
        translationSettings?.view?.visibility = if (integrated) View.GONE else View.VISIBLE
        if (integrated) translationSettings?.dispose()
    }
    private fun speechDraftValues(mode: String): Map<String, String>? {
        applyPendingHttpPreset()
        var valid = true
        val values = provider.fields.associate { field ->
            val (layout, edit) = inputs.getValue(field.id)
            val value = edit.text.toString().trim()
            val required = !field.secret && !(provider == ServiceProvider.AZURE && field.id == "deployment" && mode == "asrMt")
            layout.error = if (required && value.isBlank()) getString(R.string.service_required) else null
            if (required && value.isBlank()) valid = false
            field.id to value
        }
        if (provider == ServiceProvider.OPENROUTER && values["model"] == ServiceProvider.OPENROUTER_REALTIME_ASR.defaultRecognitionModel) {
            inputs.getValue("model").first.error = getString(R.string.openrouter_scribe_wrong_mode)
            valid = false
        }
        if (provider == ServiceProvider.OPENROUTER && values["apiKey"].isNullOrBlank() && saved.value("apiKey").isBlank()) {
            inputs.getValue("apiKey").first.error = getString(R.string.service_required)
            valid = false
        }
        if (!valid) return null
        val savedForResolve = if (provider == ServiceProvider.CUSTOM_HTTP && forgetSpeechKey && values["apiKey"].isNullOrBlank()) {
            ServiceConfiguration(saved.provider, saved.credentials + ("apiKey" to ""), saved.endpoint, saved.model,
                saved.alibabaRealtimeMode, saved.alibabaWorkspaceId, saved.xaiSpeechMode, saved.xaiTextModel,
                saved.speechTranslationMode, saved.speechModelOverrides)
        } else saved
        return try {
            val resolved = resolveSpeechCredentialDraft(savedForResolve, values, mode)
            if (provider == ServiceProvider.OPENROUTER && resolved["apiKey"].isNullOrBlank()) {
                inputs.getValue("apiKey").first.error = getString(R.string.service_required)
                return null
            }
            resolved
        } catch (error: Exception) {
            // Blank secrets can be retained only by the shared owner rules.
            // An address/account change requires an explicit replacement.
            if (error is IllegalArgumentException && error.message == "missing_credentials_draft") {
                provider.fields.filter { it.secret && values[it.id].isNullOrBlank() }.forEach { field ->
                    inputs.getValue(field.id).first.error = getString(R.string.service_required)
                }
            }
            status.setText(R.string.service_invalid); status.visibility = View.VISIBLE
            null
        }
    }
    private fun validatedEndpoint(): String? {
        val endpoint = endpointInput?.second?.text?.toString()?.trim().orEmpty()
        if (provider.validSpeechEndpointOverride(endpoint)) return endpoint
        endpointInput?.first?.error = getString(R.string.speech_endpoint_override_invalid)
        endpointInput?.second?.requestFocus()
        return null
    }

    private fun speechProbeConfiguration(): org.json.JSONObject? {
        if (storageUnavailable || MimiService.isSessionBusy || speechSettings == null) return null
        val endpoint = validatedEndpoint() ?: return null
        val modelOverrides = validatedSpeechModelOverrides() ?: return null
        val values = speechDraftValues(if (provider.supportsSpeechTranslationMode) speechSettings!!.speechMode else saved.speechTranslationMode) ?: return null
        val config = ServiceConfiguration(provider, values, saved.endpoint, saved.model,
            xaiSpeechMode = if (provider == ServiceProvider.XAI) speechSettings!!.speechMode else saved.xaiSpeechMode,
            xaiTextModel = saved.xaiTextModel,
            speechTranslationMode = if (provider.supportsSpeechTranslationMode) speechSettings!!.speechMode else saved.speechTranslationMode,
            speechModelOverrides = modelOverrides, speechEndpointOverride = endpoint)
        return runCatching {
            val (source, _) = provider.normalize(SettingsStore.sourceLang(this), "original", TextTranslationProvider.NONE,
                xaiSpeechMode = config.xaiSpeechMode, speechTranslationMode = config.speechTranslationMode)
            buildSpeechProbeConfiguration(config, source).also {
                if (status.text.toString() == getString(R.string.service_invalid) ||
                    status.text.toString() == getString(speechModelError)) {
                    status.visibility = View.GONE
                }
            }
        }.getOrElse { status.setText(R.string.service_invalid); status.visibility = View.VISIBLE; null }
    }
    private fun save() {
        status.visibility=View.VISIBLE
        if(storageUnavailable) return
        val live = alibabaMode?.selectedItemPosition == 1
        val integrated = live || provider == ServiceProvider.XAI && speechSettings?.speechMode == "voice" ||
            provider.supportsSpeechTranslationMode && speechSettings?.speechMode != "asrMt"
        val retainDraft = provider != ServiceProvider.XAI || !integrated
        val textTranslation = if (retainDraft) translationSettings?.draft(validate = !integrated) else null
        if(retainDraft && translationSettings != null && textTranslation == null) { status.visibility=View.GONE; return }
        if (MimiService.isSessionBusy) { status.setText(R.string.service_stop_first); Toast.makeText(this,R.string.service_stop_first,Toast.LENGTH_SHORT).show(); return }
        val profileName = nameInput.text.toString().trim()
        if (profileName.isBlank()) { nameInput.error = getString(R.string.service_required); nameInput.requestFocus(); status.visibility = View.GONE; return }
        val endpoint = validatedEndpoint() ?: run { status.visibility = View.GONE; return }
        val workspace = workspaceInput?.second?.text?.toString()?.trim().orEmpty()
        val missingWorkspace = live && workspace.isBlank() && endpoint.isBlank()
        workspaceInput?.first?.error = if (missingWorkspace) getString(R.string.service_required) else null
        if (missingWorkspace) { status.visibility = View.GONE; return }
        val modelOverrides = validatedSpeechModelOverrides() ?: return
        val values = speechDraftValues(if (provider.supportsSpeechTranslationMode) speechSettings?.speechMode ?: saved.speechTranslationMode else saved.speechTranslationMode) ?: return
        // Keep legacy `model` untouched for old-profile compatibility; explicit
        // user overrides live in `speechModelOverrides` and flow to shared Rust.
        val config=ServiceConfiguration(provider, values, saved.endpoint, saved.model,
            alibabaRealtimeMode = if (live) "liveTranslate" else "asrMt", alibabaWorkspaceId = workspace,
            xaiSpeechMode = if (provider == ServiceProvider.XAI) speechSettings?.speechMode ?: saved.xaiSpeechMode else saved.xaiSpeechMode,
            xaiTextModel = saved.xaiTextModel,
            speechTranslationMode = if (provider.supportsSpeechTranslationMode) speechSettings?.speechMode ?: saved.speechTranslationMode else saved.speechTranslationMode,
            speechModelOverrides = modelOverrides, speechEndpointOverride = endpoint)
        val (source, target) = runCatching {
            provider.normalize(SettingsStore.sourceLang(this), SettingsStore.targetLang(this), textTranslation?.provider ?: TextTranslationProvider.BUILTIN, config.alibabaRealtimeMode, config.xaiSpeechMode, config.speechTranslationMode, translationSettings?.qwenMtModel ?: "lite")
        }.getOrElse { status.text = getString(R.string.guide_storage_unavailable); return }
        val qwenMtModelOverride = if (provider == ServiceProvider.DASHSCOPE && !integrated && translationSettings?.enabled == false) {
            translationSettings?.qwenMtModelOverride
        } else null
        // Construct the same factory as PC locally, without connecting or logging secrets.
        try {
            NativeRuntimeConfiguration.endpoints(buildRuntimeConfiguration(config,
                textTranslation ?: TranslationConfiguration(provider = TextTranslationProvider.BUILTIN),
                source, target, translationSettings?.qwenMtModel ?: "lite", qwenMtModelOverride.orEmpty()))
        } catch (_:Exception) { status.text=getString(R.string.service_invalid); return }
        val savedId = runCatching { SettingsStore.saveProfile(this, profileId, profileName, config, textTranslation,
            if (retainDraft) translationSettings?.enabled else null, translationSettings?.qwenMtModel, activate = false,
            qwenMtModelOverride = qwenMtModelOverride) }.getOrNull()
        if (savedId == null) {
            status.text=getString(R.string.guide_storage_unavailable); return
        }
        setResult(android.app.Activity.RESULT_OK, android.content.Intent().putExtra("profileId", savedId))
        Toast.makeText(this,R.string.settings_saved,Toast.LENGTH_SHORT).show(); finish()
    }
}

package com.smartkeyboard.app

import android.annotation.SuppressLint
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.inputmethodservice.InputMethodService
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.text.TextUtils
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputConnection
import android.widget.Button
import android.widget.ImageButton
import android.widget.LinearLayout

class MyKeyboardService : InputMethodService() {

    private lateinit var keyboardRootView: View
    private lateinit var keysContainer: LinearLayout
    private lateinit var panelSymbols: LinearLayout
    private lateinit var panelClipboard: LinearLayout
    private lateinit var symbolsGridContainer: LinearLayout
    private lateinit var clipboardItemsContainer: LinearLayout

    private lateinit var btnEnter: Button
    private lateinit var btnShift: ImageButton
    private lateinit var btnBackspace: ImageButton

    private var isShifted = false
    private var isCapsLock = false
    private var isArabic = true
    private var isPasswordField = false

    private val clipboardHistory = mutableListOf<String>()

    private val allSymbolRows = listOf(
        listOf("،", "؛", "؟", "«", "»", "﴿", "﴾", "﷽", "ﷻ", "ﷺ", "۞", "۝", "•", "·", "★", "☆", "✦", "✧", "♥", "✓", "✕", "©", "®", "™", "°"),
        listOf("+", "−", "×", "÷", "=", "≠", "≈", "≡", "≤", "≥", "±", "∓", "∞", "√", "∛", "%", "‰", "∑", "∏", "∫", "∂", "∆", "∇", "π", "θ", "α", "β"),
        listOf("⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹", "⁺", "⁻", "₀", "₁", "₂", "₃", "½", "⅓", "⅔", "¼", "¾"),
        listOf("﷼", "$", "€", "£", "¥", "₿", "¢", "₹", "₩", "₺", "₽", "₫", "฿", "₴", "₦", "₱", "₪"),
        listOf("←", "→", "↑", "↓", "↔", "↕", "↖", "↗", "↘", "↙", "↩", "↪", "↺", "↻", "⇄", "⇆", "➔", "➤", "⇐", "⇒", "⇔", "▶", "◀", "▲", "▼"),
        listOf("(", ")", "[", "]", "{", "}", "<", ">", "/", "\\", "|", "~", "`", "^", "&", "#", "@", "_", "*", "■", "□", "●", "○", "◆", "◇", "①", "②", "③")
    )

    private val repeatHandler = Handler(Looper.getMainLooper())
    private val backspaceRepeatRunnable = object : Runnable {
        override fun run() {
            handleBackspace()
            repeatHandler.postDelayed(this, 65L)
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onCreateInputView(): View {
        keyboardRootView = layoutInflater.inflate(R.layout.keyboard_view, null)

        keysContainer = keyboardRootView.findViewById(R.id.keys_container)
        panelSymbols = keyboardRootView.findViewById(R.id.panel_symbols)
        panelClipboard = keyboardRootView.findViewById(R.id.panel_clipboard)
        symbolsGridContainer = keyboardRootView.findViewById(R.id.symbols_grid_container)
        clipboardItemsContainer = keyboardRootView.findViewById(R.id.clipboard_items_container)

        btnEnter = keyboardRootView.findViewById(R.id.btn_enter)
        btnShift = keyboardRootView.findViewById(R.id.btn_shift)
        btnBackspace = keyboardRootView.findViewById(R.id.btn_backspace)

        val btnSpace = keyboardRootView.findViewById<Button>(R.id.btn_space)
        val btnLanguage = keyboardRootView.findViewById<ImageButton>(R.id.btn_globe)
        val btnToolClipboard = keyboardRootView.findViewById<ImageButton>(R.id.btn_tool_clipboard)
        val btnToolSymbols = keyboardRootView.findViewById<Button>(R.id.btn_tool_symbols)
        val btnToolSettings = keyboardRootView.findViewById<ImageButton>(R.id.btn_tool_settings)
        val btnToolLayout = keyboardRootView.findViewById<ImageButton>(R.id.btn_tool_layout)

        buildSymbolsGrid()
        observeSystemClipboard()

        btnToolClipboard.setOnClickListener {
            togglePanel(panelClipboard)
            refreshClipboardUI()
        }

        btnToolSymbols.setOnClickListener {
            togglePanel(panelSymbols)
        }

        btnToolLayout.setOnClickListener {
            showKeysPanel()
        }

        btnToolSettings.setOnClickListener {
            val intent = Intent(this, SettingsActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
        }

        bindCharacterKeys(keysContainer)

        btnSpace.setOnClickListener { commitText(" ") }
        btnEnter.setOnClickListener { handleEnter() }

        btnShift.setOnClickListener {
            if (isCapsLock) {
                isCapsLock = false
                isShifted = false
            } else {
                isShifted = !isShifted
            }
            updateKeyLabels()
        }

        btnShift.setOnLongClickListener {
            isCapsLock = !isCapsLock
            isShifted = isCapsLock
            updateKeyLabels()
            true
        }

        btnBackspace.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    handleBackspace()
                    repeatHandler.postDelayed(backspaceRepeatRunnable, 380L)
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    repeatHandler.removeCallbacks(backspaceRepeatRunnable)
                    true
                }
                else -> false
            }
        }

        btnLanguage.setOnClickListener {
            isArabic = !isArabic
            updateKeyLabels()
        }

        return keyboardRootView
    }

    private fun togglePanel(targetPanel: LinearLayout) {
        val isAlreadyVisible = targetPanel.visibility == View.VISIBLE
        panelSymbols.visibility = View.GONE
        panelClipboard.visibility = View.GONE

        if (isAlreadyVisible) {
            keysContainer.visibility = View.VISIBLE
        } else {
            keysContainer.visibility = View.GONE
            targetPanel.visibility = View.VISIBLE
        }
    }

    private fun showKeysPanel() {
        panelSymbols.visibility = View.GONE
        panelClipboard.visibility = View.GONE
        keysContainer.visibility = View.VISIBLE
    }

    private fun buildSymbolsGrid() {
        symbolsGridContainer.removeAllViews()
        for (row in allSymbolRows) {
            val rowLayout = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
            }
            for (symbol in row) {
                val isWideCalligraphy = symbol == "﷽" || symbol == "ﷻ" || symbol == "ﷺ" || symbol.length >= 3
                val keyBtn = Button(this).apply {
                    text = symbol
                    isAllCaps = false
                    textSize = if (symbol == "﷽") 13f else if (isWideCalligraphy) 14f else 17f
                    setTextColor(Color.BLACK)
                    setBackgroundColor(Color.WHITE)
                    setPadding(24, 8, 24, 8)
                    val params = LinearLayout.LayoutParams(
                        if (isWideCalligraphy) LinearLayout.LayoutParams.WRAP_CONTENT else 120,
                        110
                    ).apply {
                        setMargins(4, 4, 4, 4)
                    }
                    if (isWideCalligraphy) {
                        minWidth = if (symbol == "﷽") 320 else 200
                    }
                    layoutParams = params
                    setOnClickListener {
                        commitRawText(symbol)
                    }
                }
                rowLayout.addView(keyBtn)
            }
            symbolsGridContainer.addView(rowLayout)
        }
    }

    private fun observeSystemClipboard() {
        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
        cm.addPrimaryClipChangedListener {
            if (isPasswordField) return@addPrimaryClipChangedListener
            val clipText = cm.primaryClip?.getItemAt(0)?.coerceToText(this)?.toString()?.trim()
            if (!clipText.isNullOrEmpty()) {
                clipboardHistory.remove(clipText)
                clipboardHistory.add(0, clipText)
                if (clipboardHistory.size > 25) {
                    clipboardHistory.removeAt(clipboardHistory.lastIndex)
                }
            }
        }
    }

    private fun refreshClipboardUI() {
        clipboardItemsContainer.removeAllViews()
        if (clipboardHistory.isEmpty()) {
            val emptyBtn = Button(this).apply {
                text = "الحافظة فارغة حالياً"
                isEnabled = false
            }
            clipboardItemsContainer.addView(emptyBtn)
            return
        }

        for (item in clipboardHistory) {
            val clipBtn = Button(this).apply {
                text = if (item.length > 55) item.take(55) + "..." else item
                isAllCaps = false
                setBackgroundColor(Color.WHITE)
                setTextColor(Color.BLACK)
                val params = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { setMargins(0, 4, 0, 4) }
                layoutParams = params
                setOnClickListener {
                    commitRawText(item)
                    showKeysPanel()
                }
            }
            clipboardItemsContainer.addView(clipBtn)
        }
    }

    override fun onStartInputView(editorInfo: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(editorInfo, restarting)
        if (editorInfo == null) return

        val variation = editorInfo.inputType and InputType.TYPE_MASK_VARIATION
        isPasswordField = variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
            variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD ||
            variation == InputType.TYPE_NUMBER_VARIATION_PASSWORD

        val imeAction = editorInfo.imeOptions and EditorInfo.IME_MASK_ACTION
        btnEnter.text = when (imeAction) {
            EditorInfo.IME_ACTION_SEARCH -> if (isArabic) "بحث" else "Search"
            EditorInfo.IME_ACTION_SEND -> if (isArabic) "إرسال" else "Send"
            EditorInfo.IME_ACTION_NEXT -> if (isArabic) "التالي" else "Next"
            EditorInfo.IME_ACTION_GO -> if (isArabic) "ذهاب" else "Go"
            EditorInfo.IME_ACTION_DONE -> if (isArabic) "تم" else "Done"
            else -> if (isArabic) "إدخال" else "Return"
        }
    }

    override fun onFinishInputView(finishingInput: Boolean) {
        super.onFinishInputView(finishingInput)
        repeatHandler.removeCallbacks(backspaceRepeatRunnable)
    }

    private fun commitRawText(text: String) {
        currentInputConnection?.commitText(text, 1)
    }

    private fun commitText(text: String) {
        val ic: InputConnection = currentInputConnection ?: return
        val output = if (!isArabic && (isShifted || isCapsLock)) {
            text.uppercase()
        } else {
            text
        }
        ic.commitText(output, 1)

        if (!isArabic && isShifted && !isCapsLock) {
            isShifted = false
            updateKeyLabels()
        }
    }

    private fun handleBackspace() {
        val ic: InputConnection = currentInputConnection ?: return
        val selectedText = ic.getSelectedText(0)
        if (!TextUtils.isEmpty(selectedText)) {
            ic.commitText("", 1)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            ic.deleteSurroundingTextInCodePoints(1, 0)
        } else {
            ic.deleteSurroundingText(1, 0)
        }
    }

    private fun handleEnter() {
        val ic: InputConnection = currentInputConnection ?: return
        val editorInfo = currentInputEditorInfo
        if (editorInfo != null) {
            val imeOptions = editorInfo.imeOptions
            val imeAction = imeOptions and EditorInfo.IME_MASK_ACTION
            val noEnterAction = (imeOptions and EditorInfo.IME_FLAG_NO_ENTER_ACTION) != 0

            if (!noEnterAction &&
                imeAction != EditorInfo.IME_ACTION_NONE &&
                imeAction != EditorInfo.IME_ACTION_UNSPECIFIED
            ) {
                ic.performEditorAction(imeAction)
                return
            }
        }
        ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER))
        ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER))
    }

    private fun bindCharacterKeys(root: View) {
        if (root is Button && root.tag is String) {
            root.setOnClickListener { commitText(root.text.toString()) }
        } else if (root is LinearLayout) {
            for (i in 0 until root.childCount) {
                bindCharacterKeys(root.getChildAt(i))
            }
        }
    }

    private fun updateKeyLabels() {
        btnShift.alpha = if (isShifted || isCapsLock) 1.0f else 0.6f
    }
}

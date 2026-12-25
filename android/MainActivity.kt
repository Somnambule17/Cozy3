package app.cozy.snow

import android.app.Activity
import android.app.Dialog
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.media.ExifInterface
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.text.Editable
import android.text.TextWatcher
import android.view.Display
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.FileOutputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.Normalizer
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.roundToLong
import kotlin.math.sin
import kotlin.random.Random

class MainActivity : Activity() {

    companion object {
        // Ensures the Christmas launch animation plays ONLY on the first cold open
        private var hasPlayedLaunchSplash = false
    }

    private val pickCode = 42
    private val cGold = Color.parseColor("#FFD166")
    private val cRed = Color.parseColor("#C62828")
    private val cGreen = Color.parseColor("#2E7D32")
    private val cText = Color.parseColor("#F3F7F4")
    private val cSub = Color.parseColor("#B9CFC3")
    private val plowPalette = intArrayOf(
        Color.parseColor("#D62F3A"), Color.parseColor("#F2B134"), Color.parseColor("#2E9E5B"),
        Color.parseColor("#3C8DDE"), Color.parseColor("#F07F26"), Color.parseColor("#8E5BD6")
    )
    private val starColorPalette = intArrayOf(
        Color.parseColor("#FFFFFF"), Color.parseColor("#FFD166"), Color.parseColor("#60D5FF"),
        Color.parseColor("#FF7EB6"), Color.parseColor("#6EE7B7"), Color.parseColor("#C084FC")
    )
    private val starColorNames = arrayOf(
        "Blanc pur", "Or", "Bleu glacier", "Rose aurore", "Vert aurore", "Violet"
    )
    private val auroraColorNames = arrayOf(
        "Émeraude polaire", "Cyan boréal", "Violet cosmique", "Rose aurore", "Rouge solaire",
        "Or impérial", "Émeraude & rose", "Bleu arctique", "Arc-en-ciel polaire", "Menthe glacée"
    )
    private val auroraColorSwatches: Array<IntArray> = arrayOf(
        intArrayOf(Color.parseColor("#34F5B8"), Color.parseColor("#26D0CE"), Color.parseColor("#9E56F5")),
        intArrayOf(Color.parseColor("#38F2FF"), Color.parseColor("#2563EB"), Color.parseColor("#7C3AED")),
        intArrayOf(Color.parseColor("#C084FC"), Color.parseColor("#7C3AED"), Color.parseColor("#F43F5E")),
        intArrayOf(Color.parseColor("#FF7EB6"), Color.parseColor("#EC4899"), Color.parseColor("#8B5CF6")),
        intArrayOf(Color.parseColor("#FF6B6B"), Color.parseColor("#DC2626"), Color.parseColor("#9333EA")),
        intArrayOf(Color.parseColor("#FFD166"), Color.parseColor("#F59E0B"), Color.parseColor("#EF4444")),
        intArrayOf(Color.parseColor("#4ADE80"), Color.parseColor("#14B8A6"), Color.parseColor("#F472B6")),
        intArrayOf(Color.parseColor("#7DD3FC"), Color.parseColor("#3B82F6"), Color.parseColor("#A78BFA")),
        intArrayOf(Color.parseColor("#5EEAD4"), Color.parseColor("#A78BFA"), Color.parseColor("#FB7185")),
        intArrayOf(Color.parseColor("#A7F3D0"), Color.parseColor("#34D399"), Color.parseColor("#67E8F9"))
    )
    private val dropdownSetters = ArrayList<(Boolean) -> Unit>()
    private val uiRefreshers = ArrayList<() -> Unit>()
    private val cardEntries = ArrayList<CardEntry>()
    private val bellPreviewPlayer = CozySoundPlayer()
    private var selectedSeason = "hiver"
    private var seasonSubTab = "ambiance"
    private var activeTab = "ambiance"
    private var searchQuery = ""
    private var refreshVisibilityFn: (() -> Unit)? = null
    private var previewKind: String? = null
    private var previewOverlay: View? = null
    private var mainScrollRef: ScrollView? = null
    private var overlayPermBtnRef: Button? = null
    private val santaPreviewBmp: Bitmap? by lazy {
        try {
            BitmapFactory.decodeResource(resources, R.drawable.arrival_1)
        } catch (e: Throwable) {
            null
        }
    }
    private val appLogoBmp: Bitmap? by lazy {
        try {
            val resId = resources.getIdentifier("cozy_neige_logo", "drawable", packageName)
            if (resId != 0) BitmapFactory.decodeResource(resources, resId) else null
        } catch (e: Throwable) {
            null
        }
    }

    private data class SeasonMeta(
        val id: String,
        val label: String,
        val emoji: String,
        val activeBg: Int,
        val activeText: Int,
        val tagline: String,
        val items: Map<String, List<Triple<String, String, String>>>
    )

    private data class CardEntry(
        val id: String,
        val tab: String,
        val keywords: String,
        val root: LinearLayout,
        val setOpen: (Boolean) -> Unit
    )

    private fun normalizeQuery(raw: String): String {
        val n = Normalizer.normalize(raw.lowercase(), Normalizer.Form.NFD)
        return n.replace(Regex("[\\u0300-\\u036f]"), "").trim()
    }

    private fun setEnabledTree(view: View, enabled: Boolean) {
        view.isEnabled = enabled
        if (view is ViewGroup) {
            for (i in 0 until view.childCount) {
                setEnabledTree(view.getChildAt(i), enabled)
            }
        }
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun shape(color: Int, radiusDp: Int, strokeColor: Int, strokeDp: Int): GradientDrawable {
        val g = GradientDrawable()
        g.setColor(color)
        g.cornerRadius = dp(radiusDp).toFloat()
        if (strokeDp > 0) g.setStroke(dp(strokeDp), strokeColor)
        return g
    }

    private fun lp(topDp: Int, bottomDp: Int): LinearLayout.LayoutParams {
        val l = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        )
        l.setMargins(0, dp(topDp), 0, dp(bottomDp))
        return l
    }

    private fun makeSwitchPill(initialOn: Boolean, onToggle: (Boolean) -> Unit): Pair<FrameLayout, (Boolean) -> Unit> {
        var checked = initialOn
        val track = FrameLayout(this)
        val tw = dp(48)
        val th = dp(26)
        track.layoutParams = LinearLayout.LayoutParams(tw, th)
        val knob = View(this)
        val ks = dp(20)
        val knobLp = FrameLayout.LayoutParams(ks, ks, Gravity.CENTER_VERTICAL or Gravity.START)
        knob.layoutParams = knobLp
        track.addView(knob)

        fun applyVisual(on: Boolean) {
            checked = on
            val grad = GradientDrawable(
                GradientDrawable.Orientation.TL_BR,
                if (on) {
                    intArrayOf(Color.parseColor("#10B981"), Color.parseColor("#047857"))
                } else {
                    intArrayOf(Color.parseColor("#DC2626"), Color.parseColor("#991B1B"))
                }
            )
            grad.cornerRadius = th * 0.5f
            grad.setStroke(
                dp(1),
                if (on) Color.parseColor("#88A7F3D0") else Color.parseColor("#99FCA5A5")
            )
            track.background = grad

            val knobBg = GradientDrawable()
            knobBg.shape = GradientDrawable.OVAL
            knobBg.setColor(if (on) Color.WHITE else Color.parseColor("#FFF5F5"))
            knob.background = knobBg

            knob.animate()
                .translationX(if (on) (tw - ks - dp(3)).toFloat() else dp(3).toFloat())
                .setDuration(160)
                .start()
        }
        applyVisual(initialOn)
        track.setOnClickListener {
            val next = !checked
            applyVisual(next)
            onToggle(next)
        }
        return Pair(track) { next -> applyVisual(next) }
    }

    private fun card(
        parent: LinearLayout,
        id: String,
        tab: String,
        title: String,
        keywords: String,
        defaultOpen: Boolean = false,
        switchKey: String? = null,
        switchDef: Boolean = true
    ): LinearLayout {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val card = LinearLayout(this)
        card.orientation = LinearLayout.VERTICAL
        card.setPadding(dp(14), dp(11), dp(14), dp(11))

        val header = LinearLayout(this)
        header.orientation = LinearLayout.HORIZONTAL
        header.gravity = Gravity.CENTER_VERTICAL
        header.setPadding(0, dp(2), 0, dp(2))

        val dot = View(this)
        val dotLp = LinearLayout.LayoutParams(dp(8), dp(8))
        dotLp.setMargins(0, 0, dp(8), 0)
        dot.layoutParams = dotLp

        val t = TextView(this)
        t.text = title
        t.textSize = 16f
        t.setTextColor(cGold)
        t.setTypeface(null, Typeface.BOLD)

        val arrow = TextView(this)
        arrow.textSize = 17f
        arrow.setTextColor(cGold)
        arrow.setTypeface(null, Typeface.BOLD)
        arrow.setPadding(dp(8), 0, dp(2), 0)

        header.addView(dot)
        header.addView(t, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))

        val body = LinearLayout(this)
        body.orientation = LinearLayout.VERTICAL
        body.setPadding(0, dp(8), 0, dp(4))

        var isOpen = defaultOpen
        fun applyCardChrome() {
            val isOn = if (switchKey != null) sp.getBoolean(switchKey, switchDef) else true
            val bgCol = if (isOn) Color.parseColor("#24122B29") else Color.parseColor("#1D1D1418")
            val strokeCol = when {
                !isOn -> Color.parseColor("#4DF87171")
                isOpen -> Color.parseColor("#88FFD166")
                else -> Color.parseColor("#38FFD166")
            }
            card.background = shape(bgCol, 20, strokeCol, 1)

            val dotShape = GradientDrawable()
            dotShape.shape = GradientDrawable.OVAL
            dotShape.setColor(if (isOn) Color.parseColor("#10B981") else Color.parseColor("#EF4444"))
            dot.background = dotShape
            dot.visibility = if (switchKey != null) View.VISIBLE else View.GONE

            body.alpha = if (isOn) 1f else 0.42f
            setEnabledTree(body, isOn)
        }

        if (switchKey != null) {
            val (pill, setPill) = makeSwitchPill(sp.getBoolean(switchKey, switchDef)) { on ->
                sp.edit().putBoolean(switchKey, on).apply()
                applyCardChrome()
                refreshVisibilityFn?.invoke()
            }
            val pillLp = LinearLayout.LayoutParams(dp(48), dp(26))
            pillLp.setMargins(dp(6), 0, dp(4), 0)
            header.addView(pill, pillLp)
            uiRefreshers.add {
                setPill(sp.getBoolean(switchKey, switchDef))
                applyCardChrome()
            }
        }

        header.addView(arrow, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        card.addView(header, lp(0, 0))

        fun applyOpen(open: Boolean) {
            isOpen = open
            body.visibility = if (open) View.VISIBLE else View.GONE
            arrow.text = if (open) "▾" else "▸"
            applyCardChrome()
        }
        applyOpen(defaultOpen)
        dropdownSetters.add { open -> applyOpen(open) }
        header.setOnClickListener {
            val willOpen = !isOpen
            if (willOpen && searchQuery.isEmpty()) {
                // Accordéon intelligent : referme les autres sections de l'onglet
                cardEntries.forEach { entry ->
                    if (entry.id != id && entry.tab == tab) entry.setOpen(false)
                }
            }
            applyOpen(willOpen)
        }

        card.addView(body, lp(0, 0))
        parent.addView(card, lp(0, 10))
        cardEntries.add(CardEntry(id, tab, normalizeQuery("$title $keywords"), card) { o -> applyOpen(o) })
        return body
    }

    private fun note(card: LinearLayout, text: String) {
        val t = TextView(this)
        t.text = text
        t.textSize = 13f
        t.setTextColor(cSub)
        card.addView(t, lp(4, 2))
    }

    private fun button(card: LinearLayout, text: String, color: Int, onClick: () -> Unit) {
        val b = Button(this)
        b.text = text
        b.isAllCaps = false
        b.textSize = 15f
        b.setTextColor(Color.WHITE)
        b.setTypeface(null, Typeface.BOLD)
        b.background = shape(color, 18, Color.parseColor("#33FFFFFF"), 1)
        b.stateListAnimator = null
        b.setPadding(dp(16), dp(11), dp(16), dp(11))
        b.setOnClickListener { onClick() }
        card.addView(b, lp(6, 6))
    }

    private fun slider(
        card: LinearLayout, title: String, key: String, def: Int, maxV: Int,
        onChanged: (() -> Unit)? = null,
        onDragStart: (() -> Unit)? = null,
        onDragEnd: (() -> Unit)? = null,
        fmt: (Int) -> String
    ) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val label = TextView(this)
        label.textSize = 14f
        label.setTextColor(cText)
        val seek = SeekBar(this)
        seek.max = maxV
        seek.progress = sp.getInt(key, def).coerceIn(0, maxV)
        seek.progressTintList = ColorStateList.valueOf(cGold)
        seek.thumbTintList = ColorStateList.valueOf(cGold)
        seek.progressBackgroundTintList = ColorStateList.valueOf(Color.parseColor("#44FFFFFF"))
        label.text = title + " : " + fmt(seek.progress)
        seek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, p: Int, fromUser: Boolean) {
                label.text = title + " : " + fmt(p)
                if (fromUser) {
                    sp.edit().putInt(key, p).apply()
                    onChanged?.invoke()
                }
            }

            override fun onStartTrackingTouch(bar: SeekBar?) {
                onDragStart?.invoke()
            }

            override fun onStopTrackingTouch(bar: SeekBar?) {
                onDragEnd?.invoke()
            }
        })
        uiRefreshers.add {
            val v = sp.getInt(key, def).coerceIn(0, maxV)
            if (seek.progress != v) seek.progress = v
            label.text = title + " : " + fmt(v)
        }
        card.addView(label, lp(10, 0))
        card.addView(seek, lp(2, 2))
    }

    private fun sliderRange(
        card: LinearLayout, title: String, key: String, def: Int, minV: Int, maxV: Int,
        fmt: (Int) -> String
    ) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val label = TextView(this)
        label.textSize = 14f
        label.setTextColor(cText)
        val seek = SeekBar(this)
        seek.max = maxV - minV
        val initVal = sp.getInt(key, def).coerceIn(minV, maxV)
        seek.progress = initVal - minV
        seek.progressTintList = ColorStateList.valueOf(cGold)
        seek.thumbTintList = ColorStateList.valueOf(cGold)
        seek.progressBackgroundTintList = ColorStateList.valueOf(Color.parseColor("#44FFFFFF"))
        label.text = title + " : " + fmt(initVal)
        seek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, p: Int, fromUser: Boolean) {
                val realV = minV + p
                label.text = title + " : " + fmt(realV)
                if (fromUser) sp.edit().putInt(key, realV).apply()
            }
            override fun onStartTrackingTouch(bar: SeekBar?) {}
            override fun onStopTrackingTouch(bar: SeekBar?) {}
        })
        uiRefreshers.add {
            val v = sp.getInt(key, def).coerceIn(minV, maxV)
            if (seek.progress != v - minV) seek.progress = v - minV
            label.text = title + " : " + fmt(v)
        }
        card.addView(label, lp(10, 0))
        card.addView(seek, lp(2, 2))
    }

    private fun settingImage(card: LinearLayout, resId: Int) {
        val image = android.widget.ImageView(this)
        image.setImageResource(resId)
        image.scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
        image.adjustViewBounds = true
        val params = LinearLayout.LayoutParams(dp(90), dp(64))
        params.gravity = android.view.Gravity.CENTER_HORIZONTAL
        params.topMargin = dp(4)
        params.bottomMargin = dp(6)
        card.addView(image, params)
    }
    private fun toggle(card: LinearLayout, text: String, key: String, def: Boolean) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val row = LinearLayout(this)
        row.orientation = LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER_VERTICAL
        val label = TextView(this)
        label.text = text
        label.textSize = 14f
        label.setTextColor(cText)
        val (pill, setPill) = makeSwitchPill(sp.getBoolean(key, def)) { on ->
            sp.edit().putBoolean(key, on).apply()
        }
        uiRefreshers.add { setPill(sp.getBoolean(key, def)) }
        row.addView(label, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(pill, LinearLayout.LayoutParams(dp(48), dp(26)))
        card.addView(row, lp(6, 6))
    }

    private fun choiceGrid(card: LinearLayout, key: String, labels: Array<String>, def: Int, perRow: Int) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val btns = ArrayList<Button>()
        fun refresh() {
            val sel = sp.getInt(key, def)
            for (i in btns.indices) {
                val on = i == sel
                btns[i].background = shape(
                    if (on) cRed else Color.parseColor("#33FFFFFF"), 18,
                    if (on) cGold else Color.TRANSPARENT, if (on) 2 else 0
                )
            }
        }
        var row = LinearLayout(this)
        for (i in labels.indices) {
            if (i % perRow == 0) {
                row = LinearLayout(this)
                row.orientation = LinearLayout.HORIZONTAL
                card.addView(row, lp(2, 0))
            }
            val b = Button(this)
            b.text = labels[i]
            b.isAllCaps = false
            b.textSize = 13f
            b.setTextColor(Color.WHITE)
            b.stateListAnimator = null
            b.setPadding(dp(4), dp(10), dp(4), dp(10))
            b.setOnClickListener {
                sp.edit().putInt(key, i).apply()
                refresh()
            }
            val p = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            p.setMargins(dp(3), dp(3), dp(3), dp(3))
            row.addView(b, p)
            btns.add(b)
        }
        refresh()
    }

    private fun previewCarousel(
        card: LinearLayout,
        key: String,
        labels: Array<String>,
        def: Int,
        previewSizeDp: Int,
        renderer: (Canvas, Int, Int, Int) -> Unit
    ) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val hsv = HorizontalScrollView(this)
        hsv.isHorizontalScrollBarEnabled = false
        val strip = LinearLayout(this)
        strip.orientation = LinearLayout.HORIZONTAL
        strip.setPadding(dp(2), dp(4), dp(2), dp(6))
        hsv.addView(strip)

        val tiles = ArrayList<LinearLayout>()
        val nameViews = ArrayList<TextView>()
        val px = dp(previewSizeDp).coerceAtLeast(64)

        fun refresh() {
            val sel = sp.getInt(key, def).coerceIn(0, labels.lastIndex)
            for (i in tiles.indices) {
                val on = i == sel
                tiles[i].background = shape(
                    if (on) Color.parseColor("#3EC62828") else Color.parseColor("#24FFFFFF"),
                    16,
                    if (on) cGold else Color.parseColor("#38FFFFFF"),
                    if (on) 2 else 1
                )
                nameViews[i].setTextColor(if (on) cGold else cText)
                nameViews[i].setTypeface(null, if (on) Typeface.BOLD else Typeface.NORMAL)
            }
        }

        for (i in labels.indices) {
            val tile = LinearLayout(this)
            tile.orientation = LinearLayout.VERTICAL
            tile.gravity = Gravity.CENTER_HORIZONTAL
            tile.setPadding(dp(6), dp(6), dp(6), dp(6))

            val bmp = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
            val cv = Canvas(bmp)
            renderer(cv, i, px, px)

            val iv = ImageView(this)
            iv.setImageBitmap(bmp)
            iv.scaleType = ImageView.ScaleType.FIT_CENTER
            tile.addView(iv, LinearLayout.LayoutParams(dp(previewSizeDp), dp(previewSizeDp)))

            val lbl = TextView(this)
            lbl.text = labels[i]
            lbl.textSize = 11f
            lbl.gravity = Gravity.CENTER
            lbl.maxLines = 2
            lbl.setPadding(0, dp(4), 0, 0)
            tile.addView(lbl, LinearLayout.LayoutParams(dp(previewSizeDp + 18), ViewGroup.LayoutParams.WRAP_CONTENT))

            tile.setOnClickListener {
                sp.edit().putInt(key, i).apply()
                refresh()
            }
            val lpTile = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            lpTile.setMargins(dp(4), dp(2), dp(4), dp(2))
            strip.addView(tile, lpTile)
            tiles.add(tile)
            nameViews.add(lbl)
        }
        refresh()
        hsv.post {
            val sel = sp.getInt(key, def).coerceIn(0, tiles.lastIndex)
            val target = tiles[sel]
            val scrollTarget = (target.left - hsv.width / 2 + target.width / 2).coerceAtLeast(0)
            hsv.smoothScrollTo(scrollTarget, 0)
        }
        card.addView(hsv, lp(4, 6))
    }

    private fun renderBellPreview(c: Canvas, st: Int, w: Int, h: Int) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        val path = Path()
        val rect = RectF()
        val d = w / 52f
        c.save()
        c.translate(w * 0.5f, h * 0.14f)
        c.scale(d, d)

        val isCool = st == 2 || st == 5 || st == 10 || st == 12 || st == 13
        p.style = Paint.Style.STROKE
        p.strokeCap = Paint.Cap.ROUND
        p.color = Color.parseColor(if (isCool) "#D5E9FA" else if (st == 1 || st == 3 || st == 7 || st == 14) "#E63946" else "#F7CA5E")
        p.strokeWidth = 1.6f
        c.drawLine(0f, -6f, 0f, 3f, p)
        p.color = Color.parseColor(if (isCool) "#8FA9C0" else "#9C6214")
        p.strokeWidth = 2.2f
        c.drawCircle(0f, 5.5f, 3.2f, p)
        p.color = Color.parseColor(if (isCool) "#F0F7FF" else "#FFE58A")
        p.strokeWidth = 1.1f
        c.drawCircle(0f, 5.5f, 3.2f, p)

        c.translate(0f, 4f)
        if (st in 10..14) {
            val cy = 18.5f
            val r = 14.5f
            p.style = Paint.Style.FILL
            p.color = Color.parseColor(if (st == 12 || st == 13) "#C8D8E8" else "#E6A024")
            rect.set(-5f, 3f, 5f, 6.2f)
            c.drawRoundRect(rect, 1.2f, 1.2f, p)
            when (st) {
                10 -> {
                    p.shader = RadialGradient(-4f, cy - 5f, r, intArrayOf(Color.argb(80, 255, 255, 255), Color.argb(45, 170, 220, 255), Color.argb(105, 95, 165, 225)), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
                    c.drawCircle(0f, cy, r, p); p.shader = null
                    p.color = Color.argb(200, 24, 96, 58)
                    path.reset(); path.moveTo(0f, cy - 5f); path.lineTo(-5f, cy + 7f); path.lineTo(5f, cy + 7f); path.close(); c.drawPath(path, p)
                    p.color = Color.WHITE
                    c.drawCircle(-4f, cy - 5f, 1.1f, p); c.drawCircle(5f, cy - 3f, 1f, p); c.drawCircle(0f, cy + 2f, 1f, p)
                    p.style = Paint.Style.STROKE; p.strokeWidth = 1.4f; p.color = Color.argb(215, 220, 244, 255); c.drawCircle(0f, cy, r, p)
                }
                11 -> {
                    p.shader = RadialGradient(-4f, cy - 5f, r, intArrayOf(Color.parseColor("#FF758F"), Color.parseColor("#C81D32"), Color.parseColor("#590814")), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
                    c.drawCircle(0f, cy, r, p); p.shader = null
                    p.color = Color.parseColor("#FFE484")
                    path.reset()
                    for (k in 0..9) {
                        val rad = if (k % 2 == 0) 6f else 2.5f
                        val ang = -PI / 2.0 + k * PI / 5.0
                        val sx = (cos(ang) * rad).toFloat()
                        val sy = cy + (sin(ang) * rad).toFloat()
                        if (k == 0) path.moveTo(sx, sy) else path.lineTo(sx, sy)
                    }
                    path.close(); c.drawPath(path, p)
                    p.style = Paint.Style.STROKE; p.strokeWidth = 1.1f; p.color = Color.parseColor("#FFD166"); c.drawCircle(0f, cy, r, p)
                }
                12 -> {
                    p.shader = RadialGradient(-4f, cy - 5f, r, intArrayOf(Color.parseColor("#2EC4B6"), Color.parseColor("#0F4C5C"), Color.parseColor("#071E2E")), floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP)
                    c.drawCircle(0f, cy, r, p); p.shader = null
                    p.style = Paint.Style.STROKE; p.strokeWidth = 3.2f; p.color = Color.argb(190, 110, 231, 183)
                    path.reset(); path.moveTo(-r + 2f, cy + 2f); path.cubicTo(-4f, cy - 6f, 4f, cy + 6f, r - 2f, cy - 3f); c.drawPath(path, p)
                    p.strokeWidth = 1.1f; p.color = Color.parseColor("#99F6E4"); c.drawCircle(0f, cy, r, p)
                }
                13 -> {
                    p.shader = RadialGradient(-4f, cy - 5f, r, intArrayOf(Color.parseColor("#E0F7FF"), Color.parseColor("#56AEE6"), Color.parseColor("#1A4E7A")), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
                    c.drawCircle(0f, cy, r, p); p.shader = null
                    p.style = Paint.Style.STROKE; p.strokeWidth = 1.3f; p.color = Color.argb(230, 255, 255, 255)
                    for (k in 0..2) { val a = (k * PI / 3.0).toFloat(); val dx = cos(a) * 5.2f; val dy = sin(a) * 5.2f; c.drawLine(-dx, cy - dy, dx, cy + dy, p) }
                    c.drawCircle(0f, cy, r, p)
                }
                else -> {
                    p.shader = RadialGradient(-4f, cy - 5f, r, intArrayOf(Color.WHITE, Color.parseColor("#F4ECE8"), Color.parseColor("#D2C0BA")), floatArrayOf(0f, 0.6f, 1f), Shader.TileMode.CLAMP)
                    c.drawCircle(0f, cy, r, p); p.shader = null
                    c.save(); path.reset(); path.addCircle(0f, cy, r - 0.5f, Path.Direction.CW); c.clipPath(path)
                    p.color = Color.parseColor("#D62839")
                    var xo = -20f
                    while (xo <= 20f) {
                        path.reset(); path.moveTo(xo, cy - r); path.lineTo(xo + 4f, cy - r); path.lineTo(xo - 10f, cy + r); path.lineTo(xo - 14f, cy + r); path.close(); c.drawPath(path, p); xo += 8.5f
                    }
                    c.restore()
                    p.style = Paint.Style.STROKE; p.strokeWidth = 1.1f; p.color = Color.parseColor("#E6A024"); c.drawCircle(0f, cy, r, p)
                }
            }
            p.style = Paint.Style.STROKE; p.strokeWidth = 1.8f; p.color = Color.argb(200, 255, 255, 255)
            rect.set(-r + 3f, cy - r + 3f, r - 3f, cy + r - 3f); c.drawArc(rect, 205f, 52f, false, p)
        } else if (st == 1) {
            p.style = Paint.Style.FILL
            p.shader = RadialGradient(-4f, 12f, 13.5f, intArrayOf(Color.parseColor("#FF8A8A"), Color.parseColor("#D62839"), Color.parseColor("#6E0D17")), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
            c.drawCircle(0f, 16.5f, 13.5f, p); p.shader = null
            p.style = Paint.Style.STROKE; p.strokeWidth = 1.4f; p.color = Color.parseColor("#FFD166"); c.drawCircle(0f, 16.5f, 13.5f, p)
            p.color = Color.parseColor("#3B080D"); p.strokeWidth = 2f; c.drawLine(-7f, 20.5f, 7f, 20.5f, p); c.drawLine(0f, 17f, 0f, 25f, p)
        } else if (st == 9) {
            p.style = Paint.Style.STROKE; p.strokeWidth = 2.6f; p.color = Color.parseColor("#FFE082")
            path.reset(); path.moveTo(-11f, 8.5f); path.quadTo(0f, 2f, 11f, 8.5f); c.drawPath(path, p)
            p.style = Paint.Style.FILL
            for (side in intArrayOf(-1, 1)) {
                c.save(); c.translate(side * 10f, 9f)
                p.shader = LinearGradient(-7f, 0f, 7f, 14f, intArrayOf(Color.parseColor("#9B5D0E"), Color.parseColor("#FFF2AE"), Color.parseColor("#9B5D0E")), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
                path.reset(); path.moveTo(0f, 0f); path.cubicTo(4f, 0f, 5f, 5f, 8f, 13f); path.quadTo(0f, 15f, -8f, 13f); path.cubicTo(-5f, 5f, -4f, 0f, 0f, 0f); path.close(); c.drawPath(path, p)
                p.shader = null; c.restore()
            }
        } else {
            val pal = when (st) {
                2 -> arrayOf("#708090", "#C9D6E3", "#FFFFFF", "#5A6978")
                3 -> arrayOf("#6B0F1A", "#D62839", "#FF8FA3", "#4A0810")
                4 -> arrayOf("#0E4D2E", "#218A53", "#8AE0B0", "#09331E")
                5 -> arrayOf("#1D6FA5", "#68C3F5", "#E8F7FF", "#154E78")
                6 -> arrayOf("#6D3418", "#C86D3B", "#F5BC90", "#4E220D")
                7 -> arrayOf("#C62828", "#F2F4F8", "#FFFFFF", "#B71C1C")
                8 -> arrayOf("#0F172A", "#263868", "#5C77B8", "#090D18")
                else -> arrayOf("#9B5D0E", "#F7BE40", "#FFF2AE", "#7F4A08")
            }
            p.style = Paint.Style.FILL; p.color = Color.parseColor("#E9A72A"); c.drawCircle(0f, 27.5f, 3.2f, p)
            p.shader = LinearGradient(-16f, 4f, 16f, 26f, intArrayOf(Color.parseColor(pal[0]), Color.parseColor(pal[1]), Color.parseColor(pal[2]), Color.parseColor(pal[3])), floatArrayOf(0f, 0.28f, 0.48f, 1f), Shader.TileMode.CLAMP)
            path.reset()
            path.moveTo(0f, 3.2f); path.cubicTo(6.5f, 3.2f, 9.8f, 6.2f, 10.4f, 11.8f); path.cubicTo(11.1f, 17.5f, 13.8f, 21.5f, 16.5f, 24.4f)
            path.quadTo(0f, 27.6f, -16.5f, 24.4f); path.cubicTo(-13.8f, 21.5f, -11.1f, 17.5f, -10.4f, 11.8f); path.cubicTo(-9.8f, 6.2f, -6.5f, 3.2f, 0f, 3.2f); path.close()
            c.drawPath(path, p); p.shader = null
            p.style = Paint.Style.STROKE; p.strokeWidth = 1.1f; p.color = Color.parseColor(if (st == 3 || st == 4 || st == 7 || st == 8) "#FFD166" else "#6E4108"); c.drawPath(path, p)
        }
        c.restore()
    }

    private fun renderSnowmanPreview(c: Canvas, st: Int, w: Int, h: Int) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        val path = Path()
        val rect = RectF()
        val sc = h / 82f
        c.save()
        c.translate(w * 0.5f, h * 0.90f)
        c.scale(sc, sc)
        val br = if (st == 2) 16f else 17.5f
        val mr = if (st == 2) 11.8f else 12.6f
        val hr = if (st == 4) 9.4f else 9.0f
        val by = -15f; val my = by - 24.5f; val hy = my - 17.5f

        p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND; p.strokeWidth = 1.8f; p.color = Color.parseColor("#6B4A2B")
        c.drawLine(-mr + 1f, my, -mr - 11f, my - 8f, p); c.drawLine(mr - 1f, my, mr + 11f, my - 8f, p)
        if (st == 1) {
            p.style = Paint.Style.FILL; p.color = Color.parseColor("#D64550")
            c.drawCircle(-mr - 11f, my - 8f, 2.8f, p); c.drawCircle(mr + 11f, my - 8f, 2.8f, p)
        } else if (st == 4) {
            p.color = Color.parseColor("#9BD8FF"); p.strokeWidth = 1.4f; c.drawLine(mr + 11f, my - 3f, mr + 11f, my - 18f, p)
            p.style = Paint.Style.FILL; p.color = Color.parseColor("#FFE484"); c.drawCircle(mr + 11f, my - 19.5f, 2.4f, p)
        } else if (st == 6) {
            p.color = Color.parseColor("#5C3D2E"); p.strokeWidth = 1.3f; c.drawLine(mr + 11f, my - 4f, mr + 12.5f, my - 18f, p)
            p.style = Paint.Style.FILL; p.color = Color.parseColor("#FFD166"); c.drawCircle(mr + 12.8f, my - 19.5f, 2.6f, p)
        }

        p.style = Paint.Style.FILL; p.color = Color.parseColor(if (st == 4) "#EAF4FF" else "#F4F8FF")
        c.drawCircle(0f, by, br, p); c.drawCircle(0f, my, mr, p); c.drawCircle(0f, hy, hr, p)
        p.style = Paint.Style.STROKE; p.strokeWidth = 1f; p.color = Color.parseColor(if (st == 4) "#8CBCE8" else "#B9CBE6")
        c.drawCircle(0f, by, br, p); c.drawCircle(0f, my, mr, p); c.drawCircle(0f, hy, hr, p)

        p.style = Paint.Style.FILL
        val btnColor = when (st) {
            2 -> "#F2B134"
            4 -> "#4FA8FF"
            1 -> "#D64550"
            5 -> "#F59E0B"
            6 -> "#FFD166"
            7 -> "#DC2626"
            8 -> "#B45309"
            9 -> "#64748B"
            else -> "#2A2F3A"
        }
        for (dy in floatArrayOf(-4.2f, 0.8f, 5.8f)) {
            p.color = Color.parseColor(btnColor)
            c.drawCircle(0f, my + dy, if (st == 5 || st == 9) 1.5f else 1.35f, p)
        }
        p.color = Color.parseColor("#2A2F3A")
        c.drawCircle(-3.2f, hy - 2f, 1.2f, p); c.drawCircle(3.2f, hy - 2f, 1.2f, p)
        if (st == 5) {
            p.style = Paint.Style.STROKE; p.strokeWidth = 0.9f; p.color = Color.parseColor("#111827")
            c.drawLine(-7.8f, hy - 4.8f, 6.2f, hy + 0.8f, p)
            p.style = Paint.Style.FILL; c.drawCircle(-3.2f, hy - 2f, 2.1f, p)
        }
        p.color = Color.parseColor("#F28C28")
        path.reset(); path.moveTo(0f, hy); path.lineTo(8.5f, hy + 1.5f); path.lineTo(0f, hy + 2.5f); path.close(); c.drawPath(path, p)

        val neckY = hy + hr - 3f
        p.color = Color.parseColor(when (st) { 1 -> "#2E9E5B"; 2 -> "#C62828"; 3 -> "#2B6CB0"; 4 -> "#1D3557"; 5 -> "#B91C1C"; 6 -> "#6D28D9"; 7 -> "#9F1239"; 8 -> "#C2410C"; 9 -> "#0E7490"; else -> "#D64550" })
        rect.set(-8f, neckY, 8f, neckY + 4.2f); c.drawRoundRect(rect, 1.5f, 1.5f, p)
        if (st != 2) { rect.set(3f, neckY + 2f, 7f, neckY + 11f); c.drawRoundRect(rect, 1f, 1f, p) }

        val hatY = hy - hr + 2f
        c.save(); c.translate(0f, hatY)
        when (st) {
            0 -> { p.color = Color.parseColor("#1E1E26"); rect.set(-10f, -1.5f, 10f, 1.5f); c.drawRoundRect(rect, 1f, 1f, p); rect.set(-6f, -11f, 6f, -0.5f); c.drawRoundRect(rect, 1f, 1f, p); p.color = Color.parseColor("#D64550"); c.drawRect(-6f, -4f, 6f, -1.5f, p) }
            1 -> { p.color = Color.parseColor("#D32F2F"); path.reset(); path.moveTo(-8.5f, 0f); path.quadTo(0f, -15f, 8.5f, 0f); path.close(); c.drawPath(path, p); p.color = Color.WHITE; rect.set(-9.2f, -2f, 9.2f, 2f); c.drawRoundRect(rect, 2f, 2f, p); c.drawCircle(2.5f, -12f, 2.8f, p) }
            2 -> { p.color = Color.parseColor("#3B2A22"); rect.set(-10.5f, -2.2f, 10.5f, 2.2f); c.drawOval(rect, p); rect.set(-7.2f, -8.2f, 7.2f, 6.2f); c.drawArc(rect, 180f, 180f, true, p); p.color = Color.parseColor("#FFD166"); c.drawRect(-7f, -2.8f, 7f, -1f, p) }
            3 -> { p.color = Color.parseColor("#2B6CB0"); rect.set(-8f, -10.5f, 8f, 0f); c.drawRoundRect(rect, 4f, 4f, p); p.color = Color.parseColor("#DCE8F5"); rect.set(-7.8f, -5.5f, 7.8f, -0.5f); c.drawRoundRect(rect, 2f, 2f, p) }
            4 -> { p.color = Color.parseColor("#FFD166"); path.reset(); path.moveTo(-7.5f, 0f); path.lineTo(-8.5f, -8f); path.lineTo(-3.8f, -3.5f); path.lineTo(0f, -10.5f); path.lineTo(3.8f, -3.5f); path.lineTo(8.5f, -8f); path.lineTo(7.5f, 0f); path.close(); c.drawPath(path, p); p.color = Color.parseColor("#38BDF8"); c.drawCircle(0f, -3.2f, 1.5f, p) }
            5 -> { p.color = Color.parseColor("#1E1B24"); path.reset(); path.moveTo(-12.5f, -1f); path.quadTo(-8f, -9f, 0f, -10.5f); path.quadTo(8f, -9f, 12.5f, -1f); path.quadTo(6f, 1.6f, 0f, 1.2f); path.quadTo(-6f, 1.6f, -12.5f, -1f); path.close(); c.drawPath(path, p); p.color = Color.parseColor("#C81E1E"); c.drawRect(-8f, -1.6f, 8f, 0.6f, p); p.color = Color.parseColor("#FFD166"); c.drawCircle(0f, -5.2f, 1.8f, p) }
            6 -> { p.color = Color.parseColor("#1E2B6B"); rect.set(-12.2f, -2.5f, 12.2f, 2.5f); c.drawOval(rect, p); path.reset(); path.moveTo(-7.2f, -0.5f); path.quadTo(-1f, -10.5f, 4.5f, -18.5f); path.quadTo(3.8f, -9.5f, 7.2f, -0.5f); path.close(); c.drawPath(path, p); p.color = Color.parseColor("#F59E0B"); c.drawRect(-6.8f, -2.5f, 6.8f, -0.6f, p); p.color = Color.parseColor("#FFD166"); c.drawCircle(0.5f, -7.8f, 1.4f, p); c.drawCircle(2.4f, -12.5f, 0.9f, p) }
            7 -> { p.color = Color.parseColor("#FFFDF9"); c.drawCircle(-4.5f, -9.5f, 4.2f, p); c.drawCircle(4.5f, -9.5f, 4.2f, p); c.drawCircle(0f, -11.5f, 4.8f, p); rect.set(-7.2f, -8.5f, 7.2f, 0.3f); c.drawRoundRect(rect, 1.6f, 1.6f, p); p.style = Paint.Style.STROKE; p.strokeWidth = 0.7f; p.color = Color.parseColor("#B9CBE6"); c.drawRoundRect(rect, 1.6f, 1.6f, p); p.style = Paint.Style.FILL; p.color = Color.parseColor("#DC2626"); c.drawRect(-7f, -2.2f, 7f, -0.4f, p) }
            8 -> { p.color = Color.parseColor("#6B4226"); path.reset(); path.moveTo(-12.8f, -3.2f); path.quadTo(-8.5f, 2.2f, 0f, 1.6f); path.quadTo(8.5f, 2.2f, 12.8f, -3.2f); path.quadTo(8f, -1.2f, 0f, -1.6f); path.quadTo(-8f, -1.2f, -12.8f, -3.2f); path.close(); c.drawPath(path, p); path.reset(); path.moveTo(-6.8f, -0.5f); path.lineTo(-5.8f, -8.8f); path.quadTo(0f, -7f, 5.8f, -8.8f); path.lineTo(6.8f, -0.5f); path.close(); c.drawPath(path, p); p.color = Color.parseColor("#3B2214"); c.drawRect(-6.5f, -2.8f, 6.5f, -0.8f, p); p.color = Color.parseColor("#FFD166"); c.drawRect(-1.8f, -3.1f, 1.8f, -0.6f, p) }
            else -> { p.color = Color.parseColor("#F5EFE0"); path.reset(); path.moveTo(-7.2f, -4f); path.quadTo(-13.5f, -6.5f, -11.5f, -13.5f); path.quadTo(-9.5f, -8.5f, -5.8f, -7.5f); path.close(); c.drawPath(path, p); path.reset(); path.moveTo(7.2f, -4f); path.quadTo(13.5f, -6.5f, 11.5f, -13.5f); path.quadTo(9.5f, -8.5f, 5.8f, -7.5f); path.close(); c.drawPath(path, p); p.color = Color.parseColor("#8A9BB0"); rect.set(-8.2f, -9.2f, 8.2f, 7.2f); c.drawArc(rect, 180f, 180f, true, p); p.color = Color.parseColor("#475569"); c.drawRect(-8.4f, -2.6f, 8.4f, -0.4f, p); p.color = Color.parseColor("#E2E8F0"); rect.set(-8.8f, -1.2f, 8.8f, 1.4f); c.drawRoundRect(rect, 1.3f, 1.3f, p) }
        }
        c.restore()
        c.restore()
    }

    private fun playTestVibration(durPct: Int) {
        try {
            @Suppress("DEPRECATION")
            val vib = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            if (!vib.hasVibrator()) return
            val scale = (30f + durPct.coerceIn(0, 100) * 2f) / 100f
            val base = longArrayOf(0L, 140L, 55L, 95L, 55L, 65L)
            val scaled = LongArray(base.size) { idx ->
                when {
                    idx == 0 -> 0L
                    idx % 2 == 1 -> max(12L, (base[idx] * scale).roundToLong())
                    else -> max(15L, (base[idx] * (0.65f + 0.35f * scale)).roundToLong())
                }
            }
            vib.vibrate(VibrationEffect.createWaveform(scaled, -1))
        } catch (_: Throwable) {
        }
    }

    private fun renderElfPreview(c: Canvas, st: Int, w: Int, h: Int) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        val path = Path()
        val rect = RectF()
        val tunicC = arrayOf("#235B38", "#BE2D2F", "#2B6CB0", "#6B21A8", "#D62839", "#D99B26", "#4A6B35", "#172554", "#DB2777", "#0F766E")[st]
        val beltC = arrayOf("#BE2D2F", "#1E6B3E", "#D6E8FA", "#FFD166", "#2E9E5B", "#6B4226", "#7B4B2A", "#93C5FD", "#34D399", "#78350F")[st]
        val hatC = arrayOf("#BE2D2F", "#BE2D2F", "#1E4E8C", "#581C87", "#D62839", "#B87A14", "#3A5328", "#1E3A8A", "#BE185D", "#115E59")[st]
        val trimC = arrayOf("#FFD166", "#F4F8FF", "#FFFFFF", "#FFD166", "#FFFFFF", "#FFF8E1", "#D62839", "#FFD166", "#FDF2F8", "#FDE68A")[st]
        val scarfC = arrayOf("#BE2D2F", "#1E6B3E", "#60A5FA", "#FDE047", "#2E9E5B", "#DC2626", "#D62839", "#38BDF8", "#F472B6", "#F59E0B")[st]
        val sc = h / 74f
        c.save()
        c.translate(w * 0.5f, h * 0.90f)
        c.scale(sc, sc)

        if (st == 7) {
            p.style = Paint.Style.FILL; p.color = Color.parseColor("#0F1F4D")
            path.reset(); path.moveTo(-4f, -34f); path.quadTo(-18f, -22f, -19f, -8f); path.quadTo(-10f, -10f, -3f, -12f); path.close(); c.drawPath(path, p)
            p.color = Color.parseColor("#FFE484")
            c.drawCircle(-12f, -22f, 1.2f, p); c.drawCircle(-15f, -14f, 1.1f, p)
        }

        // Boots with curved toes & jingle bells
        p.style = Paint.Style.FILL; p.color = Color.parseColor("#252A31")
        rect.set(-9f, -12f, -2f, -2f); c.drawRoundRect(rect, 2f, 2f, p)
        rect.set(2f, -12f, 9f, -2f); c.drawRoundRect(rect, 2f, 2f, p)
        p.color = Color.parseColor("#FFD166")
        c.drawCircle(-9.5f, -5.5f, 1.3f, p); c.drawCircle(9.5f, -5.5f, 1.3f, p)

        p.color = Color.parseColor(tunicC); rect.set(-10f, -34f, 10f, -11f); c.drawRoundRect(rect, 5f, 5f, p)
        p.color = Color.parseColor(trimC)
        for (fx in -8..8 step 4) c.drawCircle(fx.toFloat(), -11.5f, 2.3f, p)
        p.color = Color.parseColor(beltC); c.drawRect(-10f, -20f, 10f, -16f, p)
        p.color = Color.parseColor("#FFD166"); c.drawRect(-2.5f, -20.5f, 2.5f, -15.5f, p)
        c.drawCircle(0f, -29.5f, 1.2f, p); c.drawCircle(0f, -24.5f, 1.2f, p)

        p.color = Color.parseColor(scarfC); rect.set(-8.2f, -35.8f, 8.2f, -32.2f); c.drawRoundRect(rect, 1.5f, 1.5f, p)

        p.color = Color.parseColor("#ECDCBB"); c.drawCircle(0f, -42f, 8f, p)
        p.color = Color.argb(110, 244, 114, 134); c.drawCircle(-4.5f, -40.2f, 1.5f, p); c.drawCircle(4.5f, -40.2f, 1.5f, p)
        p.color = Color.WHITE; c.drawCircle(-2.5f, -43f, 1.4f, p); c.drawCircle(2.5f, -43f, 1.4f, p)
        p.color = Color.parseColor("#1E242E"); c.drawCircle(-2.5f, -43f, 0.9f, p); c.drawCircle(2.5f, -43f, 0.9f, p)
        p.color = Color.WHITE; c.drawCircle(-2.1f, -43.4f, 0.4f, p); c.drawCircle(2.9f, -43.4f, 0.4f, p)
        p.color = Color.parseColor("#F0717E"); c.drawCircle(0.2f, -41.1f, 1.05f, p)

        p.color = Color.parseColor(hatC)
        path.reset(); path.moveTo(-8.2f, -47f); path.lineTo(8.2f, -47f); path.lineTo(1.5f, -60f); path.quadTo(-4.5f, -58f, -8.2f, -47f); path.close(); c.drawPath(path, p)
        p.color = Color.parseColor(trimC)
        for (fx in -7..7 step 3) c.drawCircle(fx.toFloat(), -47f, 2.1f, p)
        c.drawCircle(1.5f, -60.5f, 2.3f, p)
        if (st == 9) {
            p.color = Color.argb(190, 125, 211, 252)
            c.drawCircle(-3.2f, -47.2f, 2.3f, p); c.drawCircle(3.2f, -47.2f, 2.3f, p)
        }
        c.restore()
    }

    private fun swatch(color: Int, selected: Boolean): GradientDrawable {
        val g = GradientDrawable()
        g.shape = GradientDrawable.OVAL
        g.setColor(color)
        if (selected) g.setStroke(dp(3), Color.WHITE) else g.setStroke(dp(1), Color.parseColor("#66FFFFFF"))
        return g
    }

    private fun colorRow(card: LinearLayout, key: String, colors: IntArray) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val row = LinearLayout(this)
        row.orientation = LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER
        val views = ArrayList<View>()
        fun refresh() {
            val sel = sp.getInt(key, 0)
            for (i in views.indices) views[i].background = swatch(colors[i], i == sel)
        }
        for (i in colors.indices) {
            val v = View(this)
            v.setOnClickListener {
                sp.edit().putInt(key, i).apply()
                refresh()
            }
            val p = LinearLayout.LayoutParams(0, dp(40), 1f)
            p.setMargins(dp(4), dp(6), dp(4), dp(6))
            row.addView(v, p)
            views.add(v)
        }
        refresh()
        card.addView(row, lp(4, 4))
    }

    private fun multiColorGrid(card: LinearLayout, key: String, defCsv: String) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val raw = sp.getString(key, defCsv) ?: defCsv
        val selected = HashSet<Int>()
        for (part in raw.split(",")) {
            val idx = part.trim().toIntOrNull()
            if (idx != null && idx in starColorPalette.indices) selected.add(idx)
        }
        if (selected.isEmpty()) {
            selected.add(0); selected.add(1); selected.add(2)
        }
        val btns = ArrayList<Button>()
        fun saveAndRefresh() {
            val sorted = selected.sorted()
            sp.edit().putString(key, sorted.joinToString(",")).apply()
            for (i in btns.indices) {
                val on = selected.contains(i)
                val col = starColorPalette[i]
                val r = Color.red(col)
                val g = Color.green(col)
                val bl = Color.blue(col)
                btns[i].background = shape(
                    if (on) Color.argb(232, r, g, bl) else Color.argb(66, r, g, bl),
                    14,
                    if (on) Color.WHITE else Color.argb(145, r, g, bl),
                    if (on) 2 else 1
                )
                btns[i].setTextColor(if (on) Color.parseColor("#0F172A") else Color.WHITE)
                btns[i].text = (if (on) "✓ " else "● ") + starColorNames[i]
            }
        }
        var row = LinearLayout(this)
        for (i in starColorNames.indices) {
            if (i % 2 == 0) {
                row = LinearLayout(this)
                row.orientation = LinearLayout.HORIZONTAL
                card.addView(row, lp(2, 0))
            }
            val b = Button(this)
            b.text = "● " + starColorNames[i]
            b.isAllCaps = false
            b.textSize = 13f
            b.stateListAnimator = null
            b.setPadding(dp(8), dp(8), dp(8), dp(8))
            b.setOnClickListener {
                if (selected.contains(i)) {
                    if (selected.size <= 1) {
                        Toast.makeText(this, "Garde au moins une couleur", Toast.LENGTH_SHORT).show()
                        return@setOnClickListener
                    }
                    selected.remove(i)
                } else {
                    selected.add(i)
                }
                saveAndRefresh()
            }
            val p = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            p.setMargins(dp(3), dp(3), dp(3), dp(3))
            row.addView(b, p)
            btns.add(b)
        }
        saveAndRefresh()
    }

    private fun auroraColorGrid(card: LinearLayout, key: String, defIdx: Int) {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val btns = ArrayList<Button>()
        fun refresh() {
            val cur = sp.getInt(key, defIdx).coerceIn(0, auroraColorNames.lastIndex)
            for (i in btns.indices) {
                val on = cur == i
                val sw = auroraColorSwatches[i]
                val cols = if (on) sw else intArrayOf(
                    Color.argb(95, Color.red(sw[0]), Color.green(sw[0]), Color.blue(sw[0])),
                    Color.argb(80, Color.red(sw[1]), Color.green(sw[1]), Color.blue(sw[1])),
                    Color.argb(80, Color.red(sw[2]), Color.green(sw[2]), Color.blue(sw[2]))
                )
                val gd = GradientDrawable(GradientDrawable.Orientation.TL_BR, cols)
                gd.cornerRadius = dp(14).toFloat()
                gd.setStroke(
                    dp(if (on) 2 else 1),
                    if (on) Color.WHITE else Color.argb(145, Color.red(sw[0]), Color.green(sw[0]), Color.blue(sw[0]))
                )
                btns[i].background = gd
                btns[i].setTextColor(Color.WHITE)
                btns[i].text = (if (on) "✓ " else "● ") + auroraColorNames[i]
            }
        }
        var row = LinearLayout(this)
        for (i in auroraColorNames.indices) {
            if (i % 2 == 0) {
                row = LinearLayout(this)
                row.orientation = LinearLayout.HORIZONTAL
                card.addView(row, lp(2, 0))
            }
            val b = Button(this)
            b.text = auroraColorNames[i]
            b.isAllCaps = false
            b.textSize = 12f
            b.stateListAnimator = null
            b.setPadding(dp(8), dp(8), dp(8), dp(8))
            b.setShadowLayer(4f, 0f, 1f, Color.argb(200, 0, 0, 0))
            b.setOnClickListener {
                sp.edit().putInt(key, i).apply()
                refresh()
            }
            val p = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            p.setMargins(dp(3), dp(3), dp(3), dp(3))
            row.addView(b, p)
            btns.add(b)
        }
        uiRefreshers.add { refresh() }
        refresh()
    }

    private fun parseDisabledSlots(raw: String): HashSet<Int> {
        val set = HashSet<Int>()
        for (part in raw.split(",")) {
            val idx = part.trim().toIntOrNull()
            if (idx != null && idx >= 0) set.add(idx)
        }
        return set
    }

    private fun multiLedgeSchema(card: LinearLayout): () -> Unit {
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)
        val header = TextView(this)
        header.text = "📱 Schéma de ton écran d'accueil"
        header.textSize = 15f
        header.setTextColor(cGold)
        header.setTypeface(null, Typeface.BOLD)
        card.addView(header, lp(12, 2))

        note(card, "Coche uniquement les cases où se trouvent tes applications pour que la neige ne s'y dépose pas sur du vide :")

        val actionRow = LinearLayout(this)
        actionRow.orientation = LinearLayout.HORIZONTAL
        val btnAll = Button(this)
        btnAll.text = "✓ Tout cocher"
        btnAll.isAllCaps = false
        btnAll.textSize = 12f
        btnAll.setTextColor(Color.WHITE)
        btnAll.background = shape(cGreen, 14, Color.TRANSPARENT, 0)
        btnAll.stateListAnimator = null
        btnAll.setPadding(dp(10), dp(6), dp(10), dp(6))

        val btnNone = Button(this)
        btnNone.text = "✕ Tout décocher"
        btnNone.isAllCaps = false
        btnNone.textSize = 12f
        btnNone.setTextColor(Color.WHITE)
        btnNone.background = shape(Color.parseColor("#455A64"), 14, Color.TRANSPARENT, 0)
        btnNone.stateListAnimator = null
        btnNone.setPadding(dp(10), dp(6), dp(10), dp(6))

        val pAll = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        pAll.setMargins(dp(2), dp(4), dp(4), dp(4))
        val pNone = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        pNone.setMargins(dp(4), dp(4), dp(2), dp(4))
        actionRow.addView(btnAll, pAll)
        actionRow.addView(btnNone, pNone)
        card.addView(actionRow, lp(2, 4))

        val box = LinearLayout(this)
        box.orientation = LinearLayout.VERTICAL
        box.background = shape(Color.parseColor("#18000000"), 16, Color.parseColor("#44FFFFFF"), 1)
        box.setPadding(dp(10), dp(10), dp(10), dp(10))
        card.addView(box, lp(2, 6))

        lateinit var rebuild: () -> Unit
        rebuild = {
            box.removeAllViews()
            val cols = 3 + sp.getInt("grid_cols", 1)
            val rows = 3 + sp.getInt("grid_rows", 3)
            val dockN = sp.getInt("dock_n", 4)
            val total = cols * rows + dockN
            val disabled = parseDisabledSlots(sp.getString("ledge_disabled", "") ?: "")

            fun saveDisabled() {
                val clean = disabled.filter { it in 0 until total }.sorted()
                sp.edit().putString("ledge_disabled", clean.joinToString(",")).apply()
            }

            fun makeSlot(idx: Int, isDock: Boolean): Button {
                val b = Button(this)
                b.isAllCaps = false
                b.textSize = 13f
                b.stateListAnimator = null
                b.setPadding(dp(2), dp(6), dp(2), dp(6))
                fun paintSlot() {
                    val active = !disabled.contains(idx)
                    b.text = if (active) (if (isDock) "❄ Dock" else "❄") else "·"
                    b.setTextColor(if (active) Color.parseColor("#E0FFF8") else Color.parseColor("#88B0C4"))
                    b.background = shape(
                        if (active) Color.parseColor("#384DD0E1") else Color.parseColor("#14FFFFFF"),
                        10,
                        if (active) Color.parseColor("#6EE7B7") else Color.parseColor("#33FFFFFF"),
                        1
                    )
                }
                paintSlot()
                b.setOnClickListener {
                    if (disabled.contains(idx)) disabled.remove(idx) else disabled.add(idx)
                    saveDisabled()
                    paintSlot()
                }
                return b
            }

            for (r in 0 until rows) {
                val rowView = LinearLayout(this)
                rowView.orientation = LinearLayout.HORIZONTAL
                for (c in 0 until cols) {
                    val idx = r * cols + c
                    val p = LinearLayout.LayoutParams(0, dp(34), 1f)
                    p.setMargins(dp(3), dp(3), dp(3), dp(3))
                    rowView.addView(makeSlot(idx, false), p)
                }
                box.addView(rowView, lp(0, 0))
            }

            if (dockN > 0) {
                val div = View(this)
                div.setBackgroundColor(Color.parseColor("#44FFFFFF"))
                box.addView(div, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)).apply {
                    setMargins(dp(6), dp(8), dp(6), dp(6))
                })
                val dockRow = LinearLayout(this)
                dockRow.orientation = LinearLayout.HORIZONTAL
                for (k in 0 until dockN) {
                    val idx = cols * rows + k
                    val p = LinearLayout.LayoutParams(0, dp(36), 1f)
                    p.setMargins(dp(3), dp(2), dp(3), dp(2))
                    dockRow.addView(makeSlot(idx, true), p)
                }
                box.addView(dockRow, lp(0, 0))
            }
        }

        btnAll.setOnClickListener {
            sp.edit().putString("ledge_disabled", "").apply()
            rebuild()
        }
        btnNone.setOnClickListener {
            val cols = 3 + sp.getInt("grid_cols", 1)
            val rows = 3 + sp.getInt("grid_rows", 3)
            val dockN = sp.getInt("dock_n", 4)
            val all = (0 until (cols * rows + dockN)).joinToString(",")
            sp.edit().putString("ledge_disabled", all).apply()
            rebuild()
        }

        rebuild()
        return rebuild
    }

    private fun enableHighRefreshRate() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                @Suppress("DEPRECATION")
                val disp: Display = windowManager?.defaultDisplay ?: return
                val cur = disp.mode ?: return
                var bestMode = cur
                val modes = disp.supportedModes
                if (modes != null) {
                    for (m in modes) {
                        if (m.physicalWidth == cur.physicalWidth &&
                            m.physicalHeight == cur.physicalHeight &&
                            m.refreshRate > bestMode.refreshRate &&
                            m.refreshRate <= 144f
                        ) {
                            bestMode = m
                        }
                    }
                }
                if (bestMode.modeId != cur.modeId) {
                    val attrs = window.attributes
                    attrs.preferredDisplayModeId = bestMode.modeId
                    window.attributes = attrs
                }
            }
        } catch (_: Throwable) {
            // Keep default refresh mode if unsupported
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableHighRefreshRate()
        bellPreviewPlayer.setVisible(true)
        val sp = getSharedPreferences("cozy", MODE_PRIVATE)

        val root = FrameLayout(this)
        root.background = GradientDrawable(
            GradientDrawable.Orientation.TOP_BOTTOM,
            intArrayOf(Color.parseColor("#0B2A26"), Color.parseColor("#071513"))
        )

        val scroll = ScrollView(this)
        mainScrollRef = scroll
        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.setPadding(dp(16), dp(46), dp(16), dp(40))

        val headerRow = LinearLayout(this)
        headerRow.orientation = LinearLayout.HORIZONTAL
        headerRow.gravity = Gravity.CENTER
        val logoBmp = appLogoBmp
        if (logoBmp != null) {
            val logoView = ImageView(this)
            logoView.setImageBitmap(logoBmp)
            logoView.scaleType = ImageView.ScaleType.FIT_CENTER
            val llp = LinearLayout.LayoutParams(dp(44), dp(44))
            llp.rightMargin = dp(10)
            headerRow.addView(logoView, llp)
        }
        val title = TextView(this)
        title.text = "Cozy Neige"
        title.textSize = 27f
        title.gravity = Gravity.CENTER
        title.setTextColor(cGold)
        title.setTypeface(null, Typeface.BOLD)
        headerRow.addView(title)
        col.addView(headerRow, lp(0, 4))

        val sub = TextView(this)
        sub.text = "Les réglages de ton fond d'écran de Noël"
        sub.textSize = 13f
        sub.gravity = Gravity.CENTER
        sub.setTextColor(cSub)
        col.addView(sub, lp(0, 12))

        // Barre de recherche en direct
        val searchBox = EditText(this)
        searchBox.hint = "Rechercher un réglage…"
        searchBox.setHintTextColor(Color.parseColor("#88B9CFC3"))
        searchBox.setTextColor(cText)
        searchBox.textSize = 14f
        searchBox.setSingleLine(true)
        searchBox.background = shape(Color.parseColor("#24FFFFFF"), 14, Color.parseColor("#44FFD166"), 1)
        searchBox.setPadding(dp(12), dp(9), dp(12), dp(9))
        col.addView(searchBox, lp(0, 10))

        // Restaurer la saison choisie (Hiver par défaut)
        selectedSeason = prefs.getString("selected_season", "hiver") ?: "hiver"
        if (selectedSeason !in listOf("printemps", "ete", "automne", "hiver")) {
            selectedSeason = "hiver"
        }

        // Barre des 4 saisons dans l'ordre de l'année
        val seasons = listOf(
            SeasonMeta(
                "printemps", "Printemps", "🌸",
                Color.parseColor("#F472B6"), Color.parseColor("#3B0D24"),
                "Fleurs de cerisier, brise douce et retour des beaux jours.",
                mapOf(
                    "ambiance" to listOf(
                        Triple("🌸", "Décor & ciel printanier", "Prairie fleurie, cerisiers en fleurs et ciel pastel."),
                        Triple("🌤️", "Météo & arc-en-ciel", "Averses légères, éclaircies dorées et arc-en-ciel."),
                        Triple("🌬️", "Brise & pollen", "Doux courants d'air qui animent les branches fleuries.")
                    ),
                    "persos" to listOf(
                        Triple("🦋", "Papillons colorés", "Vol léger autour du doigt et sur les fleurs."),
                        Triple("🐦", "Oiseaux chanteurs", "Petits oiseaux qui traversent le ciel ou se posent."),
                        Triple("🐝", "Abeilles butineuses", "Butinage discret et bourdonnement apaisant.")
                    ),
                    "effets" to listOf(
                        Triple("🌺", "Pluie de pétales", "Pétales de cerisier qui tourbillonnent sur les icônes."),
                        Triple("💧", "Gouttes de rosée", "Perles matinales et petites ondulations au toucher."),
                        Triple("🌿", "Bourgeons & lianes", "Décor discret en haut de l'écran.")
                    )
                )
            ),
            SeasonMeta(
                "ete", "Été", "☀️",
                Color.parseColor("#F59E0B"), Color.parseColor("#2E1A04"),
                "Soleil doré, nuits étoilées et douces soirées d'été.",
                mapOf(
                    "ambiance" to listOf(
                        Triple("🏖️", "Décor & ciel d'été", "Ciel bleu éclatant, coucher de soleil chaud et horizon lumineux."),
                        Triple("✨", "Lucioles nocturnes", "Petites lueurs dorées qui scintillent le soir."),
                        Triple("🌠", "Étoiles d'août", "Pluie de Perséides et nuits claires d'été.")
                    ),
                    "persos" to listOf(
                        Triple("🦜", "Hirondelles & mouettes", "Vols planés au-dessus de l'horizon."),
                        Triple("🐉", "Libellules", "Reflets irisés qui filent d'un bord à l'autre."),
                        Triple("🦗", "Cigales & grillons", "Sons estivaux apaisants selon l'heure.")
                    ),
                    "effets" to listOf(
                        Triple("🌞", "Rayons de soleil", "Faisceaux lumineux doux et reflets réalistes."),
                        Triple("🌊", "Reflets & ondulations", "Vagues scintillantes et éclaboussures au toucher."),
                        Triple("🎆", "Feux d'été", "Fêtes estivales et fusées lumineuses.")
                    )
                )
            ),
            SeasonMeta(
                "automne", "Automne", "🍂",
                Color.parseColor("#EA580C"), Color.parseColor("#2F1104"),
                "Feuilles mordorées, brume matinale et atmosphère chaleureuse.",
                mapOf(
                    "ambiance" to listOf(
                        Triple("🍁", "Forêt & ciel d'automne", "Érables rouges, lumière ambrée et couchers cuivrés."),
                        Triple("🌫️", "Brume matinale", "Nappes de brume légères au pied des arbres."),
                        Triple("🌧️", "Pluie fine d'automne", "Averses douces et sons apaisants sur le carreau.")
                    ),
                    "persos" to listOf(
                        Triple("🐿️", "Écureuils", "Petits visiteurs agiles qui traversent le décor."),
                        Triple("🦔", "Hérissons", "Promenades tranquilles dans les feuilles en bas."),
                        Triple("🪿", "Oiseaux migrateurs", "Vols en V dans le ciel doré de fin de journée.")
                    ),
                    "effets" to listOf(
                        Triple("🍂", "Tourbillon de feuilles", "Feuilles qui virevoltent et réagissent au doigt."),
                        Triple("💦", "Gouttes sur la vitre", "Gouttelettes de pluie réalistes qui coulent à l'écran."),
                        Triple("🎃", "Thème Halloween", "Lanternes chaudes et ambiance festive d'octobre.")
                    )
                )
            ),
            SeasonMeta(
                "hiver", "Hiver", "❄️",
                cGold, Color.parseColor("#0B1E1B"),
                "Neige, aurores boréales, lutins et féerie d'hiver.",
                emptyMap()
            )
        )

        val seasonBar = LinearLayout(this)
        seasonBar.orientation = LinearLayout.HORIZONTAL
        val seasonButtons = LinkedHashMap<String, Button>()
        col.addView(seasonBar, lp(0, 8))

        // Onglets (Ambiance, Persos, Effets)
        val tabBar = LinearLayout(this)
        tabBar.orientation = LinearLayout.HORIZONTAL
        val tabButtons = LinkedHashMap<String, Button>()
        val tabs = listOf(
            "ambiance" to "Ambiance",
            "persos" to "Persos",
            "effets" to "Effets"
        )

        // Panneau d'aperçu pour les saisons Printemps / Été / Automne
        val seasonPlaceholder = LinearLayout(this)
        seasonPlaceholder.orientation = LinearLayout.VERTICAL
        seasonPlaceholder.setPadding(dp(14), dp(14), dp(14), dp(14))
        seasonPlaceholder.background = shape(Color.parseColor("#24FFFFFF"), 18, Color.parseColor("#44FFFFFF"), 1)
        val seasonHeaderTv = TextView(this)
        seasonHeaderTv.textSize = 18f
        seasonHeaderTv.setTypeface(null, Typeface.BOLD)
        seasonHeaderTv.setTextColor(cText)
        seasonPlaceholder.addView(seasonHeaderTv, lp(0, 4))
        val seasonTaglineTv = TextView(this)
        seasonTaglineTv.textSize = 13f
        seasonTaglineTv.setTextColor(Color.parseColor("#D4E7E0"))
        seasonPlaceholder.addView(seasonTaglineTv, lp(0, 10))
        val seasonHintTv = TextView(this)
        seasonHintTv.textSize = 12f
        seasonHintTv.setTextColor(Color.parseColor("#E2EFE9"))
        seasonHintTv.setPadding(dp(10), dp(8), dp(10), dp(8))
        seasonHintTv.background = shape(Color.parseColor("#33000000"), 12, Color.parseColor("#22FFFFFF"), 1)
        seasonPlaceholder.addView(seasonHintTv, lp(0, 12))
        val seasonItemsBox = LinearLayout(this)
        seasonItemsBox.orientation = LinearLayout.VERTICAL
        seasonPlaceholder.addView(seasonItemsBox)

        fun updateTabChrome() {
            val qActive = searchQuery.isNotEmpty()
            val curSeason = seasons.firstOrNull { it.id == selectedSeason } ?: seasons.last()
            seasons.forEach { s ->
                val btn = seasonButtons[s.id] ?: return@forEach
                val sel = !qActive && selectedSeason == s.id
                btn.text = "${s.emoji}\n${s.label}"
                btn.setTextColor(if (sel) s.activeText else cText)
                btn.background = shape(
                    if (sel) s.activeBg else Color.parseColor("#1DFFFFFF"),
                    12,
                    if (sel) s.activeBg else Color.parseColor("#33FFFFFF"),
                    1
                )
            }
            tabs.forEach { (tid, label) ->
                val btn = tabButtons[tid] ?: return@forEach
                val sel = if (selectedSeason == "hiver" || qActive) {
                    activeTab == tid && !qActive
                } else {
                    seasonSubTab == tid
                }
                btn.text = label
                btn.setTextColor(if (sel) curSeason.activeText else cText)
                btn.background = shape(
                    if (sel) curSeason.activeBg else Color.parseColor("#22FFFFFF"),
                    14,
                    if (sel) curSeason.activeBg else Color.parseColor("#33FFFFFF"),
                    1
                )
            }
        }
        fun renderSeasonPlaceholder() {
            val cur = seasons.firstOrNull { it.id == selectedSeason } ?: return
            seasonHeaderTv.text = "${cur.emoji} ${cur.label}"
            seasonTaglineTv.text = cur.tagline
            seasonHintTv.text = "Cet espace est prêt pour accueillir les effets de ${cur.label.lowercase()}. Choisis un onglet ci-dessus puis dis-moi quel effet tu veux créer en premier !"
            seasonItemsBox.removeAllViews()
            val list = cur.items[seasonSubTab] ?: emptyList()
            for ((em, nm, desc) in list) {
                val row = LinearLayout(this)
                row.orientation = LinearLayout.HORIZONTAL
                row.setPadding(dp(10), dp(9), dp(10), dp(9))
                row.background = shape(Color.parseColor("#1AFFFFFF"), 12, Color.parseColor("#22FFFFFF"), 1)
                val emTv = TextView(this)
                emTv.text = em
                emTv.textSize = 18f
                emTv.setPadding(0, 0, dp(10), 0)
                row.addView(emTv)
                val textCol = LinearLayout(this)
                textCol.orientation = LinearLayout.VERTICAL
                val nmTv = TextView(this)
                nmTv.text = nm
                nmTv.textSize = 14f
                nmTv.setTypeface(null, Typeface.BOLD)
                nmTv.setTextColor(cText)
                textCol.addView(nmTv)
                val dsTv = TextView(this)
                dsTv.text = desc
                dsTv.textSize = 12f
                dsTv.setTextColor(Color.parseColor("#B9CFC3"))
                textCol.addView(dsTv)
                row.addView(textCol, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
                seasonItemsBox.addView(row, lp(0, 6))
            }
        }
        fun refreshVisibility() {
            val q = normalizeQuery(searchQuery)
            val showWinter = q.isNotEmpty() || selectedSeason == "hiver"
            cardEntries.forEach { entry ->
                val visible = if (!showWinter) {
                    false
                } else if (q.isNotEmpty()) {
                    entry.keywords.contains(q)
                } else {
                    entry.tab == activeTab
                }
                entry.root.visibility = if (visible) View.VISIBLE else View.GONE
            }
            seasonPlaceholder.visibility = if (showWinter) View.GONE else View.VISIBLE
            if (!showWinter) renderSeasonPlaceholder()
            updateTabChrome()
        }
        refreshVisibilityFn = { refreshVisibility() }

        seasons.forEachIndexed { idx, s ->
            val b = Button(this)
            b.text = "${s.emoji}\n${s.label}"
            b.isAllCaps = false
            b.textSize = 11f
            b.setTypeface(null, Typeface.BOLD)
            b.stateListAnimator = null
            b.setPadding(dp(2), dp(6), dp(2), dp(6))
            b.setOnClickListener {
                selectedSeason = s.id
                prefs.edit().putString("selected_season", s.id).apply()
                for (entry in cardEntries) entry.setOpen(false)
                if (searchQuery.isNotEmpty()) {
                    searchQuery = ""
                    searchBox.setText("")
                }
                refreshVisibility()
            }
            seasonButtons[s.id] = b
            val slp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            slp.setMargins(if (idx == 0) 0 else dp(2), 0, if (idx == seasons.lastIndex) 0 else dp(2), 0)
            seasonBar.addView(b, slp)
        }

        tabs.forEachIndexed { idx, (tid, label) ->
            val b = Button(this)
            b.text = label
            b.isAllCaps = false
            b.textSize = 12f
            b.setTypeface(null, Typeface.BOLD)
            b.stateListAnimator = null
            b.setPadding(dp(4), dp(8), dp(4), dp(8))
            b.setOnClickListener {
                if (selectedSeason == "hiver" || searchQuery.isNotEmpty()) {
                    activeTab = tid
                } else {
                    seasonSubTab = tid
                }
                for (entry in cardEntries) entry.setOpen(false)
                if (searchQuery.isNotEmpty()) {
                    searchQuery = ""
                    searchBox.setText("")
                }
                refreshVisibility()
            }
            tabButtons[tid] = b
            val tlp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            tlp.setMargins(if (idx == 0) 0 else dp(3), 0, if (idx == tabs.lastIndex) 0 else dp(3), 0)
            tabBar.addView(b, tlp)
        }
        col.addView(tabBar, lp(0, 12))
        col.addView(seasonPlaceholder, lp(0, 12))

        searchBox.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                searchQuery = s?.toString() ?: ""
                refreshVisibility()
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        // ================= AMBIANCE =================
        val cDecor = card(col, "decor", "ambiance", "🖼️ Décor et ciel", "activer fond ecran wallpaper apk scene foret chalet village lac sapin aurores marche photo heure", false)
        button(cDecor, "Activer le fond d'écran de neige", cRed) {
            val i = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
            i.putExtra(
                WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                ComponentName(this, SnowWallpaperService::class.java)
            )
            startActivity(i)
        }
        note(cDecor, "Choisis un décor de Noël : le ciel suit l'heure réelle (nuit, aube, matin, midi, après-midi, coucher de soleil).")
        choiceGrid(
            cDecor, "scene",
            arrayOf("🌨️ Hiver", "🌲 Forêt", "🏔️ Chalet", "🏘️ Village", "🧊 Lac gelé", "🎄 Sapin", "🌌 Aurores", "🎪 Marché de Noël"),
            6, 3
        )
        toggle(cDecor, "Le ciel suit l'heure réelle", "cycle_on", false)
        slider(cDecor, "Heure simulée (pour tester)", "sim_hour", 0, 24) {
            if (it == 0) "heure réelle" else (it - 1).toString() + " h"
        }
        button(cDecor, "Choisir une photo de fond", cGreen) {
            val i = Intent(Intent.ACTION_GET_CONTENT)
            i.type = "image/*"
            startActivityForResult(Intent.createChooser(i, "Choisir une photo"), pickCode)
        }
        button(cDecor, "Retirer la photo (revenir au décor)", Color.parseColor("#37474F")) {
            sp.edit().putBoolean("hasbg", false).putLong("stamp", System.currentTimeMillis()).apply()
            Toast.makeText(this, "Photo retirée", Toast.LENGTH_SHORT).show()
        }
        slider(cDecor, "Assombrir la photo", "dim", 0, 80) { "$it %" }
        note(cDecor, "Une photo choisie remplace le décor intégré. Le ciel « Nuit » reste toujours nocturne.")

        val startPreview: (String) -> Unit = { kind ->
            previewKind = kind
            mainScrollRef?.animate()?.alpha(0.14f)?.setDuration(140)?.start()
            previewOverlay?.visibility = View.VISIBLE
            previewOverlay?.invalidate()
        }
        val stopPreview: () -> Unit = {
            previewKind = null
            mainScrollRef?.animate()?.alpha(1f)?.setDuration(160)?.start()
            previewOverlay?.visibility = View.GONE
        }

        // Météo réelle (ville / village via Open-Meteo)
        val cWeather = card(
            col, "weather", "ambiance", "🌡️ Météo réelle (ville / village)",
            "meteo weather meteofrance meteo-france ville village pays departement region temperature thermometre pluie nuage brouillard orage neige soleil reel open-meteo position taille transparence",
            false, "weather_on", true
        )
        note(cWeather, "Synchronise la météo réelle de ta ville ou de ton village avec les données officielles Météo-France (AROME / ARPEGE via Open-Meteo, gratuit, sans clé) : nuages, brouillard, pluie, orage ou neige s'adaptent automatiquement.")
        toggle(cWeather, "Activer la météo en direct", "weather_on", true)
        toggle(cWeather, "Adapter l'ambiance du décor", "weather_apply_scene", false)
        val unitLbl = TextView(this)
        unitLbl.text = "Unité de température"
        unitLbl.textSize = 14f
        unitLbl.setTextColor(cText)
        cWeather.addView(unitLbl, lp(6, 2))
        choiceGrid(cWeather, "weather_unit", arrayOf("°C", "°F"), 0, 2)

        val refreshLbl = TextView(this)
        refreshLbl.text = "Fréquence d'actualisation"
        refreshLbl.textSize = 14f
        refreshLbl.setTextColor(cText)
        cWeather.addView(refreshLbl, lp(8, 2))
        choiceGrid(cWeather, "weather_refresh_idx", WeatherPopupHelper.refreshLabels, 0, 3)

        val prefAppTv = TextView(this)
        prefAppTv.textSize = 12.5f
        prefAppTv.setTextColor(Color.parseColor("#BFE3D8"))
        fun updatePrefAppLabel() {
            val savedLbl = sp.getString("weather_preferred_label", "") ?: ""
            prefAppTv.text = if (savedLbl.isNotEmpty()) {
                "Application météo par défaut : $savedLbl"
            } else {
                "Application météo par défaut : Demander à chaque fois"
            }
        }
        updatePrefAppLabel()
        cWeather.addView(prefAppTv, lp(8, 2))
        button(cWeather, "Réinitialiser le choix d'application météo", Color.parseColor("#37474F")) {
            sp.edit()
                .remove("weather_preferred_pkg")
                .remove("weather_preferred_label")
                .apply()
            updatePrefAppLabel()
            Toast.makeText(this, "Le choix de l'application météo te sera redemandé", Toast.LENGTH_SHORT).show()
        }

        val countryCodes = arrayOf("", "FR", "BE", "CH", "CA", "LU", "MC", "DE", "IT", "ES", "GB", "NL", "PT", "AT", "US", "JP", "NO", "SE", "FI", "IS", "MA", "RE", "GP", "MQ")
        val countryLabels = arrayOf("Tous les pays", "France", "Belgique", "Suisse", "Canada", "Luxembourg", "Monaco", "Allemagne", "Italie", "Espagne", "Royaume-Uni", "Pays-Bas", "Portugal", "Autriche", "États-Unis", "Japon", "Norvège", "Suède", "Finlande", "Islande", "Maroc", "La Réunion", "Guadeloupe", "Martinique")

        val countryLbl = TextView(this)
        countryLbl.text = "Pays"
        countryLbl.textSize = 14f
        countryLbl.setTextColor(cText)
        cWeather.addView(countryLbl, lp(8, 2))

        val countrySpinner = Spinner(this)
        val spinnerAdapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, countryLabels)
        countrySpinner.adapter = spinnerAdapter
        val savedCode = sp.getString("weather_country_code", "FR") ?: "FR"
        val initialIdx = countryCodes.indexOf(savedCode).let { if (it >= 0) it else 1 }
        countrySpinner.setSelection(initialIdx)
        countrySpinner.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                (view as? TextView)?.setTextColor(Color.WHITE)
                sp.edit().putString("weather_country_code", countryCodes[position]).apply()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
        countrySpinner.background = shape(Color.parseColor("#112D26"), 10, Color.parseColor("#3E6E5E"), 1)
        cWeather.addView(countrySpinner, lp(2, 6))

        val deptLbl = TextView(this)
        deptLbl.text = "Département / région (optionnel)"
        deptLbl.textSize = 14f
        deptLbl.setTextColor(cText)
        cWeather.addView(deptLbl, lp(4, 2))

        val deptInput = EditText(this)
        deptInput.hint = "Ex. Haute-Savoie, Ain, Gironde..."
        deptInput.setHintTextColor(Color.parseColor("#7FA196"))
        deptInput.setTextColor(Color.WHITE)
        deptInput.setSingleLine(true)
        deptInput.textSize = 14f
        deptInput.setText(sp.getString("weather_dept", "") ?: "")
        deptInput.setPadding(dp(10), dp(8), dp(10), dp(8))
        deptInput.background = shape(Color.parseColor("#112D26"), 10, Color.parseColor("#3E6E5E"), 1)
        cWeather.addView(deptInput, lp(2, 6))

        val cityLbl = TextView(this)
        cityLbl.text = "Ville ou village"
        cityLbl.textSize = 14f
        cityLbl.setTextColor(cText)
        cWeather.addView(cityLbl, lp(4, 2))

        val cityRow = LinearLayout(this)
        cityRow.orientation = LinearLayout.HORIZONTAL
        cityRow.gravity = Gravity.CENTER_VERTICAL
        val cityInput = EditText(this)
        cityInput.hint = "Ex. Annecy, Chamonix..."
        cityInput.setHintTextColor(Color.parseColor("#7FA196"))
        cityInput.setTextColor(Color.WHITE)
        cityInput.setSingleLine(true)
        cityInput.textSize = 14f
        cityInput.setText(sp.getString("weather_city", "") ?: "")
        cityInput.setPadding(dp(10), dp(8), dp(10), dp(8))
        cityInput.background = shape(Color.parseColor("#112D26"), 10, Color.parseColor("#3E6E5E"), 1)
        val ciLp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        ciLp.rightMargin = dp(6)
        cityRow.addView(cityInput, ciLp)

        val searchCityBtn = Button(this)
        searchCityBtn.text = "Chercher"
        searchCityBtn.isAllCaps = false
        searchCityBtn.setTextColor(Color.WHITE)
        searchCityBtn.textSize = 13f
        searchCityBtn.background = shape(Color.parseColor("#2E7D32"), 10, 0, 0)
        cityRow.addView(searchCityBtn, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(40)))
        cWeather.addView(cityRow, lp(2, 4))

        val weatherResultsBox = LinearLayout(this)
        weatherResultsBox.orientation = LinearLayout.VERTICAL
        cWeather.addView(weatherResultsBox, lp(2, 4))

        val weatherStatusTv = TextView(this)
        weatherStatusTv.textSize = 13f
        weatherStatusTv.setTextColor(Color.parseColor("#FFE39A"))
        weatherStatusTv.setPadding(dp(10), dp(8), dp(10), dp(8))
        weatherStatusTv.background = shape(Color.parseColor("#123029"), 10, Color.parseColor("#4DFFD97D"), 1)
        cWeather.addView(weatherStatusTv, lp(4, 4))

        fun weatherLabelFor(code: Int): String = when (code) {
            0 -> "Ciel dégagé"
            1 -> "Plutôt dégagé"
            2 -> "Partiellement nuageux"
            3 -> "Couvert"
            45 -> "Brouillard"
            48 -> "Brouillard givrant"
            51 -> "Bruine légère"
            53 -> "Bruine"
            55 -> "Bruine dense"
            56, 57 -> "Bruine verglaçante"
            61 -> "Pluie faible"
            63 -> "Pluie modérée"
            65 -> "Forte pluie"
            66, 67 -> "Pluie verglaçante"
            71 -> "Neige faible"
            73 -> "Neige modérée"
            75 -> "Forte neige"
            77 -> "Grains de neige"
            80 -> "Averses faibles"
            81 -> "Averses"
            82 -> "Fortes averses"
            85 -> "Averses de neige"
            86 -> "Fortes averses de neige"
            95 -> "Orage"
            96, 99 -> "Orage avec grêle"
            else -> "Nuageux"
        }

        fun mapWmoPair(code: Int): Pair<String, Float> = when (code) {
            0 -> "clear" to 0f
            1 -> "partly_cloudy" to 0.25f
            2 -> "partly_cloudy" to 0.55f
            3 -> "cloudy" to 0.85f
            45, 48 -> "fog" to 0.8f
            51, 56 -> "rain" to 0.28f
            53, 61, 80 -> "rain" to 0.48f
            55, 57, 63, 66, 81 -> "rain" to 0.72f
            65, 67, 82 -> "rain" to 1.0f
            71, 77, 85 -> "snow" to 0.45f
            73 -> "snow" to 0.72f
            75, 86 -> "snow" to 1.0f
            95 -> "storm" to 0.78f
            96, 99 -> "storm" to 1.0f
            else -> "cloudy" to 0.5f
        }

        fun updateWeatherStatusLabel() {
            val city = sp.getString("weather_city", "") ?: ""
            if (city.isEmpty()) {
                weatherStatusTv.text = "Aucune ville sélectionnée pour l'instant."
                return
            }
            val region = sp.getString("weather_region", "") ?: ""
            val country = sp.getString("weather_country", "") ?: ""
            val fetched = sp.getLong("weather_fetched_ms", 0L)
            val locParts = listOf(city, region, country).filter { it.isNotEmpty() }.joinToString(", ")
            if (fetched <= 0L) {
                weatherStatusTv.text = "Lieu : $locParts\nAppuie sur « Actualiser la météo »."
                return
            }
            val tempC = sp.getFloat("weather_temp_c", 0f)
            val unit = sp.getInt("weather_unit", 0)
            val tempTxt = if (unit == 1) "${(tempC * 9f / 5f + 32f).roundToInt()}°F" else "${tempC.roundToInt()}°C"
            val code = sp.getInt("weather_code", 3)
            val timeStr = SimpleDateFormat("HH:mm", Locale.FRANCE).format(Date(fetched))
            weatherStatusTv.text = "📍 $locParts\n$tempTxt · ${weatherLabelFor(code)} (à $timeStr)"
        }

        fun fetchAndSaveWeather(lat: Double, lon: Double, city: String, region: String, country: String, cc: String) {
            weatherStatusTv.text = "Chargement de la météo..."
            Thread {
                try {
                    var usedSource = "Météo-France"
                    var body: String? = null
                    try {
                        val mfUrl = URL(
                            "https://api.open-meteo.com/v1/meteofrance?latitude=$lat&longitude=$lon" +
                                "&current=temperature_2m,apparent_temperature,weather_code,is_day,cloud_cover,wind_speed_10m" +
                                "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&forecast_days=4&timezone=auto"
                        )
                        val mfConn = mfUrl.openConnection() as HttpURLConnection
                        mfConn.connectTimeout = 8000
                        mfConn.readTimeout = 8000
                        if (mfConn.responseCode in 200..299) {
                            body = BufferedReader(InputStreamReader(mfConn.inputStream)).use { it.readText() }
                        }
                        mfConn.disconnect()
                    } catch (_: Throwable) {
                        body = null
                    }
                    if (body.isNullOrEmpty()) {
                        usedSource = "Open-Meteo"
                        val u = URL(
                            "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon" +
                                "&current=temperature_2m,apparent_temperature,weather_code,is_day,cloud_cover,wind_speed_10m" +
                                "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&forecast_days=4&timezone=auto"
                        )
                        val conn = u.openConnection() as HttpURLConnection
                        conn.connectTimeout = 8000
                        conn.readTimeout = 8000
                        body = BufferedReader(InputStreamReader(conn.inputStream)).use { it.readText() }
                        conn.disconnect()
                    }
                    val root = JSONObject(body!!)
                    val cur = root.getJSONObject("current")
                    val dailyJson = root.optJSONObject("daily")?.toString() ?: ""
                    val tempC = cur.optDouble("temperature_2m", 0.0).toFloat()
                    val appC = cur.optDouble("apparent_temperature", tempC.toDouble()).toFloat()
                    val code = cur.optInt("weather_code", 3)
                    val cloud = cur.optDouble("cloud_cover", 50.0).toFloat()
                    val wind = cur.optDouble("wind_speed_10m", 0.0).toFloat()
                    val isDay = cur.optInt("is_day", 1) == 1
                    val mapped = mapWmoPair(code)
                    sp.edit()
                        .putBoolean("weather_on", true)
                        .putString("weather_city", city)
                        .putString("weather_region", region)
                        .putString("weather_country", country)
                        .putString("weather_country_code", cc)
                        .putFloat("weather_lat", lat.toFloat())
                        .putFloat("weather_lon", lon.toFloat())
                        .putFloat("weather_temp_c", tempC)
                        .putFloat("weather_apparent_c", appC)
                        .putInt("weather_code", code)
                        .putString("weather_condition", mapped.first)
                        .putFloat("weather_intensity", mapped.second)
                        .putFloat("weather_cloud", cloud)
                        .putFloat("weather_wind", wind)
                        .putBoolean("weather_is_day", isDay)
                        .putString("weather_source", usedSource)
                        .putString("weather_forecast_json", dailyJson)
                        .putLong("weather_fetched_ms", System.currentTimeMillis())
                        .putLong("weather_stamp", System.currentTimeMillis())
                        .putLong("stamp", System.currentTimeMillis())
                        .apply()
                    runOnUiThread {
                        updateWeatherStatusLabel()
                        Toast.makeText(this, "$city : ${tempC.roundToInt()}°C · ${weatherLabelFor(code)}", Toast.LENGTH_SHORT).show()
                    }
                } catch (e: Throwable) {
                    runOnUiThread {
                        weatherStatusTv.text = "Impossible de récupérer la météo (vérifie la connexion Internet)."
                    }
                }
            }.start()
        }

        updateWeatherStatusLabel()

        searchCityBtn.setOnClickListener {
            val q = cityInput.text.toString().trim()
            val deptRaw = deptInput.text.toString().trim()
            if (q.length < 2) {
                Toast.makeText(this, "Tape au moins 2 lettres.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            sp.edit().putString("weather_dept", deptRaw).apply()
            weatherResultsBox.removeAllViews()
            weatherStatusTv.text = "Recherche de « $q »..."
            val cc = sp.getString("weather_country_code", "FR") ?: ""
            val deptNorm = normalizeQuery(deptRaw)
            Thread {
                try {
                    val enc = URLEncoder.encode(q, "UTF-8").replace("+", "%20")
                    val ccParam = if (cc.length == 2) "&countryCode=$cc" else ""
                    val countParam = if (deptNorm.isNotEmpty()) 30 else 15
                    val u = URL("https://geocoding-api.open-meteo.com/v1/search?name=$enc&count=$countParam&language=fr&format=json$ccParam")
                    val conn = u.openConnection() as HttpURLConnection
                    conn.requestMethod = "GET"
                    conn.setRequestProperty("User-Agent", "CozyNeige/2.1")
                    conn.connectTimeout = 10000
                    conn.readTimeout = 10000
                    val httpCode = conn.responseCode
                    if (httpCode !in 200..299) {
                        conn.disconnect()
                        runOnUiThread {
                            weatherStatusTv.text = "Erreur serveur météo (HTTP $httpCode)."
                        }
                        return@Thread
                    }
                    val body = BufferedReader(InputStreamReader(conn.inputStream)).use { it.readText() }
                    conn.disconnect()
                    val json = JSONObject(body)
                    val arr = json.optJSONArray("results")
                    runOnUiThread {
                        weatherResultsBox.removeAllViews()
                        if (arr == null || arr.length() == 0) {
                            weatherStatusTv.text = "Aucun lieu trouvé. Essaie « Tous les pays »."
                            return@runOnUiThread
                        }
                        val allItems = ArrayList<JSONObject>()
                        for (i in 0 until arr.length()) {
                            allItems.add(arr.getJSONObject(i))
                        }
                        val filtered = if (deptNorm.isNotEmpty()) {
                            val m = allItems.filter { obj ->
                                val a2 = normalizeQuery(obj.optString("admin2", ""))
                                val a1 = normalizeQuery(obj.optString("admin1", ""))
                                val ct = normalizeQuery(obj.optString("country", ""))
                                a2.contains(deptNorm) || a1.contains(deptNorm) || ct.contains(deptNorm)
                            }
                            if (m.isNotEmpty()) m else allItems
                        } else {
                            allItems
                        }
                        val shown = if (filtered.size > 10) filtered.subList(0, 10) else filtered
                        weatherStatusTv.text = "Choisis ta ville ou ton village ci-dessus :"
                        for (obj in shown) {
                            val name = obj.optString("name", "")
                            val admin1 = obj.optString("admin1", "")
                            val admin2 = obj.optString("admin2", "")
                            val country = obj.optString("country", "")
                            val cCode = obj.optString("country_code", cc)
                            val lat = obj.optDouble("latitude", 0.0)
                            val lon = obj.optDouble("longitude", 0.0)
                            val deptTag = if (admin2.isNotEmpty()) " ($admin2)" else ""
                            val sub = listOf(admin1, country).filter { it.isNotEmpty() }.joinToString(", ")
                            val btn = Button(this)
                            btn.text = if (sub.isNotEmpty()) "📍 $name$deptTag — $sub" else "📍 $name$deptTag"
                            btn.isAllCaps = false
                            btn.gravity = Gravity.START or Gravity.CENTER_VERTICAL
                            btn.setTextColor(Color.WHITE)
                            btn.textSize = 13f
                            btn.background = shape(Color.parseColor("#183E34"), 8, Color.parseColor("#3B6B5B"), 1)
                            btn.setPadding(dp(10), dp(6), dp(10), dp(6))
                            btn.setOnClickListener {
                                weatherResultsBox.removeAllViews()
                                cityInput.setText(name)
                                if (admin2.isNotEmpty()) {
                                    deptInput.setText(admin2)
                                    sp.edit().putString("weather_dept", admin2).apply()
                                }
                                val regLbl = listOf(admin2, admin1).filter { it.isNotEmpty() }.joinToString(", ")
                                fetchAndSaveWeather(lat, lon, name, regLbl, country, cCode)
                            }
                            weatherResultsBox.addView(btn, lp(2, 2))
                        }
                    }
                } catch (e: SecurityException) {
                    runOnUiThread {
                        weatherStatusTv.text = "Permission Internet absente : recompile l'APK depuis GitHub."
                    }
                } catch (e: Throwable) {
                    val detail = e.javaClass.simpleName
                    runOnUiThread {
                        weatherStatusTv.text = "Erreur réseau lors de la recherche ($detail)."
                    }
                }
            }.start()
        }

        button(cWeather, "Actualiser la météo", Color.parseColor("#1B5E20")) {
            val city = sp.getString("weather_city", "") ?: ""
            if (city.isEmpty()) {
                Toast.makeText(this, "Cherche et choisis d'abord ta ville.", Toast.LENGTH_SHORT).show()
            } else {
                val lat = sp.getFloat("weather_lat", 0f).toDouble()
                val lon = sp.getFloat("weather_lon", 0f).toDouble()
                val region = sp.getString("weather_region", "") ?: ""
                val country = sp.getString("weather_country", "") ?: ""
                val cc = sp.getString("weather_country_code", "FR") ?: "FR"
                fetchAndSaveWeather(lat, lon, city, region, country, cc)
            }
        }

        val overlayBtn = Button(this)
        overlayBtn.isAllCaps = false
        overlayBtn.textSize = 13f
        overlayBtn.setTextColor(Color.WHITE)
        overlayBtn.setPadding(dp(12), dp(8), dp(12), dp(8))
        val updateOverlayBtnLabel = {
            val granted = Settings.canDrawOverlays(this)
            if (granted) {
                overlayBtn.text = "✅ Pop-up au-dessus des icônes autorisée"
                overlayBtn.background = shape(Color.parseColor("#1B5E20"), 10, Color.parseColor("#66BB6A"), 1)
            } else {
                overlayBtn.text = "Autoriser la pop-up par-dessus les icônes"
                overlayBtn.background = shape(Color.parseColor("#2A4D69"), 10, Color.parseColor("#64B5F6"), 1)
            }
        }
        updateOverlayBtnLabel()
        overlayBtn.setOnClickListener {
            try {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:$packageName")
                )
                startActivity(intent)
            } catch (_: Throwable) {
                Toast.makeText(this, "Ouvre Paramètres > Applications > Cozy Neige > Superposition.", Toast.LENGTH_LONG).show()
            }
        }
        overlayPermBtnRef = overlayBtn
        cWeather.addView(overlayBtn, lp(6, 2))
        note(cWeather, "Appuie sur le thermomètre pour voir les 4 jours par-dessus tes icônes ; appuie sur un jour pour ouvrir ton app météo.")

        val thermoSectionLbl = TextView(this)
        thermoSectionLbl.text = "🌡️ Thermomètre (affichage, place & taille)"
        thermoSectionLbl.textSize = 15f
        thermoSectionLbl.setTypeface(null, Typeface.BOLD)
        thermoSectionLbl.setTextColor(Color.parseColor("#FFE39A"))
        cWeather.addView(thermoSectionLbl, lp(12, 2))
        toggle(cWeather, "Afficher le thermomètre (ON / OFF)", "weather_thermo_on", true)
        note(cWeather, "Glisse les curseurs ci-dessous : le menu devient transparent pour placer le thermomètre où tu veux.")
        slider(
            cWeather, "Position horizontale (gauche ↔ droite)", "weather_thermo_x", 88, 100,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("thermo") },
            onDragEnd = stopPreview
        ) { "$it %" }
        slider(
            cWeather, "Position verticale (haut ↔ bas)", "weather_thermo_y", 1, 92,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("thermo") },
            onDragEnd = stopPreview
        ) { "$it %" }
        slider(
            cWeather, "Taille du thermomètre", "weather_thermo_scale", 50, 130,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("thermo") },
            onDragEnd = stopPreview
        ) { "${50 + it} %" }
        slider(
            cWeather, "Transparence du thermomètre", "weather_thermo_opacity", 0, 85,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("thermo") },
            onDragEnd = stopPreview
        ) { "$it %" }
        button(cWeather, "Replacer en haut à gauche (taille normale)", Color.parseColor("#37474F")) {
            sp.edit()
                .putInt("weather_thermo_x", 4)
                .putInt("weather_thermo_y", 2)
                .putInt("weather_thermo_scale", 50)
                .putInt("weather_thermo_opacity", 0)
                .putLong("stamp", System.currentTimeMillis())
                .apply()
            Toast.makeText(this, "Thermomètre replacé en haut à gauche", Toast.LENGTH_SHORT).show()
        }

        val thermoStyleLbl = TextView(this)
        thermoStyleLbl.text = "Style du thermomètre (10 thèmes)"
        thermoStyleLbl.textSize = 14f
        thermoStyleLbl.setTextColor(cText)
        cWeather.addView(thermoStyleLbl, lp(10, 4))
        choiceGrid(
            cWeather,
            "weather_thermo_style",
            arrayOf(
                "Sapin & Or",
                "Cristal Givré",
                "Chalet Bois",
                "Noël Rubis",
                "Nuit Polaire",
                "Cuivre Alpin",
                "Neige Épurée",
                "Sucre d’Orge",
                "Laiton Rétro",
                "Aurore Boréale"
            ),
            4,
            2
        )

        // Aurores boréales
        val cAurora = card(
            col, "aurora", "ambiance", "🌌 Aurores boréales",
            "aurore boreale aurores couleurs emeraude cyan violet rose rouge or bleu arc-en-ciel menthe nuit on off",
            false, "aurora_on", false
        )
        toggle(cAurora, "Afficher les aurores boréales (la nuit)", "aurora_on", false)
        val aurLbl = TextView(this)
        aurLbl.text = "Couleur des aurores boréales (10 choix)"
        aurLbl.textSize = 15f
        aurLbl.setTextColor(cText)
        cAurora.addView(aurLbl, lp(8, 4))
        auroraColorGrid(cAurora, "aurora_color", 0)
        note(cAurora, "Les aurores brillent automatiquement la nuit sur les décors intégrés et teintent doucement la neige.")

        // Neige
        val cSnow = card(col, "snow", "ambiance", "❄️ La neige", "flocons densite vitesse accumulation hauteur cristaux", false, "snow_on", true)
        toggle(cSnow, "Flocons réalistes & effets naturels", "snow_realistic", true)
        val flk = TextView(this)
        flk.text = "Taille des flocons"
        flk.textSize = 15f
        flk.setTextColor(cText)
        cSnow.addView(flk, lp(8, 0))
        choiceGrid(cSnow, "flake_size", arrayOf("❄ Petits", "❅ Moyens", "❆ Gros"), 0, 3)
        val flkStyle = TextView(this)
        flkStyle.text = "Style des flocons"
        flkStyle.textSize = 15f
        flkStyle.setTextColor(cText)
        cSnow.addView(flkStyle, lp(8, 0))
        choiceGrid(cSnow, "flake_style", arrayOf("❄ Classiques", "✳ Cristaux", "〰 Flocons plats", "🌨 Mix naturel"), 0, 2)
        slider(cSnow, "Densité des flocons", "density", 50, 100) { "$it %" }
        slider(cSnow, "Vitesse de chute", "speed", 50, 100) { "$it %" }
        slider(cSnow, "Accumulation au sol (vitesse)", "accum", 50, 100) { "$it %" }
        slider(cSnow, "Hauteur maximale de la neige au sol", "maxpile", 40, 100) { "$it %" }
        note(cSnow, "Active « Flocons réalistes » pour les rafales de vent, la profondeur en 3 plans, l'éclat des cristaux 3D et le halo doux près de la lanterne. Touche l'écran pour écarter les flocons.")

        // Vibrations Cloche & Feux d'artifice
        val cVib = card(col, "vib", "effets", "📳 Vibrations (cloche & feux)", "vibration haptique cloche feux artifice", false)
        toggle(cVib, "Vibration de la cloche (Marche / Arrêt)", "vib_bell_on", true)
        toggle(cVib, "Vibration des feux d'artifice (Marche / Arrêt)", "vib_firework_on", true)
        slider(cVib, "Longueur de la vibration", "vib_duration", 10, 100) { "${30 + it * 2} %" }
        button(cVib, "📳 Tester la vibration", Color.parseColor("#1B5E20")) {
            playTestVibration(sp.getInt("vib_duration", 10))
        }
        note(cVib, "Active ou coupe les vibrations de la cloche et des feux d'artifice, et ajuste leur durée de 30 % (courte) à 230 % (longue).")

        // Etoiles filantes
        val cStars = card(col, "stars", "ambiance", "🌠 Étoiles filantes", "etoiles filantes nuit couleur frequence vitesse", false, "stars_on", true)
        toggle(cStars, "Seulement la nuit (heure du téléphone, 18 h – 7 h)", "stars_night", false)
        slider(cStars, "Fréquence", "stars_freq", 1, 3) {
            when (it) {
                0 -> "rare"
                1 -> "normale"
                2 -> "fréquente"
                else -> "très fréquente"
            }
        }
        slider(cStars, "Vitesse des étoiles filantes", "stars_speed", 50, 100) {
            (35 + it * 1.85f).toInt().toString() + " %"
        }
        val starColLbl = TextView(this)
        starColLbl.text = "Couleurs des étoiles filantes (choix multiple)"
        starColLbl.textSize = 15f
        starColLbl.setTextColor(cText)
        cStars.addView(starColLbl, lp(10, 4))
        multiColorGrid(cStars, "stars_colors", "0,1,2,3,4,5")
        note(cStars, "Elles apparaissent sur la nuit étoilée ou sur une photo sombre.")

        // Stalactites (fenetre separee)
        val cStalactites = card(col, "stalactites", "effets", "🧊 Les stalactites", "glacons glace haut ecran transparence", false, "stalactites_on", true)
        val stLbl = TextView(this)
        stLbl.text = "Style des stalactites"
        stLbl.textSize = 15f
        stLbl.setTextColor(cText)
        cStalactites.addView(stLbl, lp(8, 0))
        choiceGrid(
            cStalactites,
            "stalactite_style",
            arrayOf("🧊 Variés (mix)", "💧 Lisses", "🌀 Torsadés", "🔱 Grappes", "💎 Facettés", "🫧 Bosselés"),
            0,
            2
        )
        slider(cStalactites, "Quantité de stalactites", "stalactite_count", 1, 12) { (2 + it).toString() }
        slider(
            cStalactites, "Taille des stalactites", "stalactite_size", 50, 100,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("stalactites") },
            onDragEnd = stopPreview
        ) { (50 + it).toString() + " %" }
        slider(
            cStalactites, "Transparence des stalactites", "stalactite_opacity", 65, 100,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("stalactites") },
            onDragEnd = stopPreview
        ) { "$it %" }
        slider(cStalactites, "Délai de régénération", "stalactite_regen", 25, 115) { (5 + it).toString() + " s" }
        note(cStalactites, "Touche les stalactites en haut de l'écran pour les faire tomber et éclater en cristaux au sol.")

        // Neige sur les icones (desactivee au lancement)
        val cIcons = card(col, "icons", "effets", "🏠 Neige sur mes applications", "icones applications grille calibrage dock", false, "ledge_on", false)
        slider(cIcons, "Vitesse d'accumulation", "ledge_rate", 50, 100) { "$it %" }
        note(
            cIcons,
            "La neige s'accumule sur les icônes sans élever la neige au sol : quand il y en a trop, elle déborde des deux côtés en poussière très fine tout en restant posée tant qu'un mouvement ne la fait pas glisser."
        )
        val calib = TextView(this)
        calib.text = "📐 Calibrage de la grille"
        calib.textSize = 16f
        calib.setTextColor(cGold)
        calib.setTypeface(null, Typeface.BOLD)
        cIcons.addView(calib, lp(14, 2))
        val rebuildLedgeSchema = multiLedgeSchema(cIcons)
        toggle(cIcons, "Afficher la grille de repérage (rectangles roses)", "grid_show", false)
        slider(cIcons, "Colonnes", "grid_cols", 1, 3, { rebuildLedgeSchema() }) { (3 + it).toString() }
        slider(cIcons, "Lignes", "grid_rows", 3, 6, { rebuildLedgeSchema() }) { (3 + it).toString() }
        slider(cIcons, "Marge en haut", "grid_top", 8, 30) { "$it %" }
        slider(cIcons, "Marge en bas (au-dessus du dock)", "grid_bottom", 18, 35) { "$it %" }
        slider(cIcons, "Position horizontale", "grid_x", 50, 100) { ((it - 50) * 0.4f).toInt().toString() + "%" }
        slider(cIcons, "Position verticale", "grid_y", 50, 100) { ((it - 50) * 0.4f).toInt().toString() + "%" }
        slider(cIcons, "Taille des icônes", "icon_size", 16, 44) { (36 + it).toString() + " dp" }
        slider(cIcons, "Réglage fin vertical", "icon_fine", 20, 40) { (it - 20).toString() + " dp" }
        slider(cIcons, "Icônes dans le dock", "dock_n", 4, 6, { rebuildLedgeSchema() }) { if (it == 0) "aucune" else it.toString() }
        slider(cIcons, "Hauteur du dock", "dock_pos", 7, 15) { "$it %" }
        note(
            cIcons,
            "Active la grille de repérage, va sur l'écran d'accueil et ajuste jusqu'à ce que chaque rectangle rose recouvre une icône. Sur l'écran de verrouillage, la neige sur les icônes est désactivée si le fond y est réglé séparément."
        )

        // Chasse-neige
        val cPlow = card(col, "plow", "effets", "🚜 Le chasse-neige", "chasse neige lame vitesse tour ecran toucher bas", false)
        settingImage(cPlow, R.drawable.plow)
        toggle(cPlow, "Passage au toucher en bas de l'écran", "tap_plow_on", false)
        slider(cPlow, "Fréquence de passage", "plowfreq", 1, 4) {
            when (it) {
                0 -> "jamais"
                1 -> "rare (~10 min)"
                2 -> "normale (~5 min)"
                3 -> "fréquente (~2 min)"
                else -> "très fréquente (~1 min)"
            }
        }
        slider(cPlow, "Vitesse de roulage", "plowspeed", 30, 100) { "$it %" }
        slider(cPlow, "Taille du chasse-neige", "size_plow", 70, 100) { (50 + it).toString() + " %" }
        slider(cPlow, "Hauteur du sautillement", "plow_bounce", 20, 100) { "$it %" }
        toggle(cPlow, "Neige soulevée derrière le chasse-neige", "plow_wake", true)
        toggle(cPlow, "Faire tout le tour de l'écran", "plow_loop", false)

        button(cPlow, "Le faire passer maintenant", cGreen) {
            sp.edit().putLong("call_plow", System.currentTimeMillis()).apply()
            Toast.makeText(this, "Retourne sur l'écran d'accueil pour le voir", Toast.LENGTH_SHORT).show()
        }
        note(cPlow, "La lame incurvée coupe la neige au sol en biseau, forme une vague qui roule devant la pelle et projette des mottes réalistes éclairées par les phares.")
        note(cPlow, "Tu peux aussi l'appeler en touchant le bas de l'écran.")

        // Lutins de Noel (10 modeles)
        val cElves = card(col, "elves", "persos", "🧝 Les lutins de Noël", "lutins boules neige salto bonhomme pousser nombre reapparition aleatoire", false, "elves_on", true)
        settingImage(cElves, R.drawable.elf)
        val elfStyleLbl = TextView(this)
        elfStyleLbl.text = "Modèle de lutin (10 styles — défilement ↔)"
        elfStyleLbl.textSize = 15f
        elfStyleLbl.setTextColor(cText)
        cElves.addView(elfStyleLbl, lp(8, 2))
        previewCarousel(
            cElves, "elf_style",
            arrayOf(
                "🎄 Classique", "🎁 Atelier rouge", "❄️ Arctique", "🪄 Magicien", "🍬 Sucre d'orge",
                "🥐 Pain d'épices", "🦌 Forestier", "🌙 Nuit étoilée", "🧁 Pâtissier", "🛠️ Bricoleur"
            ),
            0, 72
        ) { cv, idx, pw, ph -> renderElfPreview(cv, idx, pw, ph) }
        toggle(cElves, "Modèle aléatoire à chaque passage", "elf_random_style", true)
        choiceGrid(cElves, "elf_mode", arrayOf("Boules de neige", "Bonhomme de neige", "Pousser bonhomme", "Au hasard", "Pêche sur glace", "Feu de camp", "Patin à glace", "Bataille (2 équipes)", "Luge en duo", "Ski"), 3, 2)
        slider(cElves, "Nombre de lutins par animation", "elf_count", 0, 6) {
            when (it) {
                0 -> "Aléatoire (1–2)"
                1 -> "1 lutin"
                else -> "$it lutins"
            }
        }
        val elfRespawnLabels = arrayOf("5 s", "10 s", "15 s", "30 s", "45 s", "1 min", "2 min", "5 min", "10 min", "15 min", "30 min", "60 min")
        slider(cElves, "Vitesse de réapparition", "elf_respawn", 7, 11) { elfRespawnLabels.getOrElse(it) { "5 min" } }
        slider(cElves, "Taille du splash de neige", "splat_size", 50, 100) { (50 + it).toString() + " %" }
        slider(cElves, "Vitesse de déplacement", "elf_speed", 50, 100) { (30 + (140 * it / 100)).toString() + " %" }
        slider(cElves, "Taille des lutins", "elf_size", 52, 100) { (25 + (125 * it / 100)).toString() + " %" }
        button(cElves, "Faire venir les lutins maintenant", cGreen) {
            sp.edit().putLong("call_elves", System.currentTimeMillis()).apply()
            Toast.makeText(this, "Retourne sur l'écran d'accueil pour les voir", Toast.LENGTH_SHORT).show()
        }
        note(cElves, "Ils lancent des boules de neige, sculptent un bonhomme, poussent le bonhomme, pêchent sur glace, font un feu de camp ou patinent sur glace avec pirouettes, dérapages et glissades du bonhomme !")

        // Télésiège alpin & télécabines en haut de l'écran
        val cChairlift = card(col, "chairlift", "persos", "🚠 Télésiège & télécabines", "telesiege telecabine cabine ski snowboard lunettes lutins haut cable hauteur taille chocolat chaud", false, "chairlift_on", true)
        val chairVehLbl = TextView(this)
        chairVehLbl.text = "Type de véhicules"
        chairVehLbl.textSize = 15f
        chairVehLbl.setTextColor(cText)
        cChairlift.addView(chairVehLbl, lp(8, 4))
        choiceGrid(cChairlift, "chairlift_vehicle", arrayOf("Mélange", "Télésièges seuls", "Télécabines seules"), 0, 3)
        val chairFreqLabels = arrayOf("Très rare", "Rare", "Normale", "Fréquente", "En continu")
        slider(cChairlift, "Fréquence de passage", "chairlift_freq", 2, 4) { chairFreqLabels.getOrElse(it) { "Normale" } }
        sliderRange(cChairlift, "Hauteur du câble", "chairlift_height", 15, 10, 65) { "$it %" }
        sliderRange(cChairlift, "Taille des cabines / sièges", "chairlift_size", 100, 60, 160) { "$it %" }
        slider(cChairlift, "Mélange skieurs / snowboarders", "chairlift_snowboard_pct", 42, 100) { "${100 - it} % ski · $it % surf" }
        val chairDirLbl = TextView(this)
        chairDirLbl.text = "Sens de circulation"
        chairDirLbl.textSize = 15f
        chairDirLbl.setTextColor(cText)
        cChairlift.addView(chairDirLbl, lp(8, 4))
        choiceGrid(cChairlift, "chairlift_dir", arrayOf("Gauche → Droite", "Droite → Gauche", "Les deux"), 2, 2)
        note(cChairlift, "Les lutins skieurs (avec bâtons animés) et snowboarders traversent en télésiège ou en télécabines éclairées. Touche une cabine ou un siège pour les décrocher !")

        // Pere Noel & 15 Cloches / Grelots / Boules
        val cSanta = card(col, "santa", "persos", "🎅 Le Père Noël & cloche", "pere noel traineau rennes cadeaux cloche boule son audio carillon grelots", false, "santa_on", true)
        settingImage(cSanta, R.drawable.arrival_1)
        toggle(cSanta, "Cloche / boule interactive", "bell_on", true)
        val bellStyleLbl = TextView(this)
        bellStyleLbl.text = "10 cloches & grelots + 5 boules de Noël (défilement ↔)"
        bellStyleLbl.textSize = 15f
        bellStyleLbl.setTextColor(cText)
        cSanta.addView(bellStyleLbl, lp(8, 2))
        previewCarousel(
            cSanta,
            "bell_style",
            arrayOf(
                "🔔 Dorée classique",
                "🛎️ Grelot rouge",
                "❄️ Argent givré",
                "👑 Royale rubis",
                "🌲 Émeraude & or",
                "💎 Cristal saphir",
                "🏔️ Cuivre alpin",
                "🍬 Sucre d'orge",
                "🌙 Nuit étoilée",
                "🔔🔔 Double traîneau",
                "🔮 Boule à neige",
                "⭐ Boule étoile d'or",
                "🌌 Boule aurore",
                "❄️ Boule flocons",
                "🍭 Boule bonbon"
            ),
            10,
            68
        ) { cv, idx, pw, ph -> renderBellPreview(cv, idx, pw, ph) }
        slider(
            cSanta, "Position horizontale (gauche ↔ droite)", "bell_x", 28, 100,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("bell") },
            onDragEnd = stopPreview
        ) { "$it %" }
        slider(
            cSanta, "Hauteur sur l'écran (haut ↔ bas)", "bell_y", 0, 90,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("bell") },
            onDragEnd = stopPreview
        ) { "$it %" }
        slider(
            cSanta, "Longueur de la ficelle", "bell_cord", 27, 100,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("bell") },
            onDragEnd = stopPreview
        ) { "$it %" }
        // Son de la cloche (18 sons synthétisés, fonctionne sur l'écran d'accueil)
        val bellSoundDiv = android.view.View(this)
        bellSoundDiv.setBackgroundColor(Color.parseColor("#24FFFFFF"))
        val bellDivLp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1))
        bellDivLp.topMargin = dp(10)
        bellDivLp.bottomMargin = dp(6)
        cSanta.addView(bellSoundDiv, bellDivLp)
        run {
            val row = LinearLayout(this)
            row.orientation = LinearLayout.HORIZONTAL
            row.gravity = Gravity.CENTER_VERTICAL
            val label = TextView(this)
            label.text = "Son de la cloche (Marche / Arrêt)"
            label.textSize = 14f
            label.setTextColor(cText)
            val (pill, setPill) = makeSwitchPill(sp.getBoolean("bell_sound_on", true)) { on ->
                sp.edit().putBoolean("bell_sound_on", on).putLong("stamp", System.currentTimeMillis()).apply()
            }
            uiRefreshers.add { setPill(sp.getBoolean("bell_sound_on", true)) }
            row.addView(label, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            row.addView(pill, LinearLayout.LayoutParams(dp(48), dp(26)))
            cSanta.addView(row, lp(6, 6))
        }
        val bellSoundLbl = TextView(this)
        bellSoundLbl.text = "Choisis ton son de cloche (18 sons — appuie pour écouter)"
        bellSoundLbl.textSize = 13f
        bellSoundLbl.setTextColor(cSub)
        cSanta.addView(bellSoundLbl, lp(4, 4))
        val bellSoundLabels = arrayOf(
            "🔔 Cloche cristal",
            "🛎️ Cloche d’or",
            "🦌 Grelots traîneau",
            "❄️ Carillon givré",
            "🎵 Boîte à musique",
            "⛪ Cathédrale",
            "✨ Féerique",
            "🏔️ Cloche alpine",
            "🎶 Carillon de Noël",
            "🔮 Boule à neige",
            "⚡ Clochette d’argent",
            "🔔 Double ding-dong",
            "🎄 Bourdon polaire",
            "🎻 Harpe glacée",
            "🕯️ Église de village",
            "🚂 Train polaire",
            "🌟 Étoile céleste",
            "🥁 Cloche de lutin"
        )
        run {
            val btns = ArrayList<Button>()
            fun refreshSounds() {
                val sel = sp.getInt("bell_sound", 0).coerceIn(0, bellSoundLabels.lastIndex)
                for (i in btns.indices) {
                    val on = i == sel
                    btns[i].background = shape(
                        if (on) cRed else Color.parseColor("#33FFFFFF"), 18,
                        if (on) cGold else Color.TRANSPARENT, if (on) 2 else 0
                    )
                }
            }
            var row = LinearLayout(this)
            for (i in bellSoundLabels.indices) {
                if (i % 2 == 0) {
                    row = LinearLayout(this)
                    row.orientation = LinearLayout.HORIZONTAL
                    cSanta.addView(row, lp(2, 0))
                }
                val b = Button(this)
                b.text = bellSoundLabels[i]
                b.isAllCaps = false
                b.textSize = 12.5f
                b.setTextColor(Color.WHITE)
                b.stateListAnimator = null
                b.setPadding(dp(4), dp(10), dp(4), dp(10))
                b.setOnClickListener {
                    sp.edit().putInt("bell_sound", i).putLong("stamp", System.currentTimeMillis()).apply()
                    refreshSounds()
                    bellPreviewPlayer.playBell(i, force = true, ignoreVisibility = true)
                }
                val p = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
                p.setMargins(dp(3), dp(3), dp(3), dp(3))
                row.addView(b, p)
                btns.add(b)
            }
            refreshSounds()
            uiRefreshers.add { refreshSounds() }
        }
        button(cSanta, "🔊 Tester le son de la cloche", cGreen) {
            val idx = sp.getInt("bell_sound", 0).coerceIn(0, bellSoundLabels.lastIndex)
            bellPreviewPlayer.playBell(idx, force = true, ignoreVisibility = true)
            Toast.makeText(this, bellSoundLabels[idx], Toast.LENGTH_SHORT).show()
        }
        slider(cSanta, "Fréquence de passage", "santa_freq", 1, 3) {
            when (it) {
                0 -> "rare (~15 min)"
                1 -> "normale (~8 min)"
                2 -> "fréquente (~4 min)"
                else -> "très fréquente (~1,5 min)"
            }
        }
        slider(cSanta, "Vitesse du traîneau", "santa_speed", 40, 100) { (100 + 2 * it).toString() + " dp/s" }
        slider(
            cSanta, "Hauteur du passage", "santa_height", 10, 100,
            onChanged = { previewOverlay?.invalidate() },
            onDragStart = { startPreview("santa") },
            onDragEnd = stopPreview
        ) { (5 + 55 * it / 100).toString() + " % de l’écran" }
        slider(cSanta, "Nombre de cadeaux", "santa_gifts", 4, 10) { it.toString() }
        button(cSanta, "Faire passer le traîneau maintenant", cRed) {
            sp.edit().putLong("call_santa", System.currentTimeMillis()).apply()
            Toast.makeText(this, "Retourne sur l'écran d'accueil pour le voir", Toast.LENGTH_SHORT).show()
        }
        note(
            cSanta,
            "Le Père Noël traverse le ciel en traîneau avec ses rennes et laisse tomber des cadeaux. Appuie sur la cloche ou la boule à neige à l'endroit choisi pour lancer son passage, ou sur un cadeau au sol pour déclencher un feu d'artifice multicolore !"
        )

        // Bonhomme de neige (carrousel horizontal)
        val cMan = card(col, "snowman", "persos", "⛄ Le bonhomme de neige", "bonhomme neige lanterne lunettes chocs modele taille", false, "snowman_on", true)
        toggle(cMan, "Afficher devant la neige des icônes", "snowman_front", false)
        val snowStyleLbl = TextView(this)
        snowStyleLbl.text = "Modèle de bonhomme (défilement ↔)"
        snowStyleLbl.textSize = 15f
        snowStyleLbl.setTextColor(cText)
        cMan.addView(snowStyleLbl, lp(8, 2))
        previewCarousel(
            cMan,
            "snowman_style",
            arrayOf(
                "🎩 Classique",
                "🎅 Bonnet Noël",
                "🧐 Gentleman",
                "🧥 Montagnard",
                "👑 Prince givré",
                "🏴‍☠️ Pirate des neiges",
                "🧙 Magicien étoilé",
                "🧑‍🍳 Chef pâtissier",
                "🤠 Cow-boy d'hiver",
                "❄️ Viking nordique"
            ),
            1,
            72
        ) { cv, idx, pw, ph -> renderSnowmanPreview(cv, idx, pw, ph) }
        slider(cMan, "Taille du bonhomme de neige", "size_snowman", 51, 100) { (50 + it).toString() + " %" }
        val snowmanRespawnLabels = arrayOf("Immédiat", "5 s", "10 s", "20 s", "30 s", "1 min", "2 min", "5 min", "10 min", "15 min", "30 min")
        slider(cMan, "Délai d'apparition du bonhomme principal", "snowman_respawn", 0, 10) {
            snowmanRespawnLabels[it.coerceIn(0, snowmanRespawnLabels.lastIndex)]
        }
        slider(cMan, "Sensibilité aux chocs", "shake", 40, 100) { "$it %" }
        button(cMan, "Secouer / faire tomber le bonhomme", cRed) {
            sp.edit().putLong("call_shake", System.currentTimeMillis()).apply()
            Toast.makeText(this, "Retourne sur l'écran d'accueil pour le voir", Toast.LENGTH_SHORT).show()
        }
        note(
            cMan,
            "La nuit, il tient une lanterne dorée qui éclaire la neige ; le jour, il porte des lunettes de soleil. Déplace-le n'importe où à l'écran : il reste droit en s'inclinant vers ton mouvement, retombe droit au sol quand tu le lâches, et se casse puis se reconstruit si tu le lâches au-dessus de la moitié de l'écran !"
        )

        // Inclinaison
        val cTilt = card(col, "tilt", "effets", "📱 Inclinaison du téléphone", "inclinaison accelerometre gravite glisse roule", false)
        toggle(cTilt, "La neige du sol glisse dans le coin", "tilt_snow", false)
        toggle(cTilt, "Le bonhomme de neige roule dans le coin", "tilt_man", true)
        toggle(cTilt, "La neige des icônes glisse en poudreuse", "tilt_ledge", false)
        slider(cTilt, "Sensibilité à l'inclinaison", "tilt_sens", 30, 100) { "$it %" }
        note(
            cTilt,
            "Penche ton téléphone vers la droite ou vers la gauche : la neige glisse et s'entasse dans le coin le plus bas, et le bonhomme de neige roule. Quand il s'arrête, il garde sa nouvelle position même si tu redresses le téléphone."
        )

        // Événements automatiques & Modes de fête
        val cEvents = card(col, "events", "ambiance", "🎆 Événements & modes de fête", "evenements fete reveillon nouvel an minuit feu artifice compte rebours noel gala lutins chaises", false)
        toggle(cEvents, "Déclenchement auto du Réveillon (31 déc. → 1er janv.)", "event_auto_nye", true)
        val evModeLbl = TextView(this)
        evModeLbl.text = "Mode de fête (en 1 clic)"
        evModeLbl.textSize = 15f
        evModeLbl.setTextColor(cText)
        cEvents.addView(evModeLbl, lp(8, 4))
        choiceGrid(
            cEvents,
            "event_mode",
            arrayOf("Auto (calendrier)", "Normal", "Réveillon / Nouvel An", "Fête de Noël", "Nuit de gala"),
            0,
            2
        )
        button(cEvents, "🎆 Lancer le compte à rebours (30 s)", Color.parseColor("#D97706")) {
            sp.edit().putLong("call_nye_show", System.currentTimeMillis()).apply()
            Toast.makeText(this, "Retourne sur l'écran d'accueil pour voir les lutins et le feu d'artifice !", Toast.LENGTH_SHORT).show()
        }
        note(cEvents, "Pour le Réveillon (ou via le bouton ci-dessus), les lutins s'installent sur des chaises pliantes ou sur la neige avec cierges magiques et regardent le compte à rebours puis le grand feu d'artifice de minuit.")

        // Mode économie de batterie (détection auto du système + seuil)
        val cBattery = card(col, "battery", "effets", "🔋 Économie de batterie", "batterie economie energie performance fps seuil faible automatique systeme", false)
        val batStatusTv = TextView(this)
        batStatusTv.textSize = 13.5f
        batStatusTv.setPadding(dp(12), dp(8), dp(12), dp(8))
        val batBg = GradientDrawable().apply {
            cornerRadius = dp(12).toFloat()
            setColor(Color.argb(38, 16, 185, 129))
            setStroke(dp(1), Color.argb(90, 52, 211, 153))
        }
        batStatusTv.background = batBg
        val refreshBatTv = {
            var sysSave = false
            try {
                val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
                sysSave = pm?.isPowerSaveMode == true
            } catch (_: Throwable) {}
            var lvlPct = -1
            var charging = false
            try {
                val bi = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                if (bi != null) {
                    val lvl = bi.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
                    val sc = bi.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
                    if (lvl >= 0 && sc > 0) lvlPct = ((lvl * 100f) / sc).toInt().coerceIn(0, 100)
                    val st = bi.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
                    charging = st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL
                }
            } catch (_: Throwable) {}
            val mode = sp.getInt("battery_saver_mode", 0)
            val thr = sp.getInt("battery_saver_threshold", 20)
            val active = mode == 1 || (mode == 0 && (sysSave || (!charging && lvlPct in 0..thr)))
            batStatusTv.setTextColor(Color.parseColor(if (active) "#FDE68A" else "#A7F3D0"))
            batBg.setColor(if (active) Color.argb(42, 245, 158, 11) else Color.argb(34, 16, 185, 129))
            batBg.setStroke(dp(1), if (active) Color.argb(110, 251, 191, 36) else Color.argb(85, 52, 211, 153))
            val lvlStr = if (lvlPct >= 0) " · Batterie : $lvlPct %${if (charging) " (en charge)" else ""}" else ""
            val sysStr = if (sysSave) " · Éco Android active" else ""
            batStatusTv.text = (if (active) "Mode économie actif (~30 ips)" else "Fluidité normale") + lvlStr + sysStr
        }
        refreshBatTv()
        uiRefreshers.add(refreshBatTv)
        cBattery.addView(batStatusTv, lp(4, 6))
        val batModeLbl = TextView(this)
        batModeLbl.text = "Comportement"
        batModeLbl.textSize = 15f
        batModeLbl.setTextColor(cText)
        cBattery.addView(batModeLbl, lp(6, 4))
        choiceGrid(cBattery, "battery_saver_mode", arrayOf("Auto (système)", "Toujours actif", "Désactivé"), 0, 3)
        sliderRange(cBattery, "Seuil de batterie faible", "battery_saver_threshold", 20, 10, 50) { "$it %" }
        note(cBattery, "Détecte automatiquement le mode économie d'énergie Android et le niveau de batterie. Réduit la cadence (~30 ips) et allège les particules pour préserver l'autonomie.")

        refreshVisibility()

        scroll.addView(col)
        root.addView(
            scroll,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        val overlay = object : View(this) {
            private val p = Paint(Paint.ANTI_ALIAS_FLAG)
            private val rf = RectF()
            private val dash = DashPathEffect(floatArrayOf(dp(7).toFloat(), dp(6).toFloat()), 0f)

            override fun onDraw(c: Canvas) {
                val kind = previewKind ?: return
                val vw = width.toFloat()
                val vh = height.toFloat()
                if (vw <= 0f || vh <= 0f) return
                val d = resources.displayMetrics.density

                if (kind == "thermo") {
                    val txPct = sp.getInt("weather_thermo_x", 88).coerceIn(0, 100) / 100f
                    val tyPct = sp.getInt("weather_thermo_y", 1).coerceIn(0, 92) / 100f
                    val sc = (50 + sp.getInt("weather_thermo_scale", 50).coerceIn(0, 130)) / 100f
                    val transp = sp.getInt("weather_thermo_opacity", 0).coerceIn(0, 85) / 100f
                    val masterA = ((1f - transp) * 255f).toInt().coerceIn(38, 255)
                    val st = sp.getInt("weather_thermo_style", 4).coerceIn(0, 9)
                    val tempC = sp.getFloat("weather_temp_c", 3f)
                    val unit = sp.getInt("weather_unit", 0)
                    val tempTxt = if (unit == 1) "${(tempC * 9f / 5f + 32f).roundToInt()}°F" else "${tempC.roundToInt()}°C"
                    val cityRaw = sp.getString("weather_city", "") ?: ""
                    val cityTxt = if (cityRaw.isEmpty()) "Aperçu" else if (cityRaw.length > 14) cityRaw.substring(0, 13) + "…" else cityRaw

                    val bgStart: Int
                    val bgEnd: Int
                    val borderCol: Int
                    val tempCol: Int
                    val cityCol: Int
                    val fixedMerc: Int?
                    when (st) {
                        1 -> { bgStart = Color.argb(130, 186, 230, 253); bgEnd = Color.argb(170, 30, 64, 110); borderCol = Color.rgb(224, 242, 254); tempCol = Color.rgb(240, 249, 255); cityCol = Color.rgb(186, 230, 253); fixedMerc = Color.rgb(125, 211, 252) }
                        2 -> { bgStart = Color.rgb(92, 58, 33); bgEnd = Color.rgb(59, 35, 20); borderCol = Color.rgb(200, 155, 84); tempCol = Color.rgb(252, 232, 184); cityCol = Color.rgb(229, 198, 154); fixedMerc = Color.rgb(220, 38, 38) }
                        3 -> { bgStart = Color.rgb(153, 27, 27); bgEnd = Color.rgb(92, 16, 26); borderCol = Color.rgb(253, 224, 71); tempCol = Color.rgb(254, 243, 199); cityCol = Color.rgb(254, 202, 202); fixedMerc = Color.rgb(253, 224, 71) }
                        4 -> { bgStart = Color.rgb(15, 23, 52); bgEnd = Color.rgb(28, 18, 56); borderCol = Color.rgb(56, 189, 248); tempCol = Color.rgb(125, 211, 252); cityCol = Color.rgb(196, 181, 253); fixedMerc = Color.rgb(56, 189, 248) }
                        5 -> { bgStart = Color.rgb(94, 48, 30); bgEnd = Color.rgb(56, 26, 18); borderCol = Color.rgb(244, 162, 97); tempCol = Color.rgb(254, 215, 170); cityCol = Color.rgb(232, 184, 150); fixedMerc = Color.rgb(251, 146, 60) }
                        6 -> { bgStart = Color.rgb(255, 255, 255); bgEnd = Color.rgb(226, 238, 248); borderCol = Color.rgb(148, 163, 184); tempCol = Color.rgb(15, 23, 42); cityCol = Color.rgb(71, 85, 105); fixedMerc = null }
                        7 -> { bgStart = Color.rgb(255, 248, 246); bgEnd = Color.rgb(254, 226, 226); borderCol = Color.rgb(220, 38, 38); tempCol = Color.rgb(153, 27, 27); cityCol = Color.rgb(127, 29, 29); fixedMerc = Color.rgb(239, 68, 68) }
                        8 -> { bgStart = Color.rgb(245, 236, 215); bgEnd = Color.rgb(227, 210, 174); borderCol = Color.rgb(154, 123, 62); tempCol = Color.rgb(59, 40, 16); cityCol = Color.rgb(107, 79, 43); fixedMerc = Color.rgb(180, 83, 9) }
                        9 -> { bgStart = Color.rgb(14, 58, 56); bgEnd = Color.rgb(76, 29, 94); borderCol = Color.rgb(52, 245, 184); tempCol = Color.rgb(110, 231, 183); cityCol = Color.rgb(245, 208, 254); fixedMerc = Color.rgb(52, 245, 184) }
                        else -> { bgStart = Color.rgb(16, 46, 38); bgEnd = Color.rgb(10, 28, 28); borderCol = Color.rgb(255, 217, 125); tempCol = Color.rgb(255, 227, 154); cityCol = Color.rgb(203, 224, 216); fixedMerc = null }
                    }

                    val pillH = 38f * d * sc
                    p.textAlign = Paint.Align.LEFT
                    p.typeface = Typeface.DEFAULT_BOLD
                    p.textSize = 13f * d * sc
                    val tw = p.measureText("$tempTxt ❄️")
                    p.typeface = Typeface.DEFAULT
                    p.textSize = 9.5f * d * sc
                    val cw = p.measureText(cityTxt)
                    val pillW = (30f * d + 12f * d) * sc + max(tw, cw)

                    val pad = 12f * d
                    val px = pad + max(0f, vw - pad * 2f - pillW) * txPct
                    val py = pad + max(0f, vh - pad * 2f - pillH) * tyPct

                    val layer = c.saveLayerAlpha(0f, 0f, vw, vh, masterA)
                    p.style = Paint.Style.FILL
                    p.shader = LinearGradient(px, py, px + pillW, py + pillH, bgStart, bgEnd, Shader.TileMode.CLAMP)
                    rf.set(px, py, px + pillW, py + pillH)
                    c.drawRoundRect(rf, pillH * 0.48f, pillH * 0.48f, p)
                    p.shader = null
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = max(1.2f, 1.5f * d * sc)
                    p.color = borderCol
                    if (st == 7) p.pathEffect = dash
                    c.drawRoundRect(rf, pillH * 0.48f, pillH * 0.48f, p)
                    p.pathEffect = null

                    val merc = fixedMerc ?: Color.rgb(56, 189, 248)
                    val tx = px + 14f * d * sc
                    p.style = Paint.Style.FILL
                    p.color = merc
                    rf.set(tx - 1.5f * d * sc, py + 11f * d * sc, tx + 1.5f * d * sc, py + 24f * d * sc)
                    c.drawRoundRect(rf, 1.5f * d * sc, 1.5f * d * sc, p)
                    c.drawCircle(tx, py + 26f * d * sc, 4f * d * sc, p)

                    val textX = px + 26f * d * sc
                    p.typeface = Typeface.DEFAULT_BOLD
                    p.textSize = 13f * d * sc
                    p.color = tempCol
                    c.drawText("$tempTxt ❄️", textX, py + 17.5f * d * sc, p)
                    p.typeface = Typeface.DEFAULT
                    p.textSize = 9.5f * d * sc
                    p.color = cityCol
                    c.drawText(cityTxt, textX, py + 29.5f * d * sc, p)
                    c.restoreToCount(layer)
                } else if (kind == "santa") {
                    val hVal = sp.getInt("santa_height", 10).coerceIn(0, 100)
                    val ratio = 0.05f + 0.55f * hVal / 100f
                    val py = vh * ratio
                    val px = vw * 0.5f

                    p.style = Paint.Style.STROKE
                    p.strokeWidth = max(1f, 1.4f * d)
                    p.color = Color.argb(175, 255, 217, 125)
                    p.pathEffect = dash
                    c.drawLine(dp(16).toFloat(), py, vw - dp(16).toFloat(), py, p)
                    p.pathEffect = null

                    val sprite = santaPreviewBmp
                    if (sprite != null && sprite.height > 0) {
                        val sh = 66f * d
                        val sw = sh * sprite.width.toFloat() / sprite.height.toFloat()
                        rf.set(px - sw * 0.5f, py - sh * 0.84f, px + sw * 0.5f, py + sh * 0.16f)
                        p.style = Paint.Style.FILL
                        p.alpha = 255
                        c.drawBitmap(sprite, null, rf, p)
                    } else {
                        p.style = Paint.Style.FILL
                        p.color = cRed
                        rf.set(px - 36f * d, py - 18f * d, px + 36f * d, py + 2f * d)
                        c.drawRoundRect(rf, 6f * d, 6f * d, p)
                    }

                    val txt = "Traîneau : ${(ratio * 100f).toInt()} %"
                    p.style = Paint.Style.FILL
                    p.textSize = 13f * d
                    p.typeface = Typeface.DEFAULT_BOLD
                    p.textAlign = Paint.Align.CENTER
                    val tw = p.measureText(txt)
                    val bw = tw + 22f * d
                    val bh = 28f * d
                    val by = if (py > bh + 52f * d) py - 62f * d else py + 18f * d
                    rf.set(px - bw * 0.5f, by, px + bw * 0.5f, by + bh)
                    p.color = Color.argb(220, 10, 28, 26)
                    c.drawRoundRect(rf, bh * 0.5f, bh * 0.5f, p)
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = 1.2f * d
                    p.color = Color.argb(190, 255, 217, 125)
                    c.drawRoundRect(rf, bh * 0.5f, bh * 0.5f, p)
                    p.style = Paint.Style.FILL
                    p.color = Color.parseColor("#FFE39A")
                    c.drawText(txt, px, by + bh * 0.66f, p)
                } else if (kind == "bell") {
                    val bxVal = sp.getInt("bell_x", 28).coerceIn(0, 100)
                    val byVal = sp.getInt("bell_y", 0).coerceIn(0, 90)
                    val bcVal = sp.getInt("bell_cord", 27).coerceIn(0, 100)
                    val bStyle = sp.getInt("bell_style", 10).coerceIn(0, 14)

                    val marginX = 24f * d
                    val usableW = max(20f * d, vw - 2f * marginX)
                    val ax = marginX + usableW * (bxVal / 100f)
                    val ay = (vh * (byVal / 100f)).coerceIn(0f, max(0f, vh - 56f * d))
                    val maxCord = max(18f * d, vh * 0.55f)
                    val rawCord = 14f * d + (maxCord - 14f * d) * Math.pow((bcVal / 100f).toDouble(), 1.35).toFloat()
                    val cordLen = min(rawCord, max(12f * d, vh - ay - 42f * d))

                    // Subtle crosshair guide
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = 1.1f * d
                    p.color = Color.argb(130, 255, 217, 125)
                    p.pathEffect = dash
                    c.drawLine(ax, 0f, ax, vh, p)
                    c.drawLine(0f, ay + cordLen, vw, ay + cordLen, p)
                    p.pathEffect = null

                    // Cord line
                    p.color = cGold
                    p.strokeWidth = 2.2f * d
                    c.drawLine(ax, ay, ax, ay + cordLen, p)
                    p.style = Paint.Style.FILL
                    c.drawCircle(ax, ay, 4f * d, p)

                    // Render live bell/bauble preview at the exact cord tip
                    val bSize = (54f * d).toInt()
                    c.save()
                    c.translate(ax - bSize * 0.5f, ay + cordLen - bSize * 0.14f)
                    renderBellPreview(c, bStyle, bSize, bSize)
                    c.restore()
                } else if (kind == "stalactites") {
                    val count = 2 + sp.getInt("stalactite_count", 1).coerceIn(0, 12)
                    val szVal = sp.getInt("stalactite_size", 50).coerceIn(0, 100)
                    val opVal = sp.getInt("stalactite_opacity", 65).coerceIn(0, 100)
                    val scale = 0.5f + szVal / 100f
                    val alphaF = (1f - opVal / 100f).coerceIn(0.05f, 1f)
                    val alphaInt = (alphaF * 255f).toInt().coerceIn(14, 255)

                    // Frost shelf strip along top edge
                    p.style = Paint.Style.FILL
                    p.color = Color.argb((alphaInt * 0.72f).toInt(), 218, 240, 255)
                    c.drawRect(0f, 0f, vw, 7f * d, p)

                    val step = vw / (count + 1f)
                    val icePath = Path()
                    for (i in 1..count) {
                        val cx = step * i + ((i * 37) % 13 - 6) * d
                        val seed = ((i * 73 + 19) % 100) / 100f
                        val icLen = (24f + 46f * seed) * d * scale
                        val hw = (5.2f + 4.8f * seed) * d * (0.72f + 0.28f * scale)
                        icePath.reset()
                        icePath.moveTo(cx - hw, 0f)
                        icePath.lineTo(cx + hw, 0f)
                        icePath.lineTo(cx + hw * 0.35f, icLen * 0.62f)
                        icePath.lineTo(cx, icLen)
                        icePath.lineTo(cx - hw * 0.32f, icLen * 0.60f)
                        icePath.close()
                        p.color = Color.argb((alphaInt * 0.85f).toInt(), 182, 224, 250)
                        c.drawPath(icePath, p)

                        // Specular ice highlight ridge
                        p.color = Color.argb((alphaInt * 0.92f).toInt(), 245, 252, 255)
                        icePath.reset()
                        icePath.moveTo(cx - hw * 0.45f, 0f)
                        icePath.lineTo(cx - hw * 0.05f, 0f)
                        icePath.lineTo(cx - hw * 0.04f, icLen * 0.82f)
                        icePath.close()
                        c.drawPath(icePath, p)

                        p.style = Paint.Style.STROKE
                        p.strokeWidth = 0.9f * d
                        p.color = Color.argb((alphaInt * 0.75f).toInt(), 230, 248, 255)
                        c.drawLine(cx, icLen, cx - hw, 0f, p)
                        p.style = Paint.Style.FILL
                    }

                    // Frosted gold badge below stalactites
                    val txt = "Taille ${50 + szVal} %  •  Transparence $opVal %"
                    p.textSize = 13f * d
                    p.typeface = Typeface.DEFAULT_BOLD
                    p.textAlign = Paint.Align.CENTER
                    val bw = p.measureText(txt) + 26f * d
                    val bh = 28f * d
                    val by = min(vh * 0.32f, max(96f * d, 78f * d * scale + 18f * d))
                    rf.set(vw * 0.5f - bw * 0.5f, by, vw * 0.5f + bw * 0.5f, by + bh)
                    p.color = Color.argb(220, 10, 28, 26)
                    c.drawRoundRect(rf, bh * 0.5f, bh * 0.5f, p)
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = 1.2f * d
                    p.color = Color.argb(190, 255, 217, 125)
                    c.drawRoundRect(rf, bh * 0.5f, bh * 0.5f, p)
                    p.style = Paint.Style.FILL
                    p.color = Color.parseColor("#FFE39A")
                    c.drawText(txt, vw * 0.5f, by + bh * 0.66f, p)
                }
            }
        }
        overlay.visibility = View.GONE
        overlay.isClickable = false
        overlay.isFocusable = false
        previewOverlay = overlay
        root.addView(
            overlay,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        // First cold-start Christmas launch animation (never replays when resumed from background)
        if (!hasPlayedLaunchSplash) {
            hasPlayedLaunchSplash = true
            val splash = createChristmasSplashView(root)
            root.addView(
                splash,
                FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            )
        }
        setContentView(root)
    }

    private fun createChristmasSplashView(root: FrameLayout): View {
        val d = resources.displayMetrics.density
        val startMs = android.os.SystemClock.uptimeMillis()
        val totalMs = 2450f
        val logoBmp = appLogoBmp
        val snowX = FloatArray(34) { Random.nextFloat() }
        val snowY = FloatArray(34) { Random.nextFloat() }
        val snowR = FloatArray(34) { (1.4f + Random.nextFloat() * 2.6f) * d }
        val snowV = FloatArray(34) { 0.14f + Random.nextFloat() * 0.22f }
        val snowSway = FloatArray(34) { Random.nextFloat() * 6.283f }
        val starX = FloatArray(26) { Random.nextFloat() }
        val starY = FloatArray(26) { 0.06f + Random.nextFloat() * 0.62f }
        val starPhase = FloatArray(26) { Random.nextFloat() * 6.283f }

        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        val rf = RectF()
        val path = Path()
        var bgGrad: LinearGradient? = null
        var lastH = 0
        var dismissed = false

        val view = object : View(this) {
            override fun onDraw(c: Canvas) {
                super.onDraw(c)
                if (dismissed) return
                val vw = width.toFloat()
                val vh = height.toFloat()
                if (vw <= 1f || vh <= 1f) {
                    postInvalidateOnAnimation()
                    return
                }
                val elapsed = (android.os.SystemClock.uptimeMillis() - startMs).toFloat()
                val prog = (elapsed / totalMs).coerceIn(0f, 1f)
                val sec = elapsed / 1000f

                // Smooth fade out during final 22%
                val masterAlpha = if (prog > 0.78f) ((1f - prog) / 0.22f).coerceIn(0f, 1f) else 1f
                if (masterAlpha <= 0.01f) {
                    dismissed = true
                    post { root.removeView(this) }
                    return
                }

                // Deep winter night sky gradient (cached per height)
                if (bgGrad == null || lastH != height) {
                    lastH = height
                    bgGrad = LinearGradient(
                        0f, 0f, 0f, vh,
                        intArrayOf(Color.parseColor("#061326"), Color.parseColor("#0E2D38"), Color.parseColor("#0B2420")),
                        floatArrayOf(0f, 0.56f, 1f),
                        Shader.TileMode.CLAMP
                    )
                }
                p.shader = bgGrad
                p.alpha = (masterAlpha * 255f).toInt()
                c.drawRect(0f, 0f, vw, vh, p)
                p.shader = null

                // Soft aurora ribbons undulating gently
                p.style = Paint.Style.FILL
                val auroraA = (masterAlpha * (42f + 16f * sin(sec * 2.2f))).toInt().coerceIn(0, 255)
                p.color = Color.argb(auroraA, 52, 211, 153)
                path.reset()
                path.moveTo(0f, vh * 0.28f)
                path.quadTo(vw * 0.3f, vh * (0.14f + 0.03f * sin(sec * 1.4f)), vw * 0.65f, vh * 0.26f)
                path.quadTo(vw * 0.85f, vh * (0.31f - 0.02f * sin(sec * 1.9f)), vw, vh * 0.19f)
                path.lineTo(vw, vh * 0.42f)
                path.lineTo(0f, vh * 0.44f)
                path.close()
                c.drawPath(path, p)

                val auroraGoldA = (masterAlpha * (28f + 12f * cos(sec * 1.8f))).toInt().coerceIn(0, 255)
                p.color = Color.argb(auroraGoldA, 255, 217, 125)
                path.reset()
                path.moveTo(0f, vh * 0.34f)
                path.quadTo(vw * 0.5f, vh * (0.20f + 0.025f * cos(sec * 1.3f)), vw, vh * 0.30f)
                path.lineTo(vw, vh * 0.48f)
                path.lineTo(0f, vh * 0.48f)
                path.close()
                c.drawPath(path, p)

                // Twinkling stars
                for (i in starX.indices) {
                    val tw = 0.4f + 0.6f * (0.5f + 0.5f * sin(sec * 3.8f + starPhase[i]))
                    p.color = Color.argb((masterAlpha * tw * 220f).toInt(), 255, 244, 210)
                    c.drawCircle(starX[i] * vw, starY[i] * vh, (1.1f + tw * 1.2f) * d, p)
                }

                // Distant Santa silhouette glide across the top sky
                val sleighX = -40f * d + (vw + 80f * d) * (prog * 1.15f)
                val sleighY = vh * 0.19f - sin(prog * PI.toFloat()) * 16f * d
                p.color = Color.argb((masterAlpha * 175f).toInt(), 255, 224, 150)
                rf.set(sleighX - 18f * d, sleighY - 3f * d, sleighX + 10f * d, sleighY + 4f * d)
                c.drawRoundRect(rf, 3f * d, 3f * d, p)
                c.drawCircle(sleighX - 4f * d, sleighY - 6f * d, 3.6f * d, p)
                // Reindeer + sparkle dust
                for (ri in 1..2) {
                    val rx = sleighX + 16f * d * ri
                    val ry = sleighY + sin(sec * 9f + ri) * 2.2f * d
                    rf.set(rx - 4.5f * d, ry - 2.6f * d, rx + 4.5f * d, ry + 2.6f * d)
                    c.drawOval(rf, p)
                }
                for (ti in 1..4) {
                    p.color = Color.argb((masterAlpha * (140f - ti * 28f)).toInt(), 255, 232, 160)
                    c.drawCircle(sleighX - 16f * d - ti * 11f * d, sleighY + sin(sec * 7f + ti) * 3f * d, (2.2f - ti * 0.3f) * d, p)
                }

                // Glowing halo rings around the centered logo
                val cx = vw * 0.5f
                val cy = vh * 0.44f
                val popP = (elapsed / 650f).coerceIn(0f, 1f)
                val inv = 1f - popP
                val easeOutBack = 1f + 2.4f * inv * inv * inv + 1.4f * inv * inv * -1f
                val scale = (0.55f + 0.45f * easeOutBack.coerceIn(0f, 1.12f)) * (1f + if (prog > 0.78f) (prog - 0.78f) * 0.35f else 0f)
                val logoSize = min(vw * 0.44f, 178f * d) * scale

                val ringPulse = 1f + 0.08f * sin(sec * 3.2f)
                p.color = Color.argb((masterAlpha * 42f).toInt(), 255, 221, 130)
                c.drawCircle(cx, cy, logoSize * 0.68f * ringPulse, p)
                p.style = Paint.Style.STROKE
                p.strokeWidth = 1.8f * d
                p.color = Color.argb((masterAlpha * 145f).toInt(), 255, 221, 130)
                c.drawCircle(cx, cy, logoSize * 0.60f * ringPulse, p)
                p.style = Paint.Style.FILL

                if (logoBmp != null) {
                    rf.set(cx - logoSize * 0.5f, cy - logoSize * 0.5f, cx + logoSize * 0.5f, cy + logoSize * 0.5f)
                    p.alpha = (masterAlpha * popP * 255f).toInt().coerceIn(0, 255)
                    c.drawBitmap(logoBmp, null, rf, p)
                    p.alpha = (masterAlpha * 255f).toInt()
                } else {
                    // Clean snow globe fallback if PNG asset is missing
                    p.color = Color.argb((masterAlpha * 240f).toInt(), 230, 244, 255)
                    c.drawCircle(cx, cy, logoSize * 0.36f, p)
                    p.color = Color.argb((masterAlpha * 240f).toInt(), 198, 40, 40)
                    c.drawCircle(cx, cy - logoSize * 0.14f, logoSize * 0.11f, p)
                }

                // Title & subtitle reveal
                val textAlpha = ((elapsed - 260f) / 480f).coerceIn(0f, 1f) * masterAlpha
                val textSlide = (1f - ((elapsed - 260f) / 480f).coerceIn(0f, 1f)) * 18f * d
                p.textAlign = Paint.Align.CENTER
                p.typeface = Typeface.DEFAULT_BOLD
                p.textSize = 31f * d
                p.color = Color.argb((textAlpha * 255f).toInt(), 255, 227, 154)
                c.drawText("Cozy Neige", cx, cy + logoSize * 0.5f + 46f * d + textSlide, p)

                p.typeface = Typeface.DEFAULT
                p.textSize = 14f * d
                p.color = Color.argb((textAlpha * 215f).toInt(), 195, 220, 212)
                c.drawText("Magie d’hiver & de Noël", cx, cy + logoSize * 0.5f + 70f * d + textSlide, p)

                // Soft snowy hills at bottom
                p.color = Color.argb((masterAlpha * 245f).toInt(), 234, 244, 255)
                path.reset()
                path.moveTo(0f, vh * 0.88f)
                path.quadTo(vw * 0.28f, vh * 0.82f, vw * 0.58f, vh * 0.89f)
                path.quadTo(vw * 0.82f, vh * 0.84f, vw, vh * 0.90f)
                path.lineTo(vw, vh)
                path.lineTo(0f, vh)
                path.close()
                c.drawPath(path, p)

                // Drifting snowflakes in foreground
                for (i in snowX.indices) {
                    val fy = ((snowY[i] + sec * snowV[i]) % 1.08f) - 0.04f
                    val fx = snowX[i] + sin(sec * 1.8f + snowSway[i]) * 0.025f
                    p.color = Color.argb((masterAlpha * (145f + (i % 3) * 35f)).toInt(), 255, 255, 255)
                    c.drawCircle(fx * vw, fy * vh, snowR[i], p)
                }

                postInvalidateOnAnimation()
            }
        }
        view.isClickable = true
        view.setOnClickListener {
            if (!dismissed) {
                dismissed = true
                root.removeView(view)
            }
        }
        return view
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != pickCode || resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        importPhoto(uri)
    }

    private fun importPhoto(uri: Uri) {
        Toast.makeText(this, "Chargement de la photo...", Toast.LENGTH_SHORT).show()
        Thread {
            var loaded: Bitmap? = null
            try {
                val dm = resources.displayMetrics
                val maxSide = max(dm.widthPixels, dm.heightPixels) * 3 / 2
                val bounds = BitmapFactory.Options()
                bounds.inJustDecodeBounds = true
                contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
                var sample = 1
                while (max(bounds.outWidth, bounds.outHeight) / sample > maxSide) sample *= 2
                val opts = BitmapFactory.Options()
                opts.inSampleSize = sample
                val src = contentResolver.openInputStream(uri)?.use {
                    BitmapFactory.decodeStream(it, null, opts)
                }
                if (src != null) {
                    var rot = 0
                    try {
                        contentResolver.openInputStream(uri)?.use {
                            val ex = ExifInterface(it)
                            rot = when (ex.getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)) {
                                6 -> 90
                                3 -> 180
                                8 -> 270
                                else -> 0
                            }
                        }
                    } catch (e: Exception) {
                    }
                    loaded = if (rot != 0) {
                        val m = Matrix()
                        m.postRotate(rot.toFloat())
                        Bitmap.createBitmap(src, 0, 0, src.width, src.height, m, true)
                    } else {
                        src
                    }
                }
            } catch (e: Throwable) {
                loaded = null
            }
            val finalBmp = loaded
            runOnUiThread {
                if (finalBmp != null) {
                    showPhotoCropDialog(finalBmp)
                } else {
                    Toast.makeText(this, "Impossible de lire cette photo", Toast.LENGTH_LONG).show()
                }
            }
        }.start()
    }

    private fun showPhotoCropDialog(bmp: Bitmap) {
        val dm = resources.displayMetrics
        val screenAspect = (dm.widthPixels.toFloat() / max(1, dm.heightPixels).toFloat()).coerceIn(0.42f, 2.2f)
        val maxFrameW = min((dm.widthPixels * 0.78f).toInt(), dp(300))
        val maxFrameH = min((dm.heightPixels * 0.48f).toInt(), dp(340))
        var frameW = maxFrameW
        var frameH = (frameW / screenAspect).toInt()
        if (frameH > maxFrameH) {
            frameH = maxFrameH
            frameW = (frameH * screenAspect).toInt()
        }

        val dialog = Dialog(this)
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))

        val card = LinearLayout(this)
        card.orientation = LinearLayout.VERTICAL
        card.background = shape(Color.parseColor("#F50C2622"), 22, Color.parseColor("#88FFD166"), 2)
        card.setPadding(dp(16), dp(14), dp(16), dp(14))

        val header = TextView(this)
        header.text = "✂️ Recadrer le fond d'écran"
        header.textSize = 17f
        header.setTypeface(null, Typeface.BOLD)
        header.setTextColor(cGold)
        header.gravity = Gravity.CENTER
        card.addView(header, lp(0, 2))

        val hint = TextView(this)
        hint.text = "Glisse la photo ou utilise les flèches pour la décaler"
        hint.textSize = 12f
        hint.setTextColor(cSub)
        hint.gravity = Gravity.CENTER
        card.addView(hint, lp(0, 10))

        var zoom = 1f
        var panX = 0f
        var panY = 0f
        val coverScale = max(frameW.toFloat() / bmp.width.toFloat(), frameH.toFloat() / bmp.height.toFloat())

        fun clampPan() {
            val dw = bmp.width * coverScale * zoom
            val dh = bmp.height * coverScale * zoom
            val mx = max(0f, (dw - frameW) * 0.5f)
            val my = max(0f, (dh - frameH) * 0.5f)
            panX = panX.coerceIn(-mx, mx)
            panY = panY.coerceIn(-my, my)
        }

        val cropView = object : View(this) {
            private val p = Paint(Paint.ANTI_ALIAS_FLAG)
            private val dst = RectF()
            private var lastX = 0f
            private var lastY = 0f

            override fun onDraw(c: Canvas) {
                clampPan()
                val dw = bmp.width * coverScale * zoom
                val dh = bmp.height * coverScale * zoom
                val cx = width * 0.5f + panX
                val cy = height * 0.5f + panY
                c.fillColorOrBlack()
                dst.set(cx - dw * 0.5f, cy - dh * 0.5f, cx + dw * 0.5f, cy + dh * 0.5f)
                c.drawBitmap(bmp, null, dst, p)

                // Rule-of-thirds overlay
                p.style = Paint.Style.STROKE
                p.strokeWidth = 1f * resources.displayMetrics.density
                p.color = Color.argb(72, 255, 255, 255)
                c.drawLine(width / 3f, 0f, width / 3f, height.toFloat(), p)
                c.drawLine(width * 2f / 3f, 0f, width * 2f / 3f, height.toFloat(), p)
                c.drawLine(0f, height / 3f, width.toFloat(), height / 3f, p)
                c.drawLine(0f, height * 2f / 3f, width.toFloat(), height * 2f / 3f, p)

                // Gold frame border
                p.strokeWidth = 2f * resources.displayMetrics.density
                p.color = Color.argb(190, 255, 217, 125)
                c.drawRect(0f, 0f, width.toFloat(), height.toFloat(), p)
                p.style = Paint.Style.FILL
            }

            private fun Canvas.fillColorOrBlack() {
                drawColor(Color.BLACK)
            }

            override fun onTouchEvent(ev: MotionEvent): Boolean {
                when (ev.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        lastX = ev.x
                        lastY = ev.y
                        parent?.requestDisallowInterceptTouchEvent(true)
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        panX += ev.x - lastX
                        panY += ev.y - lastY
                        lastX = ev.x
                        lastY = ev.y
                        clampPan()
                        invalidate()
                        return true
                    }
                }
                return super.onTouchEvent(ev)
            }
        }
        val frameLp = LinearLayout.LayoutParams(frameW, frameH)
        frameLp.gravity = Gravity.CENTER_HORIZONTAL
        frameLp.bottomMargin = dp(10)
        card.addView(cropView, frameLp)

        val zoomLbl = TextView(this)
        zoomLbl.text = "Zoom : 100 %"
        zoomLbl.textSize = 13f
        zoomLbl.setTextColor(cText)
        card.addView(zoomLbl, lp(2, 2))

        val zoomSeek = SeekBar(this)
        zoomSeek.max = 200
        zoomSeek.progress = 0
        zoomSeek.progressTintList = ColorStateList.valueOf(cGold)
        zoomSeek.thumbTintList = ColorStateList.valueOf(cGold)
        zoomSeek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, p: Int, fromUser: Boolean) {
                zoom = 1f + p / 100f
                zoomLbl.text = "Zoom : ${(100 + p)} %"
                clampPan()
                cropView.invalidate()
            }
            override fun onStartTrackingTouch(bar: SeekBar?) {}
            override fun onStopTrackingTouch(bar: SeekBar?) {}
        })
        card.addView(zoomSeek, lp(0, 8))

        val nudgeRow = LinearLayout(this)
        nudgeRow.orientation = LinearLayout.HORIZONTAL
        nudgeRow.gravity = Gravity.CENTER
        fun addNudge(label: String, dx: Float, dy: Float, reset: Boolean = false) {
            val b = Button(this)
            b.text = label
            b.isAllCaps = false
            b.textSize = 12f
            b.setTextColor(if (reset) cGold else cText)
            b.background = shape(
                if (reset) Color.parseColor("#33FFD166") else Color.parseColor("#22FFFFFF"),
                14,
                Color.parseColor("#44FFFFFF"),
                1
            )
            b.stateListAnimator = null
            b.setPadding(dp(8), dp(6), dp(8), dp(6))
            b.setOnClickListener {
                if (reset) {
                    zoom = 1f
                    panX = 0f
                    panY = 0f
                    zoomSeek.progress = 0
                } else {
                    val dw = bmp.width * coverScale * zoom
                    val dh = bmp.height * coverScale * zoom
                    val stepX = max(14f, (dw - frameW) * 0.125f)
                    val stepY = max(14f, (dh - frameH) * 0.125f)
                    panX += dx * stepX
                    panY += dy * stepY
                    clampPan()
                }
                cropView.invalidate()
            }
            val blp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            blp.leftMargin = dp(3)
            blp.rightMargin = dp(3)
            nudgeRow.addView(b, blp)
        }
        addNudge("←", 1f, 0f)
        addNudge("→", -1f, 0f)
        addNudge("↑", 0f, 1f)
        addNudge("↓", 0f, -1f)
        addNudge("Centrer", 0f, 0f, true)
        card.addView(nudgeRow, lp(0, 12))

        val actions = LinearLayout(this)
        actions.orientation = LinearLayout.HORIZONTAL
        val cancelBtn = Button(this)
        cancelBtn.text = "Annuler"
        cancelBtn.isAllCaps = false
        cancelBtn.setTextColor(cText)
        cancelBtn.background = shape(Color.parseColor("#26FFFFFF"), 14, Color.parseColor("#44FFFFFF"), 1)
        cancelBtn.stateListAnimator = null
        cancelBtn.setOnClickListener { dialog.dismiss() }
        val cLp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        cLp.rightMargin = dp(6)
        actions.addView(cancelBtn, cLp)

        val applyBtn = Button(this)
        applyBtn.text = "Appliquer le fond"
        applyBtn.isAllCaps = false
        applyBtn.setTypeface(null, Typeface.BOLD)
        applyBtn.setTextColor(Color.parseColor("#0B211A"))
        applyBtn.background = shape(cGold, 14, Color.parseColor("#AAFFF0B3"), 1)
        applyBtn.stateListAnimator = null
        applyBtn.setOnClickListener {
            val saveZoom = zoom
            val savePanX = panX
            val savePanY = panY
            applyBtn.isEnabled = false
            Toast.makeText(this, "Enregistrement...", Toast.LENGTH_SHORT).show()
            Thread {
                var ok = false
                try {
                    val scaleToSrc = 1f / (coverScale * saveZoom)
                    val srcW = (frameW * scaleToSrc).coerceIn(1f, bmp.width.toFloat())
                    val srcH = (frameH * scaleToSrc).coerceIn(1f, bmp.height.toFloat())
                    val srcX = ((bmp.width - srcW) * 0.5f - savePanX * scaleToSrc).coerceIn(0f, bmp.width - srcW)
                    val srcY = ((bmp.height - srcH) * 0.5f - savePanY * scaleToSrc).coerceIn(0f, bmp.height - srcH)

                    val maxOutSide = min(1920, max(dm.widthPixels, dm.heightPixels) * 3 / 2)
                    val outW = if (screenAspect >= 1f) maxOutSide else (maxOutSide * screenAspect).toInt().coerceAtLeast(1)
                    val outH = if (screenAspect >= 1f) (maxOutSide / screenAspect).toInt().coerceAtLeast(1) else maxOutSide
                    val out = Bitmap.createBitmap(outW, outH, Bitmap.Config.ARGB_8888)
                    val cv = Canvas(out)
                    val srcRect = Rect(srcX.toInt(), srcY.toInt(), (srcX + srcW).toInt().coerceAtLeast(srcX.toInt() + 1), (srcY + srcH).toInt().coerceAtLeast(srcY.toInt() + 1))
                    val dstRect = Rect(0, 0, outW, outH)
                    cv.drawBitmap(bmp, srcRect, dstRect, Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))

                    FileOutputStream(File(filesDir, "bg.jpg")).use {
                        out.compress(Bitmap.CompressFormat.JPEG, 92, it)
                    }
                    out.recycle()
                    ok = true
                } catch (e: Throwable) {
                    ok = false
                }
                runOnUiThread {
                    dialog.dismiss()
                    if (ok) {
                        getSharedPreferences("cozy", MODE_PRIVATE).edit()
                            .putBoolean("hasbg", true)
                            .putLong("stamp", System.currentTimeMillis())
                            .apply()
                        Toast.makeText(this, "Photo recadrée et enregistrée", Toast.LENGTH_SHORT).show()
                    } else {
                        Toast.makeText(this, "Erreur lors de l'enregistrement", Toast.LENGTH_LONG).show()
                    }
                }
            }.start()
        }
        val aLp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        aLp.leftMargin = dp(6)
        actions.addView(applyBtn, aLp)
        card.addView(actions, lp(0, 2))

        dialog.setContentView(card)
        dialog.window?.setLayout((dm.widthPixels * 0.92f).toInt(), ViewGroup.LayoutParams.WRAP_CONTENT)
        dialog.show()
    }

    override fun onResume() {
        super.onResume()
        overlayPermBtnRef?.let { btn ->
            val granted = Settings.canDrawOverlays(this)
            if (granted) {
                btn.text = "✅ Pop-up au-dessus des icônes autorisée"
                btn.background = shape(Color.parseColor("#1B5E20"), 10, Color.parseColor("#66BB6A"), 1)
            } else {
                btn.text = "Autoriser la pop-up par-dessus les icônes"
                btn.background = shape(Color.parseColor("#2A4D69"), 10, Color.parseColor("#64B5F6"), 1)
            }
        }
    }

    override fun onDestroy() {
        bellPreviewPlayer.release()
        super.onDestroy()
    }
}

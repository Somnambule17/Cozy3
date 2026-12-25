package app.cozy.snow

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

object WeatherPopupHelper {

    val refreshMinutes = intArrayOf(15, 30, 60, 120, 360, 0)
    val refreshLabels = arrayOf("15 min", "30 min", "1 heure", "2 heures", "6 heures", "Manuelle")

    private val weatherPackages = arrayOf(
        "fr.meteofrance.meteo",
        "com.google.android.apps.weather",
        "com.sec.android.daemonapp",
        "com.miui.weather2",
        "com.huawei.android.totemweather",
        "net.oneplus.weather",
        "com.coloros.weather2",
        "com.oplus.weather2",
        "com.vivo.weather",
        "com.weather.Weather",
        "com.accuweather.android",
        "com.windyty.android",
        "co.windyapp.android",
        "de.wetteronline.wetterapp",
        "com.yahoo.mobile.client.android.weather",
        "org.breezyweather",
        "wangdaye.com.geometricweather",
        "widget.dd.com.overdrop.free",
        "mobi.lockdown.weather",
        "com.asus.weathertime",
        "com.htc.weather",
        "com.lachainemeteo.androidapp",
        "com.meteoblue.droid",
        "com.samruston.weather",
        "com.aws.android",
        "com.wunderground.android.weather",
        "com.apalon.weatherradar.free",
        "com.acmeaom.android.myradar",
        "com.meteo.consult",
        "com.ventusky",
        "net.precip"
    )

    data class WeatherAppOption(
        val id: String, // packageName, "__google_weather__", or "__web_meteofrance__"
        val label: String,
        val icon: Drawable?,
        val launchIntent: Intent
    )

    private data class DayItem(
        val date: String,
        val code: Int,
        val cond: String,
        val tempMin: Float,
        val tempMax: Float,
        val precipProb: Int,
        val precipSumMm: Float,
        val windMax: Float = 0f
    )

    private fun dp(ctx: Context, value: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            ctx.resources.displayMetrics
        ).toInt()
    }

    private fun conditionFor(code: Int): Pair<String, Float> = when (code) {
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

    private fun labelFor(code: Int): String = when (code) {
        0 -> "Ciel dégagé"
        1 -> "Plutôt dégagé"
        2 -> "Peu nuageux"
        3 -> "Couvert"
        45 -> "Brouillard"
        48 -> "Brouillard givrant"
        51 -> "Bruine légère"
        53 -> "Bruine"
        55 -> "Bruine dense"
        56, 57 -> "Bruine vergl."
        61 -> "Pluie faible"
        63 -> "Pluie modérée"
        65 -> "Forte pluie"
        66, 67 -> "Pluie vergl."
        71 -> "Neige faible"
        73 -> "Neige modérée"
        75 -> "Forte neige"
        77 -> "Grains de neige"
        80 -> "Averses faibles"
        81 -> "Averses"
        82 -> "Fortes averses"
        85 -> "Av. de neige"
        86 -> "Forte neige"
        95 -> "Orage"
        96, 99 -> "Orage / grêle"
        else -> "Nuageux"
    }

    private fun emojiFor(cond: String, isDay: Boolean): String = when (cond) {
        "clear" -> if (isDay) "☀️" else "🌙"
        "partly_cloudy" -> if (isDay) "⛅" else "☁️"
        "cloudy" -> "☁️"
        "fog" -> "🌫️"
        "rain" -> "🌧️"
        "snow" -> "❄️"
        "storm" -> "⛈️"
        else -> "☁️"
    }

    private fun formatTemp(tempC: Float, unit: Int): String {
        return if (unit == 1) {
            val f = tempC * 9f / 5f + 32f
            val r = if (f >= 0f) (f + 0.5f).toInt() else (f - 0.5f).toInt()
            "${r}°F"
        } else {
            val r = if (tempC >= 0f) (tempC + 0.5f).toInt() else (tempC - 0.5f).toInt()
            "${r}°C"
        }
    }

    private fun dayLabel(dateIso: String, idx: Int): String {
        if (idx == 0) return "Aujourd'hui"
        if (idx == 1) return "Demain"
        val parts = dateIso.split("-")
        if (parts.size == 3) {
            val y = parts[0].toIntOrNull()
            val m = parts[1].toIntOrNull()
            val day = parts[2].toIntOrNull()
            if (y != null && m != null && day != null) {
                val cal = Calendar.getInstance()
                cal.set(y, m - 1, day)
                val names = arrayOf("Dim.", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam.")
                return "${names[(cal.get(Calendar.DAY_OF_WEEK) - 1).coerceIn(0, 6)]} $day"
            }
        }
        return dateIso
    }

    private fun parseForecast(jsonStr: String, fallbackCode: Int, fallbackTemp: Float): List<DayItem> {
        if (jsonStr.isEmpty()) return emptyList()
        return try {
            val daily = JSONObject(jsonStr)
            val times = daily.optJSONArray("time") ?: return emptyList()
            val codes = daily.optJSONArray("weather_code")
            val mins = daily.optJSONArray("temperature_2m_min")
            val maxs = daily.optJSONArray("temperature_2m_max")
            val probs = daily.optJSONArray("precipitation_probability_max")
            val sums = daily.optJSONArray("precipitation_sum")
            val winds = daily.optJSONArray("wind_speed_10m_max")
            val count = min(4, times.length())
            val out = ArrayList<DayItem>(count)
            for (i in 0 until count) {
                val dt = times.optString(i, "")
                val cCode = codes?.optInt(i, fallbackCode) ?: fallbackCode
                val tMin = mins?.optDouble(i, fallbackTemp.toDouble())?.toFloat() ?: fallbackTemp
                val tMax = maxs?.optDouble(i, fallbackTemp.toDouble())?.toFloat() ?: fallbackTemp
                val prob = (probs?.optInt(i, 0) ?: 0).coerceIn(0, 100)
                val sumMm = if (sums != null && !sums.isNull(i)) sums.optDouble(i, -1.0).toFloat() else -1f
                val wMax = if (winds != null && !winds.isNull(i)) winds.optDouble(i, 0.0).toFloat() else 0f
                out.add(DayItem(dt, cCode, conditionFor(cCode).first, tMin, tMax, prob, sumMm, wMax))
            }
            out
        } catch (_: Throwable) {
            emptyList()
        }
    }

    fun discoverWeatherApps(context: Context): List<WeatherAppOption> {
        val pm = context.packageManager
        val seen = LinkedHashSet<String>()
        val result = ArrayList<WeatherAppOption>()

        // 1. Known popular weather apps
        for (pkg in weatherPackages) {
            if (seen.contains(pkg)) continue
            try {
                val launch = pm.getLaunchIntentForPackage(pkg)
                if (launch != null) {
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    val appInfo = pm.getApplicationInfo(pkg, 0)
                    val label = pm.getApplicationLabel(appInfo).toString()
                    val icon = try { pm.getApplicationIcon(appInfo) } catch (_: Throwable) { null }
                    seen.add(pkg)
                    result.add(WeatherAppOption(pkg, label, icon, launch))
                }
            } catch (_: Throwable) {
                // skip
            }
        }

        // 2. Any other app declaring android.intent.category.APP_WEATHER
        try {
            val cat = Intent(Intent.ACTION_MAIN)
            cat.addCategory("android.intent.category.APP_WEATHER")
            val matches = pm.queryIntentActivities(cat, 0)
            for (ri in matches) {
                val pkg = ri.activityInfo?.packageName ?: continue
                if (pkg == context.packageName || seen.contains(pkg)) continue
                try {
                    val cls = ri.activityInfo?.name ?: continue
                    val li = Intent(Intent.ACTION_MAIN).apply {
                        addCategory("android.intent.category.APP_WEATHER")
                        setClassName(pkg, cls)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    val label = try {
                        ri.loadLabel(pm).toString()
                    } catch (_: Throwable) {
                        pkg
                    }
                    val icon = try { ri.loadIcon(pm) } catch (_: Throwable) { null }
                    seen.add(pkg)
                    result.add(WeatherAppOption(pkg, label, icon, li))
                } catch (_: Throwable) {
                    // skip
                }
            }
        } catch (_: Throwable) {
            // ignore
        }

        // 3. Google Weather shortcut URI if available and not already listed
        if (!seen.contains("com.google.android.apps.weather")) {
            try {
                val gw = Intent(Intent.ACTION_VIEW, Uri.parse("dynact://velour/weather/ProxyActivity")).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                val ri = gw.resolveActivityInfo(pm, 0)
                if (ri != null) {
                    val icon = try { ri.loadIcon(pm) } catch (_: Throwable) { null }
                    seen.add("__google_weather__")
                    result.add(WeatherAppOption("__google_weather__", "Météo Google", icon, gw))
                }
            } catch (_: Throwable) {
                // ignore
            }
        }

        result.sortBy { it.label.lowercase() }
        return result
    }

    fun launchWeatherOption(context: Context, opt: WeatherAppOption, saveAlways: Boolean) {
        if (saveAlways) {
            val sp = context.getSharedPreferences("cozy", Context.MODE_PRIVATE)
            sp.edit()
                .putString("weather_preferred_pkg", opt.id)
                .putString("weather_preferred_label", opt.label)
                .apply()
        }
        try {
            val intent = Intent(opt.launchIntent).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Throwable) {
            Toast.makeText(context, "Impossible d'ouvrir ${opt.label}.", Toast.LENGTH_SHORT).show()
        }
    }

    fun openPreferredOrPick(
        context: Context,
        forceChooser: Boolean,
        onShowChooser: (List<WeatherAppOption>) -> Unit,
        onLaunched: () -> Unit
    ) {
        val sp = context.getSharedPreferences("cozy", Context.MODE_PRIVATE)
        val savedPkg = if (forceChooser) "" else (sp.getString("weather_preferred_pkg", "") ?: "")
        val apps = discoverWeatherApps(context)

        if (savedPkg.isNotEmpty()) {
            if (savedPkg == "__web_meteofrance__") {
                try {
                    val web = Intent(Intent.ACTION_VIEW, Uri.parse("https://meteofrance.com")).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(web)
                    onLaunched()
                    return
                } catch (_: Throwable) {
                    // fall through
                }
            }
            val match = apps.firstOrNull { it.id == savedPkg }
            if (match != null) {
                launchWeatherOption(context, match, false)
                onLaunched()
                return
            }
            // Fallback launch attempt by package name even if not in list
            if (!savedPkg.startsWith("__")) {
                try {
                    val direct = context.packageManager.getLaunchIntentForPackage(savedPkg)
                    if (direct != null) {
                        direct.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        context.startActivity(direct)
                        onLaunched()
                        return
                    }
                } catch (_: Throwable) {
                    // uninstalled -> clear
                }
            }
            sp.edit()
                .remove("weather_preferred_pkg")
                .remove("weather_preferred_label")
                .apply()
        }

        when {
            apps.size > 1 -> onShowChooser(apps)
            apps.size == 1 && !forceChooser -> {
                launchWeatherOption(context, apps[0], false)
                onLaunched()
            }
            apps.size == 1 && forceChooser -> onShowChooser(apps)
            else -> {
                // Web fallback to Météo-France
                try {
                    val web = Intent(Intent.ACTION_VIEW, Uri.parse("https://meteofrance.com")).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(web)
                    onLaunched()
                } catch (_: Throwable) {
                    Toast.makeText(context, "Aucune application météo trouvée.", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    fun openInstalledWeatherApp(context: Context) {
        openPreferredOrPick(
            context = context,
            forceChooser = false,
            onShowChooser = { apps ->
                // Direct fallback when called outside the popup view
                if (apps.isNotEmpty()) launchWeatherOption(context, apps[0], false)
            },
            onLaunched = {}
        )
    }

    fun fetchWeatherAndSave(context: Context, onDone: (Boolean) -> Unit) {
        val sp = context.getSharedPreferences("cozy", Context.MODE_PRIVATE)
        val city = sp.getString("weather_city", "") ?: ""
        if (city.isEmpty()) {
            onDone(false)
            return
        }
        val lat = sp.getFloat("weather_lat", 0f).toDouble()
        val lon = sp.getFloat("weather_lon", 0f).toDouble()
        val mainHandler = Handler(Looper.getMainLooper())
        Thread {
            var ok = false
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
                    mfConn.requestMethod = "GET"
                    mfConn.setRequestProperty("User-Agent", "CozyNeige/2.1")
                    mfConn.connectTimeout = 10000
                    mfConn.readTimeout = 10000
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
                    conn.requestMethod = "GET"
                    conn.setRequestProperty("User-Agent", "CozyNeige/2.1")
                    conn.connectTimeout = 10000
                    conn.readTimeout = 10000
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
                val mapped = conditionFor(code)
                val nowMs = System.currentTimeMillis()
                sp.edit()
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
                    .putLong("weather_fetched_ms", nowMs)
                    .putLong("weather_stamp", nowMs)
                    .apply()
                ok = true
            } catch (_: Throwable) {
                ok = false
            }
            mainHandler.post { onDone(ok) }
        }.start()
    }

    fun buildPopupView(
        context: Context,
        onClose: () -> Unit,
        onWeatherUpdated: () -> Unit
    ): View {
        val sp = context.getSharedPreferences("cozy", Context.MODE_PRIVATE)
        val root = FrameLayout(context)
        root.setBackgroundColor(Color.argb(115, 0, 0, 0))
        root.isClickable = true
        root.isFocusable = true
        root.setOnClickListener { onClose() }

        val cardHolder = FrameLayout(context)
        val holderLp = FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER
        )
        val sideM = dp(context, 18)
        holderLp.setMargins(sideM, dp(context, 24), sideM, dp(context, 24))
        root.addView(cardHolder, holderLp)

        var refreshing = false

        fun showWeatherAppChooser(
            apps: List<WeatherAppOption>,
            bgStart: Int,
            bgEnd: Int,
            borderCol: Int,
            borderDp: Float,
            dashed: Boolean,
            tempCol: Int,
            cityCol: Int,
            subtleCol: Int,
            dividerCol: Int,
            accentBg: Int,
            accentTxt: Int,
            onBack: () -> Unit
        ) {
            cardHolder.removeAllViews()
            val savedPkg = sp.getString("weather_preferred_pkg", "") ?: ""
            var selectedIdx = apps.indexOfFirst { it.id == savedPkg }.let { if (it >= 0) it else 0 }

            val card = LinearLayout(context)
            card.orientation = LinearLayout.VERTICAL
            card.isClickable = true
            card.setOnClickListener { /* keep open */ }
            val bg = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(bgStart, bgEnd))
            bg.cornerRadius = dp(context, 22).toFloat()
            val strokePx = max(2, dp(context, borderDp.toInt().coerceAtLeast(1)))
            if (dashed) {
                bg.setStroke(strokePx, borderCol, dp(context, 6).toFloat(), dp(context, 4).toFloat())
            } else {
                bg.setStroke(strokePx, borderCol)
            }
            card.background = bg
            card.elevation = dp(context, 16).toFloat()
            card.setPadding(dp(context, 18), dp(context, 16), dp(context, 18), dp(context, 16))

            val titleTv = TextView(context)
            titleTv.text = "Ouvrir avec une app météo"
            titleTv.textSize = 16.5f
            titleTv.setTypeface(null, Typeface.BOLD)
            titleTv.setTextColor(tempCol)
            card.addView(titleTv)

            val subTv = TextView(context)
            subTv.text = "Choisis une application puis appuie sur « Une seule fois » ou « Toujours »."
            subTv.textSize = 11.5f
            subTv.setTextColor(cityCol)
            val sLp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            sLp.setMargins(0, dp(context, 4), 0, dp(context, 12))
            card.addView(subTv, sLp)

            val rowViews = ArrayList<LinearLayout>()
            val checkViews = ArrayList<TextView>()

            fun refreshSelection() {
                for (i in rowViews.indices) {
                    val isSel = i == selectedIdx
                    val rBg = GradientDrawable()
                    rBg.cornerRadius = dp(context, 14).toFloat()
                    rBg.setColor(if (isSel) accentBg else subtleCol)
                    rBg.setStroke(max(1, dp(context, if (isSel) 2 else 1)), if (isSel) borderCol else dividerCol)
                    rowViews[i].background = rBg
                    checkViews[i].text = if (isSel) "●" else "○"
                    checkViews[i].setTextColor(if (isSel) accentTxt else cityCol)
                }
            }

            val scroll = ScrollView(context)
            val listCol = LinearLayout(context)
            listCol.orientation = LinearLayout.VERTICAL
            scroll.addView(listCol)

            for (i in apps.indices) {
                val app = apps[i]
                val row = LinearLayout(context)
                row.orientation = LinearLayout.HORIZONTAL
                row.gravity = Gravity.CENTER_VERTICAL
                row.setPadding(dp(context, 12), dp(context, 10), dp(context, 12), dp(context, 10))
                row.setOnClickListener {
                    selectedIdx = i
                    refreshSelection()
                }

                val iv = ImageView(context)
                if (app.icon != null) {
                    iv.setImageDrawable(app.icon)
                }
                val ivLp = LinearLayout.LayoutParams(dp(context, 34), dp(context, 34))
                ivLp.setMargins(0, 0, dp(context, 12), 0)
                row.addView(iv, ivLp)

                val nameCol = LinearLayout(context)
                nameCol.orientation = LinearLayout.VERTICAL
                val nameTv = TextView(context)
                nameTv.text = app.label
                nameTv.textSize = 14f
                nameTv.setTypeface(null, Typeface.BOLD)
                nameTv.setTextColor(tempCol)
                nameCol.addView(nameTv)
                if (app.id == savedPkg) {
                    val defTv = TextView(context)
                    defTv.text = "Défaut actuel"
                    defTv.textSize = 10.5f
                    defTv.setTextColor(cityCol)
                    nameCol.addView(defTv)
                }
                row.addView(nameCol, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))

                val chk = TextView(context)
                chk.textSize = 16f
                chk.gravity = Gravity.CENTER
                row.addView(chk, LinearLayout.LayoutParams(dp(context, 24), ViewGroup.LayoutParams.WRAP_CONTENT))

                rowViews.add(row)
                checkViews.add(chk)
                val rLp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
                rLp.setMargins(0, dp(context, 3), 0, dp(context, 3))
                listCol.addView(row, rLp)
            }
            refreshSelection()

            val scLp = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                min(dp(context, 250), apps.size * dp(context, 62))
            )
            card.addView(scroll, scLp)

            // Action row: "Une seule fois" / "Toujours" (native Android resolver style)
            val btnRow = LinearLayout(context)
            btnRow.orientation = LinearLayout.HORIZONTAL
            val bRowLp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            bRowLp.setMargins(0, dp(context, 14), 0, 0)

            val onceBtn = TextView(context)
            onceBtn.text = "Une seule fois"
            onceBtn.textSize = 13.5f
            onceBtn.setTypeface(null, Typeface.BOLD)
            onceBtn.gravity = Gravity.CENTER
            onceBtn.setTextColor(tempCol)
            onceBtn.setPadding(dp(context, 8), dp(context, 11), dp(context, 8), dp(context, 11))
            val onceBg = GradientDrawable()
            onceBg.cornerRadius = dp(context, 12).toFloat()
            onceBg.setColor(subtleCol)
            onceBg.setStroke(max(1, dp(context, 1)), dividerCol)
            onceBtn.background = onceBg
            onceBtn.setOnClickListener {
                val chosen = apps.getOrNull(selectedIdx) ?: return@setOnClickListener
                launchWeatherOption(context, chosen, false)
                onClose()
            }
            val onceLp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            onceLp.setMargins(0, 0, dp(context, 6), 0)
            btnRow.addView(onceBtn, onceLp)

            val alwaysBtn = TextView(context)
            alwaysBtn.text = "Toujours"
            alwaysBtn.textSize = 13.5f
            alwaysBtn.setTypeface(null, Typeface.BOLD)
            alwaysBtn.gravity = Gravity.CENTER
            alwaysBtn.setTextColor(Color.WHITE)
            alwaysBtn.setPadding(dp(context, 8), dp(context, 11), dp(context, 8), dp(context, 11))
            val alwaysBg = GradientDrawable()
            alwaysBg.cornerRadius = dp(context, 12).toFloat()
            alwaysBg.setColor(Color.rgb(2, 132, 199))
            alwaysBtn.background = alwaysBg
            alwaysBtn.setOnClickListener {
                val chosen = apps.getOrNull(selectedIdx) ?: return@setOnClickListener
                launchWeatherOption(context, chosen, true)
                Toast.makeText(context, "${chosen.label} définie par défaut", Toast.LENGTH_SHORT).show()
                onClose()
            }
            val alwaysLp = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            alwaysLp.setMargins(dp(context, 6), 0, 0, 0)
            btnRow.addView(alwaysBtn, alwaysLp)

            card.addView(btnRow, bRowLp)

            val cancelTv = TextView(context)
            cancelTv.text = "← Retour aux prévisions"
            cancelTv.textSize = 11.5f
            cancelTv.gravity = Gravity.CENTER
            cancelTv.setTextColor(cityCol)
            cancelTv.setPadding(dp(context, 6), dp(context, 10), dp(context, 6), dp(context, 2))
            cancelTv.setOnClickListener { onBack() }
            card.addView(cancelTv)

            val cardLp = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
            cardHolder.addView(card, cardLp)
        }

        fun populate() {
            cardHolder.removeAllViews()

            val st = sp.getInt("weather_thermo_style", 4).coerceIn(0, 9)
            val isLight = st == 6 || st == 7 || st == 8
            val bgStart: Int
            val bgEnd: Int
            val borderCol: Int
            val borderDp: Float
            val tempCol: Int
            val cityCol: Int
            var dashed = false
            when (st) {
                1 -> { bgStart = Color.argb(238, 140, 200, 240); bgEnd = Color.argb(246, 26, 58, 104); borderCol = Color.rgb(224, 242, 254); borderDp = 1.5f; tempCol = Color.rgb(240, 249, 255); cityCol = Color.rgb(186, 230, 253) }
                2 -> { bgStart = Color.rgb(92, 58, 33); bgEnd = Color.rgb(59, 35, 20); borderCol = Color.rgb(200, 155, 84); borderDp = 2.0f; tempCol = Color.rgb(252, 232, 184); cityCol = Color.rgb(229, 198, 154) }
                3 -> { bgStart = Color.argb(248, 153, 27, 27); bgEnd = Color.argb(250, 92, 16, 26); borderCol = Color.rgb(253, 224, 71); borderDp = 1.6f; tempCol = Color.rgb(254, 243, 199); cityCol = Color.rgb(254, 202, 202) }
                4 -> { bgStart = Color.argb(248, 15, 23, 52); bgEnd = Color.argb(248, 28, 18, 56); borderCol = Color.rgb(56, 189, 248); borderDp = 1.5f; tempCol = Color.rgb(125, 211, 252); cityCol = Color.rgb(196, 181, 253) }
                5 -> { bgStart = Color.argb(248, 94, 48, 30); bgEnd = Color.argb(250, 56, 26, 18); borderCol = Color.rgb(244, 162, 97); borderDp = 1.6f; tempCol = Color.rgb(254, 215, 170); cityCol = Color.rgb(232, 184, 150) }
                6 -> { bgStart = Color.argb(250, 255, 255, 255); bgEnd = Color.argb(248, 226, 238, 248); borderCol = Color.rgb(148, 163, 184); borderDp = 1.4f; tempCol = Color.rgb(15, 23, 42); cityCol = Color.rgb(71, 85, 105) }
                7 -> { bgStart = Color.argb(250, 255, 248, 246); bgEnd = Color.argb(248, 254, 226, 226); borderCol = Color.rgb(220, 38, 38); borderDp = 2.2f; tempCol = Color.rgb(153, 27, 27); cityCol = Color.rgb(127, 29, 29); dashed = true }
                8 -> { bgStart = Color.rgb(245, 236, 215); bgEnd = Color.rgb(227, 210, 174); borderCol = Color.rgb(154, 123, 62); borderDp = 2.0f; tempCol = Color.rgb(59, 40, 16); cityCol = Color.rgb(107, 79, 43) }
                9 -> { bgStart = Color.argb(246, 14, 58, 56); bgEnd = Color.argb(246, 76, 29, 94); borderCol = Color.rgb(52, 245, 184); borderDp = 1.6f; tempCol = Color.rgb(110, 231, 183); cityCol = Color.rgb(245, 208, 254) }
                else -> { bgStart = Color.argb(246, 16, 46, 38); bgEnd = Color.argb(248, 10, 28, 28); borderCol = Color.argb(175, 255, 217, 125); borderDp = 1.5f; tempCol = Color.rgb(255, 227, 154); cityCol = Color.rgb(203, 224, 216) }
            }

            val subtleCol = if (isLight) Color.argb(18, 15, 23, 42) else Color.argb(24, 255, 255, 255)
            val dividerCol = if (isLight) Color.argb(32, 15, 23, 42) else Color.argb(34, 255, 255, 255)
            val trackCol = if (isLight) Color.argb(38, 15, 23, 42) else Color.argb(46, 255, 255, 255)
            val badgeBg = if (isLight) Color.argb(38, 2, 132, 199) else Color.argb(52, 56, 189, 248)
            val badgeTxt = if (isLight) Color.rgb(3, 105, 161) else Color.rgb(125, 211, 252)

            fun triggerOpenWeather(forceChooser: Boolean) {
                openPreferredOrPick(
                    context = context,
                    forceChooser = forceChooser,
                    onShowChooser = { apps ->
                        showWeatherAppChooser(
                            apps = apps,
                            bgStart = bgStart,
                            bgEnd = bgEnd,
                            borderCol = borderCol,
                            borderDp = borderDp,
                            dashed = dashed,
                            tempCol = tempCol,
                            cityCol = cityCol,
                            subtleCol = subtleCol,
                            dividerCol = dividerCol,
                            accentBg = badgeBg,
                            accentTxt = badgeTxt,
                            onBack = { populate() }
                        )
                    },
                    onLaunched = { onClose() }
                )
            }

            val city = sp.getString("weather_city", "") ?: ""
            val unit = sp.getInt("weather_unit", 0)
            val tempC = sp.getFloat("weather_temp_c", 0f)
            val appC = sp.getFloat("weather_apparent_c", tempC)
            val code = sp.getInt("weather_code", 3)
            val cond = sp.getString("weather_condition", "cloudy") ?: "cloudy"
            val wind = sp.getFloat("weather_wind", 0f)
            val isDay = sp.getBoolean("weather_is_day", true)
            val source = sp.getString("weather_source", "Météo-France") ?: "Météo-France"
            val fetchedMs = sp.getLong("weather_fetched_ms", 0L)
            val fJson = sp.getString("weather_forecast_json", "") ?: ""
            val days = parseForecast(fJson, code, tempC)

            val card = LinearLayout(context)
            card.orientation = LinearLayout.VERTICAL
            card.isClickable = true
            card.setOnClickListener { /* keep popup open when tapping inside */ }
            val bg = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(bgStart, bgEnd))
            bg.cornerRadius = dp(context, 22).toFloat()
            val strokePx = max(2, dp(context, borderDp.toInt().coerceAtLeast(1)))
            if (dashed) {
                bg.setStroke(strokePx, borderCol, dp(context, 6).toFloat(), dp(context, 4).toFloat())
            } else {
                bg.setStroke(strokePx, borderCol)
            }
            card.background = bg
            card.elevation = dp(context, 16).toFloat()

            // Header row
            val header = LinearLayout(context)
            header.orientation = LinearLayout.HORIZONTAL
            header.gravity = Gravity.CENTER_VERTICAL
            header.setPadding(dp(context, 18), dp(context, 16), dp(context, 16), dp(context, 12))

            val heroIcon = AnimatedWeatherIconView(context, cond, isDay, wind)
            val heroLp = LinearLayout.LayoutParams(dp(context, 42), dp(context, 42))
            heroLp.setMargins(0, 0, dp(context, 10), 0)
            header.addView(heroIcon, heroLp)

            val titleCol = LinearLayout(context)
            titleCol.orientation = LinearLayout.VERTICAL
            val titleTv = TextView(context)
            titleTv.text = if (city.isEmpty()) "Ma ville" else city
            titleTv.textSize = 17f
            titleTv.setTypeface(null, Typeface.BOLD)
            titleTv.setTextColor(tempCol)
            titleTv.maxLines = 1
            titleCol.addView(titleTv)

            val cal = Calendar.getInstance()
            if (fetchedMs > 0L) cal.timeInMillis = fetchedMs
            val hh = cal.get(Calendar.HOUR_OF_DAY).toString().padStart(2, '0')
            val mm = cal.get(Calendar.MINUTE).toString().padStart(2, '0')
            val subTv = TextView(context)
            subTv.text = "${labelFor(code)} · $hh:$mm · $source"
            subTv.textSize = 11.5f
            subTv.setTextColor(cityCol)
            titleCol.addView(subTv)
            header.addView(titleCol, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))

            val refreshBtn = TextView(context)
            refreshBtn.text = if (refreshing) "…" else "↻"
            refreshBtn.textSize = 18f
            refreshBtn.gravity = Gravity.CENTER
            refreshBtn.setTypeface(null, Typeface.BOLD)
            refreshBtn.setTextColor(tempCol)
            val rbBg = GradientDrawable()
            rbBg.shape = GradientDrawable.OVAL
            rbBg.setColor(subtleCol)
            rbBg.setStroke(max(1, dp(context, 1)), dividerCol)
            refreshBtn.background = rbBg
            val rbSize = dp(context, 34)
            refreshBtn.setOnClickListener {
                if (!refreshing) {
                    refreshing = true
                    populate()
                    fetchWeatherAndSave(context) { ok ->
                        refreshing = false
                        populate()
                        if (ok) {
                            onWeatherUpdated()
                        } else {
                            Toast.makeText(context, "Actualisation impossible.", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
            }
            header.addView(refreshBtn, LinearLayout.LayoutParams(rbSize, rbSize))
            card.addView(header)

            // Snapshot bar
            val snapBar = LinearLayout(context)
            snapBar.orientation = LinearLayout.HORIZONTAL
            snapBar.gravity = Gravity.CENTER_VERTICAL
            snapBar.setBackgroundColor(subtleCol)
            snapBar.setPadding(dp(context, 18), dp(context, 10), dp(context, 18), dp(context, 10))
            val bigTemp = TextView(context)
            bigTemp.text = formatTemp(tempC, unit)
            bigTemp.textSize = 20f
            bigTemp.setTypeface(null, Typeface.BOLD)
            bigTemp.setTextColor(tempCol)
            snapBar.addView(bigTemp, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))

            val windInt = (wind + 0.5f).toInt()
            val statsTv = TextView(context)
            statsTv.text = "Ressenti ${formatTemp(appC, unit)} · 💨 $windInt km/h"
            statsTv.textSize = 11.5f
            statsTv.setTextColor(cityCol)
            snapBar.addView(statsTv)
            val divLine = View(context)
            divLine.setBackgroundColor(dividerCol)
            card.addView(divLine, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, max(1, dp(context, 1))))
            card.addView(snapBar)

            // 4-day list
            val listBox = LinearLayout(context)
            listBox.orientation = LinearLayout.VERTICAL
            listBox.setPadding(dp(context, 14), dp(context, 12), dp(context, 14), dp(context, 12))

            val secLbl = TextView(context)
            secLbl.text = "PRÉVISIONS SUR 4 JOURS"
            secLbl.textSize = 10f
            secLbl.setTypeface(null, Typeface.BOLD)
            secLbl.setTextColor(cityCol)
            secLbl.setPadding(dp(context, 4), 0, dp(context, 4), dp(context, 6))
            listBox.addView(secLbl)

            if (days.isEmpty()) {
                val emptyTv = TextView(context)
                emptyTv.text = if (refreshing) "Chargement des prévisions..." else "Appuie sur ↻ pour charger les 4 jours."
                emptyTv.textSize = 12.5f
                emptyTv.gravity = Gravity.CENTER
                emptyTv.setTextColor(cityCol)
                emptyTv.setPadding(dp(context, 10), dp(context, 18), dp(context, 10), dp(context, 18))
                listBox.addView(emptyTv)
            } else {
                var allMin = days[0].tempMin
                var allMax = days[0].tempMax
                for (d in days) {
                    if (d.tempMin < allMin) allMin = d.tempMin
                    if (d.tempMax > allMax) allMax = d.tempMax
                }
                val span = max(1f, allMax - allMin)

                for (i in days.indices) {
                    val day = days[i]
                    val row = LinearLayout(context)
                    row.orientation = LinearLayout.HORIZONTAL
                    row.gravity = Gravity.CENTER_VERTICAL
                    row.setPadding(dp(context, 10), dp(context, 9), dp(context, 8), dp(context, 9))
                    if (i == 0) {
                        val rBg = GradientDrawable()
                        rBg.cornerRadius = dp(context, 12).toFloat()
                        rBg.setColor(subtleCol)
                        rBg.setStroke(max(1, dp(context, 1)), dividerCol)
                        row.background = rBg
                    }
                    // Tap: open preferred weather app (or show chooser with "Une seule fois" / "Toujours")
                    row.setOnClickListener { triggerOpenWeather(false) }
                    // Long-press: always re-open the weather app chooser to change default
                    row.setOnLongClickListener {
                        triggerOpenWeather(true)
                        true
                    }

                    val nameBox = LinearLayout(context)
                    nameBox.orientation = LinearLayout.VERTICAL
                    val dTv = TextView(context)
                    dTv.text = dayLabel(day.date, i)
                    dTv.textSize = 12.5f
                    dTv.setTypeface(null, Typeface.BOLD)
                    dTv.setTextColor(tempCol)
                    nameBox.addView(dTv)

                    val cTv = TextView(context)
                    cTv.text = labelFor(day.code)
                    cTv.textSize = 10f
                    cTv.setTextColor(cityCol)
                    cTv.maxLines = 1
                    nameBox.addView(cTv)
                    row.addView(nameBox, LinearLayout.LayoutParams(dp(context, 84), ViewGroup.LayoutParams.WRAP_CONTENT))

                    val iconView = AnimatedWeatherIconView(context, day.cond, true, day.windMax)
                    row.addView(iconView, LinearLayout.LayoutParams(dp(context, 28), dp(context, 28)))

                    val badgeSlot = FrameLayout(context)
                    if (day.precipSumMm >= 0.1f || day.precipProb >= 10) {
                        val bTv = TextView(context)
                        if (day.precipSumMm >= 0.1f) {
                            val tenths = (day.precipSumMm * 10f + 0.5f).toInt()
                            bTv.text = "${tenths / 10},${tenths % 10}mm"
                            bTv.textSize = 8.8f
                        } else {
                            bTv.text = "${day.precipProb}%"
                            bTv.textSize = 9.2f
                        }
                        bTv.setTypeface(null, Typeface.BOLD)
                        bTv.setTextColor(badgeTxt)
                        bTv.gravity = Gravity.CENTER
                        bTv.setPadding(dp(context, 5), dp(context, 2), dp(context, 5), dp(context, 2))
                        val bBg = GradientDrawable()
                        bBg.cornerRadius = dp(context, 10).toFloat()
                        bBg.setColor(badgeBg)
                        bTv.background = bBg
                        badgeSlot.addView(bTv, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
                    }
                    row.addView(badgeSlot, LinearLayout.LayoutParams(dp(context, 42), ViewGroup.LayoutParams.WRAP_CONTENT))

                    val minTv = TextView(context)
                    minTv.text = formatTemp(day.tempMin, unit)
                    minTv.textSize = 11f
                    minTv.gravity = Gravity.END
                    minTv.setTextColor(cityCol)
                    row.addView(minTv, LinearLayout.LayoutParams(dp(context, 28), ViewGroup.LayoutParams.WRAP_CONTENT))

                    // Range bar
                    val barWrap = FrameLayout(context)
                    val track = View(context)
                    val tBg = GradientDrawable()
                    tBg.cornerRadius = dp(context, 4).toFloat()
                    tBg.setColor(trackCol)
                    track.background = tBg
                    barWrap.addView(track, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(context, 6), Gravity.CENTER_VERTICAL))

                    val fStart = ((day.tempMin - allMin) / span).coerceIn(0f, 0.85f)
                    val fEnd = ((day.tempMax - allMin) / span).coerceIn(fStart + 0.14f, 1f)
                    val avg = (day.tempMin + day.tempMax) * 0.5f
                    val colA: Int
                    val colB: Int
                    when {
                        avg <= 0f -> { colA = Color.rgb(96, 165, 250); colB = Color.rgb(56, 189, 248) }
                        avg <= 10f -> { colA = Color.rgb(56, 189, 248); colB = Color.rgb(52, 211, 153) }
                        avg <= 20f -> { colA = Color.rgb(52, 211, 153); colB = Color.rgb(251, 191, 36) }
                        else -> { colA = Color.rgb(251, 191, 36); colB = Color.rgb(251, 113, 133) }
                    }
                    val fillRow = LinearLayout(context)
                    fillRow.orientation = LinearLayout.HORIZONTAL
                    val spacerL = View(context)
                    val fill = View(context)
                    val fBg = GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, intArrayOf(colA, colB))
                    fBg.cornerRadius = dp(context, 4).toFloat()
                    fill.background = fBg
                    val spacerR = View(context)
                    if (fStart > 0.001f) fillRow.addView(spacerL, LinearLayout.LayoutParams(0, dp(context, 6), fStart))
                    fillRow.addView(fill, LinearLayout.LayoutParams(0, dp(context, 6), (fEnd - fStart).coerceAtLeast(0.12f)))
                    val rem = (1f - fEnd).coerceAtLeast(0f)
                    if (rem > 0.001f) fillRow.addView(spacerR, LinearLayout.LayoutParams(0, dp(context, 6), rem))
                    barWrap.addView(fillRow, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(context, 6), Gravity.CENTER_VERTICAL))

                    val bLp = LinearLayout.LayoutParams(0, dp(context, 14), 1f)
                    bLp.setMargins(dp(context, 6), 0, dp(context, 6), 0)
                    row.addView(barWrap, bLp)

                    val maxTv = TextView(context)
                    maxTv.text = formatTemp(day.tempMax, unit)
                    maxTv.textSize = 11f
                    maxTv.setTypeface(null, Typeface.BOLD)
                    maxTv.setTextColor(tempCol)
                    row.addView(maxTv, LinearLayout.LayoutParams(dp(context, 28), ViewGroup.LayoutParams.WRAP_CONTENT))

                    val chev = TextView(context)
                    chev.text = "›"
                    chev.textSize = 15f
                    chev.gravity = Gravity.END
                    chev.setTextColor(cityCol)
                    chev.alpha = 0.6f
                    row.addView(chev, LinearLayout.LayoutParams(dp(context, 12), ViewGroup.LayoutParams.WRAP_CONTENT))

                    val rLp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
                    rLp.setMargins(0, dp(context, 2), 0, dp(context, 2))
                    listBox.addView(row, rLp)
                }
            }

            val savedLabel = sp.getString("weather_preferred_label", "") ?: ""
            val hintTv = TextView(context)
            hintTv.text = if (savedLabel.isNotEmpty()) {
                "Touche un jour pour ouvrir $savedLabel · Appui long pour changer d'app"
            } else {
                "Touche un jour pour choisir/ouvrir ton app météo · Touche le fond pour fermer"
            }
            hintTv.textSize = 9.8f
            hintTv.gravity = Gravity.CENTER
            hintTv.setTextColor(cityCol)
            hintTv.alpha = 0.76f
            hintTv.setPadding(dp(context, 4), dp(context, 8), dp(context, 4), dp(context, 2))
            if (savedLabel.isNotEmpty()) {
                hintTv.setOnClickListener { triggerOpenWeather(true) }
            }
            listBox.addView(hintTv)

            card.addView(listBox)
            val cardLp = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
            cardHolder.addView(card, cardLp)
        }

        populate()

        // If forecast is missing or stale according to user setting, auto-refresh live inside popup
        val refreshIdx = sp.getInt("weather_refresh_idx", 0).coerceIn(0, refreshMinutes.lastIndex)
        val intervalMin = refreshMinutes[refreshIdx]
        val fetched = sp.getLong("weather_fetched_ms", 0L)
        val missingForecast = (sp.getString("weather_forecast_json", "") ?: "").isEmpty()
        val stale = intervalMin > 0 && (System.currentTimeMillis() - fetched >= intervalMin * 60_000L)
        if (missingForecast || stale) {
            refreshing = true
            populate()
            fetchWeatherAndSave(context) { ok ->
                refreshing = false
                populate()
                if (ok) onWeatherUpdated()
            }
        }

        return root
    }

    private fun drawCloudPuff(
        c: Canvas,
        p: Paint,
        rect: RectF,
        cx: Float,
        cy: Float,
        scale: Float,
        topCol: Int,
        botCol: Int,
        strokeCol: Int
    ) {
        val w = 22f * scale
        val h = 11f * scale
        val topY = cy - h * 0.62f
        val botY = cy + h * 0.42f
        p.style = Paint.Style.FILL
        p.shader = LinearGradient(cx, topY, cx, botY, topCol, botCol, Shader.TileMode.CLAMP)
        // Base rounded pill
        rect.set(cx - w * 0.5f, cy - h * 0.14f, cx + w * 0.5f, botY)
        c.drawRoundRect(rect, h * 0.34f, h * 0.34f, p)
        // Fluffy top puffs
        c.drawCircle(cx - w * 0.2f, cy - h * 0.12f, h * 0.46f, p)
        c.drawCircle(cx + w * 0.08f, cy - h * 0.26f, h * 0.54f, p)
        c.drawCircle(cx + w * 0.31f, cy - h * 0.06f, h * 0.38f, p)
        p.shader = null
        // Subtle lower rim highlight for crisp readability on light & dark cards
        p.style = Paint.Style.STROKE
        p.strokeWidth = max(0.6f, 0.7f * scale)
        p.color = strokeCol
        c.drawLine(cx - w * 0.36f, botY - 0.5f * scale, cx + w * 0.36f, botY - 0.5f * scale, p)
    }

    private fun drawSunGlyph(
        c: Canvas,
        p: Paint,
        cx: Float,
        cy: Float,
        u: Float,
        coreR: Float,
        rayStart: Float,
        rayLen: Float,
        timeSec: Float
    ) {
        val pulse = 0.5f + 0.5f * sin(timeSec * 2.4f)
        p.style = Paint.Style.FILL
        p.shader = null
        p.color = Color.argb((42f + 46f * pulse).toInt().coerceIn(0, 120), 253, 224, 71)
        c.drawCircle(cx, cy, coreR * (1.38f + 0.14f * pulse), p)

        // 8 rotating rays
        p.style = Paint.Style.STROKE
        p.strokeCap = Paint.Cap.ROUND
        p.strokeWidth = max(1.2f, 2.1f * u)
        p.color = Color.rgb(251, 191, 36)
        val rot = timeSec * 0.48f
        for (i in 0 until 8) {
            val ang = rot + i * (PI.toFloat() / 4f)
            val dx = cos(ang)
            val dy = sin(ang)
            val rEnd = rayStart + rayLen * (0.9f + 0.14f * sin(timeSec * 3.1f + i))
            c.drawLine(cx + dx * rayStart, cy + dy * rayStart, cx + dx * rEnd, cy + dy * rEnd, p)
        }

        // Core sun disc
        p.style = Paint.Style.FILL
        p.shader = LinearGradient(
            cx - coreR, cy - coreR, cx + coreR, cy + coreR,
            Color.rgb(254, 240, 138), Color.rgb(245, 158, 11), Shader.TileMode.CLAMP
        )
        c.drawCircle(cx, cy, coreR, p)
        p.shader = null
    }

    private fun drawMoonGlyph(
        c: Canvas,
        p: Paint,
        path: Path,
        cx: Float,
        cy: Float,
        u: Float,
        radius: Float,
        timeSec: Float
    ) {
        c.save()
        c.rotate(sin(timeSec * 1.3f) * 6f, cx, cy)
        // Soft lunar glow
        p.style = Paint.Style.FILL
        p.shader = null
        p.color = Color.argb(40, 226, 232, 240)
        c.drawCircle(cx, cy, radius * 1.32f, p)
        // Crisp crescent via offscreen layer cutout (zero arc-seam artifacts)
        val layerPad = radius * 1.35f
        val sc = c.saveLayer(cx - layerPad, cy - layerPad, cx + layerPad, cy + layerPad, null)
        p.shader = LinearGradient(
            cx - radius, cy - radius, cx + radius, cy + radius,
            Color.rgb(248, 250, 252), Color.rgb(148, 163, 184), Shader.TileMode.CLAMP
        )
        c.drawCircle(cx, cy, radius, p)
        p.shader = null
        val prevXf = p.xfermode
        p.xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OUT)
        p.color = Color.WHITE
        c.drawCircle(cx + radius * 0.44f, cy - radius * 0.18f, radius * 0.84f, p)
        p.xfermode = prevXf
        c.restoreToCount(sc)
        c.restore()

        // Twinkling stars
        val tw1 = 0.28f + 0.72f * (0.5f + 0.5f * sin(timeSec * 2.8f))
        val tw2 = 0.25f + 0.75f * (0.5f + 0.5f * sin(timeSec * 3.4f + 1.8f))
        val tw3 = 0.22f + 0.78f * (0.5f + 0.5f * sin(timeSec * 2.5f + 3.4f))
        p.style = Paint.Style.FILL
        p.color = Color.argb((tw1 * 255f).toInt(), 254, 240, 138)
        c.drawCircle(cx + radius * 0.92f, cy - radius * 0.58f, max(0.8f, 1.35f * u), p)
        p.color = Color.argb((tw2 * 255f).toInt(), 224, 242, 254)
        c.drawCircle(cx + radius * 1.18f, cy + radius * 0.08f, max(0.65f, 1.0f * u), p)
        p.color = Color.argb((tw3 * 255f).toInt(), 254, 249, 195)
        c.drawCircle(cx + radius * 0.48f, cy - radius * 0.95f, max(0.6f, 0.9f * u), p)
    }

    private fun drawWindGusts(
        c: Canvas,
        p: Paint,
        path: Path,
        cx: Float,
        cy: Float,
        u: Float,
        timeSec: Float
    ) {
        p.style = Paint.Style.STROKE
        p.strokeCap = Paint.Cap.ROUND
        p.strokeWidth = max(1.0f, 1.65f * u)
        for (i in 0 until 2) {
            val ph = (timeSec * 0.65f + i * 0.5f) % 1f
            val alpha = (sin(ph * PI.toFloat()) * 225f).toInt().coerceIn(0, 225)
            val dx = (ph - 0.5f) * 10f * u
            val y = cy + (if (i == 0) 6.5f else 11.2f) * u
            val xStart = cx - (if (i == 0) 11f else 8f) * u + dx
            val xEnd = cx + (if (i == 0) 3.5f else 8f) * u + dx
            val curl = if (i == 0) -3.4f * u else 3.2f * u
            path.reset()
            path.moveTo(xStart, y)
            path.lineTo(xEnd, y)
            path.quadTo(xEnd + 3.2f * u, y, xEnd + 2.2f * u, y + curl)
            p.color = Color.argb(alpha, 186, 230, 253)
            c.drawPath(path, p)
        }
    }

    fun drawAnimatedIcon(
        c: Canvas,
        cx: Float,
        cy: Float,
        sizePx: Float,
        cond: String,
        isDay: Boolean,
        windKmh: Float,
        timeSec: Float,
        paint: Paint,
        path: Path,
        rect: RectF
    ) {
        val u = sizePx / 36f
        val isWindy = windKmh >= 22f
        val savedStyle = paint.style
        val savedStroke = paint.strokeWidth
        val savedColor = paint.color
        val savedCap = paint.strokeCap
        val savedJoin = paint.strokeJoin
        val savedShader = paint.shader
        val savedFilter = paint.colorFilter
        paint.colorFilter = null
        paint.shader = null
        paint.isAntiAlias = true

        when (cond) {
            "clear" -> {
                if (isDay) {
                    drawSunGlyph(c, paint, cx, cy, u, 7.1f * u, 10.0f * u, 4.6f * u, timeSec)
                } else {
                    drawMoonGlyph(c, paint, path, cx - 1.5f * u, cy + 0.5f * u, u, 9.2f * u, timeSec)
                }
            }
            "partly_cloudy" -> {
                if (isDay) {
                    drawSunGlyph(c, paint, cx + 5.6f * u, cy - 5.2f * u, u, 5.2f * u, 7.2f * u, 3.3f * u, timeSec)
                } else {
                    drawMoonGlyph(c, paint, path, cx + 4.8f * u, cy - 5.6f * u, u * 0.78f, 6.2f * u, timeSec)
                }
                val drift = if (isWindy) sin(timeSec * 3.8f) * 2.8f * u else sin(timeSec * 1.6f) * 1.4f * u
                drawCloudPuff(
                    c, paint, rect,
                    cx - 1.8f * u + drift, cy + 3.2f * u, u * 0.96f,
                    Color.rgb(255, 255, 255), Color.rgb(203, 213, 225), Color.argb(95, 148, 163, 184)
                )
                if (isWindy) drawWindGusts(c, paint, path, cx, cy, u, timeSec)
            }
            "cloudy" -> {
                val driftB = if (isWindy) sin(timeSec * 3.6f + 0.8f) * 2.8f * u else sin(timeSec * 1.25f + 1.2f) * 1.5f * u
                val driftF = if (isWindy) sin(timeSec * 4.2f) * 3.1f * u else sin(timeSec * 1.65f) * 1.4f * u
                drawCloudPuff(
                    c, paint, rect,
                    cx + 3.0f * u + driftB, cy - 2.6f * u, u * 0.78f,
                    Color.rgb(226, 232, 240), Color.rgb(148, 163, 184), Color.argb(80, 100, 116, 139)
                )
                drawCloudPuff(
                    c, paint, rect,
                    cx - 1.6f * u + driftF, cy + 2.8f * u, u * 1.0f,
                    Color.rgb(255, 255, 255), Color.rgb(203, 213, 225), Color.argb(95, 148, 163, 184)
                )
                if (isWindy) drawWindGusts(c, paint, path, cx, cy, u, timeSec)
            }
            "fog" -> {
                val drift = sin(timeSec * 1.15f) * 1.6f * u
                drawCloudPuff(
                    c, paint, rect,
                    cx + drift, cy - 3.6f * u, u * 0.98f,
                    Color.rgb(226, 232, 240), Color.rgb(148, 163, 184), Color.argb(70, 100, 116, 139)
                )
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                for (i in 0 until 3) {
                    val ph = timeSec * (1.45f + i * 0.25f) + i * 2.1f
                    val dx = sin(ph) * 2.8f * u
                    val alpha = (135f + 95f * (0.5f + 0.5f * cos(ph))).toInt().coerceIn(80, 235)
                    val y = cy + (4.5f + i * 4.1f) * u
                    val halfW = (11.5f - i * 1.5f) * u
                    paint.strokeWidth = max(1.2f, (2.2f - i * 0.2f) * u)
                    paint.color = Color.argb(alpha, 226 - i * 22, 232 - i * 18, 240 - i * 14)
                    c.drawLine(cx - halfW + dx, y, cx + halfW + dx, y, paint)
                }
            }
            "rain" -> {
                val drift = if (isWindy) sin(timeSec * 3.8f) * 2.5f * u else sin(timeSec * 1.3f) * 1.1f * u
                // Animated falling diagonal rain streaks
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = max(1.1f, 2.0f * u)
                for (i in 0 until 4) {
                    val ph = (timeSec * 1.15f + i * 0.27f) % 1f
                    val alpha = (sin(ph * PI.toFloat()) * 255f).toInt().coerceIn(0, 255)
                    val baseX = cx + (-6.8f + i * 4.6f) * u
                    val startX = baseX - ph * 3.6f * u
                    val startY = cy + (2.5f + ph * 9.5f) * u
                    paint.color = Color.argb(alpha, 56, 189, 248)
                    c.drawLine(startX, startY, startX - 1.7f * u, startY + 4.4f * u, paint)
                }
                drawCloudPuff(
                    c, paint, rect,
                    cx + drift, cy - 1.2f * u, u * 1.02f,
                    Color.rgb(226, 232, 240), Color.rgb(148, 163, 184), Color.argb(95, 100, 116, 139)
                )
            }
            "snow" -> {
                val drift = if (isWindy) sin(timeSec * 3.6f) * 2.4f * u else sin(timeSec * 1.2f) * 1.1f * u
                // Gently swaying falling snowflakes
                paint.style = Paint.Style.FILL
                for (i in 0 until 4) {
                    val ph = (timeSec * 0.48f + i * 0.29f) % 1f
                    val alpha = (sin(ph * PI.toFloat()) * 255f).toInt().coerceIn(0, 255)
                    val fx = cx + (-7.2f + i * 4.9f) * u + sin(ph * 6.28f + i * 1.6f) * 2.0f * u
                    val fy = cy + (3.2f + ph * 10.2f) * u
                    val r = max(1.0f, (if (i % 2 == 0) 1.75f else 1.45f) * u)
                    paint.color = Color.argb(alpha, 224, 242, 254)
                    c.drawCircle(fx, fy, r, paint)
                }
                drawCloudPuff(
                    c, paint, rect,
                    cx + drift, cy - 1.4f * u, u * 1.02f,
                    Color.rgb(255, 255, 255), Color.rgb(203, 213, 225), Color.argb(105, 148, 163, 184)
                )
            }
            "storm" -> {
                val flashPhase = timeSec % 2.6f
                val flash = when {
                    flashPhase in 1.56f..1.66f -> 1f
                    flashPhase in 1.74f..1.84f -> 0.85f
                    else -> 0f
                }
                val shake = if (flash > 0f) 0.8f * u else sin(timeSec * 1.7f) * 0.9f * u
                // Side rain droplets
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = max(1.0f, 1.8f * u)
                for (i in 0 until 2) {
                    val ph = (timeSec * 1.35f + i * 0.52f) % 1f
                    val alpha = (sin(ph * PI.toFloat()) * 235f).toInt().coerceIn(0, 235)
                    val bx = cx + (if (i == 0) -7.4f else 7.6f) * u - ph * 3.0f * u
                    val by = cy + (3.2f + ph * 8.6f) * u
                    paint.color = Color.argb(alpha, 96, 165, 250)
                    c.drawLine(bx, by, bx - 1.5f * u, by + 4.1f * u, paint)
                }
                // Dark cloud (briefly lights up during lightning flash!)
                val topC = if (flash > 0f) Color.rgb(186, 198, 214) else Color.rgb(100, 116, 139)
                val botC = if (flash > 0f) Color.rgb(100, 116, 139) else Color.rgb(51, 65, 85)
                drawCloudPuff(
                    c, paint, rect,
                    cx + shake, cy - 1.6f * u, u * 1.04f,
                    topC, botC, Color.argb(120, 15, 23, 42)
                )
                // Jagged lightning bolt with flash glow
                path.reset()
                path.moveTo(cx + 0.6f * u, cy + 0.8f * u)
                path.lineTo(cx - 3.6f * u, cy + 7.4f * u)
                path.lineTo(cx - 0.3f * u, cy + 7.4f * u)
                path.lineTo(cx - 1.8f * u, cy + 14.0f * u)
                path.lineTo(cx + 4.1f * u, cy + 5.8f * u)
                path.lineTo(cx + 0.7f * u, cy + 5.8f * u)
                path.close()
                if (flash > 0f) {
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((flash * 145f).toInt(), 253, 224, 71)
                    c.drawCircle(cx, cy + 7.2f * u, 6.8f * u, paint)
                }
                paint.style = Paint.Style.FILL
                paint.color = if (flash > 0f) Color.rgb(254, 249, 195) else Color.argb(120, 250, 204, 21)
                c.drawPath(path, paint)
            }
            else -> {
                drawCloudPuff(
                    c, paint, rect,
                    cx + sin(timeSec * 1.5f) * 1.3f * u, cy + 0.6f * u, u * 0.98f,
                    Color.rgb(255, 255, 255), Color.rgb(203, 213, 225), Color.argb(95, 148, 163, 184)
                )
            }
        }

        paint.style = savedStyle
        paint.strokeWidth = savedStroke
        paint.color = savedColor
        paint.strokeCap = savedCap
        paint.strokeJoin = savedJoin
        paint.shader = savedShader
        paint.colorFilter = savedFilter
    }
}

class AnimatedWeatherIconView(
    context: Context,
    private val cond: String,
    private val isDay: Boolean,
    private val windKmh: Float = 0f
) : View(context) {
    private val iconPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val iconPath = Path()
    private val iconRect = RectF()
    private var attached = false

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        attached = true
        postInvalidateOnAnimation()
    }

    override fun onDetachedFromWindow() {
        attached = false
        super.onDetachedFromWindow()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val size = min(width, height).toFloat()
        if (size <= 2f) return
        val tSec = SystemClock.uptimeMillis() / 1000f
        WeatherPopupHelper.drawAnimatedIcon(
            c = canvas,
            cx = width * 0.5f,
            cy = height * 0.5f,
            sizePx = size,
            cond = cond,
            isDay = isDay,
            windKmh = windKmh,
            timeSec = tSec,
            paint = iconPaint,
            path = iconPath,
            rect = iconRect
        )
        if (attached) {
            postInvalidateOnAnimation()
        }
    }
}

class WeatherPopupActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestWindowFeature(Window.FEATURE_NO_TITLE)
        window.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        val popup = WeatherPopupHelper.buildPopupView(
            context = this,
            onClose = {
                finish()
                overridePendingTransition(0, 0)
            },
            onWeatherUpdated = {
                // Wallpaper reads updated weather_stamp in real time
            }
        )
        setContentView(popup)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        finish()
        overridePendingTransition(0, 0)
    }
}

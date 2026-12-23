package app.cozy.snow

import android.app.WallpaperManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.DashPathEffect
import android.graphics.LightingColorFilter
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.service.wallpaper.WallpaperService
import android.view.Choreographer
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.View
import android.view.WindowManager
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToLong
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

class WeatherCloud(
    var x: Float,
    var y: Float,
    var w: Float,
    var h: Float,
    var spd: Float,
    var seed: Float,
    var layer: Int
)

class WeatherRainDrop(
    var x: Float,
    var y: Float,
    var len: Float,
    var spd: Float,
    var a: Float
)

class WeatherSplash(
    var x: Float,
    var y: Float,
    var maxLife: Float,
    var r: Float
) {
    var life = 0f
}

class WeatherForecastDay(
    val date: String,
    val code: Int,
    val cond: String,
    val tempMin: Float,
    val tempMax: Float,
    val precipProb: Int,
    val precipSumMm: Float = -1f,
    val windMax: Float = 0f
)

class Flake(var x: Float, var y: Float, var r: Float, var vy: Float, var ph: Float) {
    var color: Int = Color.WHITE
    var pvx: Float = 0f
    var pvy: Float = 0f
    var alpha: Int = 200
    var kind: Int = 0
    var rot: Float = 0f
    var spin: Float = 0f
    var flutter: Float = 1f
    var flat: Float = 0.45f
    var depth: Float = 0.5f
    var tumble: Float = 0f
    var tumbleSpd: Float = 1f
    var seed: Float = 0f
}

class Chunk(
    var x: Float, var y: Float, var vx: Float, var vy: Float, var r: Float,
    var powder: Boolean = false, var alpha: Float = 1f, var wisp: Float = 1.6f, var phase: Float = 0f
)

class Shoot(
    var x: Float, var y: Float, var ux: Float, var uy: Float,
    var speed: Float, var len: Float, var maxLife: Float,
    var color: Int = Color.WHITE
) {
    var life: Float = 0f
}

class Puff(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var maxLife: Float, var r: Float, var big: Boolean
) {
    var life: Float = 0f
}

class GiftStyleDef(
    val body: Int,
    val ribbon: Int,
    val patternColor: Int,
    val shape: Int, // 0=cube, 1=wide, 2=tall, 3=hatbox
    val pattern: Int, // 0=solid, 1=stripes, 2=plaid, 3=kraft, 4=stars, 5=polka, 6=snowflakes, 7=chevron
    val hasTag: Boolean,
    val doubleRibbon: Boolean
)

class Gift(var x: Float, var y: Float, var size: Float, var body: Int, var ribbon: Int, var styleIdx: Int = 0) {
    var tx: Float = x
    var vx: Float = 0f
    var vy: Float = 0f
    var rot: Float = 0f
    var vrot: Float = 0f
    var landTilt: Float = 0f
    var snowCap: Float = 0f
    var landed: Boolean = false
    var bounced: Boolean = false
    var pushed: Boolean = false
    var parachute: Boolean = false
    var golden: Boolean = false
    var swayPhase: Float = 0f
}

class ElfActor(
    var x: Float,
    var targetX: Float,
    var dir: Float,
    var size: Float,
    var mode: Int,
    var style: Int = 0,
    var workDir: Float = dir,
    var exitDir: Float = dir,
    var sharedSnowman: Boolean = false,
    var snowmanSpotX: Float = targetX
) {
    var phase = 0
    var timer = 0f
    var throwCount = 0
    var nextThrow = 0.35f
    var buildProgress = 0f
    var buildStyle = 0
    var buildImpactStep = 0
    var buildBaseTargetX = targetX
    var stridePhase = Random.nextFloat() * 6.283f
    var throwAnim = 1f
    var blinkTimer = Random.nextFloat() * 3.5f
    var breathTimer = Random.nextFloat() * 2.8f
    var bootDustAcc = 0f
    var actionCycle = 0f
    var snowBallShot = false
    var scoopDustAcc = 0f
    var nextTargetX = -1f
    var nextTargetY = -1f
    val usedTargets = ArrayList<Float>() // x, y pairs
    var pushSubPhase = "push"
    var pushDir = 1f
    var pushSpeed = 24f
    var pushDuration = 1.6f
    var pushWait = 0
    var pushesLeft = 0
    var jumpY = 0f
    var jumpVy = 0f
    var flipTimer = 0f
    var scurryTimer = 0f
    var dragging = false
    var dragOffsetX = 0f
    var dragOffsetY = 0f
    var wigglePhase = 0f
    var fishSubPhase = "drill"
    var fishTimer = 0f
    var fishHoleX = targetX
    var fishOpenProg = 0f
    var fishWaitDur = 3.6f
    var fishCatchKind = 0
    var fishCatchShown = false
    var fishRipple = 0f
    var fishDropAcc = 0f
    var fishBreakthrough = false
    var campSubPhase = "stones"
    var campTimer = 0f
    var campRoast = false
    var campEatPopup = false
    var campStayDur = 9.5f
    var campSide = 1f
    var campLogDropped = false
    var campIndex = 0
    var campFireId = 0
    var campStoneAcc = 0f
    var campWoodTrips = 0
    var campFetchOut = false
    var campSeatX = targetX
    var skateSubPhase = "lace"
    var skateTimer = 0f
    var skateStayDur = 12.5f
    var skateRinkId = 0
    var skateVx = 0f
    var skateDir = dir
    var skateHasSkates = false
    var skateTrackAcc = 0f
    var skateChipAcc = 0f
    var skateSpinPhase = 0f
    var skateNextTrick = 2.4f
    var skateFallDone = false
    var skatePartnerIdx = -1
    var skateSide = -1f
    var iceReact = "none"
    var iceReactTimer = 0f
    var iceReactDur = 0f
    var iceRevengeShot = false
    var iceStartleMode = -1
    var team = 0
    var battleDur = 15.0f
    var battleSubPhase = "fight"
    var battleAction = "fight"
    var battleTargetX = 0f
    var battleDuckTimer = 0f
    var battleCycle = 0f
    var battleCycleDur = 1.25f
    var battleBallShot = false
    var battleHitTimer = 0f
    var battleDodgeCooldown = 0f
    var battleCheerTimer = 0f
    var sledRole = ""
    var sledPhase = "pull"
    var sledTimer = 0f
    var sledVx = 0f
    var sledPitch = 0f
    var sledJumpY = 0f
    var sledJumpVy = 0f
    var sledPrevX = 0f
    var sledPrevY = 0f
    var sledBumpCd = 1.6f
    var sledLeapStartOffset = 44f
    var skiSubPhase = "stride"
    var skiTimer = 0f
    var skiVx = 0f
    var skiPitch = 0f
    var skiPrevX = 0f
    var skiPrevY = 0f
    var skiBumpCd = 1.2f
    var polePhase = 0f
    var skiJumpSq = 0f
}

class SnowTrack(
    val x1: Float,
    val y1: Float,
    val x2: Float,
    val y2: Float,
    val maxLife: Float,
    val width: Float,
    val kind: String
) {
    var life = 0f
}

class BattleWall(
    var team: Int,
    var x: Float,
    var hp: Float,
    var width: Float,
    var height: Float
) {
    var hitFlash = 0f
    var fade = 1f
}

class ChairRider(
    val style: Int,
    val gogglesUp: Boolean,
    val goggleColor: Int,
    val skiColor: Int,
    val phase: Float,
    val attitude: String, // "wave" | "kick" | "laugh" | "cocoa" | "barUp"
    var breathTimer: Float,
    var blinkTimer: Float,
    var reliefTimer: Float = 0f
)

class ChairDragState(
    val chair: ChairliftChair,
    val rider: ChairRider,
    val riderIdx: Int,
    val startX: Float,
    val startY: Float,
    var x: Float,
    var y: Float,
    var lastX: Float,
    var lastY: Float
) {
    var moved = 0f
    var vx = 0f
    var vy = 0f
    var stretchRatio = 0f
}

class ParachuteElf(
    val rider: ChairRider,
    var dir: Int,
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    val scale: Float,
    var state: String, // "fall" | "parachute" | "landed" | "walk"
    var swayVel: Float,
    val walkDir: Int
) {
    var stateTimer = 0f
    var swayAng = 0f
    var chuteOpen = 0f
    var starTimer = 0f
}

class ParachuteStar(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    val size: Float,
    val color: Int,
    val maxLife: Float,
    var rot: Float
) {
    var life = 0f
}

class ChairliftChair(
    var x: Float,
    val dir: Int,
    val speed: Float,
    var swingAng: Float,
    var swingVel: Float,
    var skiSwing: Float,
    var skiVel: Float,
    var barOpen: Float,
    val riders: ArrayList<ChairRider>,
    val frosted: Boolean,
    var leftWheelHit: Boolean,
    var rightWheelHit: Boolean,
    var laughTimer: Float,
    val seed: Float,
    var snowCap: Float,
    var hopY: Float = 0f,
    var hopVy: Float = 0f,
    var waveHit: Boolean = false
)

class ChairSnowDrop(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    val r: Float,
    val maxLife: Float
) {
    var life = 0f
}

class TeamBattleBall(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    var r: Float,
    var team: Int,
    var maxLife: Float
) {
    var life = 0f
    var trailAcc = 0f
}

class FunPopup(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    var maxLife: Float,
    var isStar: Boolean,
    var color: Int,
    var size: Float,
    var rot: Float,
    var vrot: Float
) {
    var life = 0f
}

class ElfSnowball(var x: Float, var y: Float, var vx: Float, var vy: Float, var r: Float) {
    var life = 0f
    var impactTime = Float.POSITIVE_INFINITY
    var rot = Random.nextFloat() * 6.283f
    var vrot = (if (Random.nextBoolean()) -1f else 1f) * (4.5f + Random.nextFloat() * 4.5f)
    var seed = Random.nextFloat() * 20f
    var trailAcc = 0f
}

class SplatLobe(var ang: Float, var dist: Float, var rx: Float, var ry: Float, var rot: Float)
class SplatGranule(var ox: Float, var oy: Float, var r: Float)
class SnowSplatSlide(
    var ox: Float, var oy: Float, var yOff: Float, var xOff: Float,
    var r: Float, var stretch: Float, var rot: Float, var delay: Float,
    var vy: Float, var vx: Float, var wobbleSeed: Float, var crumbAcc: Float, var maxSlide: Float
)
class SnowSplat(
    var x: Float, var y: Float, var size: Float,
    var maxLife: Float = 2.35f, var rot: Float = Random.nextFloat() * 6.283f,
    var seed: Float = Random.nextFloat() * 15f
) {
    var life = 0f
    val lobes = ArrayList<SplatLobe>()
    val granules = ArrayList<SplatGranule>()
    val slides = ArrayList<SnowSplatSlide>()
}
class SplatParticle(
    var x: Float, var y: Float, var vx: Float, var vy: Float, var r: Float,
    var kind: Int, // 0=spray, 1=crumb, 2=trail
    var maxLife: Float, var alpha: Float, var rot: Float, var vrot: Float
) {
    var life = 0f
}

class ElfSnowman(var x: Float, var size: Float, var style: Int = 0) {
    var y: Float? = null
    var jumpY = 0f
    var jumpVy = 0f
    var life = 0f
    var vx = 0f
    var lean = 0f
    var dustAcc = 0f
    var endMode = 0 // 0 = standing, 1 = melting (sun), 2 = breaking apart (night)
    var endProg = 0f
    var debrisStep = 0
    var breakOnLand = false
    var collapsed = false
    var standingUp = false
    var collapseP = 0f
    var collapseWait = 0f
    var giantLevel = 0
    var giantScale = 1f
    var giantTargetScale = 1f
    var giantTimer = 0f
    var stressCrack = 0f
}

class FrozenHole(
    var x: Float,
    var rx: Float,
    var size: Float,
    var seed: Float,
    var maxLife: Float = 18f
) {
    var life = 0f
    var ripple = 0f
}

class WaterSplash(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    var r: Float,
    var maxLife: Float,
    var color: Int
) {
    var life = 0f
}

class Campfire(
    var id: Int,
    var x: Float,
    var size: Float,
    var seed: Float,
    var maxDyingLife: Float = 14f
) {
    var stones = 0
    var logs = 0
    var state = "build" // build, burning, dying
    var burnLevel = 0f
    var life = 0f
    var flare = 0f
    var emberAcc = 0f
    var smokeAcc = 0f
}

class CampEmber(
    var x: Float,
    var y: Float,
    var vx: Float,
    var vy: Float,
    var r: Float,
    var maxLife: Float,
    var isSmoke: Boolean,
    var color: Int
) {
    var life = 0f
}

class SkatingRink(
    var id: Int,
    var x: Float,
    var rx: Float,
    var ry: Float,
    var size: Float,
    var seed: Float,
    var maxCoverLife: Float = 14f
) {
    var openProg = 0f
    var state = "active" // active, cover
    var life = 0f
}

class SkateTrack(
    var rinkId: Int,
    var x1: Float,
    var y1: Float,
    var x2: Float,
    var y2: Float,
    var maxLife: Float = 7.5f
) {
    var life = 0f
}

class GiftOpenBox(
    var x: Float, var y: Float, var size: Float, var styleIdx: Int,
    var body: Int, var ribbon: Int,
    var lidX: Float, var lidY: Float, var lidVx: Float, var lidVy: Float,
    var lidRot: Float, var lidVrot: Float, var maxLife: Float
) {
    var life = 0f
}

class FireworkRocket(
    var x: Float, var y: Float, var vx: Float, var vy: Float, var gravity: Float,
    var color: Int, var secondaryColor: Int, var style: Int, var flightTime: Float
) {
    var life = 0f
    var trailAcc = 0f
    var smokeAcc = 0f
    var sparkAcc = 0f
    val trail = ArrayList<Float>() // x, y pairs
}

class FireworkSmoke(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var r: Float, var grow: Float, var maxLife: Float, var alpha: Float, var tint: Int
) {
    var life = 0f
}

class FireworkSpark(
    var x: Float, var y: Float,
    var vx: Float, var vy: Float, var r: Float, var color: Int,
    var life: Float, var maxLife: Float, var twinkleOffset: Float,
    var drag: Float = 1.9f, var gravity: Float = 140f,
    var kind: Int = 0, // 0=star, 1=willow, 2=crackle, 3=crossette, 4=ember, 5=propellant, 6=fountain
    var emberAcc: Float = -1f,
    var splitDone: Boolean = false,
    var splitTime: Float = -1f,
    var strobeFreq: Float = -1f
) {
    var trailAcc = 0f
    val trail = ArrayList<Float>() // x, y pairs
}

class FireworkFlash(
    var x: Float, var y: Float, var maxR: Float,
    var life: Float, var maxLife: Float,
    var shockMaxR: Float = maxR * 1.4f,
    var color: Int = Color.rgb(255, 240, 180),
    var groundGlow: Boolean = true
)

class PlowClod(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var r: Float, var rot: Float, var vrot: Float,
    var maxLife: Float, var bounced: Boolean, var isSpray: Boolean
) {
    var life = 0f
}

class SantaDust(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var r: Float, var maxLife: Float, var phase: Float,
    var star: Boolean, var hue: Int
) {
    var life: Float = 0f
}

class Icicle(
    var x: Float, var length: Float, var width: Float,
    var seed: Float = Random.nextFloat() * 100f,
    var style: Int = 0
) {
    var state = 0
    var y = 0f
    var vy = 0f
    var timer = 0f
}

class SnowDebris(
    var x: Float, var y: Float, var vx: Float, var vy: Float, var r: Float,
    var kind: Int, // 0=powder, 1=clump, 2=mist
    var rot: Float, var vrot: Float,
    var maxLife: Float, var alpha: Float, var stretch: Float, var seed: Float
) {
    var life = 0f
    var bounced = false
    var settled = false
}

class IceShard(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var size: Float, var rot: Float, var vrot: Float,
    var maxLife: Float, var bounced: Boolean, var mist: Boolean,
    var kind: Int = 0 // 0=ice, 1=mist, 2=clod, 3=plume
) {
    var life: Float = 0f
}

class IcicleImpact(
    var x: Float, var rx: Float, var depth: Float,
    var maxLife: Float, var seed: Float,
    var stubTilt: Float, var stubLen: Float, var stubW: Float
) {
    var life: Float = 0f
}

class BellSnowParticle(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var r: Float, var phase: Float
)

private class SantaPhotoLeg(
    val bmp: Bitmap, val px: Float, val py: Float,
    val ox: Float, val oy: Float, val w: Float, val h: Float,
    val deer: Int, val phaseOffset: Float, val ampDeg: Float
)

private class SantaPhotoRig(val body: Bitmap, val legs: List<SantaPhotoLeg>, val w: Int, val h: Int)

private class CozySoundPlayer {
    private val exec = Executors.newSingleThreadExecutor()
    private val activeTracks = ArrayList<Pair<AudioTrack, Long>>()
    @Volatile var enabled = true
    @Volatile private var visible = false
    @Volatile private var released = false

    fun setVisible(v: Boolean) {
        visible = v
        if (!v) stopAll()
    }

    private fun reapExpiredLocked(nowMs: Long) {
        for (i in activeTracks.indices.reversed()) {
            val (tr, endMs) = activeTracks[i]
            if (nowMs >= endMs) {
                try { tr.stop() } catch (_: Throwable) {}
                try { tr.release() } catch (_: Throwable) {}
                activeTracks.removeAt(i)
            }
        }
        while (activeTracks.size >= 4) {
            val oldest = activeTracks.removeAt(0).first
            try { oldest.stop() } catch (_: Throwable) {}
            try { oldest.release() } catch (_: Throwable) {}
        }
    }

    fun stopAll() {
        synchronized(activeTracks) {
            for ((tr, _) in activeTracks) {
                try { tr.stop() } catch (_: Throwable) {}
                try { tr.release() } catch (_: Throwable) {}
            }
            activeTracks.clear()
        }
    }

    fun release() {
        released = true
        stopAll()
        try { exec.shutdownNow() } catch (_: Throwable) {}
    }

    private fun playMix(sr: Int, mix: FloatArray, durationMs: Long) {
        if (!enabled || !visible || released) return
        val pcm = ShortArray(mix.size) { i ->
            (mix[i].coerceIn(-0.95f, 0.95f) * 32767f).toInt().toShort()
        }
        try {
            val track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sr)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(pcm.size * 2)
                .build()
            if (track.state != AudioTrack.STATE_INITIALIZED) {
                try { track.release() } catch (_: Throwable) {}
                return
            }
            track.write(pcm, 0, pcm.size)
            val nowMs = System.currentTimeMillis()
            synchronized(activeTracks) {
                if (!enabled || !visible || released) {
                    try { track.release() } catch (_: Throwable) {}
                    return
                }
                reapExpiredLocked(nowMs)
                activeTracks.add(Pair(track, nowMs + durationMs + 160L))
            }
            track.play()
        } catch (_: Throwable) {
        }
    }

    private fun addTone(mix: FloatArray, sr: Int, startSec: Float, freq: Float, peak: Float, dur: Float, isTri: Boolean = false, freqEnd: Float = -1f) {
        val i0 = max(0, (startSec * sr).toInt())
        val i1 = min(mix.size, i0 + (dur * sr).toInt())
        var ph = 0f
        for (i in i0 until i1) {
            val tLoc = (i - i0).toFloat() / sr
            val prog = tLoc / max(0.01f, dur)
            val fNow = if (freqEnd > 0f) freq + (freqEnd - freq) * prog else freq
            ph = (ph + fNow / sr) % 1f
            val env = if (tLoc < 0.008f) tLoc / 0.008f else exp(-4.4f * prog)
            val wave = if (isTri) 1f - 4f * abs(ph - 0.5f) else sin(2f * PI.toFloat() * ph)
            mix[i] += wave * peak * env
        }
    }

    fun playBell(styleIdx: Int) {
        if (!enabled || !visible || released) return
        val s = ((styleIdx % 8) + 8) % 8
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = if (s == 5) 1.55f else 1.2f
            val mix = FloatArray((sr * durSec).toInt())
            when (s) {
                0 -> { addTone(mix, sr, 0f, 1318.5f, 0.34f, 1.15f); addTone(mix, sr, 0f, 2637f, 0.14f, 0.85f); addTone(mix, sr, 0.01f, 3951f, 0.07f, 0.55f, true) }
                1 -> { addTone(mix, sr, 0f, 880f, 0.36f, 1.2f); addTone(mix, sr, 0f, 1760f, 0.14f, 0.9f, true); addTone(mix, sr, 0f, 2640f, 0.08f, 0.65f) }
                2 -> for (k in 0..4) {
                    val dt = k * 0.055f
                    val bf = 2400f + k * 210f + (k % 2) * 320f
                    addTone(mix, sr, dt, bf, 0.18f, 0.24f); addTone(mix, sr, dt, bf * 1.48f, 0.08f, 0.18f, true)
                }
                3 -> floatArrayOf(1568f, 1975.5f, 2349.3f, 3136f).forEachIndexed { idx, f -> addTone(mix, sr, idx * 0.065f, f, 0.20f, 0.9f) }
                4 -> floatArrayOf(1046.5f, 1318.5f, 1568f, 2093f).forEachIndexed { idx, f -> addTone(mix, sr, idx * 0.095f, f, 0.22f, 0.7f, true) }
                5 -> { addTone(mix, sr, 0f, 440f, 0.40f, 1.5f); addTone(mix, sr, 0f, 659.25f, 0.18f, 1.2f); addTone(mix, sr, 0f, 880f, 0.12f, 0.95f, true) }
                6 -> floatArrayOf(1760f, 2217.5f, 2637f, 3520f).forEachIndexed { idx, f -> addTone(mix, sr, idx * 0.048f, f, 0.18f, 0.8f) }
                else -> { addTone(mix, sr, 0f, 698.46f, 0.30f, 1.15f, true); addTone(mix, sr, 0f, 1046.5f, 0.18f, 0.95f); addTone(mix, sr, 0f, 1568f, 0.09f, 0.65f) }
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playWindSleigh() {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 2.2f
            val mix = FloatArray((sr * durSec).toInt())
            var lp = 0f
            var lp2 = 0f
            for (i in mix.indices) {
                val p = i.toFloat() / mix.size
                val swell = sin(p * PI.toFloat())
                val white = Random.nextFloat() * 2f - 1f
                val alpha = 0.05f + 0.12f * swell
                lp += alpha * (white - lp)
                lp2 += 0.03f * (lp - lp2)
                mix[i] += (lp - lp2 * 0.65f) * 0.24f * swell
            }
            for (k in 0..6) {
                addTone(mix, sr, 0.22f + k * 0.24f, 2700f + (k % 3) * 380f, 0.09f, 0.19f)
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playFireworkLaunch() {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 0.68f
            val mix = FloatArray((sr * durSec).toInt())
            addTone(mix, sr, 0f, 155f, 0.28f, 0.12f, false, 54f)
            addTone(mix, sr, 0.02f, 880f, 0.055f, 0.44f, false, 1780f)
            var bp0 = 0f
            var prev = 0f
            for (i in mix.indices) {
                val tLoc = i.toFloat() / sr
                val env = if (tLoc < 0.04f) tLoc / 0.04f else exp(-3.8f * (tLoc - 0.04f))
                val n = Random.nextFloat() * 2f - 1f
                bp0 = 0.62f * bp0 + 0.38f * (n - prev)
                prev = n
                mix[i] += bp0 * 0.20f * env
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playFireworkBurst(crackle: Boolean = false) {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 0.85f
            val mix = FloatArray((sr * durSec).toInt())
            addTone(mix, sr, 0f, 128f, 0.38f, 0.34f, false, 40f)
            var lp = 0f
            var hp = 0f
            var prev = 0f
            for (i in mix.indices) {
                val tLoc = i.toFloat() / sr
                val n = Random.nextFloat() * 2f - 1f
                if (tLoc < 0.55f) {
                    val alpha = (0.14f * exp(-2.4f * tLoc)).coerceIn(0.02f, 0.22f)
                    lp += alpha * (n - lp)
                    mix[i] += lp * 0.36f * exp(-4.0f * tLoc)
                }
                hp = 0.85f * (hp + n - prev)
                prev = n
                val tailEnv = if (tLoc < 0.03f) tLoc / 0.03f else exp(-4.6f * (tLoc - 0.03f))
                mix[i] += hp * 0.22f * tailEnv
            }
            val popCount = if (crackle) 14 else 6
            for (k in 0 until popCount) {
                val dt = (if (crackle) 0.16f else 0.09f) + k * (if (crackle) 0.052f else 0.07f) + Random.nextFloat() * 0.05f
                val f = 1800f + Random.nextFloat() * 2800f
                addTone(mix, sr, dt, f, if (crackle) 0.11f else 0.07f, 0.055f, true)
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playFirework() {
        playFireworkBurst(false)
    }

    fun playElfGiggle() {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 0.52f
            val mix = FloatArray((sr * durSec).toInt())
            val notes = floatArrayOf(880f, 1175f, 1397f, 1568f, 1760f)
            for (i in notes.indices) {
                val pitch = notes[i] * (0.96f + Random.nextFloat() * 0.08f)
                addTone(mix, sr, i * 0.058f, pitch, 0.16f, 0.14f, false, pitch * 1.12f)
                addTone(mix, sr, i * 0.058f + 0.01f, pitch * 2f, 0.06f, 0.09f, true)
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playSantaHoHoHo() {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 0.85f
            val mix = FloatArray((sr * durSec).toInt())
            val dts = floatArrayOf(0f, 0.24f, 0.48f)
            val froms = floatArrayOf(165f, 152f, 138f)
            val tos = floatArrayOf(142f, 130f, 112f)
            for (i in dts.indices) {
                addTone(mix, sr, dts[i], froms[i], 0.26f, 0.20f, true, tos[i])
                addTone(mix, sr, dts[i] + 0.01f, froms[i] * 2f, 0.10f, 0.14f, false, tos[i] * 2f)
            }
            for (k in 0 until 4) {
                addTone(mix, sr, 0.06f + k * 0.16f, 2860f + (k % 2) * 420f, 0.07f, 0.18f, false)
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playReindeerTurbo() {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 0.72f
            val mix = FloatArray((sr * durSec).toInt())
            for (k in 0 until 6) {
                addTone(mix, sr, k * 0.065f, 2600f + k * 210f, 0.09f, 0.20f, false)
            }
            var bp0 = 0f
            var prev = 0f
            for (i in mix.indices) {
                val tLoc = i.toFloat() / sr
                val env = if (tLoc < 0.08f) tLoc / 0.08f else exp(-3.8f * (tLoc - 0.08f))
                val n = Random.nextFloat() * 2f - 1f
                bp0 = 0.62f * bp0 + 0.38f * (n - prev)
                prev = n
                mix[i] += bp0 * 0.20f * env
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playCableCreak() {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = 0.11f
            val mix = FloatArray((sr * durSec).toInt())
            val f0 = 210f + Random.nextFloat() * 55f
            addTone(mix, sr, 0f, f0, 0.055f, 0.09f, false)
            addTone(mix, sr, 0.02f, f0 * 2.4f, 0.035f, 0.07f, false)
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playCableTwang(slingshot: Boolean = false) {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = if (slingshot) 0.72f else 0.48f
            val mix = FloatArray((sr * durSec).toInt())
            val baseF = if (slingshot) 96f else 128f
            val peak = if (slingshot) 0.24f else 0.14f
            addTone(mix, sr, 0f, baseF * 1.15f, peak, durSec * 0.9f, false)
            addTone(mix, sr, 0f, baseF * 2.02f, peak * 0.55f, durSec * 0.7f, false)
            addTone(mix, sr, 0f, baseF * 3.04f, peak * 0.25f, durSec * 0.45f, false)
            if (slingshot) {
                var bp0 = 0f
                var prev = 0f
                for (i in mix.indices) {
                    val tLoc = i.toFloat() / sr
                    if (tLoc > 0.42f) break
                    val env = if (tLoc < 0.03f) tLoc / 0.03f else exp(-6.5f * (tLoc - 0.03f))
                    val n = Random.nextFloat() * 2f - 1f
                    bp0 = 0.65f * bp0 + 0.35f * (n - prev)
                    prev = n
                    mix[i] += bp0 * 0.16f * env
                }
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }

    fun playSnowThump(heavy: Boolean = false) {
        if (!enabled || !visible || released) return
        exec.execute {
            if (!enabled || !visible || released) return@execute
            val sr = 22050
            val durSec = if (heavy) 0.46f else 0.26f
            val mix = FloatArray((sr * durSec).toInt())
            addTone(mix, sr, 0f, if (heavy) 95f else 130f, if (heavy) 0.36f else 0.24f, if (heavy) 0.30f else 0.18f, false)
            var lp0 = 0f
            for (i in mix.indices) {
                val tLoc = i.toFloat() / sr
                val env = exp(-(if (heavy) 5.5f else 8.5f) * tLoc)
                val n = Random.nextFloat() * 2f - 1f
                lp0 = 0.88f * lp0 + 0.12f * n
                mix[i] += lp0 * (if (heavy) 0.28f else 0.16f) * env
            }
            playMix(sr, mix, (durSec * 1000).toLong())
        }
    }
}

class SnowWallpaperService : WallpaperService() {

    override fun onCreateEngine(): Engine = SnowEngine()

    inner class SnowEngine : Engine() {
        private val choreographer = Choreographer.getInstance()
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val bgPaint = Paint(Paint.FILTER_BITMAP_FLAG)
        private val path = Path()
        private val rect = RectF()
        private val d = resources.displayMetrics.density
        private val colW = 6f * d
        private val flakes = ArrayList<Flake>()
        private var stars = FloatArray(0)
        private var pile = FloatArray(0)
        private var w = 0
        private var h = 0
        private var t = 0f
        private var touchActive = false
        private var touchX = 0f
        private var touchY = 0f
        private var lastTapMs = 0L
        private var lastT = 0L
        private var visible = false
        private var sky: LinearGradient? = null
        private var moonGlow: RadialGradient? = null
        private var smoothDt = 0.0167f
        private val screenXfer = PorterDuffXfermode(PorterDuff.Mode.SCREEN)
        private var auroraOn = false
        private var auroraColor = 0
        private var auroraSpriteColor = -1
        private var auroraBmp: Bitmap? = null
        private var auroraCanvas: Canvas? = null
        private var auroraW = 0
        private var auroraH = 0
        private var auroraRayBmps: Array<Bitmap>? = null
        private var auroraRimBmp: Bitmap? = null
        private var auroraWashBmp: Bitmap? = null
        private val auroraPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        private val auroraSpritePaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        private val auroraMatrix = Matrix()
        private val auroraRect = RectF()
        private var moonArcGrad: RadialGradient? = null
        private var moonArcKey = ""
        private var moonStandaloneGrad: RadialGradient? = null
        private var moonStandaloneKey = ""
        private var moonSpriteBmp: Bitmap? = null
        private var mistGradCached: LinearGradient? = null
        private var mistGradKey = ""
        private var snowGradCached: LinearGradient? = null
        private var snowGradKey = ""
        private var lastAuroraT = -1f
        private var lastAuroraColor = -1
        private var lastAuroraNightF = -1f
        private var avgFrameMs = 16.6f
        private val auroraSpriteIdxs = intArrayOf(0, 1, 2, 1)
        private val auroraYBases = floatArrayOf(0.54f, 0.69f, 0.78f, 0.87f)
        private val auroraHeights = floatArrayOf(0.64f, 0.70f, 0.56f, 0.42f)
        private val auroraRayCounts = intArrayOf(34, 48, 42, 36)
        private val auroraSpeeds = floatArrayOf(0.14f, 0.21f, 0.27f, 0.33f)
        private val auroraPhases = floatArrayOf(1.8f, 0f, 2.7f, 4.9f)
        private val auroraBaseAlphas = floatArrayOf(0.24f, 0.34f, 0.29f, 0.22f)
        private val auroraSwayAmps = floatArrayOf(0.11f, 0.13f, 0.10f, 0.075f)
        private val auroraRimAlphas = floatArrayOf(0.12f, 0.36f, 0.30f, 0.24f)
        private val flakeLayer0 = ArrayList<Flake>(128)
        private val flakeLayer1 = ArrayList<Flake>(192)
        private val flakeLayer2 = ArrayList<Flake>(48)
        private var softWhiteGlowBmp: Bitmap? = null
        private var softGoldGlowBmp: Bitmap? = null
        private var smokeSoftBmp: Bitmap? = null
        private var craterDayBmp: Bitmap? = null
        private var craterNightBmp: Bitmap? = null
        private val glowBmpPaint = Paint(Paint.FILTER_BITMAP_FLAG)
        private val glowColorFilters = HashMap<Int, LightingColorFilter>(32)

        // Reglages (modifiables depuis l'appli)
        private var densityF = 1f
        private var speedF = 1f
        private var plowInterval = 600f
        private var shakeThr = 14f
        private var plowSpeed = 160f
        private var accF = 1f
        private var flakeSizeF = 1f
        private var flakeStyle = 0

        // Decor, ciel et heure reelle
        private var sceneIdx = 6
        private var builtScene = -1
        private var builtW = 0
        private var builtH = 0
        private var sceneBmp: Bitmap? = null
        private var cycleOn = false
        private var simHour = 0
        private var hourNow = 23f
        private var timeCheck = 0f
        private var skyTopC = 0
        private var skyBotC = 0
        private var mulSky = Color.WHITE
        private var nightF = 1f
        private var lightFilter: ColorFilter? = null
        private var landFilter: ColorFilter? = null
        private var photoFilter: ColorFilter? = null
        private var winRects = FloatArray(0)
        private var lampPts = FloatArray(0)
        private var smokePts = FloatArray(0)
        private var treeLights = FloatArray(0)
        private val winL = ArrayList<Float>()
        private val lampL = ArrayList<Float>()
        private val smokeL = ArrayList<Float>()
        private val treeL = ArrayList<Float>()
        private val cSunHigh = Color.parseColor("#FFF6D0")
        private val cSunLow = Color.parseColor("#FFAA55")
        private val treeColors = intArrayOf(
            Color.parseColor("#FF4D4D"), Color.parseColor("#FFD166"),
            Color.parseColor("#5AC8FA"), Color.parseColor("#9BE564")
        )
        private val kfH = floatArrayOf(0f, 5f, 6f, 7f, 9f, 12f, 15.5f, 17f, 18f, 19f, 20.5f, 24f)
        private val kfTop = intArrayOf(
            Color.parseColor("#0A1430"), Color.parseColor("#0A1430"), Color.parseColor("#33427A"),
            Color.parseColor("#5C86C9"), Color.parseColor("#6FA6E6"), Color.parseColor("#5B9BE8"),
            Color.parseColor("#6AA0DC"), Color.parseColor("#5B7DBF"), Color.parseColor("#3C4A86"),
            Color.parseColor("#1E2A57"), Color.parseColor("#0A1430"), Color.parseColor("#0A1430")
        )
        private val kfBot = intArrayOf(
            Color.parseColor("#25406D"), Color.parseColor("#25406D"), Color.parseColor("#F6B27A"),
            Color.parseColor("#FFD0A0"), Color.parseColor("#CFE6F7"), Color.parseColor("#BFE0F8"),
            Color.parseColor("#CFE3F2"), Color.parseColor("#FFCF9A"), Color.parseColor("#F58E64"),
            Color.parseColor("#6A5A8F"), Color.parseColor("#25406D"), Color.parseColor("#25406D")
        )
        private val kfMul = intArrayOf(
            Color.parseColor("#5A6A96"), Color.parseColor("#5A6A96"), Color.parseColor("#B79AA8"),
            Color.parseColor("#F0D2C0"), Color.parseColor("#F9F6F1"), Color.parseColor("#FFFFFF"),
            Color.parseColor("#FBF6EF"), Color.parseColor("#FFDDB8"), Color.parseColor("#E0A89A"),
            Color.parseColor("#8890B8"), Color.parseColor("#5A6A96"), Color.parseColor("#5A6A96")
        )
        private val kfNight = floatArrayOf(1f, 1f, 0.35f, 0f, 0f, 0f, 0f, 0f, 0.1f, 0.6f, 1f, 1f)
        private var rubbleOn = false
        private var rubbleX = 0f
        private var rubbleSize = 1f
        private var wakeOn = true
        private var santaOn = true
        private var bellOn = true
        private var bellStyle = 10
        private var bellX = 28
        private var bellY = 0
        private var bellCord = 27
        private val bellSnow = ArrayList<BellSnowParticle>()
        private var bellAngle = 0f
        private var bellAngVel = 0f
        private var bellClapperAngle = 0f
        private var bellClapperVel = 0f
        private var bellRingTimer = 0f
        private val bellGoldShader: LinearGradient by lazy {
            LinearGradient(
                -16f, 4f, 16f, 26f,
                intArrayOf(
                    Color.parseColor("#9B5D0E"),
                    Color.parseColor("#F7BE40"),
                    Color.parseColor("#FFF2AE"),
                    Color.parseColor("#E6A024"),
                    Color.parseColor("#B87212"),
                    Color.parseColor("#7F4A08")
                ),
                floatArrayOf(0f, 0.24f, 0.42f, 0.68f, 0.90f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellBodyShaders: Map<Int, LinearGradient> by lazy {
            val defs = mapOf(
                0 to arrayOf("#9B5D0E", "#F7BE40", "#FFF2AE", "#7F4A08"),
                2 to arrayOf("#708090", "#C9D6E3", "#FFFFFF", "#5A6978"),
                3 to arrayOf("#6B0F1A", "#D62839", "#FF8FA3", "#4A0810"),
                4 to arrayOf("#0E4D2E", "#218A53", "#8AE0B0", "#09331E"),
                5 to arrayOf("#1D6FA5", "#68C3F5", "#E8F7FF", "#154E78"),
                6 to arrayOf("#6D3418", "#C86D3B", "#F5BC90", "#4E220D"),
                7 to arrayOf("#C62828", "#F2F4F8", "#FFFFFF", "#B71C1C"),
                8 to arrayOf("#0F172A", "#263868", "#5C77B8", "#090D18")
            )
            defs.mapValues { (_, s) ->
                LinearGradient(
                    -16f, 4f, 16f, 26f,
                    intArrayOf(
                        Color.parseColor(s[0]),
                        Color.parseColor(s[1]),
                        Color.parseColor(s[2]),
                        Color.parseColor(s[1]),
                        Color.parseColor(s[3])
                    ),
                    floatArrayOf(0f, 0.28f, 0.46f, 0.75f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
        }
        private val bellJingleShader: RadialGradient by lazy {
            RadialGradient(
                -4f, 12f, 13.5f,
                intArrayOf(
                    Color.parseColor("#FF8A8A"),
                    Color.parseColor("#D62839"),
                    Color.parseColor("#6E0D17")
                ),
                floatArrayOf(0f, 0.45f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellGlobeShader: RadialGradient by lazy {
            RadialGradient(
                -4.5f, 13f, 15.2f,
                intArrayOf(
                    Color.argb(62, 255, 255, 255),
                    Color.argb(36, 180, 224, 255),
                    Color.argb(88, 95, 165, 225)
                ),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellBauble11Shader: RadialGradient by lazy {
            RadialGradient(
                -4.5f, 13.3f, 15.2f,
                intArrayOf(Color.parseColor("#FF758F"), Color.parseColor("#C81D32"), Color.parseColor("#590814")),
                floatArrayOf(0f, 0.45f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellBauble12Shader: RadialGradient by lazy {
            RadialGradient(
                -4f, 13.5f, 15.2f,
                intArrayOf(Color.parseColor("#2EC4B6"), Color.parseColor("#0F4C5C"), Color.parseColor("#071E2E")),
                floatArrayOf(0f, 0.5f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellBauble13Shader: RadialGradient by lazy {
            RadialGradient(
                -4f, 13.5f, 15.2f,
                intArrayOf(Color.parseColor("#E0F7FF"), Color.parseColor("#56AEE6"), Color.parseColor("#1A4E7A")),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellBauble14Shader: RadialGradient by lazy {
            RadialGradient(
                -4f, 13.5f, 15.2f,
                intArrayOf(Color.WHITE, Color.parseColor("#F4ECE8"), Color.parseColor("#D2C0BA")),
                floatArrayOf(0f, 0.6f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellTwinShader: LinearGradient by lazy {
            LinearGradient(
                -8f, 0f, 8f, 14f,
                intArrayOf(
                    Color.parseColor("#9B5D0E"),
                    Color.parseColor("#FFF2AE"),
                    Color.parseColor("#9B5D0E")
                ),
                floatArrayOf(0f, 0.42f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private val bellClapShader: RadialGradient by lazy {
            RadialGradient(
                -1f, 11.2f, 3.6f,
                intArrayOf(
                    Color.parseColor("#FFF5B8"),
                    Color.parseColor("#E9A72A"),
                    Color.parseColor("#7D4B0A")
                ),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        private var santaInterval = 480f
        private var seenSantaCall = -1L
        private val puffs = ArrayList<Puff>()
        private var puffAcc = 0f
        private val gifts = ArrayList<Gift>()
        private val santaDust = ArrayList<SantaDust>()
        private var santaDustAcc = 0f
        private val santaScale = 1.2f
        private var santaState = 0
        private var santaX = 0f
        private var santaFeetY = 0f
        private var santaBaseY = 0f
        private var santaPitch = 0f
        private var santaTimer = 0f
        private var santaDrops = 0
        private var santaTotal = 3
        private var lastSantaEnd = 0f
        private var santaDir = 1f
        private var santaNextDrop = 0.6f
        private var santaSpeed = 180f
        private var santaGiftCount = 4
        private var santaHeightRatio = 0.16f
        private var santaDepth = 1f
        private var santaWaveTimer = 0f
        private var santaBubbleTimer = 0f
        private var santaBubbleText = ""
        private var santaBubbleX = 0f
        private var santaBubbleY = 0f
        private var reindeerTurboTimer = 0f
        private var santaSnowmanWaveCd = 0f
        private var santaPassHasGolden = false
        private var santaGoldenDropped = false
        private var santaGoldenDropIdx = -1
        private val santaArrivalFrames: List<Bitmap> by lazy {
            listOf(R.drawable.arrival_1).mapNotNull {
                try { BitmapFactory.decodeResource(this@SnowWallpaperService.resources, it) } catch (e: Throwable) { null }
            }
        }
        private val santaPhotoRig: SantaPhotoRig? by lazy {
            val src = santaArrivalFrames.firstOrNull() ?: return@lazy null
            if (src.width <= 0 || src.height <= 0) return@lazy null
            val bw = src.width
            val bh = src.height
            val sx = bw / 355f
            val sy = bh / 138f
            val body = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888)
            val bc = Canvas(body)
            val copyPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
            bc.drawBitmap(src, 0f, 0f, copyPaint)
            val clearPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
            }
            val cuts = arrayOf(
                floatArrayOf(
                    133f,94.5f, 150f,95f, 156f,96.5f, 163f,96.5f, 166f,95.5f,
                    184f,96f, 190f,98.5f, 200f,101.0f, 208f,101.2f, 216f,100.2f,
                    231f,98.5f, 242f,97.5f, 242f,138f, 133f,138f
                ),
                floatArrayOf(
                    255f,108.5f, 266f,109f, 278f,110.2f, 290f,110.6f, 299f,111.5f,
                    306f,111.0f, 318f,111.2f, 330f,110.5f, 334f,110f, 334f,138f, 255f,138f
                )
            )
            val p = Path()
            for (poly in cuts) {
                p.reset()
                p.moveTo(poly[0] * sx, poly[1] * sy)
                var k = 2
                while (k < poly.size) { p.lineTo(poly[k] * sx, poly[k + 1] * sy); k += 2 }
                p.close()
                bc.drawPath(p, clearPaint)
            }

            val legSpecs = arrayOf(
                Pair(floatArrayOf(149.5f, 93.0f, 0f, 0.0f, 35.5f), floatArrayOf(141f,89f, 159f,89f, 158f,99f, 153f,108f, 148f,115.5f, 136.5f,115.5f, 136f,105f, 139.5f,97f)),
                Pair(floatArrayOf(174.5f, 94.0f, 0f, 0.72f, 32.1f), floatArrayOf(164f,89f, 186f,89f, 184f,98f, 186f,108f, 188.5f,122f, 174f,122f, 172f,110f, 164f,99f)),
                Pair(floatArrayOf(207.5f, 97.0f, 0f, 3.15f, 35.5f), floatArrayOf(197f,94f, 216f,94f, 216f,107f, 217f,112.5f, 213f,118f, 194f,118f, 194f,108f, 200f,104f, 198f,99f)),
                Pair(floatArrayOf(221.0f, 97.5f, 0f, 3.92f, 34.4f), floatArrayOf(216f,94f, 233f,94f, 231f,101f, 236f,111f, 241f,129.5f, 220f,129.5f, 218f,115f, 217f,111.5f, 216f,105f)),
                Pair(floatArrayOf(266.0f, 106.5f, 1f, 0.0f, 35.5f), floatArrayOf(257f,103f, 274f,103f, 272.5f,113f, 274f,122f, 278f,128f, 278f,135.5f, 268f,135.5f, 263f,124f, 257f,113f)),
                Pair(floatArrayOf(281.0f, 107.0f, 1f, 0.72f, 32.1f), floatArrayOf(273f,103f, 289f,103f, 288f,113f, 291f,122f, 292.5f,126f, 292.5f,136.5f, 279.5f,136.5f, 278.5f,126f, 274f,118f)),
                Pair(floatArrayOf(306.5f, 108.0f, 1f, 3.15f, 35.5f), floatArrayOf(299f,104f, 312.5f,104f, 312.5f,113f, 312.5f,120f, 309.5f,124f, 307.5f,134f, 292.8f,134f, 292.8f,124f, 298f,120f, 300f,114f)),
                Pair(floatArrayOf(319.5f, 108.5f, 1f, 3.92f, 34.4f), floatArrayOf(312.5f,104f, 331f,104f, 331f,118f, 326f,125f, 319f,131f, 307.5f,131f, 309.5f,124f, 312.5f,120f, 312.5f,113f))
            )
            val maskPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; style = Paint.Style.FILL }
            val srcInPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
                xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
            }
            val legs = ArrayList<SantaPhotoLeg>(8)
            for (spec in legSpecs) {
                val meta = spec.first
                val poly = spec.second
                var minX = Float.MAX_VALUE; var minY = Float.MAX_VALUE
                var maxX = -Float.MAX_VALUE; var maxY = -Float.MAX_VALUE
                var k = 0
                while (k < poly.size) {
                    if (poly[k] < minX) minX = poly[k]
                    if (poly[k + 1] < minY) minY = poly[k + 1]
                    if (poly[k] > maxX) maxX = poly[k]
                    if (poly[k + 1] > maxY) maxY = poly[k + 1]
                    k += 2
                }
                val lw = maxX - minX
                val lh = maxY - minY
                val lwPx = max(1, (lw * sx + 0.99f).toInt())
                val lhPx = max(1, (lh * sy + 0.99f).toInt())
                val legBmp = Bitmap.createBitmap(lwPx, lhPx, Bitmap.Config.ARGB_8888)
                val lc = Canvas(legBmp)
                p.reset()
                p.moveTo((poly[0] - minX) * sx, (poly[1] - minY) * sy)
                k = 2
                while (k < poly.size) {
                    p.lineTo((poly[k] - minX) * sx, (poly[k + 1] - minY) * sy)
                    k += 2
                }
                p.close()
                lc.drawPath(p, maskPaint)
                lc.drawBitmap(src, -minX * sx, -minY * sy, srcInPaint)
                legs.add(SantaPhotoLeg(legBmp, meta[0], meta[1], minX, minY, lw, lh, meta[2].toInt(), meta[3], meta[4]))
            }
            SantaPhotoRig(body, legs, bw, bh)
        }
        private var moundH = 0f
        private val giftStyles = listOf(
            GiftStyleDef(Color.parseColor("#C62839"), Color.parseColor("#F4C44E"), Color.parseColor("#E84D5D"), 0, 1, true, true),
            GiftStyleDef(Color.parseColor("#1E6B43"), Color.parseColor("#D9323A"), Color.parseColor("#F2C94C"), 1, 2, false, true),
            GiftStyleDef(Color.parseColor("#B8895C"), Color.parseColor("#D63638"), Color.parseColor("#9C6D43"), 2, 3, true, false),
            GiftStyleDef(Color.parseColor("#1D3C75"), Color.parseColor("#E4EDF9"), Color.parseColor("#F6D87A"), 0, 4, false, true),
            GiftStyleDef(Color.parseColor("#DFB658"), Color.parseColor("#7D1D2F"), Color.parseColor("#FFF5D1"), 3, 5, false, false),
            GiftStyleDef(Color.parseColor("#EBF1FA"), Color.parseColor("#D42A3A"), Color.parseColor("#98BCE3"), 1, 6, true, true),
            GiftStyleDef(Color.parseColor("#692C68"), Color.parseColor("#F3B49F"), Color.parseColor("#8B4589"), 2, 1, false, false),
            GiftStyleDef(Color.parseColor("#419E82"), Color.parseColor("#F7FAFF"), Color.parseColor("#CFF3E7"), 3, 5, true, false),
            GiftStyleDef(Color.parseColor("#781A2B"), Color.parseColor("#F5E8CF"), Color.parseColor("#96273B"), 0, 0, true, true),
            GiftStyleDef(Color.parseColor("#C66230"), Color.parseColor("#228054"), Color.parseColor("#E88A56"), 1, 7, false, true),
            GiftStyleDef(Color.parseColor("#4A96D4"), Color.parseColor("#FFD166"), Color.parseColor("#DFF0FF"), 0, 6, false, true),
            GiftStyleDef(Color.parseColor("#1F8758"), Color.parseColor("#FAD05A"), Color.parseColor("#FDE693"), 2, 5, true, false),
            GiftStyleDef(Color.parseColor("#232836"), Color.parseColor("#F2C14E"), Color.parseColor("#FFE599"), 0, 4, false, true),
            GiftStyleDef(Color.parseColor("#D14878"), Color.parseColor("#FFF4E6"), Color.parseColor("#EA759E"), 3, 1, false, false),
            GiftStyleDef(Color.parseColor("#F4ECE2"), Color.parseColor("#21874C"), Color.parseColor("#D6323F"), 1, 1, true, true)
        )
        private var snowmanSize = 1.01f
        private var snowOn = true
        private var snowRealistic = true
        private var snowGust = 0f
        private var snowGustTarget = 0f
        private var snowGustTimer = 0f
        private var snowmanOn = true
        private var snowmanFront = false
        private var tiltSnowOn = false
        private var tiltManOn = true
        private var tiltLedgeOn = false
        private var tiltThr = 0.345f
        private var tiltRaw = 0f
        private var tilt = 0f
        private var snowmanX = 0f
        private var snowmanVx = 0f
        private var rollAngle = 0f
        private var maxPileH = 100f
        private var ledgeF = 1f

        // Etoiles filantes & feux d'artifice
        private var starsOn = true
        private var starsNight = false
        private var starsInterval = 20f
        private var starsSpeedFactor = 1f
        private val starColorPalette = intArrayOf(
            Color.parseColor("#FFFFFF"), Color.parseColor("#FFD166"), Color.parseColor("#60D5FF"),
            Color.parseColor("#FF7EB6"), Color.parseColor("#6EE7B7"), Color.parseColor("#C084FC")
        )
        private var starsColors = intArrayOf(
            Color.parseColor("#FFFFFF"), Color.parseColor("#FFD166"), Color.parseColor("#60D5FF")
        )
        private var nightNow = true
        private var nightCheck = 0f
        private var nextShootT = 4f
        private var bgLuma = 0f
        private val shoots = ArrayList<Shoot>()
        private val giftOpenBoxes = ArrayList<GiftOpenBox>()
        private val fireworkRockets = ArrayList<FireworkRocket>()
        private val fireworkSmoke = ArrayList<FireworkSmoke>()
        private val fireworkSparks = ArrayList<FireworkSpark>()
        private val fireworkFlashes = ArrayList<FireworkFlash>()
        private val addXfer = PorterDuffXfermode(PorterDuff.Mode.ADD)
        private val fireworkColors = intArrayOf(
            Color.parseColor("#FF2A55"), Color.parseColor("#FFD966"),
            Color.parseColor("#00D4FF"), Color.parseColor("#10E88A"),
            Color.parseColor("#B44CFF"), Color.parseColor("#FF6B35"),
            Color.parseColor("#FF5EC4"), Color.parseColor("#FFF4C2"),
            Color.parseColor("#00F5D4"), Color.parseColor("#FFE66D"),
            Color.parseColor("#60A5FA"), Color.parseColor("#F43F5E"),
            Color.parseColor("#A3E635"), Color.parseColor("#E879F9")
        )
        private val fireworkPalettes = arrayOf(
            intArrayOf(Color.parseColor("#FF2A55"), Color.parseColor("#FFD966")),
            intArrayOf(Color.parseColor("#00D4FF"), Color.parseColor("#E0F7FF")),
            intArrayOf(Color.parseColor("#10E88A"), Color.parseColor("#FFE066")),
            intArrayOf(Color.parseColor("#B44CFF"), Color.parseColor("#FF5EC4")),
            intArrayOf(Color.parseColor("#FF6B35"), Color.parseColor("#FFE66D")),
            intArrayOf(Color.parseColor("#00F5D4"), Color.parseColor("#F15BB5")),
            intArrayOf(Color.parseColor("#FFFFFF"), Color.parseColor("#FFB3C6")),
            intArrayOf(Color.parseColor("#38BDF8"), Color.parseColor("#FDE047"))
        )

        // Neige sur les icones des applications (OFF par defaut au demarrage)
        private var ledgeOn = false
        private var lockOnly = false
        private var gridCols = 4
        private var gridRows = 6
        private var gridTopP = 0.08f
        private var gridBotP = 0.18f
        private var gridOffsetX = 0f
        private var gridOffsetY = 0f
        private var iconSize = 52f
        private var iconFine = 0f
        private var dockN = 4
        private var dockPosP = 0.07f
        private var gridShow = false
        private var ledge = FloatArray(0)
        private var ledgeRate = FloatArray(0)
        private var ledgeSlide = FloatArray(0)
        private val ledgeDisabled = HashSet<Int>()
        private val chunks = ArrayList<Chunk>()
        private val pos = FloatArray(2)
        private var seenPlowCall = -1L
        private var seenElvesCall = -1L
        private var seenShakeCall = -1L

        // Couleurs calculees une seule fois (evite les saccades)
        private val cSky1 = Color.parseColor("#070D18")
        private val cSky2 = Color.parseColor("#1F3358")
        private val cMoon = Color.parseColor("#FFF4D6")
        private val cGlow0 = Color.argb(90, 255, 244, 214)
        private val cGlow1 = Color.argb(0, 255, 244, 214)
        private val cSnow = Color.parseColor("#EAF2FF")
        private val cBall = Color.parseColor("#F4F8FF")
        private val cOutline = Color.parseColor("#B9CBE6")
        private val cArm = Color.parseColor("#6B4A2B")
        private val cDark = Color.parseColor("#2A2F3A")
        private val cCarrot = Color.parseColor("#F28C28")
        private val cRed = Color.parseColor("#D64550")
        private val cHat = Color.parseColor("#1E1E26")
        private val cWheel = Color.parseColor("#4A5262")
        private val cGlass = Color.parseColor("#BFE3F5")
        private val cMetal = Color.parseColor("#9AA3B2")
        private val cBlade = Color.parseColor("#D3D8E0")
        private val cLamp = Color.parseColor("#FFF1B0")
        private val cTire = Color.parseColor("#23262D")
        private val cArch = Color.parseColor("#101216")
        private val cSalt = Color.parseColor("#F5F2E8")
        private val cFur = Color.parseColor("#DCE8F5")
        private val cFurShade = Color.parseColor("#A9BBD3")
        private val cFurLight = Color.parseColor("#F4F8FF")
        private val cFace = Color.parseColor("#9CC4E8")
        private val cMouth = Color.parseColor("#5B1A24")
        private val bodyColors = intArrayOf(
            Color.parseColor("#D62F3A"), Color.parseColor("#F2B134"), Color.parseColor("#2E9E5B"),
            Color.parseColor("#3C8DDE"), Color.parseColor("#F07F26"), Color.parseColor("#8E5BD6")
        )
        private val bodyDarks = intArrayOf(
            Color.parseColor("#A1202A"), Color.parseColor("#C98A1E"), Color.parseColor("#1F7440"),
            Color.parseColor("#2A66A6"), Color.parseColor("#BC5E14"), Color.parseColor("#6A3CA8")
        )
        private val bodyLights = intArrayOf(
            Color.parseColor("#F26A73"), Color.parseColor("#FFD27A"), Color.parseColor("#6AD596"),
            Color.parseColor("#86BFF5"), Color.parseColor("#FFAE69"), Color.parseColor("#BE9BF0")
        )
        private var cBody = bodyColors[0]
        private var cBodyDark = bodyDarks[0]
        private var cBodyLight = bodyLights[0]

        // Photo de fond
        private var bgBmp: Bitmap? = null
        private var bgStamp = -1L
        private var bgW = 0
        private var bgH = 0
        private var dimAlpha = 0

        // Bonhomme de neige + interactions + audio
        private var snowmanStyle = 1
        private var snowmanScale = 0f
        private var snowmanRespawnDelay = 0f
        private var snowmanRespawnTimer = 0f
        private var snowmanHasAppeared = false
        private var snowmanPlowRespawnActive = false
        private var snowmanY = 0f
        private var snowmanInit = false
        private var snowmanJumpY = 0f
        private var snowmanJumpVy = 0f
        private var draggingSnowman = false
        private var dragStartX = 0f
        private var dragLastX = 0f
        private var dragLastY = 0f
        private var dragOffsetX = 0f
        private var dragOffsetY = 0f
        private var dragLastTimeMs = 0L
        private var dragMovedDist = 0f
        private var dragTrailAcc = 0f
        private var dragTiltTarget = 0f
        private var breakOnLand = false
        private var lastSnowmanTapMs = 0L
        private var snowmanGiantLevel = 0
        private var snowmanGiantScale = 1f
        private var snowmanGiantTargetScale = 1f
        private var snowmanGiantTimer = 0f
        private var snowmanStressCrack = 0f
        private var wobbleA = 0f
        private var wobbleV = 0f
        private var collapsed = false
        private var standingUp = false
        private var collapseP = 0f
        private var collapseWait = 0f
        private val collapseRebuildDelay = 2f
        private var snowmanSinking = false
        private var snowmanSinkP = 0f
        private var snowmanSinkHoleX = 0f
        private var snowmanMelted = false
        private var snowmanMeltedTimer = 0f
        private var snowmanMeltedX = 0f
        private var snowmanMeltedY = 0f
        private var snowmanMeltedFireX = 0f
        private val waterSplashes = ArrayList<WaterSplash>()
        private val snowmanDebris = ArrayList<SnowDebris>()

        private val soundPlayer = CozySoundPlayer()
        private var soundsOn = true
        private var bellSound = 0
        private var vibBellOn = true
        private var vibFireworkOn = true
        private var vibDurationPct = 10

        // Chasse-neige
        private var plowScale = 1.2f
        private var plowBounceAmp = 1.1f * d
        private val plowPhoto: Bitmap? by lazy {
            try { BitmapFactory.decodeResource(this@SnowWallpaperService.resources, R.drawable.plow) } catch (e: Throwable) { null }
        }
        private var plowing = false
        private var plowX = 0f
        private var plowDir = 1f
        private var plowLoop = false
        private var plowEdge = 0
        private var plowPassCount = 0
        private var plowRemoveSnowman = false
        private var plowY = 0f
        private var plowAngle = 0f
        private var plowTargetAngle = 0f
        private var plowStartX = 0f
        private var plowRatio = 0f
        private var plowSnowLoad = 0f
        private var plowClodAcc = 0f
        private val plowClods = ArrayList<PlowClod>()
        private var lastPlowEnd = 0f
        private var plowMotion = 0f
        private var plowSmokeTimer = 0f
        private var beaconPhase = 0f
        private val smokePuffs = ArrayList<Puff>()

        private val snowmanPhoto: Bitmap? by lazy {
            try { BitmapFactory.decodeResource(this@SnowWallpaperService.resources, R.drawable.snowman) } catch (e: Throwable) { null }
        }
        private var screenShake = 0f
        private var tapPlowOn = false
        private var elvesOn = true
        private var elfStyle = 0
        private var elfRandomStyle = true
        private var elfMode = 3
        private var elfCount = 0
        private var elfInterval = 600f
        private var elfSpeed = 1f
        private var elfScale = 0.90f
        private var elfCountdown = 12f
        private val elves = ArrayList<ElfActor>()
        private val elfBalls = ArrayList<ElfSnowball>()
        private val teamBalls = ArrayList<TeamBattleBall>()
        private val battleWalls = ArrayList<BattleWall>()
        private val elfSnowmen = ArrayList<ElfSnowman>()
        private val frozenHoles = ArrayList<FrozenHole>()
        private val campfires = ArrayList<Campfire>()
        private val campEmbers = ArrayList<CampEmber>()
        private var nextCampfireId = 1
        private val skatingRinks = ArrayList<SkatingRink>()
        private val skateTracks = ArrayList<SkateTrack>()
        private val snowTracks = ArrayList<SnowTrack>()
        private var chairliftOn = true
        private var chairliftFreq = 2
        private var chairliftDir = 2
        private var chairliftActiveDir = 1
        private var chairliftBatchLeft = 3
        private var chairliftSpawnTimer = 2.0f
        private val chairliftRecentGaps = ArrayList<Float>()
        private val chairliftMixQueue = ArrayList<Int>()
        private var chairliftEmptyStreak = 0
        private var chairliftWheelPhase = 0f
        private var chairliftCableBounce = 0f
        private var chairCableDragging = false
        private var chairCableDragX = 0f
        private var chairCableDragY = 0f
        private var chairCableDragBaseY = 0f
        private var chairCableDragPull = 0f
        private var chairCableDragCreakCd = 0f
        private var chairCableWaveActive = false
        private var chairCableWaveX = 0f
        private var chairCableWaveAmp = 0f
        private var chairCableWaveAge = 0f
        private val chairliftChairs = ArrayList<ChairliftChair>()
        private val chairSnowDrops = ArrayList<ChairSnowDrop>()
        private var draggingChairRider: ChairDragState? = null
        private val parachuteElves = ArrayList<ParachuteElf>()
        private val parachuteStars = ArrayList<ParachuteStar>()
        private val chairStarColors = intArrayOf(0xFFFDE68A.toInt(), 0xFFFFFFFF.toInt(), 0xFFFCA5A5.toInt(), 0xFFBAE6FD.toInt(), 0xFFFBBF24.toInt())
        // Live weather atmosphere (Open-Meteo)
        private var weatherOn = true
        private var weatherApplyScene = false
        private var weatherThermoOn = true
        private var weatherThermoStyle = 4
        private var weatherThermoX = 88
        private var weatherThermoY = 1
        private var weatherThermoScale = 1f
        private var weatherThermoOpacity = 0
        private var weatherUnit = 0
        private var weatherCity = ""
        private var weatherLat = 0f
        private var weatherLon = 0f
        private var weatherTempC = 0f
        private var weatherApparentC = 0f
        private var weatherCode = 3
        private var weatherCondition = "clear"
        private var weatherIntensity = 0f
        private var weatherCloudCover = 0f
        private var weatherWindKmh = 0f
        private var weatherIsDay = true
        private var weatherFetchedMs = 0L
        @Volatile private var weatherFetching = false
        private var weatherSource = "Météo-France"
        private var weatherForecastJson = ""
        @Volatile private var weatherForecastDays: List<WeatherForecastDay> = emptyList()
        private val thermoHitRect = RectF()
        private val weatherPopupRect = RectF()
        private val weatherPopupRefreshRect = RectF()
        private var weatherPopupOpen = false
        private var weatherPopupAnim = 0f
        private var weatherRefreshMin = 15
        private var weatherRefreshFlash = 0f
        private var weatherLastStamp = 0L
        private var weatherStampTimer = 0f
        private var weatherOverlayView: View? = null
        private var weatherOverlayWm: WindowManager? = null
        private val mainUiHandler = Handler(Looper.getMainLooper())
        private var weatherActive = false
        private var weatherSuppressSnow = false
        private var weatherCloudMix = 0f
        private var weatherFogMix = 0f
        private var weatherRainMix = 0f
        private var weatherStormMix = 0f
        private var weatherFlashAlpha = 0f
        private var weatherFlashTimer = 4.5f
        private var weatherFlashForkX = 0.5f
        private var weatherCheckTimer = 0f
        private val weatherClouds = ArrayList<WeatherCloud>()
        private val weatherRainDrops = ArrayList<WeatherRainDrop>()
        private val weatherSplashes = ArrayList<WeatherSplash>()
        private val chairSides = intArrayOf(-1, 1)
        private val chairWheelSigns = floatArrayOf(-7f, 0f, 7f)
        private val chairPair24 = floatArrayOf(-2.4f, 2.4f)
        private val chairPair18 = floatArrayOf(-1.8f, 1.8f)
        private val chairPair26 = floatArrayOf(-2.6f, 2.6f)
        private val chairTunics = intArrayOf(0xFF235B38.toInt(), 0xFFBE2D2F.toInt(), 0xFF2B6CB0.toInt(), 0xFF6B21A8.toInt(), 0xFFD62839.toInt(), 0xFFD99B26.toInt(), 0xFF4A6B35.toInt(), 0xFF172554.toInt(), 0xFFDB2777.toInt(), 0xFF0F766E.toInt())
        private val chairBelts = intArrayOf(0xFFBE2D2F.toInt(), 0xFF1E6B3E.toInt(), 0xFFD6E8FA.toInt(), 0xFFFFD166.toInt(), 0xFF2E9E5B.toInt(), 0xFF6B4226.toInt(), 0xFF7B4B2A.toInt(), 0xFF93C5FD.toInt(), 0xFF34D399.toInt(), 0xFF78350F.toInt())
        private val chairBuckles = intArrayOf(0xFFFFD166.toInt(), 0xFFFFD166.toInt(), 0xFF7DD3FC.toInt(), 0xFFFFF4B8.toInt(), 0xFFFFD166.toInt(), 0xFFFFF3B0.toInt(), 0xFFE6A024.toInt(), 0xFFFFD166.toInt(), 0xFFFFFFFF.toInt(), 0xFFFBBF24.toInt())
        private val chairHats = intArrayOf(0xFFBE2D2F.toInt(), 0xFFBE2D2F.toInt(), 0xFF1E4E8C.toInt(), 0xFF581C87.toInt(), 0xFFD62839.toInt(), 0xFFB87A14.toInt(), 0xFF3A5328.toInt(), 0xFF1E3A8A.toInt(), 0xFFBE185D.toInt(), 0xFF115E59.toInt())
        private val chairTrims = intArrayOf(0xFFFFD166.toInt(), 0xFFF4F8FF.toInt(), 0xFFFFFFFF.toInt(), 0xFFFFD166.toInt(), 0xFFFFFFFF.toInt(), 0xFFFFF8E1.toInt(), 0xFFD62839.toInt(), 0xFFFFD166.toInt(), 0xFFFDF2F8.toInt(), 0xFFFDE68A.toInt())
        private val chairBoots = intArrayOf(0xFF252A31.toInt(), 0xFF3B2314.toInt(), 0xFF2D3748.toInt(), 0xFF1F1B2E.toInt(), 0xFF2B2B2B.toInt(), 0xFF4E2E18.toInt(), 0xFF3E2723.toInt(), 0xFF0F172A.toInt(), 0xFF3F2E3E.toInt(), 0xFF292524.toInt())
        private val chairSkins = intArrayOf(0xFFECDCBB.toInt(), 0xFFF0DFC2.toInt(), 0xFFF3E5D0.toInt(), 0xFFECDCBB.toInt(), 0xFFF0DFC2.toInt(), 0xFFF2DEBE.toInt(), 0xFFEAD4B2.toInt(), 0xFFF3E5D0.toInt(), 0xFFFCE7D6.toInt(), 0xFFECCFA8.toInt())
        private val chairScarves = intArrayOf(0xFFBE2D2F.toInt(), 0xFF1E6B3E.toInt(), 0xFF60A5FA.toInt(), 0xFFFDE047.toInt(), 0xFF2E9E5B.toInt(), 0xFFDC2626.toInt(), 0xFFD62839.toInt(), 0xFF38BDF8.toInt(), 0xFFF472B6.toInt(), 0xFFF59E0B.toInt())
        private val chairScarfStripes = intArrayOf(0xFFFFD166.toInt(), 0xFFFFFFFF.toInt(), 0xFFFFFFFF.toInt(), 0xFF7E22CE.toInt(), 0xFFFFFFFF.toInt(), 0xFFFFF8E1.toInt(), 0xFFFFFFFF.toInt(), 0xFFE0F2FE.toInt(), 0xFFFFFFFF.toInt(), 0xFFFEF3C7.toInt())
        private var nextRinkId = 1
        private var snowmanIceSlideVx = 0f
        private var snowmanIceSpin = 0f
        private var snowmanIceRinkId = 0
        private var snowmanIceTrackAcc = 0f
        private val snowSplats = ArrayList<SnowSplat>()
        private val splatParticles = ArrayList<SplatParticle>()
        private var snowSplatSize = 1f
        private var draggingElf: ElfActor? = null
        private var draggingElfSnowman: ElfSnowman? = null
        private var elfSmDragOffsetX = 0f
        private var elfSmDragOffsetY = 0f
        private var elfSmDragLastX = 0f
        private var elfSmDragLastY = 0f
        private var elfSmDragLastTimeMs = 0L
        private var elfSmDragTiltTarget = 0f
        private var elfSmDragTrailAcc = 0f
        private var elfDragMoved = 0f
        private var elfDragLastX = 0f
        private var elfDragLastY = 0f
        private val funPopups = ArrayList<FunPopup>()
        private val snowSplatFrames: List<Bitmap> by lazy {
            listOf(R.drawable.splat_1).mapNotNull {
                try { BitmapFactory.decodeResource(this@SnowWallpaperService.resources, it) } catch (e: Throwable) { null }
            }
        }
        private var stalactitesOn = true
        private var stalactiteStyle = 0
        private var stalactiteOpacity = 0.65f
        private var stalactiteScale = 1f
        private var stalactiteRegenDelay = 30f
        private val icicles = ArrayList<Icicle>()
        private val iceShards = ArrayList<IceShard>()
        private val icicleCraters = ArrayList<IcicleImpact>()


        // Secousses / chocs sur le telephone
        private val sm = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        private val linearSensor: Sensor? = sm.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION)
        private val gravSensor: Sensor? = sm.getDefaultSensor(Sensor.TYPE_GRAVITY)
        private val accSensor: Sensor? =
            if (linearSensor == null || gravSensor == null) sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) else null
        private var lastShakeNs = 0L
        private var gxFilt = 0f
        private val sensorListener = object : SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                val ax = event.values[0]
                val ay = event.values[1]
                val az = event.values[2]
                when (event.sensor.type) {
                    Sensor.TYPE_GRAVITY -> {
                        tiltRaw = (-ax / 9.81f).coerceIn(-1f, 1f)
                    }
                    Sensor.TYPE_LINEAR_ACCELERATION -> {
                        checkShake(sqrt(ax * ax + ay * ay + az * az), event.timestamp)
                    }
                    Sensor.TYPE_ACCELEROMETER -> {
                        gxFilt += (ax - gxFilt) * 0.1f
                        if (gravSensor == null) tiltRaw = (-gxFilt / 9.81f).coerceIn(-1f, 1f)
                        if (linearSensor == null) {
                            checkShake(abs(sqrt(ax * ax + ay * ay + az * az) - 9.81f), event.timestamp)
                        }
                    }
                }
            }

            override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
        }

        private fun checkShake(mag: Float, ts: Long) {
            if (mag > shakeThr && ts - lastShakeNs > 1_500_000_000L) {
                lastShakeNs = ts
                onShake()
            }
        }

        // Une image par rafraichissement de l'ecran : mouvement fluide
        private val frameCb = object : Choreographer.FrameCallback {
            override fun doFrame(frameTimeNanos: Long) {
                if (!visible) return
                step(frameTimeNanos)
                choreographer.postFrameCallback(this)
            }
        }

        override fun onCreate(holder: SurfaceHolder) {
            super.onCreate(holder)
            setTouchEventsEnabled(true)
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            w = width
            h = height
            val mr = 26f * d
            moonGlow = RadialGradient(
                w * 0.76f, h * 0.14f, mr * 3.2f, cGlow0, cGlow1, Shader.TileMode.CLAMP
            )
            pile = FloatArray((w / colW).toInt() + 2)
            stars = FloatArray(90 * 3)
            for (i in 0 until 90) {
                stars[i * 3] = Random.nextFloat() * w
                stars[i * 3 + 1] = Random.nextFloat() * h * 0.55f
                stars[i * 3 + 2] = (0.6f + Random.nextFloat() * 1.2f) * d
            }
            flakes.clear()
            snowmanInit = false
            snowmanX = w * 0.22f
            loadSettings()
            bgStamp = -1L
            loadBackground()
            ensureScene()
            updateTime()
        }

        override fun onVisibilityChanged(v: Boolean) {
            visible = v
            soundPlayer.setVisible(v)
            choreographer.removeFrameCallback(frameCb)
            sm.unregisterListener(sensorListener)
            if (v) {
                lastT = 0L
                loadSettings()
                loadBackground()
                ensureScene()
                updateTime()
                if (linearSensor != null) {
                    sm.registerListener(sensorListener, linearSensor, SensorManager.SENSOR_DELAY_GAME)
                }
                if (gravSensor != null && (tiltSnowOn || tiltManOn)) {
                    sm.registerListener(sensorListener, gravSensor, SensorManager.SENSOR_DELAY_GAME)
                }
                if (accSensor != null) {
                    sm.registerListener(sensorListener, accSensor, SensorManager.SENSOR_DELAY_GAME)
                }
                if (weatherOn && weatherCity.isNotEmpty() && weatherRefreshMin > 0) {
                    val intervalMs = weatherRefreshMin * 60_000L
                    if (weatherFetchedMs <= 0L || System.currentTimeMillis() - weatherFetchedMs >= intervalMs) {
                        refreshWeatherBackground()
                    }
                }
                choreographer.postFrameCallback(frameCb)
            } else {
                dismissWeatherOverlay()
            }
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            super.onSurfaceDestroyed(holder)
            visible = false
            soundPlayer.setVisible(false)
            choreographer.removeFrameCallback(frameCb)
            sm.unregisterListener(sensorListener)
            dismissWeatherOverlay()
        }

        override fun onDestroy() {
            super.onDestroy()
            visible = false
            soundPlayer.release()
            choreographer.removeFrameCallback(frameCb)
            sm.unregisterListener(sensorListener)
            dismissWeatherOverlay()
            auroraBmp?.recycle()
            auroraBmp = null
            auroraCanvas = null
            auroraRayBmps?.forEach { it.recycle() }
            auroraRayBmps = null
            auroraRimBmp?.recycle()
            auroraRimBmp = null
            auroraWashBmp?.recycle()
            auroraWashBmp = null
            softWhiteGlowBmp?.recycle()
            softWhiteGlowBmp = null
            softGoldGlowBmp?.recycle()
            softGoldGlowBmp = null
            smokeSoftBmp?.recycle()
            smokeSoftBmp = null
            craterDayBmp?.recycle()
            craterDayBmp = null
            craterNightBmp?.recycle()
            craterNightBmp = null
            moonSpriteBmp?.recycle()
            moonSpriteBmp = null
            glowColorFilters.clear()
        }

        override fun onTouchEvent(event: MotionEvent) {
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    touchActive = true
                    touchX = event.x
                    touchY = event.y
                    // If 4-day weather forecast popup is open, refresh / consume / dismiss on background tap
                    if (weatherPopupOpen) {
                        val rPad = 10f * d
                        if (!weatherPopupRefreshRect.isEmpty &&
                            event.x >= weatherPopupRefreshRect.left - rPad &&
                            event.x <= weatherPopupRefreshRect.right + rPad &&
                            event.y >= weatherPopupRefreshRect.top - rPad &&
                            event.y <= weatherPopupRefreshRect.bottom + rPad
                        ) {
                            refreshWeatherBackground()
                            vibratePattern(longArrayOf(0L, 12L))
                            return
                        }
                        if (!weatherPopupRect.isEmpty && weatherPopupRect.contains(event.x, event.y)) {
                            return
                        }
                        weatherPopupOpen = false
                        vibratePattern(longArrayOf(0L, 8L))
                        return
                    }
                    // Tap directly on the thermometer pill to open the 4-day forecast popup OVER home screen icons
                    if (weatherOn && weatherThermoOn && weatherCity.isNotEmpty() && weatherFetchedMs > 0L && !thermoHitRect.isEmpty) {
                        val tPad = 8f * d
                        if (event.x >= thermoHitRect.left - tPad &&
                            event.x <= thermoHitRect.right + tPad &&
                            event.y >= thermoHitRect.top - tPad &&
                            event.y <= thermoHitRect.bottom + tPad
                        ) {
                            vibratePattern(longArrayOf(0L, 12L))
                            showWeatherPopupOverIcons()
                            return
                        }
                    }
                    tapStalactite(event.x, event.y)

                    val sx = snowmanX
                    val baseSnowY = snowmanY - snowmanJumpY
                    if (
                        snowmanOn && !collapsed && !standingUp && !snowmanSinking && !snowmanMelted && snowmanScale > 0.5f &&
                        abs(event.x - sx) < 38f * d * snowmanSize &&
                        event.y <= baseSnowY + 14f * d &&
                        event.y >= baseSnowY - 84f * d * snowmanSize
                    ) {
                        draggingSnowman = true
                        dragStartX = event.x
                        dragLastX = event.x
                        dragLastY = event.y
                        dragOffsetX = sx - event.x
                        dragOffsetY = baseSnowY - event.y
                        dragLastTimeMs = System.currentTimeMillis()
                        dragMovedDist = 0f
                        dragTiltTarget = 0f
                        snowmanVx = 0f
                        snowmanJumpVy = 0f
                        breakOnLand = false
                        rollAngle = 0f
                        burst(event.x, event.y)
                        return
                    }
                    // Interactive tap or grab on overhead alpine chairlift seat
                    if (chairliftOn && chairliftChairs.isNotEmpty()) {
                        val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
                        for (ci in chairliftChairs.size - 1 downTo 0) {
                            val ch = chairliftChairs[ci]
                            val cy = chairliftCableY(ch.x)
                            val seatY = cy + 32f * chScale
                            val hitW = if (ch.riders.size == 2) 32f * chScale else 28f * chScale
                            if (abs(event.x - ch.x) <= hitW && event.y >= cy - 4f * chScale && event.y <= seatY + 26f * chScale) {
                                if (!ch.frosted && ch.riders.isNotEmpty()) {
                                    val riderIdx = if (ch.riders.size == 2 && event.x >= ch.x) 1 else 0
                                    val rider = ch.riders[riderIdx]
                                    val anchor = chairRiderWorldAnchor(ch, riderIdx, chScale)
                                    draggingChairRider = ChairDragState(
                                        chair = ch,
                                        rider = rider,
                                        riderIdx = riderIdx,
                                        startX = event.x,
                                        startY = event.y,
                                        x = anchor[0],
                                        y = anchor[1],
                                        lastX = event.x,
                                        lastY = event.y
                                    )
                                    ch.swingVel += (if (event.x < ch.x) 1f else -1f) * 0.55f
                                    vibratePattern(longArrayOf(0L, 14L))
                                    return
                                }
                                // Empty frosted chair: instant tap swing + snow drop
                                ch.swingVel += (if (event.x < ch.x) 1f else -1f) * 3.1f + (Random.nextFloat() - 0.5f) * 0.6f
                                ch.skiVel += ch.swingVel * 0.55f
                                chairliftCableBounce = max(chairliftCableBounce, 0.9f)
                                ch.snowCap = max(0f, ch.snowCap - 0.45f)
                                val dropCount = 3 + Random.nextInt(3)
                                for (k in 0 until dropCount) {
                                    if (chairSnowDrops.size >= 60) chairSnowDrops.removeAt(0)
                                    chairSnowDrops.add(
                                        ChairSnowDrop(
                                            ch.x + (Random.nextFloat() - 0.5f) * 28f * chScale,
                                            seatY + (Random.nextFloat() - 0.3f) * 8f * chScale,
                                            (Random.nextFloat() - 0.5f) * 38f * d,
                                            (18f + Random.nextFloat() * 34f) * d,
                                            (2.1f + Random.nextFloat() * 1.9f) * d,
                                            4.5f
                                        )
                                    )
                                }
                                emitSnowBurstAt(ch.x, seatY, 10, 62f * d)
                                burst(ch.x, seatY)
                                vibratePattern(longArrayOf(0L, 18L))
                                return
                            }
                        }
                        // Grab the chairlift haul cable directly to pluck it like a guitar string (or slingshot a rider!)
                        val leftX = 18f * d
                        val rightX = max(leftX + 10f, w.toFloat() - 18f * d)
                        if (event.x >= leftX + 6f * d && event.x <= rightX - 6f * d) {
                            val cabY = chairliftCableY(event.x)
                            if (abs(event.y - cabY) <= 18f * d) {
                                chairCableDragging = true
                                chairCableDragX = event.x
                                chairCableDragBaseY = cabY
                                chairCableDragY = cabY
                                chairCableDragPull = 0f
                                chairCableDragCreakCd = 0.08f
                                chairCableWaveActive = false
                                soundPlayer.playCableCreak()
                                vibratePattern(longArrayOf(0L, 10L))
                                return
                            }
                        }
                    }
                    // Interactive tap on active fishing hole/bobber (instant bite!) or lingering frozen hole
                    if (elvesOn) {
                        for (e in elves) {
                            if (e.mode == 3 && e.phase == 1) {
                                val hgy = h - 4f * d - pileAt(e.fishHoleX)
                                if (abs(event.x - e.fishHoleX) <= 28f * d * max(0.75f, e.size) && abs(event.y - hgy) <= 30f * d) {
                                    e.fishRipple = 0.01f
                                    emitSnowBurstAt(e.fishHoleX, hgy - 2f * d, 7, 58f * d)
                                    if (e.fishSubPhase == "fish") {
                                        e.fishSubPhase = "bite"
                                        e.fishTimer = 0f
                                        emitFunPopups(e.fishHoleX, hgy - 20f * d, 3, true)
                                    }
                                    return
                                }
                            }
                        }
                        for (fh in frozenHoles) {
                            val hgy = h - 4f * d - pileAt(fh.x)
                            if (abs(event.x - fh.x) <= fh.rx * 1.45f && abs(event.y - hgy) <= 24f * d) {
                                fh.ripple = 0.01f
                                emitSnowBurstAt(fh.x, hgy - 1f * d, 5, 42f * d)
                                return
                            }
                        }
                        // Interactive tap on a campfire -> stoke flames, burst warm embers & light if building
                        for (cf in campfires) {
                            val cgy = h - 4f * d - pileAt(cf.x)
                            if (abs(event.x - cf.x) <= 34f * d * max(0.75f, cf.size) && abs(event.y - (cgy - 14f * d)) <= 38f * d) {
                                cf.flare = 1f
                                if (cf.state == "build" && cf.stones >= 7 && cf.logs >= 1) {
                                    cf.state = "burning"
                                    cf.burnLevel = max(cf.burnLevel, 0.35f)
                                } else if (cf.state == "dying") {
                                    cf.life = max(0f, cf.life - 3.5f)
                                    cf.burnLevel = max(cf.burnLevel, 0.32f)
                                }
                                for (sp in 0 until 14) {
                                    val ang = -PI.toFloat() * (0.2f + Random.nextFloat() * 0.6f)
                                    val spd = (32f + Random.nextFloat() * 68f) * d
                                    val col = when (sp % 3) {
                                        0 -> Color.rgb(255, 243, 176)
                                        1 -> Color.rgb(255, 186, 8)
                                        else -> Color.rgb(244, 140, 6)
                                    }
                                    campEmbers.add(
                                        CampEmber(
                                            cf.x + (Random.nextFloat() - 0.5f) * 14f * d * cf.size,
                                            cgy - 8f * d * cf.size,
                                            cos(ang) * spd,
                                            sin(ang) * spd - 18f * d,
                                            (1.2f + Random.nextFloat() * 1.5f) * d,
                                            0.7f + Random.nextFloat() * 0.7f,
                                            false,
                                            col
                                        )
                                    )
                                }
                                emitFunPopups(cf.x, cgy - 28f * d * cf.size, 3, true)
                                return
                            }
                        }
                    }
                    // Grabbing an elf to lift/wiggle or tap
                    for (i in elves.indices.reversed()) {
                        val e = elves[i]
                        val egy = h - 4f * d - pileAt(e.x) - e.jumpY
                        val hitHalfW = 22f * d * e.size
                        val hitH = 54f * d * e.size
                        if (abs(event.x - e.x) <= hitHalfW && event.y <= egy + 12f * d && event.y >= egy - hitH) {
                            if (e.mode == 7 || e.mode == 8) {
                                triggerElfTap(e, event.x, event.y)
                                return
                            }
                            draggingElf = e
                            e.dragging = true
                            e.dragOffsetX = e.x - event.x
                            e.dragOffsetY = egy - event.y
                            e.jumpVy = 0f
                            e.wigglePhase = e.stridePhase
                            elfDragMoved = 0f
                            elfDragLastX = event.x
                            elfDragLastY = event.y
                            emitSnowBurstAt(e.x, egy - 12f * d * e.size, 6, 65f * d)
                            return
                        }
                    }
                    // Grabbing an elf-built snowman to lift, carry & drop it
                    if (snowmanOn) {
                        for (i in elfSnowmen.indices.reversed()) {
                            val m = elfSnowmen[i]
                            if (m.endMode != 0 || m.collapsed || m.standingUp) continue
                            val mgy = h - 4f * d - pileAt(m.x)
                            val mBaseY = (m.y ?: mgy) - m.jumpY
                            if (
                                abs(event.x - m.x) < 38f * d * snowmanSize &&
                                event.y <= mBaseY + 14f * d &&
                                event.y >= mBaseY - 84f * d * snowmanSize
                            ) {
                                draggingElfSnowman = m
                                elfSmDragOffsetX = m.x - event.x
                                elfSmDragOffsetY = mBaseY - event.y
                                elfSmDragLastX = event.x
                                elfSmDragLastY = event.y
                                elfSmDragLastTimeMs = System.currentTimeMillis()
                                elfSmDragTiltTarget = 0f
                                elfSmDragTrailAcc = 0f
                                m.vx = 0f
                                m.jumpVy = 0f
                                burst(event.x, event.y)
                                return
                            }
                        }
                    }
                    handleTap(event.x, event.y)
                }
                MotionEvent.ACTION_MOVE -> {
                    touchX = event.x
                    touchY = event.y
                    val heldRider = draggingChairRider
                    if (heldRider != null) {
                        val ch = heldRider.chair
                        if (!chairliftChairs.contains(ch) || !ch.riders.contains(heldRider.rider)) {
                            releaseChairRiderToParachute(heldRider)
                            return
                        }
                        val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
                        val dx = event.x - heldRider.lastX
                        val dy = event.y - heldRider.lastY
                        heldRider.moved += hypot(dx, dy)
                        heldRider.vx = dx * 32f
                        heldRider.vy = dy * 32f
                        heldRider.lastX = event.x
                        heldRider.lastY = event.y
                        val anchor = chairRiderWorldAnchor(ch, heldRider.riderIdx, chScale)
                        val dist = hypot(event.x - anchor[0], event.y - anchor[1])
                        val breakDist = 114f * chScale
                        heldRider.stretchRatio = min(1.15f, dist / max(1f, breakDist))
                        heldRider.x = event.x
                        heldRider.y = event.y + 6f * chScale
                        val pullTorque = ((event.x - anchor[0]) / (26f * chScale)).coerceIn(-2.6f, 2.6f)
                        ch.swingVel += pullTorque * 0.14f
                        chairliftCableBounce = max(chairliftCableBounce, min(0.75f, heldRider.stretchRatio * 0.65f))
                        if (heldRider.moved > 12f * d && dist > breakDist) {
                            releaseChairRiderToParachute(heldRider)
                        }
                        return
                    }
                    if (chairCableDragging) {
                        val leftX = 18f * d
                        val rightX = max(leftX + 10f, w.toFloat() - 18f * d)
                        val px = event.x.coerceIn(leftX + 14f * d, max(leftX + 15f * d, rightX - 14f * d))
                        val anchor = chairliftAnchorY()
                        val sag = min(26f * d, h * 0.032f)
                        val u = ((px - leftX) / (rightX - leftX)).coerceIn(0f, 1f)
                        val baseY = anchor + sag * 4f * u * (1f - u)
                        val maxPullDown = min(92f * d, h * 0.16f)
                        val maxPullUp = 36f * d
                        val clampedPull = (event.y - baseY).coerceIn(-maxPullUp, maxPullDown)
                        val prevPull = chairCableDragPull
                        chairCableDragX = px
                        chairCableDragBaseY = baseY
                        chairCableDragPull = clampedPull
                        chairCableDragY = baseY + clampedPull

                        if (abs(clampedPull - prevPull) > 3.5f * d && chairCableDragCreakCd <= 0f) {
                            chairCableDragCreakCd = 0.24f
                            soundPlayer.playCableCreak()
                            if (clampedPull >= 46f * d && prevPull < 46f * d) {
                                vibratePattern(longArrayOf(0L, 18L, 12L, 18L))
                            }
                        }
                        val tension = min(1f, abs(clampedPull) / (46f * d))
                        if (tension > 0.35f) {
                            for (ch in chairliftChairs) {
                                val dist = abs(ch.x - px)
                                if (dist < 140f * d) {
                                    val wgt = 1f - dist / (140f * d)
                                    ch.swingVel += (if (ch.x < px) 1f else -1f) * wgt * tension * 0.09f
                                    ch.skiVel += sin(t * 18f + ch.seed) * wgt * tension * 0.35f
                                }
                            }
                        }
                        return
                    }
                    val heldElf = draggingElf
                    if (heldElf != null) {
                        val dx = event.x - elfDragLastX
                        val dy = event.y - elfDragLastY
                        elfDragMoved += hypot(dx, dy)
                        elfDragLastX = event.x
                        elfDragLastY = event.y
                        val margin = 20f * d * heldElf.size
                        heldElf.x = (event.x + heldElf.dragOffsetX).coerceIn(margin, max(margin + 1f, w - margin))
                        val groundY = h - 4f * d - pileAt(heldElf.x)
                        val minBaseY = 58f * d * heldElf.size
                        val targetBaseY = (event.y + heldElf.dragOffsetY).coerceIn(minBaseY, max(minBaseY, groundY))
                        heldElf.jumpY = max(0f, groundY - targetBaseY)
                        heldElf.jumpVy = 0f
                        if (abs(dx) > 1.5f * d) heldElf.dir = if (dx >= 0f) 1f else -1f
                        return
                    }
                    if (draggingSnowman) {
                        val now = System.currentTimeMillis()
                        val dtMove = max(0.008f, (now - dragLastTimeMs) / 1000f)
                        val dx = event.x - dragLastX
                        val dy = event.y - dragLastY
                        dragMovedDist += hypot(dx, dy)

                        val lim = 28f * d * snowmanSize
                        snowmanX = (event.x + dragOffsetX).coerceIn(lim, max(lim + 1f, w - lim))

                        val groundY = snowmanSupportYAt(snowmanX)
                        snowmanY = groundY
                        val minBaseY = 76f * d * snowmanSize
                        val targetBaseY = (event.y + dragOffsetY).coerceIn(minBaseY, max(minBaseY, groundY))
                        snowmanJumpY = max(0f, groundY - targetBaseY)
                        snowmanJumpVy = 0f

                        rollAngle = 0f
                        snowmanVx = 0f
                        val pullVx = dx / dtMove
                        dragTiltTarget = (pullVx / (36f * d)).coerceIn(-12f, 12f)

                        dragTrailAcc += hypot(dx, dy)
                        if (dragTrailAcc >= 7f * d && snowmanJumpY < 10f * d) {
                            dragTrailAcc = 0f
                            emitSnowmanPowder(2, if (dx >= 0f) 1f else -1f)
                        }
                        dragLastX = event.x
                        dragLastY = event.y
                        dragLastTimeMs = now
                        return
                    }
                    val heldElfSm = draggingElfSnowman
                    if (heldElfSm != null) {
                        val now = System.currentTimeMillis()
                        val dtMove = max(0.008f, (now - elfSmDragLastTimeMs) / 1000f)
                        val dx = event.x - elfSmDragLastX
                        val dy = event.y - elfSmDragLastY
                        val lim = 28f * d * snowmanSize
                        heldElfSm.x = (event.x + elfSmDragOffsetX).coerceIn(lim, max(lim + 1f, w - lim))
                        val supportY = snowmanSupportYAt(heldElfSm.x)
                        heldElfSm.y = supportY
                        val minBaseY = 76f * d * snowmanSize
                        val targetBaseY = (event.y + elfSmDragOffsetY).coerceIn(minBaseY, max(minBaseY, supportY))
                        heldElfSm.jumpY = max(0f, supportY - targetBaseY)
                        heldElfSm.jumpVy = 0f
                        heldElfSm.vx = 0f
                        val pullVx = dx / dtMove
                        elfSmDragTiltTarget = (pullVx / (34f * d)).coerceIn(-12f, 12f)
                        heldElfSm.lean += (elfSmDragTiltTarget - heldElfSm.lean) * 0.45f
                        elfSmDragTrailAcc += hypot(dx, dy)
                        if (elfSmDragTrailAcc >= 7f * d && heldElfSm.jumpY < 10f * d) {
                            elfSmDragTrailAcc = 0f
                            emitSnowBurstAt(heldElfSm.x - (if (dx >= 0f) 1f else -1f) * 8f * d, supportY - 4f * d, 2, 48f * d)
                        }
                        elfSmDragLastX = event.x
                        elfSmDragLastY = event.y
                        elfSmDragLastTimeMs = now
                        return
                    }
                    tapStalactite(event.x, event.y)
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    touchActive = false
                    val heldRider = draggingChairRider
                    if (heldRider != null) {
                        draggingChairRider = null
                        val ch = heldRider.chair
                        val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
                        if (!chairliftChairs.contains(ch) || !ch.riders.contains(heldRider.rider)) {
                            releaseChairRiderToParachute(heldRider)
                            return
                        }
                        if (heldRider.moved <= 10f * d) {
                            // Simple tap: swing + snow burst + falling snow clumps + giggle
                            val cy = chairliftCableY(ch.x)
                            val seatY = cy + 32f * chScale
                            ch.swingVel += (if (heldRider.startX < ch.x) 1f else -1f) * 3.1f + (Random.nextFloat() - 0.5f) * 0.6f
                            ch.skiVel += ch.swingVel * 0.55f
                            ch.laughTimer = 1.85f
                            chairliftCableBounce = max(chairliftCableBounce, 0.9f)
                            ch.snowCap = max(0f, ch.snowCap - 0.45f)
                            val dropCount = 3 + Random.nextInt(3)
                            for (k in 0 until dropCount) {
                                if (chairSnowDrops.size >= 60) chairSnowDrops.removeAt(0)
                                chairSnowDrops.add(
                                    ChairSnowDrop(
                                        ch.x + (Random.nextFloat() - 0.5f) * 28f * chScale,
                                        seatY + (Random.nextFloat() - 0.3f) * 8f * chScale,
                                        (Random.nextFloat() - 0.5f) * 38f * d,
                                        (18f + Random.nextFloat() * 34f) * d,
                                        (2.1f + Random.nextFloat() * 1.9f) * d,
                                        4.5f
                                    )
                                )
                            }
                            emitSnowBurstAt(ch.x, seatY, 10, 62f * d)
                            emitFunPopups(ch.x, cy + 10f * chScale, 2, true)
                            soundPlayer.playElfGiggle()
                            vibratePattern(longArrayOf(0L, 18L))
                        } else {
                            val anchor = chairRiderWorldAnchor(ch, heldRider.riderIdx, chScale)
                            val dist = hypot(heldRider.x - anchor[0], heldRider.y - 6f * chScale - anchor[1])
                            if (dist <= 68f * chScale) {
                                // Released close to seat -> climbs back onto bench relieved!
                                heldRider.rider.reliefTimer = 1.65f
                                ch.laughTimer = 1.05f
                                ch.swingVel += (if (anchor[0] < heldRider.x) -1f else 1f) * 0.9f
                                chairliftCableBounce = max(chairliftCableBounce, 0.45f)
                                emitFunPopups(anchor[0], anchor[1] - 18f * chScale, 3, true)
                                soundPlayer.playElfGiggle()
                                vibratePattern(longArrayOf(0L, 14L, 18L, 12L))
                            } else {
                                // Released too far -> falls & opens the Christmas red umbrella parachute!
                                releaseChairRiderToParachute(heldRider)
                            }
                        }
                        return
                    }
                    if (chairCableDragging) {
                        chairCableDragging = false
                        val pull = chairCableDragPull
                        val pullX = chairCableDragX
                        val pullY = chairCableDragY
                        chairCableDragPull = 0f
                        val absPull = abs(pull)
                        val isSlingshot = pull >= 46f * d
                        chairCableWaveActive = absPull > 4f * d
                        chairCableWaveX = pullX
                        chairCableWaveAmp = (pull * 0.72f).coerceIn(-56f * d, 72f * d)
                        chairCableWaveAge = 0f
                        chairliftCableBounce = max(chairliftCableBounce, min(1.2f, absPull / (30f * d)))
                        for (ch in chairliftChairs) {
                            ch.waveHit = false
                        }
                        if (absPull > 10f * d) {
                            val anchor = chairliftAnchorY()
                            emitSnowBurstAt(22f * d, anchor + 2f * d, if (isSlingshot) 12 else 6, (if (isSlingshot) 88f else 54f) * d)
                            emitSnowBurstAt(w.toFloat() - 22f * d, anchor + 2f * d, if (isSlingshot) 12 else 6, (if (isSlingshot) 88f else 54f) * d)
                            emitSnowBurstAt(pullX, pullY, if (isSlingshot) 16 else 8, (if (isSlingshot) 98f else 62f) * d)
                            soundPlayer.playCableTwang(isSlingshot)
                        }
                        if (isSlingshot) {
                            var bestCh: ChairliftChair? = null
                            var bestDist = max(w * 0.52f, 230f * d)
                            for (ch in chairliftChairs) {
                                if (ch.frosted || ch.riders.isEmpty()) continue
                                val dist = abs(ch.x - pullX)
                                if (dist < bestDist) {
                                    bestDist = dist
                                    bestCh = ch
                                }
                            }
                            if (bestCh != null) {
                                val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
                                val riderIdx = bestCh.riders.size - 1
                                val rider = bestCh.riders.removeAt(riderIdx)
                                val anchorPos = chairRiderWorldAnchor(bestCh, riderIdx, chScale)
                                bestCh.hopVy = -min(230f * d, (160f + pull * 0.8f) * d)
                                bestCh.swingVel += (if (bestCh.x < pullX) -1f else 1f) * 3.8f
                                bestCh.skiVel += 4.2f
                                bestCh.laughTimer = 2.0f
                                bestCh.snowCap = max(0f, bestCh.snowCap - 0.65f)
                                emitSnowBurstAt(bestCh.x, anchorPos[1], 16, 102f * d)
                                emitFunPopups(anchorPos[0], anchorPos[1] - 16f * chScale, 6, true)
                                if (parachuteElves.size >= 10) {
                                    val dropIdx = parachuteElves.indexOfFirst { it.state == "landed" || it.state == "walk" }
                                    parachuteElves.removeAt(if (dropIdx >= 0) dropIdx else 0)
                                }
                                val launchDir = if (bestCh.x - pullX != 0f) (if (bestCh.x > pullX) 1f else -1f) else bestCh.dir.toFloat()
                                val pe = ParachuteElf(
                                    rider = rider,
                                    dir = bestCh.dir,
                                    x = anchorPos[0],
                                    y = anchorPos[1] - 8f * chScale,
                                    vx = (launchDir * (28f + Random.nextFloat() * 24f) + bestCh.dir * 16f) * d,
                                    vy = -min(340f * d, (215f + pull * 1.45f) * d),
                                    scale = chScale,
                                    state = "fall",
                                    swayVel = launchDir * 2.2f,
                                    walkDir = if (anchorPos[0] < w * 0.5f) -1 else 1
                                )
                                pe.stateTimer = -0.22f
                                parachuteElves.add(pe)
                                soundPlayer.playElfGiggle()
                                vibratePattern(longArrayOf(0L, 28L, 18L, 22L, 18L))
                            } else {
                                vibratePattern(longArrayOf(0L, 20L, 14L))
                            }
                        } else if (absPull > 10f * d) {
                            vibratePattern(longArrayOf(0L, 14L))
                        }
                        return
                    }
                    val heldElfSm = draggingElfSnowman
                    if (heldElfSm != null) {
                        draggingElfSnowman = null
                        elfSmDragTiltTarget = 0f
                        if (heldElfSm.jumpY > 2f * d) {
                            val supportY = heldElfSm.y ?: (h - 4f * d - pileAt(heldElfSm.x))
                            val currentBaseY = supportY - heldElfSm.jumpY
                            val onGiftNow = giftSurfaceYAt(heldElfSm.x) != null
                            heldElfSm.breakOnLand = !onGiftNow && currentBaseY < h * 0.5f
                            heldElfSm.jumpVy = min(0f, heldElfSm.jumpVy)
                        } else {
                            heldElfSm.breakOnLand = false
                            heldElfSm.jumpY = 0f
                            heldElfSm.jumpVy = 0f
                            handleElfSnowmanLand(heldElfSm, 180f * d)
                        }
                        return
                    }
                    val heldElf = draggingElf
                    if (heldElf != null) {
                        draggingElf = null
                        heldElf.dragging = false
                        if (elfDragMoved <= 10f * d) {
                            triggerElfTap(heldElf, touchX, touchY)
                        } else {
                            heldElf.jumpVy = min(0f, heldElf.jumpVy)
                            if (heldElf.jumpY > 22f * d) {
                                soundPlayer.playElfGiggle()
                                emitFunPopups(
                                    heldElf.x,
                                    h - 4f * d - pileAt(heldElf.x) - heldElf.jumpY - 34f * d * heldElf.size,
                                    3,
                                    false
                                )
                            }
                        }
                        return
                    }
                    if (draggingSnowman) {
                        draggingSnowman = false
                        dragTiltTarget = 0f
                        rollAngle = 0f
                        snowmanVx = 0f
                        val now = System.currentTimeMillis()
                        val currentBaseY = snowmanY - snowmanJumpY
                        if (dragMovedDist <= 7f * d && snowmanJumpY < 8f * d) {
                            if (now - lastSnowmanTapMs < 360L) {
                                lastSnowmanTapMs = 0L
                                breakOnLand = false
                                snowmanJumpVy = max(snowmanJumpVy, 265f * d)
                                wobbleV = (if (Random.nextBoolean()) 1f else -1f) * 145f
                                emitSnowmanPowder(6, 0f)
                            } else {
                                lastSnowmanTapMs = now
                                wobbleV = if (dragStartX < snowmanX) 220f else -220f
                            }
                        } else {
                            lastSnowmanTapMs = 0L
                            if (snowmanJumpY > 2f * d) {
                                val onGiftNow = giftSurfaceYAt(snowmanX) != null
                                breakOnLand = !onGiftNow && currentBaseY < h * 0.5f
                                snowmanJumpVy = min(0f, snowmanJumpVy)
                            } else {
                                breakOnLand = false
                                snowmanJumpY = 0f
                                snowmanJumpVy = 0f
                                val giftTop = giftSurfaceYAt(snowmanX)
                                if (giftTop != null) {
                                    snowmanY = giftTop
                                    snowmanIceSlideVx = 0f
                                    snowmanIceSpin = 0f
                                    emitSnowmanPowder(5, 0f)
                                } else if (
                                    !tryMergeMainSnowmanWithElf() &&
                                    !trySplashSnowmanInHole(180f * d) &&
                                    !tryMeltSnowmanOnFire()
                                ) {
                                    trySlideSnowmanOnRink(180f * d, true)
                                }
                            }
                        }
                    }
                }
            }
        }

        private fun emitHoleWaterSplash(hx: Float, hgy: Float, count: Int, boost: Float) {
            val palette = intArrayOf(
                Color.WHITE,
                Color.rgb(223, 246, 255),
                Color.rgb(156, 229, 255),
                Color.rgb(71, 168, 232)
            )
            for (i in 0 until count) {
                if (waterSplashes.size >= 180) waterSplashes.removeAt(0)
                val spread = (Random.nextFloat() - 0.5f) * 1.48f
                val spd = (115f + Random.nextFloat() * 215f) * d * boost
                val angle = -PI.toFloat() * 0.5f + spread
                waterSplashes.add(
                    WaterSplash(
                        hx + (Random.nextFloat() - 0.5f) * 18f * d,
                        hgy - 1.5f * d,
                        cos(angle) * spd,
                        sin(angle) * spd - (35f + Random.nextFloat() * 55f) * d,
                        (1.8f + Random.nextFloat() * 2.8f) * d,
                        0.55f + Random.nextFloat() * 0.5f,
                        palette[i % palette.size]
                    )
                )
            }
            val puffN = min(12, (count * 0.35f).toInt())
            for (p in 0 until puffN) {
                if (puffs.size >= 340) break
                puffs.add(
                    Puff(
                        hx + (Random.nextFloat() - 0.5f) * 20f * d,
                        hgy - 2f * d,
                        (Random.nextFloat() - 0.5f) * 115f * d * boost,
                        -(48f + Random.nextFloat() * 88f) * d * boost,
                        0.38f + Random.nextFloat() * 0.28f,
                        (2.2f + Random.nextFloat() * 2.4f) * d,
                        false
                    )
                )
            }
        }

        private fun trySplashSnowmanInHole(impactVy: Float): Boolean {
            if (!snowmanOn || !elvesOn || snowmanSinking || collapsed || standingUp || snowmanScale < 0.35f) {
                return false
            }
            val sx = snowmanX
            val hitHalfW = max(32f * d, 28f * d * max(0.8f, snowmanSize))
            var hitX: Float? = null
            var startledElf: ElfActor? = null
            for (e in elves) {
                if (e.mode == 3 && e.phase == 1 && e.fishOpenProg >= 0.35f) {
                    if (abs(sx - e.fishHoleX) <= hitHalfW) {
                        hitX = e.fishHoleX
                        startledElf = e
                        break
                    }
                }
            }
            if (hitX == null) {
                for (fh in frozenHoles) {
                    if (fh.life / max(0.1f, fh.maxLife) < 0.72f && abs(sx - fh.x) <= max(28f * d, fh.rx * 1.45f)) {
                        hitX = fh.x
                        fh.ripple = 0.01f
                        fh.life = min(fh.life, fh.maxLife * 0.12f)
                        break
                    }
                }
            }
            if (hitX == null) return false

            val hgy = h - 4f * d - pileAt(hitX)
            val boost = (0.85f + impactVy / (420f * d)).coerceIn(0.95f, 1.55f)
            snowmanSinking = true
            snowmanSinkP = 0f
            snowmanSinkHoleX = hitX
            snowmanX = hitX
            snowmanY = hgy
            snowmanVx = 0f
            snowmanJumpY = 0f
            snowmanJumpVy = 0f
            breakOnLand = false
            rollAngle = 0f
            wobbleA = 0f
            wobbleV = 0f
            draggingSnowman = false

            if (startledElf != null) {
                startledElf.fishRipple = 0.01f
                startledElf.jumpVy = max(startledElf.jumpVy, 175f * d)
                emitFunPopups(startledElf.x, hgy - 38f * d * startledElf.size, 4, false)
            }
            emitHoleWaterSplash(hitX, hgy, (36f * boost).toInt(), boost)
            emitFunPopups(hitX, hgy - 28f * d, 5, false)
            return true
        }

        private fun handleElfSnowmanLand(m: ElfSnowman, impactVy: Float): Boolean {
            if (tryMergeElfSnowmanWithOthers(m)) return true
            val snowGroundY = h - 4f * d - pileAt(m.x)
            val giftTop = giftSurfaceYAt(m.x)
            if (giftTop != null) {
                m.breakOnLand = false
                m.y = min(snowGroundY, giftTop)
                m.vx = 0f
                if (impactVy > 150f * d) {
                    m.jumpVy = impactVy * 0.22f
                    emitSnowBurstAt(m.x, (m.y ?: snowGroundY) - 4f * d, 5, 42f * d)
                } else {
                    m.jumpVy = 0f
                }
                return false
            }
            // Drop into open fishing hole (zero screen shake)
            val hitHalfW = max(30f * d, 26f * d * max(0.8f, snowmanSize))
            var hitX: Float? = null
            var startledElf: ElfActor? = null
            for (e in elves) {
                if (e.mode == 3 && e.phase == 1 && e.fishOpenProg >= 0.35f) {
                    if (abs(m.x - e.fishHoleX) <= hitHalfW) {
                        hitX = e.fishHoleX
                        startledElf = e
                        break
                    }
                }
            }
            if (hitX == null) {
                for (fh in frozenHoles) {
                    if (fh.life / max(0.1f, fh.maxLife) < 0.72f && abs(m.x - fh.x) <= max(28f * d, fh.rx * 1.45f)) {
                        hitX = fh.x
                        fh.ripple = 0.01f
                        fh.life = min(fh.life, fh.maxLife * 0.12f)
                        break
                    }
                }
            }
            if (hitX != null) {
                val hgy = h - 4f * d - pileAt(hitX)
                val boost = (0.85f + impactVy / (420f * d)).coerceIn(0.9f, 1.45f)
                if (startledElf != null) {
                    startledElf.fishRipple = 0.01f
                    startledElf.jumpVy = max(startledElf.jumpVy, 175f * d)
                    emitFunPopups(startledElf.x, hgy - 38f * d * startledElf.size, 4, false)
                }
                emitHoleWaterSplash(hitX, hgy, (32f * boost).toInt(), boost)
                emitFunPopups(hitX, hgy - 28f * d, 4, false)
                elfSnowmen.remove(m)
                return true
            }
            // Drop onto active campfire -> immediate melt
            val fireHalfW = max(28f * d, 22f * d * max(0.8f, snowmanSize))
            val hitFire = campfires.firstOrNull { cf ->
                val hot = cf.state == "burning" || (cf.state == "dying" && cf.burnLevel > 0.2f)
                hot && abs(m.x - cf.x) <= fireHalfW
            }
            if (hitFire != null) {
                m.x = hitFire.x
                m.y = h - 4f * d - pileAt(hitFire.x)
                m.vx = 0f
                m.jumpY = 0f
                m.jumpVy = 0f
                m.breakOnLand = false
                m.endMode = 1
                m.endProg = 0.25f
                hitFire.flare = min(1f, hitFire.flare + 0.4f)
                emitSnowBurstAt(hitFire.x, (m.y ?: snowGroundY) - 10f * d, 10, 56f * d)
                return false
            }
            // Normal snow landing (break into powder if dropped above half screen height!)
            m.y = snowGroundY
            if (m.breakOnLand) {
                m.breakOnLand = false
                m.jumpVy = 0f
                m.vx = 0f
                collapseElfSnowman(m, impactVy, 0f)
                burst(m.x, snowGroundY - 22f * d)
                return false
            }
            if (impactVy > 150f * d) {
                m.jumpVy = impactVy * 0.22f
                emitSnowBurstAt(m.x, snowGroundY - 4f * d, 6, 46f * d)
            } else {
                m.jumpVy = 0f
            }
            return false
        }

        private fun tryMeltSnowmanOnFire(): Boolean {
            if (!snowmanOn || !elvesOn || snowmanSinking || snowmanMelted || snowmanScale < 0.35f) {
                return false
            }
            val sx = snowmanX
            val hitHalfW = max(30f * d, 24f * d * max(0.8f, snowmanSize))
            val hitFire = campfires.firstOrNull { cf ->
                val hot = cf.state == "burning" || (cf.state == "dying" && cf.burnLevel > 0.2f)
                hot && abs(sx - cf.x) <= hitHalfW
            } ?: return false

            val cgy = h - 4f * d - pileAt(hitFire.x)
            snowmanMelted = true
            snowmanMeltedTimer = 0f
            snowmanMeltedX = hitFire.x
            snowmanMeltedY = cgy
            snowmanMeltedFireX = hitFire.x
            snowmanX = hitFire.x
            snowmanY = cgy
            snowmanVx = 0f
            snowmanJumpY = 0f
            snowmanJumpVy = 0f
            breakOnLand = false
            rollAngle = 0f
            wobbleA = 0f
            wobbleV = 0f
            collapsed = false
            standingUp = false
            snowmanScale = 0f
            draggingSnowman = false
            hitFire.flare = min(1f, hitFire.flare + 0.45f)

            for (i in 0 until 20) {
                if (puffs.size >= 340) break
                puffs.add(
                    Puff(
                        hitFire.x + (Random.nextFloat() - 0.5f) * 28f * d,
                        cgy - (6f + Random.nextFloat() * 24f) * d,
                        (Random.nextFloat() - 0.5f) * 42f * d,
                        -(38f + Random.nextFloat() * 68f) * d,
                        0.75f + Random.nextFloat() * 0.65f,
                        (3.2f + Random.nextFloat() * 3.8f) * d,
                        true
                    )
                )
            }
            for (e in elves) {
                if (e.mode == 4 && e.campFireId == hitFire.id) {
                    e.jumpVy = max(e.jumpVy, 145f * d)
                }
            }
            emitFunPopups(hitFire.x, cgy - 34f * d, 5, false)
            return true
        }

        private fun trySlideSnowmanOnRink(impactVy: Float, fromDrop: Boolean = false): Boolean {
            if (!snowmanOn || !elvesOn || snowmanSinking || snowmanMelted || collapsed || standingUp || snowmanScale < 0.35f) {
                return false
            }
            val sx = snowmanX
            val hitRink = skatingRinks.firstOrNull { rk ->
                rk.openProg > 0.35f && abs(sx - rk.x) <= rk.rx * 0.96f
            } ?: return false
            if (!fromDrop && abs(snowmanIceSlideVx) > 22f * d && snowmanIceRinkId == hitRink.id) {
                return true
            }
            if (!fromDrop && impactVy < 90f * d) return false

            val dir = when {
                sx < hitRink.x -> 1f
                sx > hitRink.x -> -1f
                Random.nextBoolean() -> 1f
                else -> -1f
            }
            val boost = (0.9f + impactVy / (380f * d)).coerceIn(0.85f, 1.5f)
            snowmanIceRinkId = hitRink.id
            snowmanIceSlideVx = dir * (135f + Random.nextFloat() * 45f) * d * boost
            snowmanIceSpin = 0.01f
            snowmanIceTrackAcc = 0f
            val hgy = h - 4f * d - pileAt(sx)
            emitSnowBurstAt(sx, hgy - 2f * d, 10, 72f * d)
            emitFunPopups(sx, hgy - 34f * d * max(0.7f, snowmanSize), 3, true)
            for (e in elves) {
                if (e.mode == 5 && e.skateRinkId == hitRink.id && e.phase == 1 && abs(e.x - sx) < 58f * d) {
                    e.jumpVy = max(e.jumpVy, 155f * d)
                    e.skateDir = if (e.x < sx) -1f else 1f
                    e.skateVx = e.skateDir * 92f * d * elfSpeed
                    emitFunPopups(e.x, hgy - 38f * d * e.size, 2, false)
                }
            }
            return true
        }

        override fun onCommand(
            action: String?, x: Int, y: Int, z: Int,
            extras: Bundle?, resultRequested: Boolean
        ): Bundle? {
            if (action == WallpaperManager.COMMAND_TAP) {
                handleTap(x.toFloat(), y.toFloat())
            }
            return null
        }

        private fun lerp(a: Float, b: Float, q: Float): Float = a + (b - a) * q

        private fun loadSettings() {
            if (w == 0 || h == 0) return
            val sp = getSharedPreferences("cozy", MODE_PRIVATE)
            auroraOn = sp.getBoolean("aurora_on", false)
            auroraColor = sp.getInt("aurora_color", 0).coerceIn(0, 9)
            snowOn = sp.getBoolean("snow_on", true)
            snowRealistic = sp.getBoolean("snow_realistic", true)
            snowmanOn = sp.getBoolean("snowman_on", true)
            snowmanFront = sp.getBoolean("snowman_front", false)
            stalactitesOn = sp.getBoolean("stalactites_on", true)
            stalactiteStyle = sp.getInt("stalactite_style", 0).coerceIn(0, 5)
            stalactiteOpacity = 1f - sp.getInt("stalactite_opacity", 65) / 100f
            stalactiteScale = 0.5f + sp.getInt("stalactite_size", 50) / 100f
            stalactiteRegenDelay = (5 + sp.getInt("stalactite_regen", 25)).toFloat()
            val icicleCount = 2 + sp.getInt("stalactite_count", 1).coerceIn(0, 12)
            if (icicles.size != icicleCount) {
                icicles.clear()
                for (i in 0 until icicleCount) {
                    val lenVar = 0.22f + Math.pow(Random.nextFloat().toDouble(), 1.25).toFloat() * 1.45f
                    val widVar = 0.32f + Random.nextFloat() * 1.15f
                    icicles.add(Icicle(Random.nextFloat(), lenVar, widVar, Random.nextFloat() * 100f, i % 5))
                }
            }
            densityF = 0.2f + 1.6f * sp.getInt("density", 50) / 100f
            speedF = 0.3f + 1.4f * sp.getInt("speed", 50) / 100f
            // Live weather prefs
            weatherOn = sp.getBoolean("weather_on", true)
            weatherApplyScene = sp.getBoolean("weather_apply_scene", false)
            weatherThermoOn = sp.getBoolean("weather_thermo_on", true)
            weatherThermoStyle = sp.getInt("weather_thermo_style", 4).coerceIn(0, 9)
            weatherThermoX = sp.getInt("weather_thermo_x", 88).coerceIn(0, 100)
            weatherThermoY = sp.getInt("weather_thermo_y", 1).coerceIn(0, 92)
            weatherThermoScale = (50 + sp.getInt("weather_thermo_scale", 50).coerceIn(0, 130)) / 100f
            weatherThermoOpacity = sp.getInt("weather_thermo_opacity", 0).coerceIn(0, 85)
            weatherUnit = sp.getInt("weather_unit", 0)
            weatherCity = sp.getString("weather_city", "") ?: ""
            weatherLat = sp.getFloat("weather_lat", 0f)
            weatherLon = sp.getFloat("weather_lon", 0f)
            weatherTempC = sp.getFloat("weather_temp_c", 0f)
            weatherApparentC = sp.getFloat("weather_apparent_c", weatherTempC)
            weatherCode = sp.getInt("weather_code", 3)
            weatherCondition = sp.getString("weather_condition", "clear") ?: "clear"
            weatherIntensity = sp.getFloat("weather_intensity", 0f).coerceIn(0f, 1f)
            weatherCloudCover = sp.getFloat("weather_cloud", 0f).coerceIn(0f, 100f)
            weatherWindKmh = sp.getFloat("weather_wind", 0f).coerceIn(0f, 120f)
            weatherIsDay = sp.getBoolean("weather_is_day", true)
            weatherSource = sp.getString("weather_source", "Météo-France") ?: "Météo-France"
            weatherFetchedMs = sp.getLong("weather_fetched_ms", 0L)
            weatherLastStamp = sp.getLong("weather_stamp", 0L)
            val rIdx = sp.getInt("weather_refresh_idx", 0).coerceIn(0, WeatherPopupHelper.refreshMinutes.lastIndex)
            weatherRefreshMin = WeatherPopupHelper.refreshMinutes[rIdx]
            val fJson = sp.getString("weather_forecast_json", "") ?: ""
            if (fJson != weatherForecastJson) {
                weatherForecastJson = fJson
                weatherForecastDays = parseWeatherForecast(fJson)
            }
            if (!weatherOn || !weatherThermoOn || weatherCity.isEmpty()) {
                weatherPopupOpen = false
                weatherPopupAnim = 0f
                thermoHitRect.setEmpty()
            }
            if (weatherOn && weatherApplyScene && weatherCity.isNotEmpty() && weatherFetchedMs > 0L) {
                weatherActive = true
                weatherSuppressSnow = weatherCondition != "snow"
                if (weatherCondition == "snow") {
                    snowOn = true
                    densityF = max(0.35f, 0.55f + weatherIntensity * 1.15f)
                }
                if (weatherClouds.isEmpty()) initWeatherAtmosphere()
            } else {
                weatherActive = false
                weatherSuppressSnow = false
            }
            plowInterval = when (sp.getInt("plowfreq", 1)) {
                0 -> -1f
                1 -> 600f
                2 -> 300f
                3 -> 120f
                else -> 60f
            }
            shakeThr = 20f - 15f * sp.getInt("shake", 40) / 100f
            plowSpeed = (60f + 200f * sp.getInt("plowspeed", 30) / 100f) * d
            tapPlowOn = sp.getBoolean("tap_plow_on", false)
            accF = 0.2f + 1.6f * sp.getInt("accum", 50) / 100f
            wakeOn = sp.getBoolean("plow_wake", true)
            santaOn = sp.getBoolean("santa_on", true)
            bellOn = sp.getBoolean("bell_on", true)
            bellStyle = sp.getInt("bell_style", 10).coerceIn(0, 14)
            bellX = sp.getInt("bell_x", 28).coerceIn(0, 100)
            bellY = sp.getInt("bell_y", 0).coerceIn(0, 90)
            bellCord = sp.getInt("bell_cord", 27).coerceIn(0, 100)
            if (bellSnow.isEmpty()) {
                for (i in 0 until 26) {
                    val a = Random.nextFloat() * 6.283185f
                    val rad = sqrt(Random.nextFloat()) * 11.5f
                    bellSnow.add(
                        BellSnowParticle(
                            cos(a) * rad,
                            sin(a) * rad,
                            (Random.nextFloat() - 0.5f) * 10f,
                            4f + Random.nextFloat() * 8f,
                            0.65f + Random.nextFloat() * 0.85f,
                            Random.nextFloat() * 6.283185f
                        )
                    )
                }
            }
            santaSpeed = (100f + 2f * sp.getInt("santa_speed", 40)) * d
            santaGiftCount = sp.getInt("santa_gifts", 4).coerceIn(1, 10)
            santaHeightRatio = 0.05f + 0.55f * sp.getInt("santa_height", 10).coerceIn(0, 100) / 100f
            santaInterval = when (sp.getInt("santa_freq", 1)) {
                0 -> 900f
                1 -> 480f
                2 -> 240f
                else -> 90f
            }
            val cs = sp.getLong("call_santa", 0L)
            if (seenSantaCall == -1L) {
                seenSantaCall = cs
            } else if (cs != seenSantaCall) {
                seenSantaCall = cs
                startSanta()
            }
            plowScale = (50 + sp.getInt("size_plow", 70)) / 100f
            plowBounceAmp = (sp.getInt("plow_bounce", 20).coerceIn(0, 100) / 100f) * 5.5f * d
            snowmanStyle = sp.getInt("snowman_style", 1).coerceIn(0, 9)
            snowmanSize = (50 + sp.getInt("size_snowman", 51)) / 100f
            val smRespSec = floatArrayOf(0f, 5f, 10f, 20f, 30f, 60f, 120f, 300f, 600f, 900f, 1800f)
            val smRespIdx = sp.getInt("snowman_respawn", 0).coerceIn(0, smRespSec.lastIndex)
            snowmanRespawnDelay = smRespSec[smRespIdx]
            if (!snowmanPlowRespawnActive) {
                snowmanRespawnTimer = min(snowmanRespawnTimer, snowmanRespawnDelay)
            }
            for (m in elfSnowmen) {
                if (m.style == snowmanStyle) m.style = pickElfSnowmanStyle()
                m.size = snowmanSize
            }
            sceneIdx = sp.getInt("scene", 6).coerceIn(0, 7)
            cycleOn = sp.getBoolean("cycle_on", false)
            simHour = sp.getInt("sim_hour", 0)
            val nfs = when (sp.getInt("flake_size", 0)) {
                0 -> 0.55f
                2 -> 1.7f
                else -> 1f
            }
            if (nfs != flakeSizeF) {
                flakeSizeF = nfs
                for (f in flakes) spawn(f, false)
            }
            val nStyle = sp.getInt("flake_style", 0).coerceIn(0, 3)
            if (nStyle != flakeStyle) {
                flakeStyle = nStyle
                for (f in flakes) applyFlakeStyle(f)
            }
            tiltSnowOn = sp.getBoolean("tilt_snow", false)
            tiltManOn = sp.getBoolean("tilt_man", true)
            tiltLedgeOn = sp.getBoolean("tilt_ledge", false)
            plowLoop = sp.getBoolean("plow_loop", false)
            tiltThr = 0.45f - 0.35f * sp.getInt("tilt_sens", 30) / 100f
            maxPileH = h * (0.02f + 0.10f * sp.getInt("maxpile", 40) / 100f)
            ledgeF = 0.2f + 1.6f * sp.getInt("ledge_rate", 50) / 100f
            starsOn = sp.getBoolean("stars_on", true)
            starsNight = sp.getBoolean("stars_night", false)
            starsInterval = when (sp.getInt("stars_freq", 1)) {
                0 -> 45f
                1 -> 20f
                2 -> 9f
                else -> 4f
            }
            starsSpeedFactor = 0.35f + (sp.getInt("stars_speed", 50).coerceIn(0, 100) / 100f) * 1.85f
            val rawStarCols = sp.getString("stars_colors", "0,1,2,3,4,5") ?: "0,1,2,3,4,5"
            val parsedCols = ArrayList<Int>()
            for (part in rawStarCols.split(",")) {
                val idx = part.trim().toIntOrNull()
                if (idx != null && idx in starColorPalette.indices) parsedCols.add(starColorPalette[idx])
            }
            starsColors = if (parsedCols.isNotEmpty()) parsedCols.toIntArray() else intArrayOf(Color.WHITE)
            ledgeOn = sp.getBoolean("ledge_on", false)
            gridCols = 3 + sp.getInt("grid_cols", 1)
            gridRows = 3 + sp.getInt("grid_rows", 3)
            gridTopP = sp.getInt("grid_top", 8) / 100f
            gridBotP = sp.getInt("grid_bottom", 18) / 100f
            gridOffsetX = ((sp.getInt("grid_x", 50) - 50) / 50f) * w * 0.2f
            gridOffsetY = ((sp.getInt("grid_y", 50) - 50) / 50f) * h * 0.2f
            iconSize = (36 + sp.getInt("icon_size", 16)) * d
            iconFine = (sp.getInt("icon_fine", 20) - 20) * d
            dockN = sp.getInt("dock_n", 4)
            dockPosP = sp.getInt("dock_pos", 7) / 100f
            gridShow = sp.getBoolean("grid_show", false)
            lockOnly = false
            if (Build.VERSION.SDK_INT >= 34) {
                val fl = wallpaperFlags
                lockOnly = (fl and WallpaperManager.FLAG_SYSTEM) == 0 &&
                    (fl and WallpaperManager.FLAG_LOCK) != 0
            }
            val cnt = gridCols * gridRows + dockN
            if (ledge.size != cnt) {
                ledge = FloatArray(cnt)
                ledgeRate = FloatArray(cnt) { 0.5f + Random.nextFloat() }
                ledgeSlide = FloatArray(cnt)
            }
            ledgeDisabled.clear()
            val rawDisabled = sp.getString("ledge_disabled", "") ?: ""
            for (part in rawDisabled.split(",")) {
                val idx = part.trim().toIntOrNull()
                if (idx != null && idx >= 0) ledgeDisabled.add(idx)
            }
            val pc = sp.getInt("plowcolor", 0).coerceIn(0, bodyColors.size - 1)
            cBody = bodyColors[pc]
            cBodyDark = bodyDarks[pc]
            cBodyLight = bodyLights[pc]
            elvesOn = sp.getBoolean("elves_on", true)
            elfStyle = sp.getInt("elf_style", 0).coerceIn(0, 9)
            elfRandomStyle = sp.getBoolean("elf_random_style", true)
            elfMode = sp.getInt("elf_mode", 3).coerceIn(0, 9)
            elfCount = sp.getInt("elf_count", 0).coerceIn(0, 6)
            snowSplatSize = 0.5f + sp.getInt("splat_size", 50).coerceIn(0, 100) / 100f
            val respawnSecs = intArrayOf(5, 10, 15, 30, 45, 60, 120, 300, 600, 900, 1800, 3600)
            val respawnIdx = sp.getInt("elf_respawn", 7).coerceIn(0, respawnSecs.lastIndex)
            elfInterval = respawnSecs[respawnIdx].toFloat()
            if (elves.isEmpty() && elfCountdown > elfInterval) {
                elfCountdown = elfInterval
            }
            elfSpeed = 0.3f + 1.4f * sp.getInt("elf_speed", 50) / 100f
            elfScale = 0.25f + 1.25f * sp.getInt("elf_size", 52) / 100f
            chairliftOn = sp.getBoolean("chairlift_on", true)
            chairliftFreq = sp.getInt("chairlift_freq", 2).coerceIn(0, 4)
            chairliftDir = sp.getInt("chairlift_dir", 2).coerceIn(0, 2)
            if (!chairliftOn) {
                chairliftChairs.clear()
                chairSnowDrops.clear()
                draggingChairRider = null
                parachuteElves.clear()
                parachuteStars.clear()
            } else if (chairliftDir == 0) {
                chairliftActiveDir = 1
            } else if (chairliftDir == 1) {
                chairliftActiveDir = -1
            }
            // appels manuels depuis l'appli (boutons de test)
            val cp = sp.getLong("call_plow", 0L)
            if (seenPlowCall == -1L) {
                seenPlowCall = cp
            } else if (cp != seenPlowCall) {
                seenPlowCall = cp
                if (!plowing) startPlow()
            }
            val ce = sp.getLong("call_elves", 0L)
            if (seenElvesCall == -1L) {
                seenElvesCall = ce
            } else if (ce != seenElvesCall) {
                seenElvesCall = ce
                elves.clear()
                startElfVisit()
            }
            val ck = sp.getLong("call_shake", 0L)
            if (seenShakeCall == -1L) {
                seenShakeCall = ck
            } else if (ck != seenShakeCall) {
                seenShakeCall = ck
                onShake()
            }
            soundsOn = false
            bellSound = sp.getInt("bell_sound", 0).coerceIn(0, 7)
            soundPlayer.enabled = false
            vibBellOn = sp.getBoolean("vib_bell_on", true)
            vibFireworkOn = sp.getBoolean("vib_firework_on", true)
            vibDurationPct = sp.getInt("vib_duration", 10).coerceIn(0, 100)
            val base = ((w.toFloat() * h) / (3500f * d * d)).toInt().coerceIn(60, 220)
            val target = (base * densityF).toInt().coerceIn(15, 400)
            while (flakes.size < target) {
                val f = Flake(0f, 0f, 0f, 0f, 0f)
                spawn(f, false)
                flakes.add(f)
            }
            while (flakes.size > target) {
                flakes.removeAt(flakes.size - 1)
            }
        }

        private fun loadBackground() {
            if (w == 0 || h == 0) return
            val sp = getSharedPreferences("cozy", MODE_PRIVATE)
            dimAlpha = (sp.getInt("dim", 0) * 255 / 100).coerceIn(0, 255)
            val stamp = sp.getLong("stamp", 0L)
            if (stamp == bgStamp && bgW == w && bgH == h) return
            bgStamp = stamp
            bgW = w
            bgH = h
            bgBmp = null
            bgLuma = 0f
            if (!sp.getBoolean("hasbg", false)) return
            try {
                val f = File(filesDir, "bg.jpg")
                if (!f.exists()) return
                val src = BitmapFactory.decodeFile(f.path) ?: return
                val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                val cv = Canvas(out)
                val s = max(w.toFloat() / src.width, h.toFloat() / src.height)
                val m = Matrix()
                m.postScale(s, s)
                m.postTranslate((w - src.width * s) / 2f, (h - src.height * s) / 2f)
                cv.drawBitmap(src, m, bgPaint)
                src.recycle()
                bgBmp = out
                var sum = 0f
                for (yy in 0 until 16) {
                    for (xx in 0 until 16) {
                        val px = out.getPixel(
                            ((xx + 0.5f) * w / 16f).toInt().coerceIn(0, w - 1),
                            ((yy + 0.5f) * h / 16f).toInt().coerceIn(0, h - 1)
                        )
                        sum += (0.299f * Color.red(px) + 0.587f * Color.green(px) + 0.114f * Color.blue(px)) / 255f
                    }
                }
                bgLuma = sum / 256f
            } catch (e: Throwable) {
                bgBmp = null
            }
        }

        private fun isSnowmanStanding(): Boolean =
            snowmanOn && !collapsed && !standingUp && !snowmanSinking && !snowmanMelted && snowmanScale >= 0.9f

        private fun emitSnowmanCollapseDebris(sx: Float, gy: Float, sc: Float, impactSpeed: Float = 0f, dirHint: Float = 0f) {
            if (w <= 0) return
            val energy = 1f + min(0.85f, impactSpeed / max(1f, 950f * d))
            val zoneCy = floatArrayOf(gy - 15f * d * sc, gy - 39.5f * d * sc, gy - 57f * d * sc)
            val zoneRad = floatArrayOf(17f * d * sc, 12.5f * d * sc, 9f * d * sc)

                // 1. Nuage de poudreuse rasant le sol et tourbillonnant
                for (i in 0 until 20) {
                    if (snowmanDebris.size >= 260) break
                    val side = if (dirHint != 0f) (if (Random.nextFloat() < 0.72f) (if (dirHint > 0f) 1f else -1f) else (if (dirHint > 0f) -1f else 1f)) else (if (i % 2 == 0) 1f else -1f)
                    val isGroundWave = i < 10
                    val originY = if (isGroundWave) gy - (2f + Random.nextFloat() * 14f) * d * sc else gy - (16f + Random.nextFloat() * 44f) * d * sc
                    snowmanDebris.add(
                        SnowDebris(
                            sx + (Random.nextFloat() - 0.5f) * 24f * d * sc,
                            originY,
                            side * (if (isGroundWave) 42f + Random.nextFloat() * 98f else 18f + Random.nextFloat() * 68f) * d * energy + dirHint * 30f * d,
                            if (isGroundWave) -(8f + Random.nextFloat() * 34f) * d * energy else -(22f + Random.nextFloat() * 78f) * d * energy,
                            (if (isGroundWave) 9f + Random.nextFloat() * 9f else 7f + Random.nextFloat() * 8f) * d * sc,
                            2,
                            Random.nextFloat() * 6.283f,
                            (Random.nextFloat() - 0.5f) * 1.4f,
                            0.65f + Random.nextFloat() * 0.65f,
                            if (isGroundWave) 0.44f + Random.nextFloat() * 0.2f else 0.34f + Random.nextFloat() * 0.2f,
                            1.25f + Random.nextFloat() * 0.45f,
                            Random.nextFloat() * 10f
                        )
                    )
                }

                // 2. Grains fins de poudreuse projetes depuis les 3 boules
                for (i in 0 until 76) {
                    if (snowmanDebris.size >= 260) break
                    val zi = i % 3
                    val ang = Random.nextFloat() * 6.283f
                    val dist = sqrt(Random.nextFloat()) * zoneRad[zi] * 0.85f
                    val px = sx + cos(ang) * dist
                    val py = zoneCy[zi] + sin(ang) * dist * 0.75f
                    val outDir = if (px > sx) 1f else if (px < sx) -1f else if (i % 2 == 0) 1f else -1f
                    val horizSpeed = (28f + Random.nextFloat() * 145f) * d * energy
                    snowmanDebris.add(
                        SnowDebris(
                            px, py,
                            outDir * horizSpeed + dirHint * (45f + Random.nextFloat() * 65f) * d + (Random.nextFloat() - 0.5f) * 40f * d,
                            -(30f + Random.nextFloat() * 185f) * d * energy,
                            (0.85f + Random.nextFloat() * 1.95f) * d * max(0.75f, sc),
                            0, 0f, 0f,
                            0.95f + Random.nextFloat() * 1.15f,
                            0.62f + Random.nextFloat() * 0.35f,
                            1f, Random.nextFloat() * 20f
                        )
                    )
                }

                // 3. Mottes de neige tassee qui rebondissent doucement
                for (i in 0 until 24) {
                    if (snowmanDebris.size >= 260) break
                    val zi = i % 3
                    val side = if (dirHint != 0f && Random.nextFloat() < 0.7f) (if (dirHint > 0f) 1f else -1f) else (if (i % 2 == 0) 1f else -1f)
                    snowmanDebris.add(
                        SnowDebris(
                            sx + (Random.nextFloat() - 0.5f) * zoneRad[zi] * 1.1f,
                            zoneCy[zi] + (Random.nextFloat() - 0.5f) * zoneRad[zi] * 0.7f,
                            side * (24f + Random.nextFloat() * 96f) * d * energy + dirHint * 40f * d,
                            -(55f + Random.nextFloat() * 165f) * d * energy,
                            (2.2f + Random.nextFloat() * 3.6f) * d * max(0.72f, sc),
                            1,
                            Random.nextFloat() * 6.283f,
                            (Random.nextFloat() - 0.5f) * 11f,
                            2.0f + Random.nextFloat() * 0.6f,
                            0.96f,
                            0.72f + Random.nextFloat() * 0.45f,
                            Random.nextFloat() * 10f
                        )
                    )
                }
        }

        private fun tryMergeMainSnowmanWithElf(): Boolean {
            if (!snowmanOn || collapsed || standingUp || snowmanSinking || snowmanMelted || snowmanScale < 0.35f) {
                return false
            }
            val hitW = 46f * d * snowmanSize * max(1f, snowmanGiantScale * 0.85f)
            for (i in elfSnowmen.size - 1 downTo 0) {
                val m = elfSnowmen[i]
                if (m.endMode != 0 || m.collapsed || m.standingUp) continue
                if (abs(m.x - snowmanX) <= hitW) {
                    val addedLevels = 1 + m.giantLevel
                    elfSnowmen.removeAt(i)
                    snowmanGiantLevel = min(3, snowmanGiantLevel + addedLevels)
                    snowmanGiantTargetScale = min(2.15f, 1.48f + 0.24f * snowmanGiantLevel)
                    snowmanGiantTimer = 10.0f
                    snowmanStressCrack = 0f
                    wobbleV = (if (Random.nextBoolean()) 1f else -1f) * 160f
                    snowmanJumpY = 0f
                    snowmanJumpVy = 0f
                    breakOnLand = false
                    emitSnowBurstAt(snowmanX, snowmanY - 34f * d * snowmanSize, 22, 118f * d)
                    emitFunPopups(snowmanX, snowmanY - 58f * d * snowmanSize * snowmanGiantTargetScale, 6, true)
                    soundPlayer.playSnowThump(true)
                    vibratePattern(longArrayOf(0L, 26L, 20L, 32L))
                    return true
                }
            }
            return false
        }

        private fun tryMergeElfSnowmanWithOthers(m: ElfSnowman): Boolean {
            if (!snowmanOn || m.endMode != 0 || m.collapsed || m.standingUp) return false
            val hitW = 46f * d * snowmanSize * max(1f, m.giantScale * 0.85f)
            if (!collapsed && !standingUp && !snowmanSinking && !snowmanMelted && snowmanScale >= 0.35f) {
                if (abs(m.x - snowmanX) <= hitW) {
                    elfSnowmen.remove(m)
                    val addedLevels = 1 + m.giantLevel
                    snowmanGiantLevel = min(3, snowmanGiantLevel + addedLevels)
                    snowmanGiantTargetScale = min(2.15f, 1.48f + 0.24f * snowmanGiantLevel)
                    snowmanGiantTimer = 10.0f
                    snowmanStressCrack = 0f
                    wobbleV = (if (Random.nextBoolean()) 1f else -1f) * 160f
                    emitSnowBurstAt(snowmanX, snowmanY - 34f * d * snowmanSize, 22, 118f * d)
                    emitFunPopups(snowmanX, snowmanY - 58f * d * snowmanSize * snowmanGiantTargetScale, 6, true)
                    soundPlayer.playSnowThump(true)
                    vibratePattern(longArrayOf(0L, 26L, 20L, 32L))
                    return true
                }
            }
            for (i in elfSnowmen.size - 1 downTo 0) {
                val target = elfSnowmen[i]
                if (target === m || target.endMode != 0 || target.collapsed || target.standingUp) continue
                if (abs(m.x - target.x) <= hitW) {
                    elfSnowmen.remove(m)
                    val addedLevels = 1 + m.giantLevel
                    target.giantLevel = min(3, target.giantLevel + addedLevels)
                    target.giantTargetScale = min(2.15f, 1.48f + 0.24f * target.giantLevel)
                    target.giantTimer = 10.0f
                    target.stressCrack = 0f
                    target.life = 0f
                    target.lean = (if (Random.nextBoolean()) 1f else -1f) * 10f
                    val gy = target.y ?: (h - 4f * d - pileAt(target.x))
                    emitSnowBurstAt(target.x, gy - 34f * d * snowmanSize, 22, 118f * d)
                    emitFunPopups(target.x, gy - 58f * d * snowmanSize * target.giantTargetScale, 6, true)
                    soundPlayer.playSnowThump(true)
                    vibratePattern(longArrayOf(0L, 26L, 20L, 32L))
                    return true
                }
            }
            return false
        }

        private fun collapseSnowman(impactSpeed: Float = 0f, dirHint: Float = 0f) {
            val giantMul = max(1f, snowmanGiantScale)
            collapsed = true
            standingUp = false
            collapseP = 0f
            collapseWait = 0f
            snowmanGiantLevel = 0
            snowmanGiantScale = 1f
            snowmanGiantTargetScale = 1f
            snowmanGiantTimer = 0f
            snowmanStressCrack = 0f
            if (snowmanOn && w > 0) {
                emitSnowmanCollapseDebris(
                    snowmanX,
                    snowmanY,
                    max(0.5f, snowmanScale * snowmanSize * giantMul),
                    max(impactSpeed, if (giantMul > 1.2f) 320f * d else 0f),
                    dirHint
                )
                if (giantMul > 1.2f) {
                    emitSnowBurstAt(snowmanX, snowmanY - 36f * d * snowmanSize, 28, 138f * d)
                    soundPlayer.playSnowThump(true)
                    vibratePattern(longArrayOf(0L, 38L, 22L, 28L))
                }
            }
        }

        private fun collapseElfSnowman(m: ElfSnowman, impactSpeed: Float = 0f, dirHint: Float = 0f) {
            val giantMul = max(1f, m.giantScale)
            m.collapsed = true
            m.standingUp = false
            m.collapseP = 0f
            m.collapseWait = 0f
            m.breakOnLand = false
            m.vx = 0f
            m.lean = 0f
            m.giantLevel = 0
            m.giantScale = 1f
            m.giantTargetScale = 1f
            m.giantTimer = 0f
            m.stressCrack = 0f
            if (snowmanOn && w > 0) {
                val gy = m.y ?: (h - 4f * d - pileAt(m.x))
                emitSnowmanCollapseDebris(
                    m.x,
                    gy,
                    max(0.5f, snowmanSize * giantMul),
                    max(impactSpeed, if (giantMul > 1.2f) 320f * d else 0f),
                    dirHint
                )
                if (giantMul > 1.2f) {
                    emitSnowBurstAt(m.x, gy - 36f * d * snowmanSize, 28, 138f * d)
                    soundPlayer.playSnowThump(true)
                    vibratePattern(longArrayOf(0L, 38L, 22L, 28L))
                }
            }
        }

        // Secousse ou choc : le bonhomme de neige s'effondre
        private fun onShake() {
            dropRandomIcicles(2)
            if (ledgeOn && !lockOnly) {
                val hw = iconSize * 0.5f * 0.95f
                for (i in ledge.indices) {
                    if (ledge[i] > 0.6f * d && !ledgeDisabled.contains(i)) {
                        ledge[i] *= 0.45f
                        ledgePos(i)
                        for (side in intArrayOf(-1, 1)) {
                            if (chunks.size < 460) {
                                chunks.add(
                                    Chunk(
                                        pos[0] + side * hw * (0.5f + Random.nextFloat() * 0.5f),
                                        pos[1] - Random.nextFloat() * 4f * d,
                                        side * (22f + Random.nextFloat() * 48f) * d,
                                        (-18f + Random.nextFloat() * 32f) * d,
                                        (1.2f + Random.nextFloat() * 1.9f) * d,
                                        true,
                                        0.72f,
                                        1.5f,
                                        Random.nextFloat() * 6.283f
                                    )
                                )
                            }
                        }
                    }
                }
            }
            if (snowmanScale >= 0.9f && !collapsed && !standingUp) {
                collapseSnowman()
            }
        }

        private fun launchGiftFirework(g: Gift) {
            val cx = g.x
            soundPlayer.playFireworkLaunch()

            giftOpenBoxes.add(
                GiftOpenBox(
                    g.x, g.y, g.size, g.styleIdx, g.body, g.ribbon,
                    g.x, g.y - g.size * 0.92f,
                    (Random.nextFloat() - 0.5f) * 95f * d,
                    -(180f + Random.nextFloat() * 85f) * d,
                    (Random.nextFloat() - 0.5f) * 0.3f,
                    (if (Random.nextBoolean()) -1f else 1f) * (6.5f + Random.nextFloat() * 5.5f),
                    0.85f
                )
            )

            val goldCol = Color.parseColor("#FFD97D")
            val creamGold = Color.parseColor("#FFE399")
            for (i in 0 until 22) {
                val ang = -PI.toFloat() * 0.5f + (Random.nextFloat() - 0.5f) * 0.62f
                val spd = (120f + Random.nextFloat() * 210f) * d
                val useRibbon = i % 4 == 0
                val sp = FireworkSpark(
                    cx + (Random.nextFloat() - 0.5f) * g.size * 0.35f,
                    g.y - g.size * 0.82f,
                    cos(ang) * spd, sin(ang) * spd,
                    (1.3f + Random.nextFloat() * 1.4f) * d,
                    if (useRibbon) g.ribbon else creamGold,
                    0f, 0.32f + Random.nextFloat() * 0.28f,
                    Random.nextFloat() * 12f,
                    1.7f, 340f * d, 6
                )
                sp.trail.add(cx); sp.trail.add(g.y - g.size * 0.82f)
                fireworkSparks.add(sp)
            }

            for (k in 0..2) {
                fireworkSmoke.add(
                    FireworkSmoke(
                        cx + (Random.nextFloat() - 0.5f) * 8f * d,
                        g.y - g.size * 0.9f,
                        (Random.nextFloat() - 0.5f) * 26f * d,
                        -(24f + Random.nextFloat() * 26f) * d,
                        (6f + Random.nextFloat() * 5f) * d,
                        18f * d, 0.85f + Random.nextFloat() * 0.45f, 0.22f, goldCol
                    )
                )
            }

            val shellCount = if (Random.nextFloat() < 0.48f) 2 else 1
            for (s in 0 until shellCount) {
                val fwStyle = Random.nextInt(14) // 0=chrysanthemum, 1=willow, 2=crackle, 3=saturn, 4=crossette, 5=palm, 6=strobe, 7=rainbow, 8=heart, 9=star, 10=spiral, 11=kamuro, 12=butterfly, 13=snowflake
                val pal = fireworkPalettes[Random.nextInt(fireworkPalettes.size)]
                val primaryColor = when {
                    s == 0 && fwStyle == 1 -> Color.parseColor("#FFD670")
                    s == 0 && Random.nextFloat() < 0.35f -> g.body
                    else -> pal[0]
                }
                val secondaryColor = if (s == 0 && Random.nextFloat() < 0.35f) g.ribbon else pal[1]

                val startY = g.y - g.size * 0.85f
                val minTargetY = 48f * d
                val maxTargetY = max(minTargetY + 20f * d, startY - 125f * d)
                val targetY = min(
                    maxTargetY,
                    max(minTargetY, h * (if (s == 0) 0.14f + Random.nextFloat() * 0.22f else 0.18f + Random.nextFloat() * 0.24f))
                )
                val spreadX = (if (s == 0) (Random.nextFloat() - 0.5f) * 76f else (if (s == 1) 1f else -1f) * (48f + Random.nextFloat() * 55f)) * d
                val targetX = (cx + spreadX).coerceIn(36f * d, max(37f * d, w - 36f * d))
                val flightTime = (if (s == 0) 0.56f else 0.68f) + Random.nextFloat() * 0.22f
                val gRocket = 240f * d
                val vx0 = (targetX - cx) / flightTime
                val vy0 = (targetY - startY - 0.5f * gRocket * flightTime * flightTime) / flightTime
                val rk = FireworkRocket(cx, startY, vx0, vy0, gRocket, primaryColor, secondaryColor, fwStyle, flightTime)
                rk.trail.add(cx); rk.trail.add(startY)
                fireworkRockets.add(rk)
            }
        }

        private fun detonateFirework(cx: Float, cy: Float, primaryColor: Int, secondaryColor: Int, fwStyle: Int) {
            soundPlayer.playFireworkBurst(fwStyle == 2 || fwStyle == 0)
            vibrateFirework(fwStyle)

            val goldCol = Color.parseColor("#FFD97D")
            val emberCol = Color.parseColor("#FF9E54")

            fireworkFlashes.add(
                FireworkFlash(
                    cx, cy, (if (fwStyle == 1 || fwStyle == 7) 128f else 108f) * d,
                    0f, 0.48f, 152f * d, primaryColor, true
                )
            )

            val breeze = (sin(t * 0.45f) * 14f + tilt * 22f) * d
            for (i in 0 until 7) {
                val ang = (i / 7f) * 6.283185f + Random.nextFloat() * 0.5f
                val spd = (12f + Random.nextFloat() * 28f) * d
                fireworkSmoke.add(
                    FireworkSmoke(
                        cx + cos(ang) * 6f * d, cy + sin(ang) * 6f * d,
                        cos(ang) * spd + breeze * 0.35f, sin(ang) * spd - 8f * d,
                        (14f + Random.nextFloat() * 14f) * d,
                        (16f + Random.nextFloat() * 10f) * d,
                        1.5f + Random.nextFloat() * 0.85f,
                        0.16f + Random.nextFloat() * 0.08f, primaryColor
                    )
                )
            }

            fun addSpark(
                vx: Float, vy: Float, r: Float, col: Int, maxLife: Float,
                drag: Float, grav: Float, kind: Int, emberAcc: Float = -1f,
                splitTime: Float = -1f, strobeFreq: Float = -1f
            ) {
                if (fireworkSparks.size >= 1300) return
                val sp = FireworkSpark(
                    cx, cy, vx, vy, r, col, 0f, maxLife,
                    Random.nextFloat() * 12f, drag, grav, kind, emberAcc, false, splitTime, strobeFreq
                )
                sp.trail.add(cx); sp.trail.add(cy)
                fireworkSparks.add(sp)
            }

            when (fwStyle) {
                0 -> { // chrysanthemum
                    val outerCount = 58
                    for (i in 0 until outerCount) {
                        val ang = (i.toFloat() / outerCount) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.14f
                        val spd = (175f + Random.nextFloat() * 85f) * d * (0.84f + Random.nextFloat() * 0.3f)
                        addSpark(cos(ang) * spd, sin(ang) * spd, (1.8f + Random.nextFloat() * 1.4f) * d, primaryColor, 1.05f + Random.nextFloat() * 0.4f, 2.05f, 138f * d, 0, 0f)
                    }
                    val innerCount = 24
                    for (i in 0 until innerCount) {
                        val ang = (i.toFloat() / innerCount) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.2f
                        val spd = (82f + Random.nextFloat() * 44f) * d
                        addSpark(cos(ang) * spd, sin(ang) * spd, (1.5f + Random.nextFloat() * 1.1f) * d, secondaryColor, 0.78f + Random.nextFloat() * 0.26f, 2.25f, 120f * d, 0)
                    }
                }
                1 -> { // willow
                    val count = 48
                    for (i in 0 until count) {
                        val ang = (i.toFloat() / count) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.22f
                        val spd = (115f + Random.nextFloat() * 115f) * d
                        addSpark(cos(ang) * spd, sin(ang) * spd - 16f * d, (1.9f + Random.nextFloat() * 1.3f) * d, goldCol, 1.55f + Random.nextFloat() * 0.55f, 1.38f, 168f * d, 1, 0f)
                    }
                }
                2 -> { // crackle
                    val count = 42
                    for (i in 0 until count) {
                        val ang = (i.toFloat() / count) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.22f
                        val spd = (135f + Random.nextFloat() * 115f) * d
                        val useSec = i % 3 == 0
                        addSpark(cos(ang) * spd, sin(ang) * spd, (1.8f + Random.nextFloat() * 1.3f) * d, if (useSec) secondaryColor else primaryColor, 0.72f + Random.nextFloat() * 0.24f, 2.0f, 140f * d, 2, -1f, 0.44f + Random.nextFloat() * 0.22f, 38f + Random.nextFloat() * 20f)
                    }
                }
                3 -> { // tilted 3D ring
                    val ringCount = 36
                    val rTilt = 0.45f + Random.nextFloat() * 0.35f
                    val roll = (Random.nextFloat() - 0.5f) * 1.1f
                    val cosR = cos(roll)
                    val sinR = sin(roll)
                    val baseSpd = 195f * d
                    for (i in 0 until ringCount) {
                        val a = (i.toFloat() / ringCount) * 6.283185f
                        val rx = cos(a) * baseSpd
                        val ry = sin(a) * baseSpd * rTilt
                        val vx = rx * cosR - ry * sinR + (Random.nextFloat() - 0.5f) * 12f * d
                        val vy = rx * sinR + ry * cosR + (Random.nextFloat() - 0.5f) * 12f * d
                        addSpark(vx, vy, (2.0f + Random.nextFloat() * 0.9f) * d, primaryColor, 1.05f + Random.nextFloat() * 0.28f, 1.95f, 125f * d, 0, 0f)
                    }
                    for (i in 0 until 20) {
                        val a = (i / 20f) * 6.283185f + Random.nextFloat() * 0.25f
                        val spd = (65f + Random.nextFloat() * 48f) * d
                        addSpark(cos(a) * spd, sin(a) * spd, (1.5f + Random.nextFloat()) * d, secondaryColor, 0.8f + Random.nextFloat() * 0.25f, 2.1f, 118f * d, 0)
                    }
                    // Second perpendicular Saturn inner ring
                    val roll2 = roll + PI.toFloat() * 0.5f
                    val cosR2 = cos(roll2)
                    val sinR2 = sin(roll2)
                    val baseSpd2 = 132f * d
                    for (i in 0 until 26) {
                        val a = (i / 26f) * 6.283185f
                        val rx = cos(a) * baseSpd2
                        val ry = sin(a) * baseSpd2 * 0.48f
                        addSpark(rx * cosR2 - ry * sinR2, rx * sinR2 + ry * cosR2, (1.7f + Random.nextFloat() * 0.8f) * d, secondaryColor, 0.92f + Random.nextFloat() * 0.25f, 1.98f, 122f * d, 0, 0f)
                    }
                }
                4 -> { // crossette
                    val count = 12
                    for (i in 0 until count) {
                        val ang = (i.toFloat() / count) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.16f
                        val spd = (170f + Random.nextFloat() * 45f) * d
                        addSpark(cos(ang) * spd, sin(ang) * spd, (2.6f + Random.nextFloat() * 0.9f) * d, primaryColor, 0.95f + Random.nextFloat() * 0.18f, 1.55f, 135f * d, 3, 0f, 0.36f + Random.nextFloat() * 0.1f)
                    }
                }
                5 -> { // palm fronds
                    val fronds = 10
                    for (f in 0 until fronds) {
                        val ang = (f.toFloat() / fronds) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.2f
                        for (k in 0 until 5) {
                            val spd = (120f + k * 28f + Random.nextFloat() * 18f) * d
                            val col = if (k >= 3) secondaryColor else primaryColor
                            addSpark(cos(ang) * spd, sin(ang) * spd - 28f * d, (2.8f - k * 0.28f) * d, col, 1.42f + k * 0.08f + Random.nextFloat() * 0.2f, 1.32f, 175f * d, 1, 0f)
                        }
                    }
                }
                6 -> { // multi-color strobe bouquet
                    val count = 64
                    for (i in 0 until count) {
                        val ang = Random.nextFloat() * 6.283185f
                        val spd = (75f + Random.nextFloat() * 195f) * d
                        val col = when (i % 3) {
                            0 -> primaryColor
                            1 -> secondaryColor
                            else -> fireworkColors[i % fireworkColors.size]
                        }
                        addSpark(cos(ang) * spd, sin(ang) * spd, (2.0f + Random.nextFloat() * 1.4f) * d, col, 1.15f + Random.nextFloat() * 0.55f, 2.15f, 112f * d, 2, -1f, -1f, 26f + Random.nextFloat() * 28f)
                    }
                }
                7 -> { // full-spectrum rainbow peony with white-hot core
                    val outerCount = 68
                    for (i in 0 until outerCount) {
                        val ang = (i.toFloat() / outerCount) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.08f
                        val spd = (165f + Random.nextFloat() * 88f) * d
                        val col = fireworkColors[i % fireworkColors.size]
                        addSpark(cos(ang) * spd, sin(ang) * spd, (2.1f + Random.nextFloat() * 1.2f) * d, col, 1.18f + Random.nextFloat() * 0.42f, 1.98f, 132f * d, 0, 0f)
                    }
                    for (i in 0 until 22) {
                        val ang = (i / 22f) * 6.283185f
                        val spd = (72f + Random.nextFloat() * 34f) * d
                        addSpark(cos(ang) * spd, sin(ang) * spd, (1.7f + Random.nextFloat() * 0.9f) * d, Color.WHITE, 0.72f + Random.nextFloat() * 0.25f, 2.25f, 115f * d, 0)
                    }
                }
                8 -> { // heart
                    val count = 58
                    val scale = 12.2f * d
                    val heartCol = if (Random.nextFloat() < 0.5f) Color.parseColor("#FF2A6D") else primaryColor
                    for (i in 0 until count) {
                        val th = (i.toFloat() / count) * 6.283185f
                        val sn = sin(th)
                        val hx = 16f * sn * sn * sn
                        val hy = -(13f * cos(th) - 5f * cos(2f * th) - 2f * cos(3f * th) - cos(4f * th))
                        addSpark(hx * scale, hy * scale, (2.3f + Random.nextFloat() * 0.9f) * d, heartCol, 1.25f + Random.nextFloat() * 0.35f, 2.05f, 88f * d, 0, 0f)
                    }
                    val softWhite = Color.parseColor("#FFE8F0")
                    for (i in 0 until 18) {
                        val a = Random.nextFloat() * 6.283185f
                        val spd = (35f + Random.nextFloat() * 55f) * d
                        addSpark(cos(a) * spd, sin(a) * spd, (1.5f + Random.nextFloat() * 0.8f) * d, softWhite, 0.9f + Random.nextFloat() * 0.28f, 2.2f, 82f * d, 0)
                    }
                }
                9 -> { // 5-pointed star
                    val points = 5
                    val total = 60
                    val rot0 = -PI.toFloat() * 0.5f + (Random.nextFloat() - 0.5f) * 0.35f
                    val rOuter = 215f * d
                    val rInner = 88f * d
                    for (i in 0 until total) {
                        val seg = (i.toFloat() / total) * points
                        val segIdx = seg.toInt()
                        val segT = seg - segIdx
                        val a0 = rot0 + (segIdx.toFloat() / points) * 6.283185f
                        val aMid = rot0 + ((segIdx + 0.5f) / points) * 6.283185f
                        val a1 = rot0 + ((segIdx + 1f) / points) * 6.283185f
                        val ax = if (segT < 0.5f) cos(a0) * rOuter else cos(aMid) * rInner
                        val ay = if (segT < 0.5f) sin(a0) * rOuter else sin(aMid) * rInner
                        val bx = if (segT < 0.5f) cos(aMid) * rInner else cos(a1) * rOuter
                        val by = if (segT < 0.5f) sin(aMid) * rInner else sin(a1) * rOuter
                        val u = if (segT < 0.5f) segT * 2f else (segT - 0.5f) * 2f
                        val tipSpark = segT < 0.08f || segT > 0.92f
                        addSpark(
                            ax + (bx - ax) * u, ay + (by - ay) * u,
                            (if (tipSpark) 2.9f else 2.0f) * d,
                            if (tipSpark) Color.WHITE else primaryColor,
                            1.2f + Random.nextFloat() * 0.3f, 2.02f, 96f * d, 0, 0f
                        )
                    }
                }
                10 -> { // triple-arm spiral galaxy
                    val arms = 3
                    val perArm = 22
                    for (arm in 0 until arms) {
                        val baseA = (arm.toFloat() / arms) * 6.283185f
                        for (k in 0 until perArm) {
                            val frac = k.toFloat() / (perArm - 1)
                            val ang = baseA + frac * 6.7544f
                            val spd = (48f + frac * 198f) * d
                            val col = fireworkColors[(k + arm * 4) % fireworkColors.size]
                            addSpark(cos(ang) * spd, sin(ang) * spd, (1.6f + frac * 1.4f) * d, col, 1.05f + frac * 0.55f, 1.85f, 108f * d, 0, 0f)
                        }
                    }
                }
                11 -> { // kamuro golden brocade canopy
                    val kamuroCols = intArrayOf(
                        Color.parseColor("#FFF1B8"), Color.parseColor("#FFD670"),
                        Color.parseColor("#F59E0B"), Color.parseColor("#FDE68A")
                    )
                    val count = 78
                    for (i in 0 until count) {
                        val ang = (i.toFloat() / count) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.12f
                        val spd = (95f + Random.nextFloat() * 155f) * d
                        val col = kamuroCols[i % kamuroCols.size]
                        addSpark(cos(ang) * spd, sin(ang) * spd - 22f * d, (2.0f + Random.nextFloat() * 1.3f) * d, col, 1.75f + Random.nextFloat() * 0.65f, 1.35f, 158f * d, 1, 0f)
                    }
                }
                12 -> { // symmetrical butterfly
                    val count = 64
                    val scale = 68f * d
                    for (i in 0 until count) {
                        val th = (i.toFloat() / count) * 6.283185f
                        val s12 = sin(th / 12f)
                        val r = exp(cos(th)) - 2f * cos(4f * th) - s12 * s12 * s12 * s12 * s12
                        val vx = sin(th) * r * scale
                        val vy = -cos(th) * r * scale
                        val col = if (abs(sin(th)) > 0.65f) secondaryColor else primaryColor
                        addSpark(vx, vy, (2.1f + Random.nextFloat() * 0.9f) * d, col, 1.25f + Random.nextFloat() * 0.35f, 2.04f, 90f * d, 0, 0f)
                    }
                }
                else -> { // 6-branch winter snowflake
                    val iceCols = intArrayOf(Color.WHITE, Color.parseColor("#BAE6FD"), Color.parseColor("#38BDF8"))
                    val iceSoft = Color.parseColor("#E0F7FF")
                    for (b in 0 until 6) {
                        val ang = (b.toFloat() / 6f) * 6.283185f - PI.toFloat() * 0.5f
                        val cosA = cos(ang)
                        val sinA = sin(ang)
                        for (k in 1..7) {
                            val dist = k * 31f * d
                            addSpark(cosA * dist, sinA * dist, (if (k == 7) 2.8f else 1.9f) * d, iceCols[k % iceCols.size], 1.28f + Random.nextFloat() * 0.28f, 2.02f, 78f * d, 0, 0f)
                            if (k == 3 || k == 5) {
                                val barbLen = (if (k == 3) 42f else 34f) * d
                                for (sgn in intArrayOf(-1, 1)) {
                                    val ba = ang + sgn * 0.95f
                                    addSpark(cosA * dist + cos(ba) * barbLen, sinA * dist + sin(ba) * barbLen, 1.7f * d, iceSoft, 1.18f + Random.nextFloat() * 0.25f, 2.05f, 78f * d, 0)
                                }
                            }
                        }
                    }
                }
            }

            for (i in 0 until 16) {
                val ang = Random.nextFloat() * 6.283185f
                val spd = (25f + Random.nextFloat() * 65f) * d
                addSpark(cos(ang) * spd, sin(ang) * spd, (1.0f + Random.nextFloat()) * d, emberCol, 0.55f + Random.nextFloat() * 0.4f, 2.8f, 95f * d, 4)
            }
        }

        private fun bellAnchor(): FloatArray {
            val marginX = 24f * d
            val usableW = max(20f * d, w - 2f * marginX)
            val ax = marginX + usableW * (bellX / 100f)
            val ay = (h * (bellY / 100f)).coerceIn(0f, max(0f, h - 56f * d))
            val maxCord = max(18f * d, h * 0.55f)
            val rawCord = 14f * d + (maxCord - 14f * d) * Math.pow((bellCord / 100f).toDouble(), 1.35).toFloat()
            val cordLen = min(rawCord, max(12f * d, h - ay - 42f * d))
            val tipX = ax - sin(bellAngle * 0.35f) * min(14f * d, cordLen * 0.14f)
            val bellMidDist = 18f * d
            val bx = tipX - sin(bellAngle) * bellMidDist
            val by = ay + cordLen + cos(bellAngle) * bellMidDist
            return floatArrayOf(ax, ay, cordLen, bx, by)
        }

        private fun vibratePattern(timings: LongArray) {
            try {
                @Suppress("DEPRECATION")
                val vib = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
                if (!vib.hasVibrator()) return
                val scale = (30f + vibDurationPct.coerceIn(0, 100) * 2f) / 100f
                val pauseScale = 0.65f + 0.35f * scale
                val scaled = LongArray(timings.size) { idx ->
                    when {
                        idx == 0 -> timings[0]
                        idx % 2 == 1 -> max(12L, (timings[idx] * scale).roundToLong())
                        else -> max(15L, (timings[idx] * pauseScale).roundToLong())
                    }
                }
                vib.vibrate(VibrationEffect.createWaveform(scaled, -1))
            } catch (_: Throwable) {
            }
        }

        private fun vibrateBell() {
            if (!vibBellOn) return
            vibratePattern(longArrayOf(0L, 140L, 55L, 95L, 55L, 65L))
        }

        private fun vibrateFirework(style: Int) {
            if (!vibFireworkOn) return
            if (style == 2 || style == 0) {
                vibratePattern(longArrayOf(0L, 190L, 45L, 90L, 40L, 65L, 35L, 45L))
            } else {
                vibratePattern(longArrayOf(0L, 220L, 60L, 110L, 55L, 60L))
            }
        }

        private fun ringBell() {
            bellRingTimer = 1.65f
            soundPlayer.playBell(bellSound)
            val dir = if (bellAngle >= 0f) -1f else 1f
            bellAngVel = dir * 10.8f
            bellClapperVel = -dir * 16.5f
            for (bs in bellSnow) {
                val ang = Random.nextFloat() * 6.283185f
                val spd = 16f + Random.nextFloat() * 24f
                bs.vx += cos(ang) * spd
                bs.vy = -abs(sin(ang) * spd) - 10f
            }
            val ba = bellAnchor()
            val bx = ba[3]
            val by = ba[4]
            for (i in 0 until 16) {
                if (santaDust.size >= 520) break
                val ang = (i.toFloat() / 16f) * 6.283185f + Random.nextFloat() * 0.35f
                val spd = (18f + Random.nextFloat() * 42f) * d
                santaDust.add(
                    SantaDust(
                        bx + cos(ang) * 10f * d,
                        by + sin(ang) * 10f * d,
                        cos(ang) * spd,
                        sin(ang) * spd - 8f * d,
                        (0.7f + Random.nextFloat() * 1.1f) * d,
                        0.95f + Random.nextFloat() * 0.75f,
                        Random.nextFloat() * 6.283f,
                        i % 3 == 0,
                        i % 3
                    )
                )
            }
        }

        private fun emitSnowmanPowder(amount: Int, dirSign: Float) {
            for (i in 0 until amount) {
                if (puffs.size >= 340) break
                val spreadX = (Random.nextFloat() - 0.5f) * 26f * d * snowmanSize
                puffs.add(
                    Puff(
                        snowmanX + spreadX,
                        snowmanY - (1f + Random.nextFloat() * 5f) * d,
                        -dirSign * (25f + Random.nextFloat() * 48f) * d + (Random.nextFloat() - 0.5f) * 26f * d,
                        -(20f + Random.nextFloat() * 46f) * d,
                        0.45f + Random.nextFloat() * 0.35f,
                        (1.1f + Random.nextFloat() * 1.7f) * d,
                        i % 3 == 0
                    )
                )
            }
        }

        private fun handleTap(x: Float, y: Float) {
            if (bellOn) {
                val ba = bellAnchor()
                val bx = ba[3]
                val by = ba[4]
                val bdx = x - bx
                val bdy = y - by
                val hitR = 40f * d
                if (bdx * bdx + bdy * bdy <= hitR * hitR) {
                    vibrateBell()
                    ringBell()
                    startSanta()
                    burst(bx, by)
                    return
                }
            }
            // Appuyer sur un cadeau au sol ou en parachute lance un feu d'artifice complet
            for (i in gifts.indices.reversed()) {
                val g = gifts[i]
                if (!g.landed && !g.parachute) continue
                val cx = g.x
                val cy = g.y - g.size * 0.5f
                val hitR = max(24f * d, g.size * (if (g.parachute) 1.85f else 1.4f))
                val dx = x - cx
                val dy = y - cy
                if (dx * dx + dy * dy <= hitR * hitR) {
                    gifts.removeAt(i)
                    launchGiftFirework(g)
                    if (g.golden) {
                        val gL = Gift(max(24f * d, cx - 34f * d), g.y, g.size, g.body, g.ribbon, g.styleIdx)
                        val gR = Gift(min(w - 24f * d, cx + 34f * d), g.y, g.size, g.body, g.ribbon, g.styleIdx)
                        launchGiftFirework(gL)
                        launchGiftFirework(gR)
                        emitFunPopups(cx, cy - 10f * d, 10, true)
                    }
                    burst(cx, cy)
                    return
                }
            }
            // Toucher le Pere Noel ou les rennes (Rudolphe turbo !)
            if (santaState != 0) {
                val u = d * santaScale * santaDepth
                val lx = (x - santaX) * santaDir / max(0.1f, u)
                val ly = (y - santaFeetY) / max(0.1f, u)
                if (ly in -68f..22f) {
                    if (lx in -52f..26f) {
                        soundPlayer.playSantaHoHoHo()
                        santaWaveTimer = 1.5f
                        santaBubbleText = "Ho Ho Ho !"
                        santaBubbleTimer = 1.8f
                        santaBubbleX = santaX
                        santaBubbleY = santaFeetY - 62f * u
                        emitFunPopups(santaX - santaDir * 6f * u, santaFeetY - 38f * u, 9, true)
                        dropGift(false)
                        burst(x, y)
                        return
                    } else if (lx > 26f && lx <= 138f) {
                        soundPlayer.playReindeerTurbo()
                        reindeerTurboTimer = 1.7f
                        santaBubbleText = "Turbo !"
                        santaBubbleTimer = 1.3f
                        santaBubbleX = santaX + santaDir * 72f * u
                        santaBubbleY = santaFeetY - 52f * u
                        emitFunPopups(santaX + santaDir * 88f * u, santaFeetY - 26f * u, 8, true)
                        burst(x, y)
                        return
                    }
                }
            }
            val nowTap = System.currentTimeMillis()
            if (nowTap - lastTapMs < 220L) {
                burst(x, y)
                return
            }
            lastTapMs = nowTap
            val sx = snowmanX
            val brokenTap = snowmanOn && collapsed && collapseP >= 0.7f && snowmanScale > 0.3f &&
                abs(x - sx) < 48f * d * snowmanSize &&
                y > snowmanY - 22f * d * snowmanSize && y < snowmanY + 8f * d
            if (brokenTap) {
                collapsed = false
                standingUp = true
                collapseWait = 0f
                snowmanScale = 1f
                snowmanVx = 0f
                rollAngle = 0f
                wobbleA = 0f
                wobbleV = 0f
            } else if (snowmanOn && elfSnowmen.any { m ->
                    val my = m.y ?: (h - 4f * d - pileAt(m.x))
                    m.endMode == 0 && m.collapsed && m.collapseP >= 0.7f &&
                        abs(x - m.x) < 48f * d * snowmanSize &&
                        y > my - 22f * d * snowmanSize && y < my + 8f * d
                }
            ) {
                val hitM = elfSnowmen.firstOrNull { m ->
                    val my = m.y ?: (h - 4f * d - pileAt(m.x))
                    m.endMode == 0 && m.collapsed && m.collapseP >= 0.7f &&
                        abs(x - m.x) < 48f * d * snowmanSize &&
                        y > my - 22f * d * snowmanSize && y < my + 8f * d
                }
                if (hitM != null) {
                    hitM.collapsed = false
                    hitM.standingUp = true
                    hitM.collapseWait = 0f
                    hitM.vx = 0f
                    hitM.lean = 0f
                }
            } else if (snowmanOn && !collapsed && !standingUp && snowmanScale > 0.5f && abs(x - sx) < 30f * d * snowmanSize &&
                y < snowmanY && y > snowmanY - 75f * d * snowmanSize
            ) {
                wobbleV = if (x < sx) 220f else -220f
            } else if (tapPlowOn && y > h * 0.82f && !plowing) {
                startPlow()
            }
            burst(x, y)
        }

        private fun emitSnowBurstAt(x: Float, y: Float, count: Int, spreadSpeed: Float) {
            for (k in 0 until count) {
                if (puffs.size >= 340) break
                val ang = (k.toFloat() / max(1, count)) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.45f
                val spd = spreadSpeed * (0.45f + Random.nextFloat() * 0.85f)
                puffs.add(
                    Puff(
                        x + cos(ang) * 4f * d,
                        y + sin(ang) * 4f * d,
                        cos(ang) * spd,
                        sin(ang) * spd - 35f * d,
                        0.42f + Random.nextFloat() * 0.34f,
                        (1.5f + Random.nextFloat() * 2.2f) * d,
                        k % 3 == 0
                    )
                )
            }
        }

        private fun emitFunPopups(x: Float, y: Float, count: Int, preferStars: Boolean = false) {
            val colors = intArrayOf(
                Color.parseColor("#FDE68A"),
                Color.parseColor("#F9A8D4"),
                Color.parseColor("#FCA5A5"),
                Color.WHITE
            )
            for (k in 0 until count) {
                if (funPopups.size >= 48) funPopups.removeAt(0)
                val isStar = if (preferStars) k % 3 != 0 else k % 2 == 0
                val col = if (isStar) (if (k % 2 == 0) colors[0] else colors[3]) else (if (k % 3 == 0) colors[1] else colors[2])
                funPopups.add(
                    FunPopup(
                        x + (Random.nextFloat() - 0.5f) * 26f * d,
                        y + (Random.nextFloat() - 0.5f) * 14f * d,
                        (Random.nextFloat() - 0.5f) * 48f * d,
                        -(52f + Random.nextFloat() * 44f) * d,
                        0.85f + Random.nextFloat() * 0.5f,
                        isStar,
                        col,
                        (5.2f + Random.nextFloat() * 3.8f) * d,
                        (Random.nextFloat() - 0.5f) * 0.6f,
                        (Random.nextFloat() - 0.5f) * 3.2f
                    )
                )
            }
        }

        private fun triggerElfTap(e: ElfActor, tapX: Float, tapY: Float) {
            val gy = h - 4f * d - pileAt(e.x)
            e.jumpVy = 235f * d
            e.flipTimer = 0.52f
            e.scurryTimer = 3.2f
            emitSnowBurstAt(e.x, gy - 16f * d * e.size, 10, 95f * d)
            emitFunPopups(e.x, gy - 36f * d * e.size, 6, false)
            soundPlayer.playElfGiggle()
            vibratePattern(longArrayOf(0L, 28L, 22L, 24L))
            burst(e.x, gy - 20f * d * e.size)

            if (e.mode == 7) {
                val pax = if (e.sledRole == "passenger") e else elves.firstOrNull { it.mode == 7 && it.sledRole == "passenger" }
                if (pax != null) {
                    pax.sledJumpVy = max(pax.sledJumpVy, 185f * d)
                    pax.sledBumpCd = 1.2f
                    val pgy = h - 4f * d - pileAt(pax.x)
                    emitSnowBurstAt(pax.x, pgy - 6f * d, 12, 92f * d)
                    emitFunPopups(pax.x, pgy - 42f * d * pax.size, 6, true)
                }
                soundPlayer.playElfGiggle()
                vibratePattern(longArrayOf(0L, 24L, 18L, 22L))
                return
            }

            if (e.mode == 8) {
                e.skiSubPhase = "jump"
                e.skiTimer = 0f
                e.jumpVy = max(e.jumpVy, 215f * d)
                e.flipTimer = 0.52f
                e.skiBumpCd = 1.4f
                emitSnowBurstAt(e.x, gy - 4f * d, 12, 96f * d)
                emitFunPopups(e.x, gy - 40f * d * e.size, 5, true)
                soundPlayer.playElfGiggle()
                vibratePattern(longArrayOf(0L, 24L, 18L, 22L))
                return
            }

            if (e.mode == 5 && e.phase == 1 && e.skateSubPhase != "lace" && e.skateSubPhase != "depart") {
                e.skateSubPhase = "spin"
                e.skateTimer = 0f
                e.skateSpinPhase = 0f
                e.skateHasSkates = true
                e.skateVx *= 0.25f
                e.jumpVy = 195f * d
                emitSnowBurstAt(e.x, gy - 4f * d, 12, 82f * d)
                emitFunPopups(e.x, gy - 40f * d * e.size, 5, true)
                soundPlayer.playElfGiggle()
                vibratePattern(longArrayOf(0L, 24L, 18L, 22L))
                return
            }

            e.nextTargetX = (tapX + (Random.nextFloat() - 0.5f) * 90f * d).coerceIn(28f * d, max(29f * d, w - 28f * d))
            e.nextTargetY = (tapY - 60f * d + (Random.nextFloat() - 0.5f) * 60f * d).coerceIn(48f * d, max(49f * d, h * 0.68f))
            throwElfSnowball(e)

            if (e.phase == 1) {
                if (e.mode == 0) {
                    e.mode = 1
                    e.buildProgress = 0f
                    e.buildStyle = pickElfSnowmanStyle()
                    e.buildImpactStep = 0
                    e.buildBaseTargetX = e.x
                    e.timer = 0f
                    e.snowmanSpotX = (e.x + e.dir * 24f * d * e.size).coerceIn(36f * d, max(37f * d, w - 36f * d))
                } else {
                    e.mode = 0
                    e.throwCount = 0
                    e.actionCycle = 0f
                    e.snowBallShot = false
                    e.timer = 0f
                }
            }
        }

        // Onde de choc : les flocons autour du doigt sont repousses dans toutes les directions
        private fun burst(x: Float, y: Float) {
            val rb = 110f * d
            for (f in flakes) {
                var dx = f.x - x
                var dy = f.y - y
                val dist2 = dx * dx + dy * dy
                if (dist2 < rb * rb) {
                    var dist = sqrt(dist2)
                    if (dist < 1f) {
                        dx = Random.nextFloat() - 0.5f
                        dy = Random.nextFloat() - 0.5f
                        dist = max(sqrt(dx * dx + dy * dy), 0.01f)
                    }
                    val k = 1f - dist / rb
                    val speed = (250f + 450f * k) * d
                    f.pvx += dx / dist * speed
                    f.pvy += dy / dist * speed
                }
            }
        }

        private fun applyFlakeStyle(f: Flake) {
            f.kind = when (flakeStyle) {
                0 -> 0
                1 -> 2
                2 -> 1
                else -> {
                    val roll = Random.nextFloat()
                    if (roll < 0.45f) 1 else if (roll < 0.75f) 0 else 2
                }
            }
            f.rot = Random.nextFloat() * 6.283185f
            f.spin = (if (Random.nextBoolean()) -1f else 1f) * (0.4f + Random.nextFloat() * 1.15f)
            f.flutter = 0.75f + Random.nextFloat() * 0.65f
            f.flat = 0.34f + Random.nextFloat() * 0.24f
        }

        private fun spawn(f: Flake, top: Boolean) {
            f.depth = Random.nextFloat().pow(0.92f)
            f.r = (1.2f + Random.nextFloat() * 2.6f) * d * flakeSizeF
            f.vy = 30f * d + f.r * 14f
            f.ph = Random.nextFloat() * 6.28f
            f.pvx = 0f
            f.pvy = 0f
            f.x = Random.nextFloat() * w
            f.y = if (top) -f.r * 3f else Random.nextFloat() * h
            val a = (140 + f.r * 20f / d).toInt().coerceIn(0, 255)
            f.alpha = a
            f.color = Color.argb(a, 255, 255, 255)
            f.tumble = Random.nextFloat() * 6.283185f
            f.tumbleSpd = 0.65f + Random.nextFloat() * 1.45f
            f.seed = Random.nextFloat() * 100f
            applyFlakeStyle(f)
        }

        private fun addToPile(col: Int, amount: Float) {
            val maxPile = maxPileH
            for (k in -1..1) {
                val i = col + k
                if (i in pile.indices) {
                    val share = if (k == 0) 1f else 0.5f
                    pile[i] = max(pile[i], min(maxPile, pile[i] + amount * share))
                }
            }
        }

        private fun avgPile(): Float {
            if (pile.isEmpty()) return 0f
            var s = 0f
            for (v in pile) s += v
            return s / pile.size
        }

        private fun pileAt(x: Float): Float {
            val c = (x / colW).toInt()
            var s = 0f
            var n = 0
            for (i in c - 3..c + 3) {
                if (i in pile.indices) {
                    s += pile[i]
                    n++
                }
            }
            return if (n == 0) 0f else s / n
        }

        private fun plowS(): Float = plowScale * 0.8f

        private fun startPlow() {
            val off = 145f * d * plowS()
            plowing = true
            plowEdge = 0
            plowAngle = 0f
            plowTargetAngle = 0f
            plowDir = if (Random.nextBoolean()) 1f else -1f
            plowX = if (plowDir > 0f) -off else w + off
            plowY = h - 2f * d
            plowStartX = plowX
            plowRatio = (avgPile() / maxPileH).coerceIn(0.2f, 1f)
            plowSnowLoad = 0f
            plowClodAcc = 0f
            plowPassCount += 1
            plowRemoveSnowman = plowPassCount >= 3 && Random.nextFloat() < 0.5f
        }

        // Position (centre x, haut y) de l'icone numero i : grille puis dock
        private fun ledgePos(i: Int) {
            val n = gridCols * gridRows
            val mx = w * 0.05f
            if (i < n) {
                val c = i % gridCols
                val r = i / gridCols
                val cellW = (w - 2f * mx) / gridCols
                val yTop = h * gridTopP + gridOffsetY
                val yBot = max(yTop + 10f, h * (1f - gridBotP) + gridOffsetY)
                val cellH = (yBot - yTop) / gridRows
                pos[0] = mx + gridOffsetX + cellW * (c + 0.5f)
                pos[1] = yTop + cellH * r + (cellH - (iconSize + 18f * d)) / 2f + iconFine
            } else {
                val k = i - n
                val cellW = (w - 2f * mx) / max(1, dockN)
                pos[0] = mx + gridOffsetX + cellW * (k + 0.5f)
                pos[1] = h * (1f - dockPosP) - iconSize / 2f + iconFine + gridOffsetY
            }
        }

        // Trop de neige sur une icone : elle glisse sur le cote et tombe au sol
        private fun avalanche(i: Int) {
            ledgePos(i)
            val side = if (Random.nextBoolean()) 1f else -1f
            val hw = iconSize * 0.5f
            for (k in 0 until 7) {
                chunks.add(
                    Chunk(
                        pos[0] + side * (hw + (k % 3) * 1.5f * d),
                        pos[1] - 3f * d,
                        side * (30f + Random.nextFloat() * 90f) * d,
                        (-40f + Random.nextFloat() * 40f) * d,
                        (1.4f + Random.nextFloat() * 2f) * d
                    )
                )
            }
        }

        private fun spawnShoot() {
            val dirX = if (Random.nextBoolean()) 1f else -1f
            val ang = (15f + Random.nextFloat() * 25f) * 0.0174533f
            val x = if (dirX > 0f) Random.nextFloat() * w * 0.6f else w * 0.4f + Random.nextFloat() * w * 0.6f
            val y = Random.nextFloat() * h * 0.4f
            val col = starsColors[Random.nextInt(starsColors.size)]
            shoots.add(
                Shoot(
                    x, y, dirX * cos(ang), sin(ang),
                    (650f + Random.nextFloat() * 450f) * d * starsSpeedFactor,
                    (90f + Random.nextFloat() * 70f) * d,
                    (0.7f + Random.nextFloat() * 0.5f) / max(0.5f, sqrt(starsSpeedFactor)),
                    col
                )
            )
        }

        private fun startSanta() {
            if (w == 0 || santaState != 0) return
            soundPlayer.playWindSleigh()
            santaDir = if (Random.nextBoolean()) 1f else -1f
            santaDepth = 0.72f + Random.nextFloat() * 0.52f
            val effScale = santaScale * santaDepth
            santaX = if (santaDir > 0f) -145f * d * effScale else w + 145f * d * effScale
            val depthYOffset = (1f - santaDepth) * 48f * d
            santaBaseY = (h * santaHeightRatio - depthYOffset).coerceIn(76f * d, (h - 40f * d).coerceAtLeast(85f * d))
            santaFeetY = santaBaseY
            santaPitch = 0f
            santaState = 1
            santaTimer = 0f
            santaDrops = 0
            santaTotal = santaGiftCount
            santaNextDrop = 1.05f
            santaWaveTimer = 0f
            reindeerTurboTimer = 0f
            santaSnowmanWaveCd = 0f
            santaPassHasGolden = Random.nextFloat() < 0.25f
            santaGoldenDropped = false
            santaGoldenDropIdx = if (santaPassHasGolden) Random.nextInt(max(1, santaTotal)) else -1
        }

        private fun santaWaveAt(xPos: Float): FloatArray {
            val waveFreq = (PI.toFloat() * 2.5f) / max(320f, w.toFloat())
            val waveAmp = 3.0f * d
            val phase = xPos * waveFreq + t * 1.15f
            val y = santaBaseY + sin(phase) * waveAmp + cos(phase * 0.5f) * 0.9f * d
            val dyDx = cos(phase) * waveAmp * waveFreq - sin(phase * 0.5f) * 0.45f * d * waveFreq
            return floatArrayOf(y, atan2(dyDx, 1f))
        }

        private fun dropGift(isScheduled: Boolean = true) {
            val isGolden = isScheduled && santaPassHasGolden && !santaGoldenDropped && santaDrops == santaGoldenDropIdx
            if (isGolden) santaGoldenDropped = true
            val effScale = santaScale * santaDepth
            val side = if (santaDrops % 2 == 0) 1f else -1f
            val sz = if (isGolden) (26f + Random.nextFloat() * 6f) * d else (14f + Random.nextFloat() * 9f) * d
            val k = Random.nextInt(giftStyles.size)
            val st = giftStyles[k]
            val giftX = santaX - santaDir * 30f * d * effScale
            val g = Gift(
                giftX, santaFeetY - 6f * d * effScale, sz,
                if (isGolden) Color.parseColor("#FFD166") else st.body,
                if (isGolden) Color.parseColor("#DC2626") else st.ribbon,
                k
            )
            g.tx = (giftX + side * (24f + Random.nextFloat() * 26f) * d * effScale)
                .coerceIn(sz, max(sz + 1f, w - sz))
            g.vx = if (isGolden) 0f else (g.tx - g.x) / 0.45f
            g.vy = if (isGolden) 52f * d else -60f * d
            g.rot = (Random.nextFloat() - 0.5f) * (if (isGolden) 0.14f else 0.4f)
            g.vrot = if (isGolden) 0f else (if (Random.nextBoolean()) -1f else 1f) * (3.2f + Random.nextFloat() * 3.0f)
            g.landTilt = (Random.nextFloat() - 0.5f) * 0.09f
            g.parachute = isGolden
            g.golden = isGolden
            g.swayPhase = Random.nextFloat() * 6.283f
            if (gifts.size >= 14) gifts.removeAt(0)
            gifts.add(g)
        }

        private fun emitPuff() {
            val sS = plowS()
            val rad = plowAngle * 0.017453292f
            val cosA = cos(rad)
            val sinA = sin(rad)
            val load = max(0.1f, plowSnowLoad)
            val speedRatio = (plowSpeed / (160f * d)).coerceIn(0.4f, 1.6f)
            val isBladeMist = plowEdge == 0 && Random.nextFloat() < 0.72f
            val localX: Float
            val localY: Float
            val vxl: Float
            val vyl: Float
            val big: Boolean
            val maxLife: Float
            val pr: Float

            if (isBladeMist) {
                if (Random.nextFloat() < 0.65f) {
                    localX = plowDir * (60f + Random.nextFloat() * 24f) * d * sS
                    localY = -(10f + load * 15f + Random.nextFloat() * 8f) * d * sS
                    vxl = plowDir * (plowSpeed * 0.25f + (Random.nextFloat() - 0.35f) * 85f * d * speedRatio)
                    vyl = -(52f + Random.nextFloat() * 98f * (0.65f + load * 0.6f)) * d * speedRatio
                } else {
                    localX = plowDir * (50f + Random.nextFloat() * 14f) * d * sS
                    localY = -(2f + Random.nextFloat() * 8f) * d * sS
                    vxl = -plowDir * (12f + Random.nextFloat() * 48f) * d
                    vyl = -(35f + Random.nextFloat() * 68f) * d
                }
                big = Random.nextFloat() < 0.22f
                maxLife = 0.45f + Random.nextFloat() * 0.55f
                pr = (if (big) 3.2f + Random.nextFloat() * 2.4f else 1.0f + Random.nextFloat() * 1.7f) * d * max(0.75f, sS)
            } else {
                localX = -plowDir * (10f + Random.nextFloat() * 32f) * d * sS
                localY = -(1f + Random.nextFloat() * 5f) * d * sS
                vxl = -plowDir * (plowSpeed * 0.18f + 24f * d + Random.nextFloat() * 78f * d)
                vyl = -(28f + Random.nextFloat() * 76f) * d
                big = Random.nextFloat() < 0.16f
                maxLife = 0.42f + Random.nextFloat() * 0.48f
                pr = (if (big) 2.6f + Random.nextFloat() * 2.0f else 0.9f + Random.nextFloat() * 1.4f) * d * max(0.75f, sS)
            }
            puffs.add(
                Puff(
                    plowX + localX * cosA - localY * sinA,
                    plowY + localX * sinA + localY * cosA,
                    vxl * cosA - vyl * sinA,
                    vxl * sinA + vyl * cosA,
                    maxLife,
                    pr,
                    big
                )
            )
        }

        private fun snowSlopeAt(x: Float, span: Float): Float {
            val s = max(4f * d, span)
            val y1 = h - 4f * d - pileAt(x - s)
            val y2 = h - 4f * d - pileAt(x + s)
            return atan2(y2 - y1, s * 2f).coerceIn(-0.42f, 0.42f)
        }

        private fun startElfVisit() {
            if (w == 0 || elves.isNotEmpty()) return
            var count = if (elfCount == 0) 1 + Random.nextInt(2) else elfCount.coerceIn(1, 6)
            val center = w * (0.32f + Random.nextFloat() * 0.36f)
            val canPush = isSnowmanStanding() && !draggingSnowman && snowmanJumpY < 4f * d
            val isNight = nightF > 0.45f
            val baseMode = when (elfMode) {
                0 -> 0
                1 -> 1
                2 -> if (canPush) 2 else 0
                4 -> 3
                5 -> 4
                6 -> 5
                7 -> 6
                8 -> 7
                9 -> 8
                else -> {
                    val pool = when {
                        canPush && isNight -> intArrayOf(0, 1, 2, 3, 4, 5, 6, 7, 8)
                        canPush -> intArrayOf(0, 1, 2, 3, 5, 6, 7, 8)
                        isNight -> intArrayOf(0, 1, 3, 4, 5, 6, 7, 8)
                        else -> intArrayOf(0, 1, 3, 5, 6, 7, 8)
                    }
                    pool[Random.nextInt(pool.size)]
                }
            }
            if (baseMode == 4 && elfCount == 0) {
                count = 1 + Random.nextInt(4)
            } else if (baseMode == 3 && elfCount == 0) {
                count = 1 + Random.nextInt(3)
            } else if (baseMode == 5 && elfCount == 0) {
                count = 1 + Random.nextInt(4)
            } else if (baseMode == 6) {
                count = if (elfCount == 0) (if (Random.nextBoolean()) 4 else 6) else elfCount.coerceIn(2, 6)
            } else if (baseMode == 7) {
                count = 2
            } else if (baseMode == 8) {
                count = if (elfCount == 0) 1 + Random.nextInt(2) else elfCount.coerceIn(1, 4)
            }
            var campfireId = 0
            val fireMinX = min(w * 0.45f, 62f * d)
            val fireX = (w * (0.14f + Random.nextFloat() * 0.72f)).coerceIn(fireMinX, max(fireMinX + 1f, w - fireMinX))
            val campStayDur = 8.5f + Random.nextFloat() * 3.5f
            if (baseMode == 4) {
                if (campfires.size >= 2) campfires.removeAt(0)
                campfireId = nextCampfireId++
                campfires.add(
                    Campfire(
                        campfireId,
                        fireX,
                        elfScale.coerceIn(0.75f, 1.35f),
                        Random.nextFloat() * 6.28f,
                        14f
                    )
                )
            }
            var rinkId = 0
            var rinkX = center
            var rinkRx = 92f * d
            if (baseMode == 5) {
                val baseHalfW = when (count) {
                    1 -> (60f + Random.nextFloat() * 18f) * d
                    2 -> (88f + Random.nextFloat() * 24f) * d
                    else -> (110f + Random.nextFloat() * 28f) * d
                }
                rinkRx = min(w * 0.44f, max(54f * d, baseHalfW))
                val minRx = rinkRx + 18f * d
                rinkX = if (w <= minRx * 2f) w * 0.5f else minRx + Random.nextFloat() * (w - minRx * 2f)
                if (skatingRinks.size >= 2) skatingRinks.removeAt(0)
                rinkId = nextRinkId++
                skatingRinks.add(
                    SkatingRink(
                        rinkId,
                        rinkX,
                        rinkRx,
                        (rinkRx * 0.085f).coerceIn(7.5f * d, 13.5f * d),
                        elfScale.coerceIn(0.75f, 1.35f),
                        Random.nextFloat() * 6.28f,
                        14f
                    )
                )
            }
            val stylePool = IntArray(10) { it }
            for (si in stylePool.lastIndex downTo 1) {
                val j = Random.nextInt(si + 1)
                val tmp = stylePool[si]
                stylePool[si] = stylePool[j]
                stylePool[j] = tmp
            }
            if (!elfRandomStyle) {
                val chosen = elfStyle.coerceIn(0, 9)
                val idx0 = stylePool.indexOf(chosen)
                if (idx0 > 0) {
                    stylePool[idx0] = stylePool[0]
                    stylePool[0] = chosen
                }
            }
            val firstPushDir = if (Random.nextBoolean()) 1f else -1f
            // Random arrival formation: 0 = all left, 1 = all right, 2 = mixed/opposite sides
            val formation = Random.nextInt(3)
            val fishAnchor = w * (0.13f + Random.nextFloat() * 0.74f)
            var campLeftRank = 0
            var campRightRank = 0
            val sharedBuildStyle = if (baseMode == 1) pickElfSnowmanStyle() else 0
            val stepX = if (baseMode == 3) {
                min(76f * d, max(46f * d, (w - 96f * d) / max(1, count)))
            } else {
                min(56f * d, max(26f * d, (w - 84f * d) / max(1, count)))
            }

            val leftTeamCount = if (baseMode == 6) (count + 1) / 2 else 0
            val rightTeamCount = if (baseMode == 6) count - leftTeamCount else 0
            val battleDur = 14.5f + Random.nextFloat() * 3.0f
            val wallBaseScale = elfScale.coerceIn(0.75f, 1.25f)
            if (baseMode == 6) {
                for (teamId in 0..1) {
                    val wx = (if (teamId == 0) w * 0.34f else w * 0.66f)
                        .coerceIn(42f * d, max(43f * d, w - 42f * d))
                    val existing = battleWalls.firstOrNull { it.team == teamId }
                    if (existing != null) {
                        existing.x = wx
                        existing.hp = 0.08f
                        existing.width = 24f * d * wallBaseScale
                        existing.height = 24f * d * wallBaseScale
                        existing.hitFlash = 0f
                        existing.fade = 1f
                    } else {
                        battleWalls.add(
                            BattleWall(
                                teamId,
                                wx,
                                0.08f,
                                24f * d * wallBaseScale,
                                24f * d * wallBaseScale
                            )
                        )
                    }
                }
            }

            val sledDir = if (Random.nextBoolean()) 1f else -1f
            val sledSharedSize = elfScale * (0.94f + Random.nextFloat() * 0.14f)
            val skiDir = if (Random.nextBoolean()) 1f else -1f
            for (k in 0 until count) {
                val style = stylePool[k % stylePool.size]
                val mode = when {
                    baseMode == 8 -> 8
                    baseMode == 7 -> 7
                    baseMode == 6 -> 6
                    baseMode == 5 -> 5
                    baseMode == 4 -> 4
                    baseMode == 3 -> 3
                    baseMode == 2 -> 2
                    count == 2 && baseMode == 1 -> 1
                    elfMode == 0 -> 0
                    elfMode == 1 -> 1
                    else -> Random.nextInt(2)
                }
                val size = if (mode == 7) sledSharedSize else elfScale * (0.88f + Random.nextFloat() * 0.24f)
                val enterDir: Float
                val workDir: Float
                val exitDir: Float
                val target: Float
                val pushDir = if (k % 2 == 0) firstPushDir else -firstPushDir
                var campSide = 1f
                var skateSide = -1f
                var team = 0

                if (mode == 7) {
                    enterDir = sledDir; workDir = sledDir; exitDir = sledDir
                    target = if (sledDir > 0f) w + 95f * d * size else -95f * d * size
                } else if (mode == 8) {
                    enterDir = skiDir; workDir = skiDir; exitDir = skiDir
                    target = if (skiDir > 0f) w + 95f * d * size else -95f * d * size
                } else if (mode == 6) {
                    val isLeft = k < leftTeamCount
                    team = if (isLeft) 0 else 1
                    val tIdx = if (isLeft) k else k - leftTeamCount
                    val tSize = if (isLeft) leftTeamCount else rightTeamCount
                    val frac = if (tSize == 1) 0.5f else tIdx.toFloat() / (tSize - 1).toFloat()
                    if (isLeft) {
                        enterDir = 1f; workDir = 1f; exitDir = -1f
                        target = (w * (0.10f + frac * 0.20f) + (Random.nextFloat() - 0.5f) * 8f * d)
                            .coerceIn(24f * d, max(25f * d, w - 24f * d))
                    } else {
                        enterDir = -1f; workDir = -1f; exitDir = 1f
                        target = (w * (0.70f + frac * 0.20f) + (Random.nextFloat() - 0.5f) * 8f * d)
                            .coerceIn(24f * d, max(25f * d, w - 24f * d))
                    }
                } else if (mode == 5) {
                    enterDir = when (formation) {
                        0 -> 1f
                        1 -> -1f
                        else -> if (k % 2 == 0) 1f else -1f
                    }
                    skateSide = -enterDir
                    val edgeRatio = 0.86f - min(0.28f, k * 0.1f)
                    target = (rinkX + skateSide * (rinkRx * edgeRatio)).coerceIn(26f * d, max(27f * d, w - 26f * d))
                    workDir = -skateSide
                    exitDir = if (Random.nextBoolean()) skateSide else -skateSide
                } else if (mode == 4) {
                    enterDir = when (formation) {
                        0 -> 1f
                        1 -> -1f
                        else -> if (Random.nextBoolean()) 1f else -1f
                    }
                    campSide = when {
                        fireX < 92f * d -> 1f
                        fireX > w - 92f * d -> -1f
                        formation == 2 -> -enterDir
                        else -> if (k % 2 == 0) -enterDir else enterDir
                    }
                    val rank = if (campSide < 0f) campLeftRank++ else campRightRank++
                    val dist = (29f + rank * 21f + Random.nextFloat() * 4f) * d * max(0.8f, size)
                    target = (fireX + campSide * dist).coerceIn(24f * d, max(25f * d, w - 24f * d))
                    workDir = if (fireX >= target) 1f else -1f
                    exitDir = campSide
                } else if (mode == 2) {
                    val contactDist = (17.5f * snowmanSize + 9f * size) * d
                    enterDir = pushDir
                    workDir = pushDir
                    exitDir = -pushDir
                    val waitDist = (52f + max(0, k - 1) * 26f) * d
                    target = if (k == 0) {
                        (snowmanX - pushDir * contactDist).coerceIn(24f * d, max(25f * d, w - 24f * d))
                    } else {
                        (snowmanX - pushDir * waitDist).coerceIn(32f * d, max(33f * d, w - 32f * d))
                    }
                } else if (count == 2 && baseMode == 1) {
                    val offset = (if (k == 0) -1f else 1f) * 24f * d
                    target = (center + offset).coerceIn(42f * d, max(43f * d, w - 42f * d))
                    enterDir = if (k == 0) 1f else -1f
                    workDir = enterDir
                    exitDir = -enterDir
                } else if (mode == 3) {
                    enterDir = when (formation) {
                        0 -> 1f
                        1 -> -1f
                        else -> if (Random.nextBoolean()) 1f else -1f
                    }
                    val groupSpan = (count - 1) * stepX
                    val minC = 48f * d + groupSpan * 0.5f
                    val maxC = max(minC + 1f, w - 48f * d - groupSpan * 0.5f)
                    val clampedCenter = fishAnchor.coerceIn(minC, maxC)
                    val jitter = if (count == 1) 0f else (Random.nextFloat() - 0.5f) * 14f * d
                    target = (clampedCenter + (k - (count - 1) * 0.5f) * stepX + jitter)
                        .coerceIn(46f * d, max(47f * d, w - 46f * d))
                    workDir = when {
                        target > w * 0.66f -> -1f
                        target < w * 0.34f -> 1f
                        else -> enterDir
                    }
                    exitDir = -workDir
                } else {
                    enterDir = if (Random.nextBoolean()) 1f else -1f
                    val rawCenter = if (count > 2) w * 0.5f else center
                    target = (rawCenter + (k - (count - 1) * 0.5f) * stepX).coerceIn(42f * d, max(43f * d, w - 42f * d))
                    workDir = enterDir
                    exitDir = enterDir
                }
                val stagger = if (mode == 4 || mode == 3 || mode == 5 || mode == 6) {
                    val idx = if (mode == 6) (if (team == 0) k else k - leftTeamCount) else k
                    idx * 20f * d + Random.nextFloat() * 20f * d
                } else 0f
                val extraStagger = if (mode == 8) k * 92f * d * size + Random.nextFloat() * 18f * d else stagger
                val baseStartX = if (mode == 7 || mode == 8) {
                    if (enterDir > 0f) -75f * d * size - extraStagger else w + 75f * d * size + extraStagger
                } else {
                    if (enterDir > 0f) -55f * d * size - stagger else w + 55f * d * size + stagger
                }
                val startX = if (mode == 7 && k == 1) baseStartX + enterDir * 44f * d * size else baseStartX
                val spotX = if (count == 2 && baseMode == 1) center else target + workDir * 24f * d * size
                val actor = ElfActor(
                    startX, target, enterDir, size, mode, style,
                    workDir, exitDir, count == 2 && baseMode == 1 && k == 0, spotX
                )
                if (mode == 7 || mode == 8) {
                    actor.phase = 1
                }
                actor.buildStyle = if (mode == 1) (if (count == 2 && baseMode == 1) sharedBuildStyle else pickElfSnowmanStyle()) else 0
                actor.buildImpactStep = 0
                actor.buildBaseTargetX = target
                actor.nextThrow = 0.35f + k * 0.12f
                if (mode == 2) {
                    actor.pushSubPhase = if (k == 0) "push" else "wait"
                    actor.pushDir = pushDir
                    actor.pushSpeed = (14f + Random.nextFloat() * 26f) * d * elfSpeed
                    actor.pushDuration = 0.9f + Random.nextFloat() * 2.3f
                    actor.pushWait = k
                    actor.pushesLeft = if (count == 1 && Random.nextFloat() < 0.7f) 1 else 0
                } else if (mode == 3) {
                    val holeOffset = 22f * d * max(0.75f, size)
                    val holeX = (target + workDir * holeOffset).coerceIn(28f * d, max(29f * d, w - 28f * d))
                    actor.fishSubPhase = "drill"
                    actor.fishTimer = 0f
                    actor.fishHoleX = holeX
                    actor.fishOpenProg = 0f
                    actor.fishWaitDur = 2.8f + Random.nextFloat() * 2.2f
                    actor.fishCatchKind = Random.nextInt(5)
                    actor.fishCatchShown = false
                    actor.fishRipple = 0f
                    actor.fishDropAcc = 0f
                    actor.fishBreakthrough = false
                } else if (mode == 4) {
                    actor.campSubPhase = "stones"
                    actor.campTimer = 0f
                    actor.campRoast = count == 1 || k == 1 || (k > 1 && Random.nextFloat() < 0.45f)
                    actor.campStayDur = campStayDur + Random.nextFloat() * 1.4f
                    actor.campSide = campSide
                    actor.campLogDropped = false
                    actor.campIndex = k
                    actor.campFireId = campfireId
                    actor.campStoneAcc = 0f
                    actor.campWoodTrips = when (count) {
                        1 -> 2
                        2 -> 1
                        else -> 0
                    }
                    actor.campFetchOut = false
                    actor.campSeatX = target
                } else if (mode == 5) {
                    actor.skateSubPhase = "lace"
                    actor.skateTimer = 0f
                    actor.skateStayDur = 11f + Random.nextFloat() * 5f
                    actor.skateRinkId = rinkId
                    actor.skateVx = 0f
                    actor.skateDir = workDir
                    actor.skateHasSkates = false
                    actor.skateTrackAcc = 0f
                    actor.skateChipAcc = 0f
                    actor.skateSpinPhase = 0f
                    actor.skateNextTrick = 1.9f + Random.nextFloat() * 2.1f
                    actor.skateFallDone = false
                    actor.skatePartnerIdx = if (count >= 2 && k < 2) (if (k == 0) 1 else 0) else -1
                    actor.skateSide = skateSide
                } else if (mode == 6) {
                    actor.team = team
                    actor.battleDur = battleDur
                    actor.battleSubPhase = "fight"
                    actor.battleAction =
                        if ((team == 0 && k == leftTeamCount - 1) || (team == 1 && k == leftTeamCount)) "build" else "fight"
                    actor.battleTargetX = target
                    actor.battleDuckTimer = 0f
                    actor.battleCycle = Random.nextFloat() * 0.45f
                    actor.battleCycleDur = 1.05f + Random.nextFloat() * 0.5f
                    actor.battleBallShot = false
                    actor.battleHitTimer = 0f
                    actor.battleDodgeCooldown = 0.8f + Random.nextFloat() * 1.4f
                    actor.battleCheerTimer = 0f
                } else if (mode == 7) {
                    actor.sledRole = if (k == 0) "passenger" else "puller"
                    actor.sledPhase = "pull"
                    actor.sledTimer = 0f
                    actor.sledVx = enterDir * 86f * d * elfSpeed
                    actor.sledPitch = 0f
                    actor.sledJumpY = 0f
                    actor.sledJumpVy = 0f
                    actor.sledPrevX = startX
                    actor.sledPrevY = h - 4f * d - pileAt(startX)
                    actor.sledBumpCd = 1.6f + Random.nextFloat() * 1.2f
                    actor.sledLeapStartOffset = 44f * d * size
                } else if (mode == 8) {
                    actor.skiSubPhase = "stride"
                    actor.skiTimer = 0f
                    actor.skiVx = enterDir * (98f + Random.nextFloat() * 24f) * d * elfSpeed
                    actor.skiPitch = 0f
                    actor.skiPrevX = startX
                    actor.skiPrevY = h - 4f * d - pileAt(startX)
                    actor.skiBumpCd = 1.2f + Random.nextFloat() * 1.4f
                    actor.polePhase = Random.nextFloat() * PI.toFloat() * 2f
                    actor.skiJumpSq = 0f
                }
                elves.add(actor)
            }
        }

        private fun pickNextSnowballTarget(e: ElfActor) {
            val padX = min(w * 0.12f, 36f * d)
            val minX = padX
            val maxX = max(minX + 10f, w - padX)
            val minY = max(36f * d, h * 0.11f)
            val maxY = max(minY + 20f, h * 0.76f)

            var bestX = minX + Random.nextFloat() * (maxX - minX)
            var bestY = minY + Random.nextFloat() * (maxY - minY)
            var bestScore = -1f
            val prev = e.usedTargets

            for (k in 0 until 14) {
                val cx = minX + Random.nextFloat() * (maxX - minX)
                val cy = minY + Random.nextFloat() * (maxY - minY)
                if (prev.isEmpty()) {
                    bestX = cx
                    bestY = cy
                    break
                }
                var minDistSq = Float.POSITIVE_INFINITY
                var pi = 0
                while (pi + 1 < prev.size) {
                    val dx = cx - prev[pi]
                    val dy = cy - prev[pi + 1]
                    val d2 = dx * dx + dy * dy
                    if (d2 < minDistSq) minDistSq = d2
                    pi += 2
                }
                if (minDistSq > bestScore) {
                    bestScore = minDistSq
                    bestX = cx
                    bestY = cy
                }
            }

            e.nextTargetX = bestX
            e.nextTargetY = bestY
            e.usedTargets.add(bestX)
            e.usedTargets.add(bestY)

            if (abs(bestX - e.x) > 12f * d) {
                val aim = if (bestX >= e.x) 1f else -1f
                e.workDir = aim
                e.dir = aim
            }
        }

        private fun throwElfSnowball(e: ElfActor) {
            val gy = h - 4f * d - pileAt(e.x)
            if (e.nextTargetX < 0f || e.nextTargetY < 0f) pickNextSnowballTarget(e)
            val targetX = e.nextTargetX
            val targetY = e.nextTargetY
            val aim = if (abs(targetX - e.x) > 12f * d) (if (targetX >= e.x) 1f else -1f) else e.dir
            e.workDir = aim
            e.dir = aim
            e.throwAnim = 0f
            val startX = e.x + aim * 14f * d * e.size
            val startY = gy - 32f * d * e.size
            val distNorm = hypot((targetX - startX).toDouble(), (targetY - startY).toDouble()).toFloat() /
                max(1f, hypot(w.toDouble(), h.toDouble()).toFloat())
            val flight = 0.88f + distNorm * 0.48f + Random.nextFloat() * 0.14f
            val gravity = 340f * d
            val ball = ElfSnowball(
                startX, startY,
                (targetX - startX) / flight,
                (targetY - startY - 0.5f * gravity * flight * flight) / flight,
                (4.6f + Random.nextFloat() * 1.4f) * d * e.size
            )
            ball.impactTime = flight
            elfBalls.add(ball)
        }

        private fun spawnSnowSplat(x: Float, y: Float, size: Float) {
            val splat = SnowSplat(x, y, size)
            for (i in 0 until 10) {
                val ang = (i / 10f) * 6.283185f + (Random.nextFloat() - 0.5f) * 0.42f
                splat.lobes.add(
                    SplatLobe(
                        ang,
                        0.28f + Random.nextFloat() * 0.46f,
                        0.34f + Random.nextFloat() * 0.32f,
                        0.22f + Random.nextFloat() * 0.24f,
                        ang + (Random.nextFloat() - 0.5f) * 0.5f
                    )
                )
            }
            for (i in 0 until 20) {
                val ang = Random.nextFloat() * 6.283185f
                val dist = 0.72f + Random.nextFloat() * 0.75f
                splat.granules.add(
                    SplatGranule(cos(ang) * dist, sin(ang) * dist, 0.045f + Random.nextFloat() * 0.075f)
                )
            }
            val slideCount = 3 + Random.nextInt(3)
            for (i in 0 until slideCount) {
                val spread = if (slideCount > 1) i.toFloat() / (slideCount - 1) - 0.5f else 0f
                splat.slides.add(
                    SnowSplatSlide(
                        spread * 0.7f + (Random.nextFloat() - 0.5f) * 0.18f,
                        0.08f + Random.nextFloat() * 0.28f,
                        0f, 0f,
                        (2.2f + Random.nextFloat() * 2.4f) * d * size,
                        0.78f + Random.nextFloat() * 0.45f,
                        Random.nextFloat() * 6.283185f,
                        0.14f + Random.nextFloat() * 0.48f,
                        (12f + Random.nextFloat() * 18f) * d,
                        (Random.nextFloat() - 0.5f) * 8f * d,
                        Random.nextFloat() * 12f,
                        0f,
                        (34f + Random.nextFloat() * 48f) * d * size
                    )
                )
            }
            snowSplats.add(splat)

            for (i in 0 until 28) {
                if (splatParticles.size >= 260) break
                val ang = Random.nextFloat() * 6.283185f
                val spd = (45f + Random.nextFloat() * 175f) * d * max(0.75f, size)
                splatParticles.add(
                    SplatParticle(
                        x + cos(ang) * 4f * d * size, y + sin(ang) * 4f * d * size,
                        cos(ang) * spd, sin(ang) * spd - 14f * d,
                        (1.0f + Random.nextFloat() * 2.1f) * d * max(0.8f, size),
                        0, 0.36f + Random.nextFloat() * 0.38f, 0.72f + Random.nextFloat() * 0.25f, 0f, 0f
                    )
                )
            }
            for (i in 0 until 12) {
                if (splatParticles.size >= 260) break
                val ang = Random.nextFloat() * 6.283185f
                val spd = (35f + Random.nextFloat() * 115f) * d * max(0.75f, size)
                splatParticles.add(
                    SplatParticle(
                        x + cos(ang) * 5f * d * size, y + sin(ang) * 5f * d * size,
                        cos(ang) * spd, sin(ang) * spd * 0.7f - (25f + Random.nextFloat() * 55f) * d,
                        (1.6f + Random.nextFloat() * 2.2f) * d * max(0.8f, size),
                        1, 0.55f + Random.nextFloat() * 0.45f, 0.92f,
                        Random.nextFloat() * 6.283185f, (Random.nextFloat() - 0.5f) * 12f
                    )
                )
            }
        }

        private fun updateElves(dt: Float) {
            if (!elvesOn) {
                draggingElf = null
                elves.clear(); elfBalls.clear(); teamBalls.clear(); battleWalls.clear(); elfSnowmen.clear(); frozenHoles.clear(); campfires.clear(); campEmbers.clear(); skatingRinks.clear(); skateTracks.clear(); snowTracks.clear(); snowSplats.clear(); splatParticles.clear(); return
            }
            for (ri in skatingRinks.indices.reversed()) {
                val rk = skatingRinks[ri]
                val hasElf = elves.any { it.mode == 5 && it.skateRinkId == rk.id }
                if (hasElf) {
                    rk.state = "active"
                    rk.openProg = min(1f, rk.openProg + dt * 1.45f)
                    rk.life = 0f
                } else {
                    rk.state = "cover"
                    rk.life += dt
                    if (rk.life >= rk.maxCoverLife) skatingRinks.removeAt(ri)
                }
            }
            for (ti in skateTracks.indices.reversed()) {
                val tr = skateTracks[ti]
                tr.life += dt
                if (tr.life >= tr.maxLife) skateTracks.removeAt(ti)
            }
            for (ti in snowTracks.indices.reversed()) {
                val tr = snowTracks[ti]
                tr.life += dt
                if (tr.life >= tr.maxLife) snowTracks.removeAt(ti)
            }
            for (fi in frozenHoles.indices.reversed()) {
                val fh = frozenHoles[fi]
                fh.life += dt
                if (fh.ripple > 0f) {
                    fh.ripple += dt * 1.35f
                    if (fh.ripple >= 1f) fh.ripple = 0f
                }
                if (fh.life >= fh.maxLife) frozenHoles.removeAt(fi)
            }
            for (ci in campfires.indices.reversed()) {
                val cf = campfires[ci]
                val cgy = h - 4f * d - pileAt(cf.x)
                if (cf.flare > 0f) cf.flare = max(0f, cf.flare - dt * 0.65f)
                val hasActiveElf = elves.any { it.mode == 4 && it.phase < 2 && it.campFireId == cf.id }
                when (cf.state) {
                    "burning" -> {
                        cf.burnLevel = min(1f, cf.burnLevel + dt * 1.45f)
                        if (!hasActiveElf) {
                            cf.state = "dying"
                            cf.life = 0f
                        }
                    }
                    "build" -> {
                        if (!hasActiveElf) {
                            if (cf.logs > 0) {
                                cf.state = "dying"
                                cf.life = cf.maxDyingLife * 0.5f
                            } else {
                                campfires.removeAt(ci)
                                continue
                            }
                        }
                    }
                    else -> {
                        cf.life += dt
                        val p = (cf.life / max(0.1f, cf.maxDyingLife)).coerceIn(0f, 1f)
                        cf.burnLevel = max(0f, (1f - p) * 0.45f)
                        if (cf.life >= cf.maxDyingLife) {
                            campfires.removeAt(ci)
                            continue
                        }
                    }
                }
                val heat = cf.burnLevel * (1f + cf.flare * 0.65f)
                if (heat > 0.08f && campEmbers.size < 120) {
                    cf.emberAcc += dt * (if (cf.state == "burning") 7.5f else 1.6f) * heat
                    while (cf.emberAcc >= 1f) {
                        cf.emberAcc -= 1f
                        val rv = Random.nextFloat()
                        val col = if (rv < 0.35f) Color.rgb(255, 243, 176) else if (rv < 0.65f) Color.rgb(255, 186, 8) else Color.rgb(244, 140, 6)
                        campEmbers.add(
                            CampEmber(
                                cf.x + (Random.nextFloat() - 0.5f) * 14f * d * cf.size,
                                cgy - (8f + Random.nextFloat() * 8f) * d * cf.size,
                                (Random.nextFloat() - 0.5f) * 20f * d,
                                -(24f + Random.nextFloat() * 44f) * d * (0.65f + 0.55f * heat),
                                (1.0f + Random.nextFloat() * 1.2f) * d,
                                0.75f + Random.nextFloat() * 0.9f,
                                false,
                                col
                            )
                        )
                    }
                    cf.smokeAcc += dt * (if (cf.state == "burning") 2.8f else 2.1f)
                    while (cf.smokeAcc >= 1f) {
                        cf.smokeAcc -= 1f
                        campEmbers.add(
                            CampEmber(
                                cf.x + (Random.nextFloat() - 0.5f) * 8f * d * cf.size,
                                cgy - 16f * d * cf.size,
                                (Random.nextFloat() - 0.5f) * 10f * d + 6f * d,
                                -(16f + Random.nextFloat() * 18f) * d,
                                (4.5f + Random.nextFloat() * 4f) * d * cf.size,
                                2.2f + Random.nextFloat() * 1.6f,
                                true,
                                Color.rgb(155, 168, 180)
                            )
                        )
                    }
                }
            }
            for (ei in campEmbers.indices.reversed()) {
                val em = campEmbers[ei]
                em.life += dt
                if (em.life >= em.maxLife) {
                    campEmbers.removeAt(ei)
                    continue
                }
                if (em.isSmoke) {
                    em.vx += sin(t * 1.5f + em.y * 0.02f) * 8f * d * dt
                    em.r += 4.5f * d * dt
                } else {
                    em.vx += sin(t * 5f + em.life * 7f) * 26f * d * dt
                }
                em.x += em.vx * dt
                em.y += em.vy * dt
            }
            if (elves.isEmpty()) {
                elfCountdown -= dt
                if (elfCountdown <= 0f) startElfVisit()
            }
            for (i in elves.indices.reversed()) {
                val e = elves[i]
                e.timer += dt
                e.blinkTimer = (e.blinkTimer + dt) % 3.6f
                e.breathTimer = (e.breathTimer + dt) % 2.9f
                if (e.throwAnim < 1f) e.throwAnim = min(1f, e.throwAnim + dt / 0.42f)
                e.scurryTimer = max(0f, e.scurryTimer - dt)
                e.flipTimer = max(0f, e.flipTimer - dt)
                e.battleHitTimer = max(0f, e.battleHitTimer - dt)
                e.battleDodgeCooldown = max(0f, e.battleDodgeCooldown - dt)
                e.battleDuckTimer = max(0f, e.battleDuckTimer - dt)
                if (e.dragging) {
                    e.wigglePhase += dt * 26f
                    e.stridePhase = e.wigglePhase
                    continue
                }
                if (e.mode != 7 && (e.jumpY > 0f || e.jumpVy != 0f)) {
                    e.jumpVy -= 720f * d * dt
                    e.jumpY += e.jumpVy * dt
                    if (e.jumpY <= 0f) {
                        e.jumpY = 0f
                        e.jumpVy = 0f
                        emitSnowBurstAt(e.x, h - 4f * d - pileAt(e.x), 5, 48f * d)
                    }
                }
                // Falling stalactite hit reaction state machine (zero screen shake)
                if (e.iceReact != "none") {
                    e.iceReactTimer += dt
                    val rt = e.iceReactTimer
                    val rd = e.iceReactDur
                    val egy = h - 4f * d - pileAt(e.x)
                    when (e.iceReact) {
                        "dizzy" -> {
                            if (rt >= rd) {
                                e.iceReact = "none"
                                e.iceReactTimer = 0f
                                emitFunPopups(e.x, egy - 38f * d * e.size, 2, true)
                            }
                            continue
                        }
                        "freeze" -> {
                            if (rt >= rd) {
                                e.iceReact = "none"
                                e.iceReactTimer = 0f
                                emitSnowBurstAt(e.x, egy - 24f * d * e.size, 14, 92f * d)
                                emitFunPopups(e.x, egy - 36f * d * e.size, 2, false)
                                for (k in 0 until 10) {
                                    if (iceShards.size >= 340) iceShards.removeAt(0)
                                    val ang = Random.nextFloat() * 6.283185f
                                    val spd = (55f + Random.nextFloat() * 115f) * d
                                    iceShards.add(
                                        IceShard(
                                            e.x + (Random.nextFloat() - 0.5f) * 14f * d * e.size,
                                            egy - (10f + Random.nextFloat() * 28f) * d * e.size,
                                            cos(ang) * spd,
                                            sin(ang) * spd - 65f * d,
                                            (2.2f + Random.nextFloat() * 3.0f) * d,
                                            Random.nextFloat() * 6.283f,
                                            (Random.nextFloat() - 0.5f) * 14f,
                                            0.55f + Random.nextFloat() * 0.4f,
                                            false,
                                            false,
                                            0
                                        )
                                    )
                                }
                                e.jumpVy = 125f * d
                            }
                            continue
                        }
                        "revenge" -> {
                            if (!e.iceRevengeShot && rt >= 0.68f) {
                                e.iceRevengeShot = true
                                pickNextSnowballTarget(e)
                                throwElfSnowball(e)
                                emitFunPopups(e.x, egy - 38f * d * e.size, 2, true)
                            }
                            if (rt >= rd) {
                                e.iceReact = "none"
                                e.iceReactTimer = 0f
                                e.iceRevengeShot = false
                            }
                            continue
                        }
                        "startle" -> {
                            if (rt >= rd) {
                                e.iceReact = "none"
                                e.iceReactTimer = 0f
                            }
                            continue
                        }
                        "flee" -> {
                            if (rt > 0.92f) {
                                e.iceReact = "none"
                            }
                        }
                    }
                }
                val scurryMul = if (e.scurryTimer > 0f) 1.95f else 1f
                val speed = 92f * d * elfSpeed * e.size * scurryMul
                val contactDist = (17.5f * snowmanSize + 9f * e.size) * d
                if (e.mode == 2 && e.phase < 2 && (!isSnowmanStanding() || draggingSnowman || snowmanJumpY > 4f * d)) {
                    e.phase = 2
                    e.timer = 0f
                    e.dir = if (e.x < w * 0.5f) -1f else 1f
                    e.exitDir = e.dir
                }

                when (e.phase) {
                    0 -> {
                        if (e.mode == 2) {
                            val pd = e.pushDir
                            e.targetX = if (e.pushWait == 1) {
                                (snowmanX - pd * 52f * d).coerceIn(32f * d, max(33f * d, w - 32f * d))
                            } else {
                                (snowmanX - pd * contactDist).coerceIn(24f * d, max(25f * d, w - 24f * d))
                            }
                            e.dir = if (e.targetX >= e.x) 1f else -1f
                        }
                        e.stridePhase += dt * 11f * elfSpeed
                        e.bootDustAcc += dt * 14f * elfSpeed
                        while (e.bootDustAcc >= 1f) {
                            e.bootDustAcc -= 1f
                            if (puffs.size < 340) {
                                val gy = h - 4f * d - pileAt(e.x)
                                puffs.add(
                                    Puff(
                                        e.x - e.dir * 5f * d * e.size + (Random.nextFloat() - 0.5f) * 6f * d,
                                        gy - 1.5f * d,
                                        -e.dir * (18f + Random.nextFloat() * 28f) * d,
                                        -(16f + Random.nextFloat() * 32f) * d,
                                        0.35f + Random.nextFloat() * 0.25f,
                                        (1.0f + Random.nextFloat() * 1.4f) * d * e.size,
                                        false
                                    )
                                )
                            }
                        }
                        e.x += e.dir * speed * dt
                        if ((e.dir > 0f && e.x >= e.targetX) || (e.dir < 0f && e.x <= e.targetX)) {
                            e.x = e.targetX
                            e.phase = 1
                            e.timer = 0f
                            e.actionCycle = 0f
                            e.snowBallShot = false
                            if (e.mode == 0) {
                                pickNextSnowballTarget(e)
                            } else {
                                e.dir = if (e.mode == 2 && e.pushWait == 1) (if (snowmanX >= e.x) 1f else -1f) else e.workDir
                                if (e.mode == 4) {
                                    e.campSubPhase = "stones"
                                    e.campTimer = 0f
                                    e.campStoneAcc = 0f
                                }
                            }
                        }
                    }
                    1 -> {
                        if (e.mode == 0) {
                            val cycleDur = 0.96f / max(0.65f, elfSpeed)
                            e.actionCycle += dt / cycleDur
                            if (e.throwCount < 4 && e.actionCycle in 0.1f..0.34f) {
                                e.scoopDustAcc += dt * 24f
                                while (e.scoopDustAcc >= 1f) {
                                    e.scoopDustAcc -= 1f
                                    if (puffs.size < 340) {
                                        val gy = h - 4f * d - pileAt(e.x)
                                        puffs.add(
                                            Puff(
                                                e.x + e.dir * (9f + Random.nextFloat() * 5f) * d * e.size,
                                                gy - 2.5f * d,
                                                e.dir * (10f + Random.nextFloat() * 22f) * d + (Random.nextFloat() - 0.5f) * 18f * d,
                                                -(22f + Random.nextFloat() * 34f) * d,
                                                0.32f + Random.nextFloat() * 0.22f,
                                                (1.0f + Random.nextFloat() * 1.2f) * d * e.size,
                                                false
                                            )
                                        )
                                    }
                                }
                            }
                            if (e.throwCount < 4 && !e.snowBallShot && e.actionCycle >= 0.85f) {
                                e.snowBallShot = true
                                throwElfSnowball(e)
                                e.throwCount++
                            }
                            if (e.actionCycle >= 1f && e.throwCount < 4) {
                                e.actionCycle = 0f
                                e.snowBallShot = false
                                pickNextSnowballTarget(e)
                            }
                            if (e.throwCount >= 4 && e.actionCycle >= 1.35f) {
                                e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                            }
                        } else if (e.mode == 1) {
                            val buildDur = 6.4f
                            e.buildProgress = (e.timer / buildDur).coerceIn(0f, 1f)
                            val bp = e.buildProgress
                            val spotX = e.snowmanSpotX
                            val baseX = e.buildBaseTargetX
                            val isCreator = e.sharedSnowman || elves.none { it !== e && it.sharedSnowman && it.mode == 1 }
                            val isDuo = elves.any { it !== e && it.mode == 1 && it.phase == 1 && abs(it.snowmanSpotX - spotX) < 12f * d }
                            val gy = h - 4f * d - pileAt(spotX)

                            // Choreographed horizontal movement sized for the full-size snowman!
                            val fullSc = max(0.8f, snowmanSize)
                            if (isCreator) {
                                if (bp < 0.30f) {
                                    val rp = bp / 0.30f
                                    val startRollX = (baseX - e.workDir * 24f * d * fullSc).coerceIn(24f * d, max(25f * d, w - 24f * d))
                                    val rollTargetX = (spotX - e.workDir * 24f * d * fullSc).coerceIn(24f * d, max(25f * d, w - 24f * d))
                                    e.x = startRollX + (rollTargetX - startRollX) * (rp * (2f - rp))
                                    e.stridePhase += dt * 7.5f
                                } else if (bp < 0.88f) {
                                    val settleX = spotX - e.workDir * 31f * d * fullSc
                                    e.x += (settleX - e.x) * min(1f, dt * 5f)
                                } else {
                                    val admireX = (spotX - e.workDir * 44f * d * fullSc).coerceIn(24f * d, max(25f * d, w - 24f * d))
                                    e.x += (admireX - e.x) * min(1f, dt * 5.5f)
                                }
                            } else {
                                if (bp < 0.54f) {
                                    val waitX = (spotX + e.workDir * 42f * d * fullSc).coerceIn(24f * d, max(25f * d, w - 24f * d))
                                    e.x += (waitX - e.x) * min(1f, dt * 4f)
                                } else if (bp < 0.88f) {
                                    val helpX = (spotX + e.workDir * 30f * d * fullSc).coerceIn(24f * d, max(25f * d, w - 24f * d))
                                    e.x += (helpX - e.x) * min(1f, dt * 5f)
                                } else {
                                    val admireX = (spotX + e.workDir * 44f * d * fullSc).coerceIn(24f * d, max(25f * d, w - 24f * d))
                                    e.x += (admireX - e.x) * min(1f, dt * 5.5f)
                                }
                            }
                            e.dir = if (isCreator) e.workDir else -e.workDir

                            // Continuous powder puffs during base rolling & smoothing pats
                            if ((isCreator && bp < 0.30f) || (bp > 0.44f && bp < 0.54f)) {
                                e.scoopDustAcc += dt * (if (bp < 0.30f) 15f else 8f)
                                while (e.scoopDustAcc >= 1f) {
                                    e.scoopDustAcc -= 1f
                                    if (puffs.size < 340) {
                                        val dustX = if (bp < 0.30f) {
                                            spotX - e.workDir * (1f - bp / 0.30f) * 18f * d
                                        } else {
                                            spotX + (Random.nextFloat() - 0.5f) * 14f * d * e.size
                                        }
                                        val dustY = if (bp < 0.30f) gy - 3f * d else gy - 18f * d * e.size
                                        puffs.add(
                                            Puff(
                                                dustX + (Random.nextFloat() - 0.5f) * 8f * d,
                                                dustY,
                                                (Random.nextFloat() - 0.5f) * 28f * d,
                                                -(16f + Random.nextFloat() * 26f) * d,
                                                0.32f + Random.nextFloat() * 0.22f,
                                                (0.9f + Random.nextFloat() * 1.1f) * d * e.size,
                                                false
                                            )
                                        )
                                    }
                                }
                            }

                            // One-shot milestone dust bursts, hat sparkle & celebration hop
                            val step = e.buildImpactStep
                            if (isCreator && bp >= 0.30f && step < 1) {
                                e.buildImpactStep = 1
                                emitSnowBurstAt(spotX, gy - 4f * d, 6, 42f * d)
                            } else if (isCreator && bp >= 0.44f && step < 2) {
                                e.buildImpactStep = 2
                                emitSnowBurstAt(spotX, gy - 16f * d * e.size, 8, 48f * d)
                            } else if ((isCreator || isDuo) && bp >= 0.68f && step < 3) {
                                e.buildImpactStep = 3
                                if (isCreator) emitSnowBurstAt(spotX, gy - 26f * d * e.size, 7, 46f * d)
                            } else if (bp >= 0.87f && step < 4) {
                                e.buildImpactStep = 4
                                if (isCreator) emitFunPopups(spotX, gy - 40f * d * e.size, 4, true)
                            } else if (bp >= 0.90f && step < 5) {
                                e.buildImpactStep = 5
                                e.jumpVy = max(e.jumpVy, 155f * d)
                                if (isCreator) {
                                    emitFunPopups(spotX, gy - 46f * d * e.size, 5, false)
                                    emitSnowBurstAt(spotX, gy - 6f * d, 5, 36f * d)
                                }
                            }

                            if (e.timer >= buildDur) {
                                if (isCreator) {
                                    if (elfSnowmen.size >= 6) {
                                        val evictIdx = elfSnowmen.indexOfFirst { it !== draggingElfSnowman }
                                        if (evictIdx >= 0) elfSnowmen.removeAt(evictIdx)
                                    }
                                    val spawned = ElfSnowman(spotX, snowmanSize, e.buildStyle)
                                    spawned.y = gy
                                    spawned.jumpY = 0f
                                    spawned.jumpVy = 0f
                                    elfSnowmen.add(spawned)
                                }
                                e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                            }
                        } else if (e.mode == 3) {
                            val holeX = e.fishHoleX
                            val hgy = h - 4f * d - pileAt(holeX)
                            e.fishTimer += dt
                            if (e.fishRipple > 0f) {
                                e.fishRipple += dt * 1.45f
                                if (e.fishRipple >= 1f) e.fishRipple = 0f
                            }
                            val ft = e.fishTimer
                            when (e.fishSubPhase) {
                                "drill" -> {
                                    val dur = 3.15f
                                    val prevP = e.fishOpenProg
                                    val openP = (ft / dur).coerceIn(0f, 1f)
                                    e.fishOpenProg = openP
                                    val inIce = openP >= 0.52f && openP < 0.88f
                                    val rate = if (openP < 0.52f) 26f else if (inIce) 32f else 16f
                                    e.fishDropAcc += dt * rate
                                    while (e.fishDropAcc >= 1f) {
                                        e.fishDropAcc -= 1f
                                        if (puffs.size < 340) {
                                            puffs.add(
                                                Puff(
                                                    holeX + (Random.nextFloat() - 0.5f) * (8f + 10f * openP) * d * e.size,
                                                    hgy - 2f * d,
                                                    (Random.nextFloat() - 0.5f) * (46f + 38f * openP) * d,
                                                    -(24f + Random.nextFloat() * 44f) * d,
                                                    0.30f + Random.nextFloat() * 0.24f,
                                                    (0.9f + Random.nextFloat() * (if (inIce) 1.0f else 1.7f)) * d * e.size,
                                                    false
                                                )
                                            )
                                        }
                                        if (waterSplashes.size < 180 && (inIce || Random.nextFloat() < 0.55f)) {
                                            val side = if (Random.nextBoolean()) -1f else 1f
                                            val ang = -PI.toFloat() * 0.5f + side * (0.28f + Random.nextFloat() * 0.62f)
                                            val spd = (if (inIce) 78f + Random.nextFloat() * 115f else 44f + Random.nextFloat() * 68f) * d
                                            val chipCol = if (inIce) {
                                                when (Random.nextInt(4)) {
                                                    0 -> Color.WHITE
                                                    1 -> Color.rgb(216, 243, 255)
                                                    2 -> Color.rgb(142, 202, 230)
                                                    else -> Color.rgb(92, 184, 228)
                                                }
                                            } else {
                                                when (Random.nextInt(3)) {
                                                    0 -> Color.WHITE
                                                    1 -> Color.rgb(237, 247, 255)
                                                    else -> Color.rgb(220, 238, 255)
                                                }
                                            }
                                            waterSplashes.add(
                                                WaterSplash(
                                                    holeX + (Random.nextFloat() - 0.5f) * (6f + 8f * openP) * d,
                                                    hgy - 1.5f * d,
                                                    cos(ang) * spd,
                                                    sin(ang) * spd - (14f + Random.nextFloat() * 24f) * d,
                                                    (if (inIce) 1.1f + Random.nextFloat() * 1.4f else 1.0f + Random.nextFloat() * 1.2f) * d,
                                                    0.28f + Random.nextFloat() * 0.26f,
                                                    chipCol
                                                )
                                            )
                                        }
                                    }
                                    if (prevP < 0.88f && openP >= 0.88f && !e.fishBreakthrough) {
                                        e.fishBreakthrough = true
                                        e.fishRipple = 0.01f
                                        emitHoleWaterSplash(holeX, hgy, 15, 0.64f)
                                    }
                                    if (ft >= dur) {
                                        e.fishOpenProg = 1f
                                        e.fishSubPhase = "fish"
                                        e.fishTimer = 0f
                                        e.fishRipple = 0.01f
                                        emitSnowBurstAt(holeX, hgy - 1f * d, 7, 56f * d)
                                    }
                                }
                                "fish" -> {
                                    if (ft >= e.fishWaitDur) {
                                        e.fishSubPhase = "bite"
                                        e.fishTimer = 0f
                                        e.fishRipple = 0.01f
                                        emitFunPopups(holeX, hgy - 20f * d, 2, true)
                                    }
                                }
                                "bite" -> {
                                    e.fishDropAcc += dt * 16f
                                    while (e.fishDropAcc >= 1f) {
                                        e.fishDropAcc -= 1f
                                        if (puffs.size < 340) {
                                            puffs.add(
                                                Puff(
                                                    holeX + (Random.nextFloat() - 0.5f) * 10f * d * e.size,
                                                    hgy - 1f * d,
                                                    (Random.nextFloat() - 0.5f) * 44f * d,
                                                    -(34f + Random.nextFloat() * 34f) * d,
                                                    0.28f + Random.nextFloat() * 0.18f,
                                                    (0.9f + Random.nextFloat() * 1.2f) * d,
                                                    false
                                                )
                                            )
                                        }
                                    }
                                    if (ft >= 0.78f) {
                                        e.fishSubPhase = "reel"
                                        e.fishTimer = 0f
                                        e.fishRipple = 0.01f
                                        emitSnowBurstAt(holeX, hgy - 2f * d, 10, 74f * d)
                                    }
                                }
                                "reel" -> {
                                    if (ft >= 1.0f) {
                                        e.fishSubPhase = "celebrate"
                                        e.fishTimer = 0f
                                        e.fishCatchShown = false
                                    }
                                }
                                "celebrate" -> {
                                    if (!e.fishCatchShown) {
                                        e.fishCatchShown = true
                                        val ck = e.fishCatchKind
                                        val showX = e.x + e.dir * 12f * d * e.size
                                        val showY = hgy - 42f * d * e.size
                                        if (ck == 3) {
                                            emitFunPopups(showX, showY, 8, true)
                                            for (sp in 0 until 14) {
                                                val ang = (sp / 14f) * 6.283185f
                                                val spd = (38f + Random.nextFloat() * 58f) * d
                                                val col = if (sp % 2 == 0) Color.rgb(255, 224, 120) else Color.rgb(255, 130, 165)
                                                fireworkSparks.add(
                                                    FireworkSpark(
                                                        showX, showY,
                                                        cos(ang) * spd, sin(ang) * spd - 24f * d,
                                                        (1.5f + Random.nextFloat() * 1.2f) * d,
                                                        col, 0f,
                                                        0.65f + Random.nextFloat() * 0.35f,
                                                        Random.nextFloat() * 6.28f,
                                                        1.9f, 95f * d, 0
                                                    )
                                                )
                                            }
                                        } else if (ck == 4) {
                                            emitSnowBurstAt(holeX, hgy - 2f * d, 14, 92f * d)
                                            emitFunPopups(e.x, hgy - 52f * d * e.size, 5, false)
                                        } else if (ck == 2) {
                                            emitSnowBurstAt(e.x + e.dir * 14f * d * e.size, hgy - 36f * d * e.size, 6, 42f * d)
                                        } else {
                                            emitFunPopups(e.x, hgy - 50f * d * e.size, if (ck == 1) 6 else 4, true)
                                        }
                                    }
                                    if (ft >= 2.25f) {
                                        e.fishSubPhase = "refill"
                                        e.fishTimer = 0f
                                    }
                                }
                                else -> {
                                    if (ft >= 0.9f) {
                                        if (frozenHoles.size >= 6) frozenHoles.removeAt(0)
                                        frozenHoles.add(
                                            FrozenHole(
                                                holeX,
                                                17f * d * max(0.7f, e.size),
                                                e.size,
                                                Random.nextFloat() * 6.28f,
                                                18f
                                            )
                                        )
                                        e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                                    }
                                }
                            }
                        } else if (e.mode == 4) {
                            val cf = campfires.firstOrNull { it.id == e.campFireId }
                            e.campTimer += dt
                            val ct = e.campTimer
                            val seatX = e.campSeatX
                            when (e.campSubPhase) {
                                "stones" -> {
                                    e.dir = e.workDir
                                    e.campStoneAcc += dt
                                    if (cf != null && cf.stones < 7 && e.campStoneAcc >= 0.42f) {
                                        e.campStoneAcc = 0f
                                        val ang = (cf.stones / 7f) * 6.283185f + 0.2f
                                        val fs = cf.size * d
                                        val sx = cf.x + cos(ang) * 14.5f * fs
                                        val sy = h - 4f * d - pileAt(sx)
                                        cf.stones = min(7, cf.stones + 1)
                                        emitSnowBurstAt(sx, sy - 1f * d, 3, 28f * d)
                                    }
                                    if ((cf == null || cf.stones >= 7) && ct >= 0.55f) {
                                        e.campSubPhase = "fetch"
                                        e.campFetchOut = true
                                        e.campLogDropped = false
                                        e.campTimer = 0f
                                    }
                                }
                                "fetch" -> {
                                    val outDir = e.campSide
                                    val fetchX = (seatX + outDir * 28f * d * max(0.8f, e.size))
                                        .coerceIn(20f * d, max(21f * d, w - 20f * d))
                                    val spd = 48f * d * max(0.75f, elfSpeed)
                                    e.stridePhase += dt * 10.5f * max(0.75f, elfSpeed)
                                    if (e.campFetchOut) {
                                        val dx = fetchX - e.x
                                        if (abs(dx) <= 3f * d || ct >= 0.65f) {
                                            e.campFetchOut = false
                                            e.campTimer = 0f
                                        } else {
                                            e.dir = if (dx >= 0f) 1f else -1f
                                            e.x += e.dir * spd * dt
                                        }
                                    } else {
                                        val dx = seatX - e.x
                                        if (abs(dx) <= 2.5f * d || ct >= 0.9f) {
                                            e.x = seatX
                                            e.dir = e.workDir
                                            e.campSubPhase = "place"
                                            e.campLogDropped = false
                                            e.campTimer = 0f
                                        } else {
                                            e.dir = if (dx >= 0f) 1f else -1f
                                            e.x += e.dir * spd * dt
                                        }
                                    }
                                }
                                "place" -> {
                                    e.dir = e.workDir
                                    if (!e.campLogDropped && ct >= 0.48f) {
                                        e.campLogDropped = true
                                        if (cf != null) {
                                            cf.logs = min(6, cf.logs + 1)
                                            val cgy = h - 4f * d - pileAt(cf.x)
                                            emitSnowBurstAt(cf.x, cgy - 2f * d, 5, 40f * d)
                                        }
                                    }
                                    if (ct >= 0.88f) {
                                        val someoneLighting = elves.any { it !== e && it.mode == 4 && it.campFireId == e.campFireId && it.campSubPhase == "light" }
                                        val campCount = elves.count { it.mode == 4 && it.campFireId == e.campFireId }
                                        if (cf != null && cf.state == "build" && cf.logs < 2 && e.campWoodTrips > 0) {
                                            e.campWoodTrips -= 1
                                            e.campSubPhase = "fetch"
                                            e.campFetchOut = true
                                            e.campLogDropped = false
                                            e.campTimer = 0f
                                        } else if (cf != null && cf.state == "build" && cf.stones >= 7 && cf.logs >= 2 && !someoneLighting) {
                                            e.campSubPhase = "light"
                                            e.campTimer = 0f
                                        } else if (cf != null && cf.state == "build" && cf.stones >= 7 && cf.logs >= 1 && !someoneLighting && campCount == 1) {
                                            e.campSubPhase = "light"
                                            e.campTimer = 0f
                                        } else {
                                            e.campSubPhase = "warm"
                                            e.campTimer = 0f
                                        }
                                    }
                                }
                                "light" -> {
                                    e.dir = e.workDir
                                    if (cf != null && cf.state == "build") {
                                        val cgy = h - 4f * d - pileAt(cf.x)
                                        if ((ct >= 0.28f && ct - dt < 0.28f) || (ct >= 0.52f && ct - dt < 0.52f)) {
                                            for (sp in 0 until 4) {
                                                val ang = -PI.toFloat() * (0.25f + Random.nextFloat() * 0.5f)
                                                val spd = (20f + Random.nextFloat() * 34f) * d
                                                campEmbers.add(
                                                    CampEmber(
                                                        cf.x + (Random.nextFloat() - 0.5f) * 6f * d,
                                                        cgy - 4f * d,
                                                        cos(ang) * spd,
                                                        sin(ang) * spd,
                                                        (1.0f + Random.nextFloat() * 0.7f) * d,
                                                        0.35f + Random.nextFloat() * 0.22f,
                                                        false,
                                                        if (sp % 2 == 0) Color.rgb(255, 243, 176) else Color.rgb(255, 209, 102)
                                                    )
                                                )
                                            }
                                        }
                                        if (ct >= 0.76f && cf.stones >= 7 && cf.logs >= 1) {
                                            cf.state = "burning"
                                            cf.burnLevel = 0.28f
                                            cf.flare = 0.85f
                                            for (sp in 0 until 12) {
                                                val ang = -PI.toFloat() * (0.2f + Random.nextFloat() * 0.6f)
                                                val spd = (26f + Random.nextFloat() * 52f) * d
                                                campEmbers.add(
                                                    CampEmber(
                                                        cf.x + (Random.nextFloat() - 0.5f) * 10f * d,
                                                        cgy - 6f * d,
                                                        cos(ang) * spd,
                                                        sin(ang) * spd - 14f * d,
                                                        (1.2f + Random.nextFloat() * 1.1f) * d,
                                                        0.6f + Random.nextFloat() * 0.5f,
                                                        false,
                                                        if (sp % 2 == 0) Color.rgb(255, 243, 176) else Color.rgb(255, 186, 8)
                                                    )
                                                )
                                            }
                                        }
                                    }
                                    if (ct >= 1.18f) {
                                        e.campSubPhase = "warm"
                                        e.campTimer = 0f
                                    }
                                }
                                "eat" -> {
                                    e.dir = e.workDir
                                    if (!e.campEatPopup && ct >= 0.52f) {
                                        e.campEatPopup = true
                                        val egy = h - 4f * d - pileAt(e.x)
                                        emitFunPopups(e.x + e.dir * 6f * d * e.size, egy - 44f * d * e.size, 3, true)
                                    }
                                    if (ct >= 1.48f) {
                                        e.campRoast = false
                                        e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                                    }
                                }
                                else -> {
                                    e.dir = e.workDir
                                    if (ct >= e.campStayDur) {
                                        if (e.campRoast) {
                                            e.campSubPhase = "eat"
                                            e.campEatPopup = false
                                            e.campTimer = 0f
                                        } else {
                                            e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                                        }
                                    }
                                }
                            }
                        } else if (e.mode == 5) {
                            val rk = skatingRinks.firstOrNull { it.id == e.skateRinkId }
                            val rinkX = rk?.x ?: (w * 0.5f)
                            val rinkRx = rk?.rx ?: (85f * d)
                            val stayDur = e.skateStayDur
                            e.skateTimer += dt
                            val st = e.skateTimer
                            val egy = h - 4f * d - pileAt(e.x)

                            when (e.skateSubPhase) {
                                "lace" -> {
                                    e.dir = e.workDir
                                    if (!e.skateHasSkates && st >= 0.58f) {
                                        e.skateHasSkates = true
                                        emitSnowBurstAt(e.x, egy - 3f * d, 6, 46f * d)
                                        emitFunPopups(e.x, egy - 32f * d * e.size, 2, true)
                                    }
                                    if (st >= 1.38f) {
                                        e.skateSubPhase = "glide"
                                        e.skateTimer = 0f
                                        e.skateDir = e.workDir
                                        e.skateVx = e.workDir * 82f * d * elfSpeed
                                    }
                                }
                                "glide" -> {
                                    val partner = if (e.skatePartnerIdx >= 0) {
                                        elves.firstOrNull { it !== e && it.mode == 5 && it.phase == 1 && it.skateRinkId == e.skateRinkId && it.skateSubPhase == "glide" }
                                    } else null
                                    val targetDir = if (partner != null && e.skatePartnerIdx == 0) partner.skateDir else e.skateDir
                                    e.skateDir = targetDir
                                    e.dir = targetDir
                                    val maxSpd = (92f + 28f * min(1f, elfSpeed)) * d * max(0.75f, e.size)
                                    e.skateVx += (targetDir * maxSpd - e.skateVx) * min(1f, dt * 2.4f)
                                    val prevX = e.x
                                    e.x += e.skateVx * dt
                                    e.stridePhase += dt * (4.6f + abs(e.skateVx) / max(25f * d, 48f * d))

                                    val leftEdge = rinkX - rinkRx * 0.80f
                                    val rightEdge = rinkX + rinkRx * 0.80f
                                    val edgeMargin = max(14f * d, rinkRx * 0.16f)
                                    if (e.x < leftEdge + edgeMargin && targetDir < 0f) {
                                        val turnF = max(0.25f, (e.x - leftEdge) / edgeMargin)
                                        e.skateVx *= 1f - (1f - turnF) * min(1f, dt * 6f)
                                    } else if (e.x > rightEdge - edgeMargin && targetDir > 0f) {
                                        val turnF = max(0.25f, (rightEdge - e.x) / edgeMargin)
                                        e.skateVx *= 1f - (1f - turnF) * min(1f, dt * 6f)
                                    }
                                    if (e.x < leftEdge) {
                                        e.x = leftEdge
                                        e.skateDir = 1f; e.dir = 1f
                                        e.skateVx = max(54f * d, abs(e.skateVx) * 0.65f)
                                        emitSnowBurstAt(e.x, egy - 2f * d, 9, 58f * d)
                                    } else if (e.x > rightEdge) {
                                        e.x = rightEdge
                                        e.skateDir = -1f; e.dir = -1f
                                        e.skateVx = -max(54f * d, abs(e.skateVx) * 0.65f)
                                        emitSnowBurstAt(e.x, egy - 2f * d, 9, 58f * d)
                                    }

                                    e.skateTrackAcc += dt * 18f
                                    while (e.skateTrackAcc >= 1f) {
                                        e.skateTrackAcc -= 1f
                                        if (rk != null) {
                                            if (skateTracks.size >= 220) skateTracks.removeAt(0)
                                            if (skateTracks.size >= 220) skateTracks.removeAt(0)
                                            val curveY = 0.6f * d + sin(e.stridePhase) * 2.5f * d
                                            val dY = cos(e.stridePhase) * 0.9f * d
                                            skateTracks.add(SkateTrack(rk.id, prevX, curveY - 1.15f * d, e.x, curveY + dY - 1.15f * d, 9.0f))
                                            skateTracks.add(SkateTrack(rk.id, prevX, curveY + 1.55f * d, e.x, curveY + dY + 1.55f * d, 9.0f))
                                        }
                                    }

                                    e.skateChipAcc += dt * 7f
                                    while (e.skateChipAcc >= 1f) {
                                        e.skateChipAcc -= 1f
                                        if (puffs.size < 340) {
                                            puffs.add(Puff(e.x - e.dir * 5f * d * e.size, egy - 1.2f * d, -e.dir * (24f + Random.nextFloat() * 28f) * d, -(14f + Random.nextFloat() * 22f) * d, 0.28f + Random.nextFloat() * 0.18f, (0.85f + Random.nextFloat() * 0.9f) * d * e.size, false))
                                        }
                                    }

                                    if (e.timer >= stayDur) {
                                        e.skateSubPhase = "depart"; e.skateTimer = 0f; e.dir = e.exitDir
                                    } else if (st >= e.skateNextTrick) {
                                        val r = Random.nextFloat()
                                        if (!e.skateFallDone && r < 0.22f) {
                                            e.skateFallDone = true
                                            e.skateSubPhase = "fall"; e.skateTimer = 0f
                                            emitSnowBurstAt(e.x, egy - 4f * d, 10, 62f * d)
                                            emitFunPopups(e.x, egy - 32f * d * e.size, 3, false)
                                        } else if (r < 0.62f) {
                                            e.skateSubPhase = "spin"; e.skateTimer = 0f; e.skateSpinPhase = 0f
                                            e.jumpVy = max(e.jumpVy, 95f * d)
                                            emitSnowBurstAt(e.x, egy - 2f * d, 8, 56f * d)
                                        } else {
                                            e.skateSubPhase = "brake"; e.skateTimer = 0f
                                            emitSnowBurstAt(e.x + e.dir * 8f * d, egy - 2f * d, 10, 74f * d)
                                        }
                                        e.skateNextTrick = 2.0f + Random.nextFloat() * 2.2f
                                    }
                                }
                                "spin" -> {
                                    e.skateSpinPhase += dt * 16.5f
                                    e.x = (e.x + e.skateVx * 0.15f * dt).coerceIn(rinkX - rinkRx * 0.78f, rinkX + rinkRx * 0.78f)
                                    e.skateChipAcc += dt * 18f
                                    while (e.skateChipAcc >= 1f) {
                                        e.skateChipAcc -= 1f
                                        if (puffs.size < 340) {
                                            val ang = Random.nextFloat() * (PI.toFloat() * 2f)
                                            puffs.add(Puff(e.x + cos(ang) * 7f * d, egy - 2f * d, cos(ang) * (24f + Random.nextFloat() * 28f) * d, -(18f + Random.nextFloat() * 34f) * d, 0.34f + Random.nextFloat() * 0.22f, (0.9f + Random.nextFloat() * 1.1f) * d, false))
                                        }
                                    }
                                    if (st >= 1.48f) {
                                        e.skateSubPhase = if (e.timer >= stayDur) "depart" else "glide"
                                        e.skateTimer = 0f; e.skateSpinPhase = 0f
                                        e.skateDir = if (e.skateSubPhase == "depart") e.exitDir else (if (Random.nextBoolean()) 1f else -1f)
                                        e.dir = e.skateDir; e.skateVx = e.skateDir * 78f * d * elfSpeed
                                    }
                                }
                                "brake" -> {
                                    val brakeDir = e.dir
                                    e.skateVx *= max(0f, 1f - dt * 4.2f)
                                    e.x = (e.x + e.skateVx * dt).coerceIn(rinkX - rinkRx * 0.80f, rinkX + rinkRx * 0.80f)
                                    e.skateChipAcc += dt * 22f
                                    while (e.skateChipAcc >= 1f) {
                                        e.skateChipAcc -= 1f
                                        if (puffs.size < 340) {
                                            puffs.add(Puff(e.x + brakeDir * (4f + Random.nextFloat() * 6f) * d, egy - 1.5f * d, brakeDir * (35f + Random.nextFloat() * 48f) * d, -(22f + Random.nextFloat() * 38f) * d, 0.36f + Random.nextFloat() * 0.22f, (1.1f + Random.nextFloat() * 1.2f) * d, false))
                                        }
                                    }
                                    if (st >= 0.82f) {
                                        e.skateSubPhase = if (e.timer >= stayDur) "depart" else "glide"
                                        e.skateTimer = 0f
                                        e.skateDir = if (e.skateSubPhase == "depart") e.exitDir else -brakeDir
                                        e.dir = e.skateDir; e.skateVx = e.skateDir * 82f * d * elfSpeed
                                    }
                                }
                                "fall" -> {
                                    e.skateVx *= max(0f, 1f - dt * 5.0f)
                                    e.x += e.skateVx * dt
                                    if (st >= 1.55f) {
                                        e.skateSubPhase = if (e.timer >= stayDur) "depart" else "glide"
                                        e.skateTimer = 0f
                                        e.jumpVy = max(e.jumpVy, 115f * d)
                                        e.skateDir = if (e.skateSubPhase == "depart") e.exitDir else e.dir
                                        e.skateVx = e.skateDir * 72f * d * elfSpeed
                                        emitSnowBurstAt(e.x, egy - 4f * d, 6, 44f * d)
                                    }
                                }
                                else -> {
                                    e.skateHasSkates = false
                                    e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                                }
                            }
                        } else if (e.mode == 6) {
                            val teamDir = if (e.team == 0) 1f else -1f
                            val egy = h - 4f * d - pileAt(e.x)
                            val wall = battleWalls.firstOrNull { it.team == e.team }
                            if (e.battleSubPhase == "cheer") {
                                e.dir = teamDir
                                e.battleCheerTimer += dt
                                if (e.jumpY <= 0.5f && Random.nextFloat() < dt * 3.8f) {
                                    e.jumpVy = (165f + Random.nextFloat() * 55f) * d
                                    emitFunPopups(e.x, egy - 40f * d * e.size, 2, true)
                                }
                                if (e.battleCheerTimer >= 1.65f) {
                                    e.phase = 2; e.timer = 0f; e.dir = e.exitDir
                                }
                            } else {
                                if (e.timer >= e.battleDur) {
                                    e.battleSubPhase = "cheer"
                                    e.battleAction = "fight"
                                    e.battleDuckTimer = 0f
                                    e.battleCheerTimer = 0f
                                    e.jumpVy = 185f * d
                                    emitFunPopups(e.x, egy - 42f * d * e.size, 3, true)
                                } else {
                                    // Esquive : se baisser sous la boule ou sauter par-dessus
                                    if (e.battleDodgeCooldown <= 0f && e.jumpY <= 0.5f && e.battleDuckTimer <= 0f) {
                                        val danger = teamBalls.any { tb ->
                                            tb.team != e.team &&
                                                abs(tb.x - e.x) < 56f * d &&
                                                tb.vx * (e.x - tb.x) > 0f &&
                                                tb.y > egy - 56f * d * e.size &&
                                                tb.y < egy - 14f * d * e.size
                                        }
                                        if (danger && Random.nextFloat() < 0.62f) {
                                            if (Random.nextFloat() < 0.55f) {
                                                e.battleDuckTimer = 0.55f + Random.nextFloat() * 0.28f
                                                e.battleDodgeCooldown = 1.3f + Random.nextFloat() * 1.1f
                                                emitSnowBurstAt(e.x, egy - 1f * d, 3, 28f * d)
                                            } else {
                                                e.jumpVy = (155f + Random.nextFloat() * 45f) * d
                                                e.battleDodgeCooldown = 1.5f + Random.nextFloat() * 1.3f
                                            }
                                        }
                                    }

                                    when {
                                        e.battleAction == "run" -> {
                                            val tx = e.battleTargetX
                                            val moveDir = if (tx >= e.x) 1f else -1f
                                            e.dir = moveDir
                                            if (e.battleDuckTimer <= 0f) {
                                                e.stridePhase += dt * 13f * elfSpeed
                                                e.x += moveDir * speed * 1.18f * dt
                                                e.bootDustAcc += dt * 14f
                                                while (e.bootDustAcc >= 1f) {
                                                    e.bootDustAcc -= 1f
                                                    if (puffs.size < 340) {
                                                        puffs.add(
                                                            Puff(
                                                                e.x - moveDir * 4f * d * e.size,
                                                                egy - 1.5f * d,
                                                                -moveDir * (14f + Random.nextFloat() * 16f) * d,
                                                                -(10f + Random.nextFloat() * 16f) * d,
                                                                0.26f + Random.nextFloat() * 0.16f,
                                                                (1.0f + Random.nextFloat() * 1.1f) * d * e.size,
                                                                false
                                                            )
                                                        )
                                                    }
                                                }
                                            }
                                            if ((moveDir > 0f && e.x >= tx) || (moveDir < 0f && e.x <= tx) || abs(e.x - tx) <= 5f * d) {
                                                e.x = tx
                                                e.dir = teamDir
                                                e.battleAction = "fight"
                                                e.battleCycle = 0f
                                                e.battleBallShot = false
                                            }
                                        }
                                        e.battleAction == "build" && wall != null -> {
                                            val buildX = (wall.x - teamDir * (17f * d * e.size + wall.width * 0.2f))
                                                .coerceIn(24f * d, max(25f * d, w - 24f * d))
                                            if (abs(e.x - buildX) > 6f * d) {
                                                val moveDir = if (buildX >= e.x) 1f else -1f
                                                e.dir = moveDir
                                                e.stridePhase += dt * 12f * elfSpeed
                                                e.x += moveDir * speed * 1.1f * dt
                                            } else {
                                                e.dir = teamDir
                                                wall.hp = min(1f, wall.hp + dt * 0.42f)
                                                e.scoopDustAcc += dt * 16f
                                                while (e.scoopDustAcc >= 1f) {
                                                    e.scoopDustAcc -= 1f
                                                    if (puffs.size < 340) {
                                                        puffs.add(
                                                            Puff(
                                                                wall.x - teamDir * (4f + Random.nextFloat() * 6f) * d,
                                                                egy - max(4f, wall.height * wall.hp * 0.65f),
                                                                teamDir * (6f + Random.nextFloat() * 14f) * d,
                                                                -(16f + Random.nextFloat() * 22f) * d,
                                                                0.28f + Random.nextFloat() * 0.16f,
                                                                (1.0f + Random.nextFloat() * 1.1f) * d * e.size,
                                                                false
                                                            )
                                                        )
                                                    }
                                                }
                                                if (wall.hp >= 0.98f) {
                                                    e.battleAction = "fight"
                                                    e.battleCycle = 0f
                                                    e.battleBallShot = false
                                                    if (e.jumpY <= 0.5f) e.jumpVy = 95f * d
                                                }
                                            }
                                        }
                                        else -> {
                                            e.dir = teamDir
                                            if (e.battleHitTimer <= 0.12f && e.battleDuckTimer <= 0f) {
                                                val cycDur = e.battleCycleDur / max(0.65f, elfSpeed)
                                                e.battleCycle += dt / cycDur
                                                val bc = e.battleCycle
                                                if (bc in 0.08f..0.36f) {
                                                    e.scoopDustAcc += dt * 18f
                                                    while (e.scoopDustAcc >= 1f) {
                                                        e.scoopDustAcc -= 1f
                                                        if (puffs.size < 340) {
                                                            puffs.add(
                                                                Puff(
                                                                    e.x + e.dir * (8f + Random.nextFloat() * 5f) * d * e.size,
                                                                    egy - 2.5f * d,
                                                                    e.dir * (10f + Random.nextFloat() * 18f) * d,
                                                                    -(20f + Random.nextFloat() * 28f) * d,
                                                                    0.30f + Random.nextFloat() * 0.2f,
                                                                    (1.0f + Random.nextFloat() * 1.1f) * d * e.size,
                                                                    false
                                                                )
                                                            )
                                                        }
                                                    }
                                                }
                                                if (!e.battleBallShot && bc >= 0.78f) {
                                                    val targets = elves.filter { o ->
                                                        o.mode == 6 && o.team != e.team && o.phase == 1 && !o.dragging
                                                    }
                                                    if (targets.isNotEmpty()) {
                                                        val foe = targets[Random.nextInt(targets.size)]
                                                        val foeGy = h - 4f * d - pileAt(foe.x)
                                                        val startX = e.x + e.dir * 12f * d * e.size
                                                        val startY = egy - 28f * d * e.size
                                                        val isMiss = Random.nextFloat() < 0.52f
                                                        val targetX: Float
                                                        val targetY: Float
                                                        if (isMiss) {
                                                            val throwDir = if (foe.x >= startX) 1f else -1f
                                                            val missType = Random.nextFloat()
                                                            when {
                                                                missType < 0.38f -> {
                                                                    targetX = foe.x - throwDir * (34f + Random.nextFloat() * 44f) * d
                                                                    targetY = foeGy + (2f + Random.nextFloat() * 6f) * d
                                                                }
                                                                missType < 0.72f -> {
                                                                    targetX = foe.x + throwDir * (36f + Random.nextFloat() * 52f) * d
                                                                    targetY = foeGy - (8f + Random.nextFloat() * 18f) * d * foe.size
                                                                }
                                                                else -> {
                                                                    targetX = foe.x + (Random.nextFloat() - 0.5f) * 26f * d
                                                                    targetY = foeGy - (64f + Random.nextFloat() * 28f) * d * foe.size
                                                                }
                                                            }
                                                        } else {
                                                            targetX = foe.x + (Random.nextFloat() - 0.5f) * 22f * d
                                                            targetY = foeGy - (16f + Random.nextFloat() * 18f) * d * foe.size
                                                        }
                                                        val flight = (abs(targetX - startX) / max(120f * d, w * 0.62f) * 0.92f + Random.nextFloat() * 0.14f)
                                                            .coerceIn(0.58f, 1.12f)
                                                        val gravity = 360f * d
                                                        e.throwAnim = 0f
                                                        teamBalls.add(
                                                            TeamBattleBall(
                                                                startX,
                                                                startY,
                                                                (targetX - startX) / flight,
                                                                (targetY - startY - 0.5f * gravity * flight * flight) / flight,
                                                                (4.2f + Random.nextFloat() * 1.0f) * d * max(0.75f, e.size),
                                                                e.team,
                                                                flight + (if (isMiss) 1.0f else 0.6f)
                                                            )
                                                        )
                                                    }
                                                    e.battleBallShot = true
                                                }
                                                if (bc >= 1f) {
                                                    e.battleCycle = 0f
                                                    e.battleBallShot = false
                                                    e.battleCycleDur = 1.0f + Random.nextFloat() * 0.55f
                                                    val someoneBuilding = elves.any { o ->
                                                        o !== e && o.mode == 6 && o.team == e.team && o.battleAction == "build"
                                                    }
                                                    if (wall != null && wall.hp < 0.52f && !someoneBuilding && Random.nextFloat() < 0.55f) {
                                                        e.battleAction = "build"
                                                    } else if (Random.nextFloat() < 0.45f) {
                                                        val zMin = if (e.team == 0) w * 0.08f else max(w * 0.69f, if (wall != null) wall.x + 18f * d * e.size else w * 0.69f)
                                                        val zMax = if (e.team == 0) min(w * 0.31f, if (wall != null) wall.x - 18f * d * e.size else w * 0.31f) else w * 0.92f
                                                        if (zMax > zMin + 12f * d) {
                                                            var candX = zMin + Random.nextFloat() * (zMax - zMin)
                                                            if (abs(candX - e.x) < 24f * d) {
                                                                candX = if (abs(e.x - zMin) > abs(zMax - e.x)) zMin + 4f * d else zMax - 4f * d
                                                            }
                                                            e.battleTargetX = candX.coerceIn(24f * d, max(25f * d, w - 24f * d))
                                                            e.battleAction = "run"
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        } else if (e.mode == 7) {
                            val es = e.size * d
                            if (e.sledRole == "passenger") {
                                val sp = e.sledPhase
                                e.sledTimer += dt
                                e.sledBumpCd = max(0f, e.sledBumpCd - dt)
                                val rawSlope = snowSlopeAt(e.x, 18f * es)
                                val slopeAlongDir = sin(rawSlope) * e.dir
                                e.sledPitch += (rawSlope - e.sledPitch) * min(1f, dt * 10f)

                                if (e.sledJumpY > 0f || e.sledJumpVy != 0f) {
                                    e.sledJumpVy -= 660f * d * dt
                                    e.sledJumpY += e.sledJumpVy * dt
                                    if (e.sledJumpY <= 0f) {
                                        if (e.sledJumpVy < -75f * d) {
                                            emitSnowBurstAt(e.x, h - 4f * d - pileAt(e.x) - 2f * d, 9, 72f * d)
                                        }
                                        e.sledJumpY = 0f
                                        e.sledJumpVy = 0f
                                    }
                                }

                                if (sp == "pull") {
                                    val pullBias = max(-16f * d, slopeAlongDir * 70f * d)
                                    val targetVx = e.dir * max(66f * d * elfSpeed, 88f * d * elfSpeed + pullBias)
                                    e.sledVx += (targetVx - e.sledVx) * min(1f, dt * 4.5f)
                                    val leapCross = if (e.dir > 0f) e.x >= w * 0.36f else e.x <= w * 0.64f
                                    if (leapCross && e.x > 16f * d && e.x < w - 16f * d) {
                                        e.sledPhase = "leap"
                                        e.sledTimer = 0f
                                        val puller = elves.firstOrNull { it.mode == 7 && it.sledRole == "puller" }
                                        if (puller != null) {
                                            puller.sledPhase = "leap"
                                            puller.sledTimer = 0f
                                            puller.sledLeapStartOffset = (puller.x - e.x) * e.dir
                                            emitSnowBurstAt(puller.x, h - 4f * d - pileAt(puller.x) - 2f * d, 8, 68f * d)
                                        }
                                    }
                                } else if (sp == "leap") {
                                    val drag = 0.86f.pow(dt * 3f)
                                    val baseSpd = max(76f * d * elfSpeed, abs(e.sledVx) * drag)
                                    e.sledVx = e.dir * baseSpd
                                    if (e.sledTimer >= 0.58f) {
                                        e.sledPhase = "glide"
                                        e.sledTimer = 0f
                                        e.sledVx = e.dir * max(122f * d * elfSpeed, abs(e.sledVx) * 1.18f)
                                        e.sledJumpVy = 115f * d
                                        val lgy = h - 4f * d - pileAt(e.x)
                                        emitSnowBurstAt(e.x - e.dir * 12f * es, lgy - 3f * d, 11, 86f * d)
                                        emitFunPopups(e.x, lgy - 38f * es, 4, true)
                                        val puller = elves.firstOrNull { it.mode == 7 && it.sledRole == "puller" }
                                        if (puller != null) {
                                            puller.sledPhase = "glide"
                                            puller.sledTimer = 0f
                                            puller.jumpY = 0f
                                        }
                                    }
                                } else {
                                    val minG = 108f * d * elfSpeed
                                    val maxG = 212f * d * elfSpeed
                                    var curSpd = abs(e.sledVx)
                                    curSpd += (slopeAlongDir * 220f * d + (minG * 1.12f - curSpd) * 0.48f) * dt
                                    curSpd = curSpd.coerceIn(minG, maxG)
                                    e.sledVx = e.dir * curSpd
                                    val aheadSlope = sin(snowSlopeAt(e.x + e.dir * 16f * es, 14f * es)) * e.dir
                                    if (e.sledJumpY <= 0.5f && e.sledBumpCd <= 0f && e.x > w * 0.14f && e.x < w * 0.86f &&
                                        ((slopeAlongDir < -0.09f && aheadSlope > 0.04f) || Random.nextFloat() < dt * 0.42f)
                                    ) {
                                        e.sledJumpVy = (128f + Random.nextFloat() * 44f) * d
                                        e.sledBumpCd = 2.0f + Random.nextFloat() * 1.4f
                                    }
                                }

                                e.x += e.sledVx * dt
                                val gy = h - 4f * d - pileAt(e.x)
                                if (e.sledJumpY <= 1.2f * d) {
                                    if (hypot(e.x - e.sledPrevX, gy - e.sledPrevY) >= 6f * d) {
                                        if (snowTracks.size >= 260) snowTracks.removeAt(0)
                                        if (snowTracks.size >= 260) snowTracks.removeAt(0)
                                        snowTracks.add(SnowTrack(e.sledPrevX, e.sledPrevY - 1.2f * d, e.x, gy - 1.2f * d, 9.5f, 1.5f * d, "sled"))
                                        snowTracks.add(SnowTrack(e.sledPrevX, e.sledPrevY + 1.8f * d, e.x, gy + 1.8f * d, 9.5f, 1.7f * d, "sled"))
                                        e.sledPrevX = e.x
                                        e.sledPrevY = gy
                                    }
                                    val spdRate = min(26f, abs(e.sledVx) / max(1f, 7f * d))
                                    e.bootDustAcc += dt * (if (sp == "glide") spdRate * 1.1f else spdRate * 0.55f)
                                    while (e.bootDustAcc >= 1f) {
                                        e.bootDustAcc -= 1f
                                        if (puffs.size < 340) {
                                            puffs.add(
                                                Puff(
                                                    e.x - e.dir * (16f + Random.nextFloat() * 8f) * es,
                                                    gy - 1.2f * d,
                                                    -e.dir * (22f + Random.nextFloat() * 44f) * d,
                                                    -(16f + Random.nextFloat() * 34f) * d,
                                                    0.34f + Random.nextFloat() * 0.28f,
                                                    (1.1f + Random.nextFloat() * 1.6f) * es,
                                                    false
                                                )
                                            )
                                        }
                                    }
                                } else {
                                    e.sledPrevX = e.x
                                    e.sledPrevY = gy
                                }

                                if ((e.dir > 0f && e.x > w + 95f * es) || (e.dir < 0f && e.x < -95f * es)) {
                                    elves.removeAll { it.mode == 7 }
                                    if (elves.isEmpty()) elfCountdown = elfInterval
                                    break
                                }
                            } else {
                                val pax = elves.firstOrNull { it.mode == 7 && it.sledRole == "passenger" }
                                if (pax == null) {
                                    elves.removeAt(i)
                                    if (elves.isEmpty()) elfCountdown = elfInterval
                                    continue
                                }
                                val ps = pax.sledPhase
                                e.sledPhase = ps
                                e.dir = pax.dir
                                e.sledPitch = pax.sledPitch
                                e.sledJumpY = pax.sledJumpY
                                if (ps == "pull") {
                                    e.x = pax.x + pax.dir * 44f * es
                                    e.stridePhase += dt * 11.8f * elfSpeed * max(0.85f, abs(pax.sledVx) / max(1f, 86f * d))
                                    e.jumpY = 0f
                                    e.bootDustAcc += dt * 14f * elfSpeed
                                    while (e.bootDustAcc >= 1f) {
                                        e.bootDustAcc -= 1f
                                        if (puffs.size < 340) {
                                            val pgy = h - 4f * d - pileAt(e.x)
                                            puffs.add(
                                                Puff(
                                                    e.x - e.dir * 5f * es + (Random.nextFloat() - 0.5f) * 5f * d,
                                                    pgy - 1.5f * d,
                                                    -e.dir * (18f + Random.nextFloat() * 28f) * d,
                                                    -(16f + Random.nextFloat() * 30f) * d,
                                                    0.32f + Random.nextFloat() * 0.22f,
                                                    (1.0f + Random.nextFloat() * 1.4f) * es,
                                                    false
                                                )
                                            )
                                        }
                                    }
                                } else if (ps == "leap") {
                                    val p = (pax.sledTimer / 0.58f).coerceIn(0f, 1f)
                                    val ease = if (p < 0.5f) 2f * p * p else 1f - (-2f * p + 2f).pow(2f) / 2f
                                    val off = e.sledLeapStartOffset + (-10.5f * es - e.sledLeapStartOffset) * ease
                                    e.x = pax.x + pax.dir * off
                                    e.jumpY = sin(p * PI.toFloat()) * 36f * es
                                } else {
                                    e.x = pax.x - pax.dir * 10.5f * es
                                    e.jumpY = 0f
                                }
                            }
                        } else if (e.mode == 8) {
                            val es = e.size * d
                            e.skiTimer += dt
                            e.skiBumpCd = max(0f, e.skiBumpCd - dt)
                            e.skiJumpSq = max(0f, e.skiJumpSq - dt * 3.8f)
                            val rawSlope = snowSlopeAt(e.x, 14f * es)
                            val slopeAlongDir = sin(rawSlope) * e.dir
                            e.skiPitch += (rawSlope - e.skiPitch) * min(1f, dt * 11f)

                            var sub = e.skiSubPhase
                            val airborne = e.jumpY > 1.0f * d || e.jumpVy > 0f
                            if (!airborne && sub == "jump") {
                                sub = "stride"
                                e.skiSubPhase = "stride"
                                e.skiTimer = 0f
                                e.skiJumpSq = 0.85f
                                emitSnowBurstAt(e.x, h - 4f * d - pileAt(e.x) - 2f * d, 9, 76f * d)
                            } else if (!airborne) {
                                if (sub == "stride") {
                                    if (slopeAlongDir > 0.08f && e.skiTimer > 0.7f) {
                                        e.skiSubPhase = "tuck"; e.skiTimer = 0f
                                    } else if (e.skiTimer > 2.3f + Random.nextFloat() * 1.1f) {
                                        val r = Random.nextFloat()
                                        if (r < 0.42f) {
                                            e.skiSubPhase = "tuck"; e.skiTimer = 0f
                                        } else if (r < 0.66f && e.skiBumpCd <= 0f && e.x > w * 0.14f && e.x < w * 0.86f) {
                                            e.skiSubPhase = "jump"; e.skiTimer = 0f
                                            e.jumpVy = (162f + Random.nextFloat() * 44f) * d
                                            e.skiBumpCd = 2.0f + Random.nextFloat() * 1.5f
                                        } else if (r < 0.84f && e.x > w * 0.16f && e.x < w * 0.84f) {
                                            e.skiSubPhase = "brake"; e.skiTimer = 0f
                                        } else {
                                            e.skiTimer = 0f
                                        }
                                    }
                                } else if (sub == "tuck" && e.skiTimer > 1.65f && slopeAlongDir < 0.05f) {
                                    e.skiSubPhase = "stride"; e.skiTimer = 0f
                                } else if (sub == "brake" && e.skiTimer > 0.56f) {
                                    e.skiSubPhase = "stride"; e.skiTimer = 0f
                                }
                                sub = e.skiSubPhase
                                val aheadSlope = sin(snowSlopeAt(e.x + e.dir * 14f * es, 12f * es)) * e.dir
                                if (e.skiBumpCd <= 0f && slopeAlongDir < -0.08f && aheadSlope > 0.05f &&
                                    abs(e.skiVx) > 118f * d * elfSpeed && e.x > w * 0.12f && e.x < w * 0.88f
                                ) {
                                    e.skiSubPhase = "jump"; e.skiTimer = 0f
                                    e.jumpVy = (158f + Random.nextFloat() * 40f) * d
                                    e.skiBumpCd = 1.9f + Random.nextFloat() * 1.4f
                                    sub = "jump"
                                }
                            }

                            val minS = 84f * d * elfSpeed
                            val maxS = 218f * d * elfSpeed
                            var curSpd = abs(e.skiVx)
                            when (sub) {
                                "tuck" -> curSpd += (145f * d * elfSpeed + slopeAlongDir * 240f * d - curSpd * 0.65f) * dt
                                "brake" -> curSpd -= curSpd * 1.45f * dt
                                "jump" -> curSpd = max(minS * 1.15f, curSpd)
                                else -> {
                                    val strideTarget = 112f * d * elfSpeed + slopeAlongDir * 155f * d
                                    curSpd += (strideTarget - curSpd) * min(1f, dt * 3.0f)
                                }
                            }
                            curSpd = curSpd.coerceIn(if (sub == "brake") 56f * d * elfSpeed else minS, maxS)
                            e.skiVx = e.dir * curSpd
                            e.x += e.skiVx * dt

                            val prevSin = sin(e.polePhase)
                            if (sub == "stride") {
                                e.polePhase += dt * (5.8f + curSpd / max(1f, 38f * d)) * elfSpeed
                                if (prevSin * sin(e.polePhase) <= 0f && !airborne && puffs.size < 340) {
                                    val gy = h - 4f * d - pileAt(e.x)
                                    puffs.add(
                                        Puff(
                                            e.x - e.dir * 8f * es, gy - 1.5f * d,
                                            -e.dir * (12f + Random.nextFloat() * 18f) * d,
                                            -(12f + Random.nextFloat() * 20f) * d,
                                            0.28f + Random.nextFloat() * 0.16f,
                                            (1.0f + Random.nextFloat() * 1.1f) * es,
                                            false
                                        )
                                    )
                                }
                            }

                            val gy = h - 4f * d - pileAt(e.x)
                            if (!airborne) {
                                if (hypot(e.x - e.skiPrevX, gy - e.skiPrevY) >= 6f * d) {
                                    if (snowTracks.size >= 260) snowTracks.removeAt(0)
                                    if (snowTracks.size >= 260) snowTracks.removeAt(0)
                                    snowTracks.add(SnowTrack(e.skiPrevX, e.skiPrevY - 1.1f * d, e.x, gy - 1.1f * d, 9.5f, 1.45f * d, "ski"))
                                    snowTracks.add(SnowTrack(e.skiPrevX, e.skiPrevY + 1.5f * d, e.x, gy + 1.5f * d, 9.5f, 1.6f * d, "ski"))
                                    e.skiPrevX = e.x
                                    e.skiPrevY = gy
                                }
                                val sprayRate = if (sub == "brake") 38f else if (sub == "tuck") 28f else 10f
                                e.bootDustAcc += dt * sprayRate * elfSpeed
                                while (e.bootDustAcc >= 1f) {
                                    e.bootDustAcc -= 1f
                                    if (puffs.size < 340) {
                                        val fwd = if (sub == "brake") 1f else -1f
                                        puffs.add(
                                            Puff(
                                                e.x + e.dir * (if (sub == "brake") 9f else -12f) * es,
                                                gy - 1.2f * d,
                                                e.dir * fwd * (if (sub == "brake") 36f + Random.nextFloat() * 52f else 24f + Random.nextFloat() * 42f) * d,
                                                -(if (sub == "brake") 28f + Random.nextFloat() * 44f else 14f + Random.nextFloat() * 32f) * d,
                                                0.34f + Random.nextFloat() * 0.28f,
                                                (1.1f + Random.nextFloat() * (if (sub == "tuck" || sub == "brake") 2.1f else 1.3f)) * es,
                                                false
                                            )
                                        )
                                    }
                                }
                            } else {
                                e.skiPrevX = e.x
                                e.skiPrevY = gy
                            }

                            if ((e.dir > 0f && e.x > w + 95f * es) || (e.dir < 0f && e.x < -95f * es)) {
                                elves.removeAt(i)
                                if (elves.isEmpty()) elfCountdown = elfInterval
                            }
                        } else {
                            val pd = e.pushDir
                            val spotX = (snowmanX - pd * contactDist).coerceIn(24f * d, max(25f * d, w - 24f * d))
                            when (e.pushSubPhase) {
                                "wait" -> {
                                    e.dir = if (snowmanX >= e.x) 1f else -1f
                                    val otherActive = elves.any { it !== e && it.mode == 2 && it.phase < 2 && it.pushWait < e.pushWait }
                                    if (!otherActive) {
                                        e.pushSubPhase = "approach"
                                        e.timer = 0f
                                    }
                                }
                                "approach" -> {
                                    val moveDir = if (spotX >= e.x) 1f else -1f
                                    e.dir = moveDir
                                    e.stridePhase += dt * 11f * elfSpeed
                                    e.x += moveDir * speed * 1.15f * dt
                                    if ((moveDir > 0f && e.x >= spotX) || (moveDir < 0f && e.x <= spotX) || abs(e.x - spotX) <= 4f * d) {
                                        e.x = spotX
                                        e.dir = pd
                                        e.pushSubPhase = "push"
                                        e.timer = 0f
                                    }
                                }
                                else -> {
                                    e.dir = pd
                                    e.stridePhase += dt * 7.5f * elfSpeed
                                    val lim = 28f * d * snowmanSize
                                    val nextSX = (snowmanX + pd * e.pushSpeed * dt).coerceIn(lim, max(lim + 1f, w - lim))
                                    val hitEdge = (nextSX <= lim + 1f && pd < 0f) || (nextSX >= w - lim - 1f && pd > 0f)
                                    snowmanX = nextSX
                                    rollAngle = 0f
                                    snowmanVx = 0f
                                    wobbleA = pd * (3.5f + 1.5f * sin(e.timer * 7f))
                                    wobbleV = 0f
                                    e.x = snowmanX - pd * contactDist
                                    if (Random.nextFloat() < dt * 7f) emitSnowmanPowder(1, pd)
                                    if (e.timer >= e.pushDuration || hitEdge) {
                                        if (e.pushesLeft > 0 && !hitEdge) {
                                            e.pushesLeft--
                                            e.pushDir = if (Random.nextFloat() < 0.8f) -pd else pd
                                            e.pushDuration = 0.85f + Random.nextFloat() * 2.1f
                                            e.pushSpeed = (14f + Random.nextFloat() * 26f) * d * elfSpeed
                                            e.pushSubPhase = "approach"
                                            e.timer = 0f
                                        } else {
                                            e.phase = 2
                                            e.timer = 0f
                                            e.exitDir = if (e.x < w * 0.5f) -1f else 1f
                                            e.dir = e.exitDir
                                        }
                                    }
                                }
                            }
                        }
                    }
                    else -> {
                        e.stridePhase += dt * 11.5f * elfSpeed
                        e.bootDustAcc += dt * 14f * elfSpeed
                        while (e.bootDustAcc >= 1f) {
                            e.bootDustAcc -= 1f
                            if (puffs.size < 340) {
                                val gy = h - 4f * d - pileAt(e.x)
                                puffs.add(
                                    Puff(
                                        e.x - e.dir * 5f * d * e.size + (Random.nextFloat() - 0.5f) * 6f * d,
                                        gy - 1.5f * d,
                                        -e.dir * (18f + Random.nextFloat() * 28f) * d,
                                        -(16f + Random.nextFloat() * 32f) * d,
                                        0.35f + Random.nextFloat() * 0.25f,
                                        (1.0f + Random.nextFloat() * 1.4f) * d * e.size,
                                        false
                                    )
                                )
                            }
                        }
                        e.x += e.dir * speed * dt
                        if ((e.dir > 0f && e.x > w + 60f * d * e.size) || (e.dir < 0f && e.x < -60f * d * e.size)) {
                            elves.removeAt(i)
                            if (elves.isEmpty()) elfCountdown = elfInterval
                        }
                    }
                }
            }
            for (i in elfBalls.indices.reversed()) {
                val b = elfBalls[i]
                b.life += dt
                b.vy += 340f * d * dt
                b.x += b.vx * dt
                b.y += b.vy * dt
                b.rot += b.vrot * dt

                val prog = (b.life / max(0.01f, b.impactTime)).coerceIn(0f, 1f)
                val perspScale = 0.68f + 2.25f * prog.pow(1.35f)
                val curR = b.r * perspScale * max(0.75f, snowSplatSize * 0.85f)

                b.trailAcc += dt * (24f + 28f * prog)
                while (b.trailAcc >= 1f) {
                    b.trailAcc -= 1f
                    if (splatParticles.size < 260) {
                        splatParticles.add(
                            SplatParticle(
                                b.x + (Random.nextFloat() - 0.5f) * curR * 0.8f,
                                b.y + (Random.nextFloat() - 0.5f) * curR * 0.8f,
                                -b.vx * 0.14f + (Random.nextFloat() - 0.5f) * 26f * d,
                                -b.vy * 0.1f + (Random.nextFloat() - 0.5f) * 20f * d,
                                (0.75f + Random.nextFloat() * 1.35f) * d * (0.7f + 0.5f * prog),
                                2, 0.28f + Random.nextFloat() * 0.22f, 0.62f + Random.nextFloat() * 0.25f, 0f, 0f
                            )
                        )
                    }
                }

                if (b.life >= b.impactTime) {
                    if (b.x in 0f..w.toFloat() && b.y in 0f..h.toFloat() && snowSplats.size < 10) {
                        spawnSnowSplat(b.x, b.y, snowSplatSize)
                    }
                    elfBalls.removeAt(i)
                } else if (b.life > 3f || b.y < -20f || b.y > h) {
                    elfBalls.removeAt(i)
                }
            }
            // Mise à jour des murets de neige (fondent doucement après le départ des lutins)
            val anyBattleActive = elves.any { it.mode == 6 && it.phase < 2 }
            for (wi in battleWalls.indices.reversed()) {
                val bw = battleWalls[wi]
                bw.hitFlash = max(0f, bw.hitFlash - dt)
                if (anyBattleActive) {
                    bw.fade = min(1f, bw.fade + dt * 2.5f)
                } else {
                    bw.fade = max(0f, bw.fade - dt * 0.35f)
                    if (bw.fade <= 0f) battleWalls.removeAt(wi)
                }
            }
            for (i in teamBalls.indices.reversed()) {
                val tb = teamBalls[i]
                tb.life += dt
                tb.vy += 360f * d * dt
                tb.x += tb.vx * dt
                tb.y += tb.vy * dt
                tb.trailAcc += dt * 20f
                while (tb.trailAcc >= 1f) {
                    tb.trailAcc -= 1f
                    if (puffs.size < 340) {
                        puffs.add(
                            Puff(
                                tb.x, tb.y,
                                -tb.vx * 0.08f + (Random.nextFloat() - 0.5f) * 14f * d,
                                -tb.vy * 0.08f + (Random.nextFloat() - 0.5f) * 14f * d,
                                0.24f + Random.nextFloat() * 0.16f,
                                (1.0f + Random.nextFloat() * 1.1f) * d,
                                false
                            )
                        )
                    }
                }
                var hit = false
                for (bw in battleWalls) {
                    if (bw.team == tb.team || bw.hp <= 0.14f || bw.fade < 0.3f) continue
                    val wgy = h - 4f * d - pileAt(bw.x)
                    val wTop = wgy - bw.height * max(0.25f, bw.hp)
                    if (abs(tb.x - bw.x) <= bw.width * 0.52f + tb.r * 0.6f && tb.y >= wTop && tb.y <= wgy + 4f * d) {
                        emitSnowBurstAt(tb.x, tb.y, 9, 68f * d)
                        bw.hp = max(0.12f, bw.hp - 0.11f)
                        bw.hitFlash = 0.25f
                        hit = true
                        break
                    }
                }
                if (!hit) {
                    for (e in elves) {
                        if (e.mode != 6 || e.team == tb.team || e.dragging || e.iceReact == "freeze" || e.phase != 1) continue
                        val egy = h - 4f * d - pileAt(e.x) - e.jumpY
                        val isDucking = e.battleDuckTimer > 0f
                        val topHit = egy - (if (isDucking) 22f else 42f) * d * e.size
                        if (abs(tb.x - e.x) < 17f * d * e.size && tb.y >= topHit && tb.y <= egy + 4f * d) {
                            emitSnowBurstAt(tb.x, tb.y, 10, 78f * d)
                            emitFunPopups(e.x, egy - 42f * d * e.size, 2, true)
                            e.battleHitTimer = 0.45f
                            e.battleDuckTimer = 0f
                            if (e.jumpY <= 0.5f) e.jumpVy = 135f * d
                            hit = true
                            break
                        }
                    }
                }
                val gy = h - 4f * d - pileAt(tb.x)
                if (hit || tb.y >= gy || tb.life >= tb.maxLife || tb.x < -30f * d || tb.x > w + 30f * d) {
                    if (!hit && tb.y >= gy && tb.x in 0f..w.toFloat()) {
                        emitSnowBurstAt(tb.x, gy, 5, 42f * d)
                    }
                    teamBalls.removeAt(i)
                }
            }
            for (i in snowSplats.indices.reversed()) {
                val splat = snowSplats[i]
                splat.life += dt
                val baseR = 26f * d * splat.size
                for (sl in splat.slides) {
                    val age = splat.life - sl.delay
                    if (age <= 0f) continue
                    val slipPulse = 0.65f + 0.55f * sin(age * 9f + sl.wobbleSeed)
                    sl.vy = min(92f * d, sl.vy + 75f * d * dt)
                    sl.vy *= exp(-1.8f * dt)
                    sl.yOff += sl.vy * slipPulse * dt
                    sl.xOff += sin(age * 5.5f + sl.wobbleSeed) * 6f * d * dt
                    if (sl.yOff < sl.maxSlide && splat.life < splat.maxLife - 0.35f) {
                        sl.crumbAcc += dt * 7.5f
                        if (sl.crumbAcc >= 1f) {
                            sl.crumbAcc -= 1f
                            if (splatParticles.size < 260) {
                                splatParticles.add(
                                    SplatParticle(
                                        splat.x + sl.ox * baseR + sl.xOff + (Random.nextFloat() - 0.5f) * 3f * d,
                                        splat.y + sl.oy * baseR + sl.yOff,
                                        (Random.nextFloat() - 0.5f) * 24f * d,
                                        (18f + Random.nextFloat() * 32f) * d,
                                        (0.7f + Random.nextFloat() * 1.1f) * d * splat.size,
                                        1, 0.45f + Random.nextFloat() * 0.3f, 0.8f,
                                        Random.nextFloat() * 6.283185f, (Random.nextFloat() - 0.5f) * 10f
                                    )
                                )
                            }
                        }
                    }
                }
                if (splat.life >= splat.maxLife) snowSplats.removeAt(i)
            }
            for (i in splatParticles.indices.reversed()) {
                val sp = splatParticles[i]
                sp.life += dt
                when (sp.kind) {
                    0 -> {
                        val drag = exp(-3.4f * dt)
                        sp.vx *= drag
                        sp.vy = sp.vy * drag + 85f * d * dt
                        sp.x += sp.vx * dt
                        sp.y += sp.vy * dt
                        sp.r += 4.5f * d * dt
                    }
                    2 -> {
                        sp.vx *= exp(-2.6f * dt)
                        sp.vy = sp.vy * exp(-2.2f * dt) + 95f * d * dt
                        sp.x += sp.vx * dt
                        sp.y += sp.vy * dt
                    }
                    else -> {
                        sp.vy += 560f * d * dt
                        sp.vx *= exp(-0.9f * dt)
                        sp.x += sp.vx * dt
                        sp.y += sp.vy * dt
                        sp.rot += sp.vrot * dt
                    }
                }
                if (sp.life >= sp.maxLife || sp.y > h + 20f * d) splatParticles.removeAt(i)
            }
            val elfLim = 28f * d * snowmanSize
            for (i in elfSnowmen.indices.reversed()) {
                val m = elfSnowmen[i]
                if (m !== draggingElfSnowman) {
                    m.life += dt
                }
                when (m.endMode) {
                    0 -> {
                        if (m.collapsed) {
                            if (m.collapseP < 1f) {
                                m.collapseP = min(1f, m.collapseP + dt / 0.24f)
                            } else {
                                m.collapseWait += dt
                                if (m.collapseWait >= collapseRebuildDelay) {
                                    m.collapsed = false
                                    m.standingUp = true
                                    m.collapseWait = 0f
                                }
                            }
                            continue
                        } else if (m.standingUp) {
                            m.collapseP = max(0f, m.collapseP - dt / 0.75f)
                            if (snowmanDebris.size < 260 && Random.nextFloat() < min(1f, dt * 42f)) {
                                val scD = max(0.5f, snowmanSize)
                                val side = if (Random.nextBoolean()) 1f else -1f
                                val startOffset = (16f + Random.nextFloat() * 24f) * d * scD
                                val mgy = m.y ?: (h - 4f * d - pileAt(m.x))
                                snowmanDebris.add(
                                    SnowDebris(
                                        m.x + side * startOffset,
                                        mgy - Random.nextFloat() * 14f * d * scD,
                                        -side * (24f + Random.nextFloat() * 34f) * d,
                                        -(38f + Random.nextFloat() * 54f) * d,
                                        (0.9f + Random.nextFloat() * 1.4f) * d,
                                        0, 0f, 0f,
                                        0.42f + Random.nextFloat() * 0.25f,
                                        0.78f, 1f, Random.nextFloat() * 10f
                                    )
                                )
                            }
                            if (m.collapseP <= 0f) {
                                m.collapseP = 0f
                                m.standingUp = false
                                m.lean = 0f
                            }
                            continue
                        }
                        if (m === draggingElfSnowman) {
                            if (System.currentTimeMillis() - elfSmDragLastTimeMs > 45L) {
                                elfSmDragTiltTarget *= max(0f, 1f - 12f * dt)
                            }
                            m.lean += (elfSmDragTiltTarget - m.lean) * min(1f, 14f * dt)
                        } else {
                            // Vertical drop physics (airborne or support gift disappeared / slid off)
                            val supportY = snowmanSupportYAt(m.x)
                            val currentBaseY = (m.y ?: supportY) - m.jumpY
                            if (m.jumpY > 0f || m.jumpVy != 0f) {
                                val prevVy = m.jumpVy
                                m.jumpVy -= 980f * d * dt
                                m.jumpY += m.jumpVy * dt
                                if (m.jumpY <= 0f) {
                                    val impactVy = abs(min(m.jumpVy, prevVy))
                                    m.jumpY = 0f
                                    m.jumpVy = 0f
                                    if (handleElfSnowmanLand(m, impactVy)) continue
                                }
                            } else if (m.y != null && currentBaseY < supportY - 2f * d) {
                                // Start falling naturally when gift beneath disappears or snowman slides off edge
                                m.jumpY = supportY - currentBaseY
                                m.y = supportY
                                m.jumpVy = 0f
                                m.breakOnLand = false
                            } else {
                                m.y = supportY
                            }
                            if (tiltManOn && abs(tilt) > tiltThr) {
                                m.vx += tilt * 1050f * d * dt
                                m.vx *= max(0f, 1f - 1.15f * dt)
                                m.x += m.vx * dt
                                if (m.x < elfLim) {
                                    m.x = elfLim
                                    m.vx = abs(m.vx) * 0.25f
                                }
                                if (m.x > w - elfLim) {
                                    m.x = w - elfLim
                                    m.vx = -abs(m.vx) * 0.25f
                                }
                                val leanTarget = (m.vx / (24f * d)).coerceIn(-14f, 14f)
                                m.lean += (leanTarget - m.lean) * min(1f, 10f * dt)
                                m.dustAcc += abs(m.vx) * dt
                                if (m.dustAcc >= 9f * d && abs(m.vx) > 14f * d && m.jumpY < 4f * d) {
                                    m.dustAcc = 0f
                                    val mgy = m.y ?: (h - 4f * d - pileAt(m.x))
                                    emitSnowBurstAt(m.x - (if (m.vx >= 0f) 1f else -1f) * 9f * d, mgy - 4f * d, 2, 46f * d)
                                }
                            } else if (abs(m.vx) > 4f * d) {
                                m.x += m.vx * dt
                                m.vx *= max(0f, 1f - 3.4f * dt)
                                if (m.x < elfLim) {
                                    m.x = elfLim
                                    m.vx = abs(m.vx) * 0.25f
                                }
                                if (m.x > w - elfLim) {
                                    m.x = w - elfLim
                                    m.vx = -abs(m.vx) * 0.25f
                                }
                                val leanTarget = (m.vx / (24f * d)).coerceIn(-14f, 14f)
                                m.lean += (leanTarget - m.lean) * min(1f, 10f * dt)
                                m.dustAcc += abs(m.vx) * dt
                                if (m.dustAcc >= 10f * d && abs(m.vx) > 14f * d && m.jumpY < 4f * d) {
                                    m.dustAcc = 0f
                                    val mgy = m.y ?: (h - 4f * d - pileAt(m.x))
                                    emitSnowBurstAt(m.x - (if (m.vx >= 0f) 1f else -1f) * 9f * d, mgy - 4f * d, 1, 38f * d)
                                }
                            } else {
                                m.vx = 0f
                                m.lean += (0f - m.lean) * min(1f, 8f * dt)
                                if (abs(m.lean) < 0.2f) m.lean = 0f
                            }
                        }
                        if (m.giantLevel > 0 && m.giantTimer > 0f) {
                            m.giantScale += (m.giantTargetScale - m.giantScale) * min(1f, dt * 7.5f)
                            m.giantTimer -= dt
                            if (m.giantTimer <= 4.0f) {
                                val pCrack = ((4.0f - m.giantTimer) / 4.0f).coerceIn(0f, 1f)
                                m.stressCrack = pCrack
                                m.lean += sin(t * (20f + pCrack * 18f)) * (0.28f + pCrack * 0.65f) * 6f * dt
                                if (Random.nextFloat() < dt * (2f + pCrack * 7f)) {
                                    val mgy = m.y ?: (h - 4f * d - pileAt(m.x))
                                    emitSnowBurstAt(m.x + (Random.nextFloat() - 0.5f) * 24f * d * m.giantScale, mgy - (18f + Random.nextFloat() * 28f) * d * m.giantScale, 1, 38f * d)
                                }
                            } else {
                                m.stressCrack = 0f
                            }
                            if (m.giantTimer <= 0f && m !== draggingElfSnowman) {
                                collapseElfSnowman(m, 340f * d, 0f)
                                continue
                            }
                        }
                        if (m !== draggingElfSnowman && m.giantLevel == 0 && m.life >= 30f) {
                            m.endMode = if (nightF > 0.45f) 2 else 1
                            m.endProg = 0f
                            m.debrisStep = 0
                        }
                    }
                    1 -> {
                        m.endProg = min(1f, m.endProg + dt / 5.5f)
                        m.lean *= max(0f, 1f - 4f * dt)
                        val dripProb = dt * 4.5f
                        if (Random.nextFloat() < dripProb) {
                            val mgy = h - 4f * d - pileAt(m.x)
                            emitSnowBurstAt(m.x + (Random.nextFloat() - 0.5f) * 18f * d, mgy - 3f * d, 1, 20f * d)
                        }
                        if (m.endProg >= 1f) elfSnowmen.removeAt(i)
                    }
                    else -> {
                        m.endProg = min(1f, m.endProg + dt / 5.0f)
                        val step = (m.endProg * 5f).toInt()
                        if (step > m.debrisStep) {
                            m.debrisStep = step
                            val mgy = h - 4f * d - pileAt(m.x)
                            emitSnowBurstAt(m.x, mgy - (26f - step * 4f) * d * snowmanSize, 6, 85f * d)
                        }
                        if (m.endProg >= 1f) elfSnowmen.removeAt(i)
                    }
                }
            }
        }

        private fun step(nowNanos: Long) {
            if (w == 0 || h == 0) return
            val rawDt = if (lastT == 0L) 0.0167f else (nowNanos - lastT) / 1e9f
            lastT = nowNanos
            if (rawDt > 0f && rawDt < 0.25f) {
                val clamped = min(0.05f, max(0.001f, rawDt))
                smoothDt = smoothDt * 0.72f + clamped * 0.28f
                avgFrameMs = avgFrameMs * 0.9f + min(66f, rawDt * 1000f) * 0.1f
            } else if (rawDt >= 0.25f) {
                smoothDt = 0.0167f
            }
            update(smoothDt)
            draw()
        }

        private fun update(dt: Float) {
            t += dt
            updateElves(dt)
            updateChairlift(dt)
            updateIcicles(dt)
            updateWeather(dt)
            beaconPhase += dt
            updatePlowEffects(dt)
            updateFireworks(dt)
            if (elvesOn && elves.isNotEmpty() && puffs.size < 320 && nightF > 0.25f) {
                val breathProb = dt * 0.72f
                for (e in elves) {
                    if (Random.nextFloat() < breathProb) {
                        val eDir = if (e.dir >= 0f) 1f else -1f
                        puffs.add(
                            Puff(
                                e.x + eDir * 8f * d * e.size,
                                h - 4f * d - pileAt(e.x) - e.jumpY - 29f * d * e.size,
                                (eDir * 12f + snowGust * 0.35f) * d,
                                -(10f + Random.nextFloat() * 10f) * d,
                                0.42f + Random.nextFloat() * 0.2f,
                                (1.2f + Random.nextFloat() * 1.0f) * d * max(0.7f, e.size),
                                false
                            )
                        )
                    }
                }
            }
            if (bellOn) {
                val gustSway = (snowGust / max(1f, 140f * d)).coerceIn(-0.22f, 0.22f)
                val targetIdle = (sin(t * 1.25f) * 0.038f + sin(t * 2.15f + 0.7f) * 0.015f) + tilt * 0.14f + gustSway
                val bellAccel = -46f * (bellAngle - targetIdle) - 1.75f * bellAngVel
                bellAngVel += bellAccel * dt
                bellAngle += bellAngVel * dt

                bellClapperVel += (-68f * bellClapperAngle - 3.2f * bellClapperVel - bellAccel * 0.42f) * dt
                bellClapperAngle += bellClapperVel * dt
                if (bellClapperAngle > 0.42f) {
                    bellClapperAngle = 0.42f
                    bellClapperVel = -abs(bellClapperVel) * 0.55f
                } else if (bellClapperAngle < -0.42f) {
                    bellClapperAngle = -0.42f
                    bellClapperVel = abs(bellClapperVel) * 0.55f
                }

                bellRingTimer = max(0f, bellRingTimer - dt)
                if (bellStyle == 10 || bellStyle == 13) {
                    val ringBoost = if (bellRingTimer > 0f) 1f + bellRingTimer * 1.2f else 1f
                    for (bs in bellSnow) {
                        bs.vx += sin(t * 2.3f + bs.phase) * 9f * ringBoost * dt
                        bs.vy += (7.5f - cos(t * 1.7f + bs.phase) * 4.5f) * dt
                        bs.vx *= max(0f, 1f - 1.4f * dt)
                        bs.vy *= max(0f, 1f - 1.1f * dt)
                        bs.x += bs.vx * dt
                        bs.y += bs.vy * dt
                        val dist = sqrt(bs.x * bs.x + bs.y * bs.y)
                        if (dist > 11.8f && dist > 0.001f) {
                            val nx = bs.x / dist
                            val ny = bs.y / dist
                            bs.x = nx * 11.6f
                            bs.y = ny * 11.6f
                            if (bs.y > 7.5f) {
                                bs.y = -9.5f + Random.nextFloat() * 4f
                                bs.x = (Random.nextFloat() - 0.5f) * 14f
                                bs.vx = (Random.nextFloat() - 0.5f) * 8f
                                bs.vy = 2f + Random.nextFloat() * 6f
                            } else {
                                bs.vx *= -0.45f
                                bs.vy *= -0.45f
                            }
                        }
                    }
                }
            }
            val rp = 80f * d
            val damp = (1f - 2.5f * dt).coerceAtLeast(0f)
            val vmax = 900f * d

            val drift = if (tiltSnowOn) tilt * 0.9f else 0f
            if (snowRealistic) {
                snowGustTimer -= dt
                if (snowGustTimer <= 0f) {
                    snowGustTimer = 3.2f + Random.nextFloat() * 5.2f
                    val calm = Random.nextFloat() < 0.28f
                    snowGustTarget = if (calm) 0f else (Random.nextFloat() - 0.5f) * 42f * d
                }
                snowGust += (snowGustTarget - snowGust) * min(1f, 0.72f * dt)
            } else {
                snowGust = 0f
            }

            for (f in flakes) {
                if (!snowOn) continue
                // le doigt maintient un cercle vide autour de lui
                if (touchActive) {
                    val dx = f.x - touchX
                    val dy = f.y - touchY
                    val dist2 = dx * dx + dy * dy
                    if (dist2 < rp * rp && dist2 > 0.01f) {
                        val dist = sqrt(dist2)
                        val acc = (600f + 1400f * (1f - dist / rp)) * d * dt
                        f.pvx += dx / dist * acc
                        f.pvy += dy / dist * acc
                    }
                }
                f.pvx = (f.pvx * damp).coerceIn(-vmax, vmax)
                f.pvy = (f.pvy * damp).coerceIn(-vmax, vmax)
                if (snowRealistic) {
                    val depthSpeed = 0.54f + f.depth * 0.92f
                    val scaleD = max(0.5f, d)
                    val swirl = sin(f.x * 0.0065f / scaleD + t * 0.55f) * cos(f.y * 0.0055f / scaleD - t * 0.42f)
                    val updraft = cos(f.x * 0.0048f / scaleD - t * 0.46f + f.ph * 0.3f) * (0.22f - 0.08f * f.depth)
                    val flutterWave = sin(f.ph + t * (if (f.kind == 1) 1.65f else 1.15f) * f.flutter)
                    val dragMul = when (f.kind) {
                        1 -> 0.84f - 0.2f * abs(flutterWave)
                        2 -> 0.90f - 0.14f * abs(flutterWave)
                        else -> 0.96f - 0.10f * abs(swirl)
                    }
                    val fallV = max(12f * d, f.vy * depthSpeed * dragMul * (1f - updraft) * speedF)
                    val gustGain = 1.32f - 0.45f * f.depth
                    val lateralSway = (flutterWave * (if (f.kind == 1) 24f else if (f.kind == 2) 18f else 13f) +
                        swirl * 16f + cos(f.ph * 1.5f + t * 2.2f * f.flutter) * 6f) * d * (0.65f + 0.55f * f.depth)
                    val windPush = snowGust * gustGain
                    f.y += (fallV + f.pvy) * dt
                    f.x += (lateralSway + windPush + f.pvx + drift * fallV * 1.15f) * dt
                    f.rot += f.spin * (0.75f + 0.45f * abs(swirl)) * dt
                    f.tumble += f.tumbleSpd * (0.85f + 0.35f * abs(flutterWave)) * dt
                } else if (f.kind == 0) {
                    f.y += (f.vy * speedF + f.pvy) * dt
                    f.x += (sin(f.ph + t * 0.8f) * 14f * d + f.pvx + drift * f.vy * speedF) * dt
                } else {
                    val flutterWave = sin(f.ph + t * (if (f.kind == 1) 1.65f else 1.15f) * f.flutter)
                    val dragSlowdown = if (f.kind == 1) 1f - 0.24f * abs(flutterWave) else 1f - 0.12f * abs(flutterWave)
                    val fallV = f.vy * (if (f.kind == 1) 0.82f else 0.90f) * dragSlowdown * speedF
                    val glideVx = (flutterWave * (if (f.kind == 1) 26f else 19f) +
                        cos(f.ph * 1.6f + t * 2.4f * f.flutter) * (if (f.kind == 1) 8f else 4f)) * d
                    f.y += (fallV + f.pvy) * dt
                    f.x += (glideVx + f.pvx + drift * fallV * (if (f.kind == 1) 1.25f else 1.1f)) * dt
                    f.rot += f.spin * dt
                }
                if (f.x < -14f * d) f.x += w + 28f * d
                if (f.x > w + 14f * d) f.x -= w + 28f * d
                val col = (f.x / colW).toInt().coerceIn(0, pile.size - 1)
                if (f.y >= h - 4f * d - pile[col]) {
                    addToPile(col, f.r * 0.35f * accF)
                    spawn(f, true)
                }
            }
            if (!snowOn) for (i in pile.indices) pile[i] = 0f
            for (i in 1 until pile.size - 1) {
                val avg = (pile[i - 1] + pile[i + 1]) / 2f
                pile[i] += (avg - pile[i]) * 0.02f
            }

            // Inclinaison du telephone, soulevement/chute et debris du bonhomme
            val tgt = if (tiltSnowOn || tiltManOn || tiltLedgeOn) tiltRaw else 0f
            tilt += (tgt - tilt) * min(1f, 8f * dt)
            val elfPushingSnowman = elves.any { it.mode == 2 && it.phase == 1 && it.pushSubPhase == "push" }
            val homeX = w * 0.22f
            if (snowmanX == 0f) snowmanX = homeX
            val lim = 28f * d * snowmanSize
            if (draggingSnowman) {
                if (System.currentTimeMillis() - dragLastTimeMs > 45L) {
                    dragTiltTarget *= max(0f, 1f - 12f * dt)
                }
                wobbleA += (dragTiltTarget - wobbleA) * min(1f, 14f * dt)
                wobbleV = 0f
                rollAngle = 0f
            } else if (elfPushingSnowman || collapsed || standingUp || snowmanJumpY > 0f) {
                snowmanVx = 0f
                rollAngle = 0f
            } else if (tiltManOn && snowmanScale >= 0.9f && abs(tilt) > tiltThr) {
                snowmanVx += tilt * 1100f * d * dt
                snowmanVx *= (1f - 1.15f * dt).coerceAtLeast(0f)
                snowmanX += snowmanVx * dt
                if (snowmanX < lim) {
                    snowmanX = lim
                    snowmanVx = abs(snowmanVx) * 0.25f
                }
                if (snowmanX > w - lim) {
                    snowmanX = w - lim
                    snowmanVx = -abs(snowmanVx) * 0.25f
                }
                rollAngle = 0f
                val leanTarget = (snowmanVx / (24f * d)).coerceIn(-14f, 14f)
                wobbleA += (leanTarget - wobbleA) * min(1f, 10f * dt)
                wobbleV = 0f
                val dustProb = min(0.95f, abs(snowmanVx) / (155f * d))
                if (abs(snowmanVx) > 12f * d && Random.nextFloat() < dustProb) {
                    emitSnowmanPowder(1, if (snowmanVx >= 0f) 1f else -1f)
                }
            } else if (abs(snowmanVx) > 4f * d) {
                snowmanX += snowmanVx * dt
                snowmanVx *= max(0f, 1f - 3.4f * dt)
                if (snowmanX < lim) {
                    snowmanX = lim
                    snowmanVx = abs(snowmanVx) * 0.25f
                }
                if (snowmanX > w - lim) {
                    snowmanX = w - lim
                    snowmanVx = -abs(snowmanVx) * 0.25f
                }
                rollAngle = 0f
                val leanTarget = (snowmanVx / (24f * d)).coerceIn(-14f, 14f)
                wobbleA += (leanTarget - wobbleA) * min(1f, 10f * dt)
                wobbleV = 0f
                val dustProb = min(0.85f, abs(snowmanVx) / (175f * d))
                if (Random.nextFloat() < dustProb) {
                    emitSnowmanPowder(1, if (snowmanVx >= 0f) 1f else -1f)
                }
            } else {
                snowmanVx = 0f
                rollAngle = 0f
            }

            for (wi in waterSplashes.indices.reversed()) {
                val ws = waterSplashes[wi]
                ws.life += dt
                ws.vy += 780f * d * dt
                ws.x += ws.vx * dt
                ws.y += ws.vy * dt
                if (ws.life >= ws.maxLife || ws.y > h + 20f * d) {
                    waterSplashes.removeAt(wi)
                }
            }

            if (snowmanSinking) {
                val prevP = snowmanSinkP
                snowmanSinkP += dt / 0.78f
                snowmanX = snowmanSinkHoleX
                snowmanJumpY = 0f
                val hgy = h - 4f * d - pileAt(snowmanSinkHoleX)
                snowmanY = hgy
                if (prevP < 0.72f && Random.nextFloat() < dt * 26f) {
                    emitHoleWaterSplash(snowmanSinkHoleX, hgy, 2, 0.58f)
                }
                if (snowmanSinkP >= 1f) {
                    snowmanSinking = false
                    snowmanSinkP = 0f
                    snowmanScale = 0f
                    collapsed = false
                    standingUp = false
                    snowmanRespawnTimer = if (snowmanRespawnDelay > 0f) snowmanRespawnDelay else 2.8f
                }
            } else if (snowmanMelted) {
                snowmanMeltedTimer += dt
                snowmanJumpY = 0f
                snowmanJumpVy = 0f
                if (snowmanMeltedTimer < 1.8f && Random.nextFloat() < dt * 8f && puffs.size < 340) {
                    puffs.add(
                        Puff(
                            snowmanMeltedX + (Random.nextFloat() - 0.5f) * 26f * d,
                            snowmanMeltedY - 2f * d,
                            (Random.nextFloat() - 0.5f) * 14f * d,
                            -(20f + Random.nextFloat() * 24f) * d,
                            0.9f + Random.nextFloat() * 0.5f,
                            (2.2f + Random.nextFloat() * 2.0f) * d,
                            false
                        )
                    )
                }
                val keepDur = max(4.5f, snowmanRespawnDelay)
                if (snowmanMeltedTimer >= keepDur) {
                    snowmanMelted = false
                    snowmanMeltedTimer = 0f
                    val offset = if (snowmanMeltedFireX < w * 0.5f) 92f * d else -92f * d
                    snowmanX = (snowmanMeltedFireX + offset).coerceIn(36f * d, max(37f * d, w - 36f * d))
                    snowmanY = h - 4f * d - pileAt(snowmanX)
                    snowmanScale = 0f
                    snowmanRespawnTimer = 0f
                }
            } else {
                if (!draggingSnowman && (snowmanJumpY > 0f || snowmanJumpVy != 0f)) {
                    snowmanJumpY += snowmanJumpVy * dt
                    snowmanJumpVy -= 920f * d * dt
                    if (snowmanJumpY <= 0f) {
                        val impactVy = abs(snowmanJumpVy)
                        snowmanJumpY = 0f
                        if (!trySplashSnowmanInHole(impactVy) && !tryMeltSnowmanOnFire()) {
                            val landedOnGift = giftSurfaceYAt(snowmanX) != null
                            if (landedOnGift) {
                                breakOnLand = false
                                snowmanY = snowmanSupportYAt(snowmanX)
                                if (impactVy > 150f * d && !collapsed && !standingUp) {
                                    snowmanJumpVy = impactVy * 0.22f
                                    emitSnowmanPowder(5, 0f)
                                } else {
                                    snowmanJumpVy = 0f
                                    wobbleV = (if (Random.nextBoolean()) 1f else -1f) * 75f
                                }
                            } else if (trySlideSnowmanOnRink(impactVy, true)) {
                                breakOnLand = false
                                snowmanJumpVy = 0f
                            } else if (breakOnLand) {
                                breakOnLand = false
                                snowmanJumpVy = 0f
                                collapseSnowman(impactVy, 0f)
                                burst(snowmanX, snowmanY - 22f * d)
                            } else if (impactVy > 150f * d && !collapsed && !standingUp) {
                                snowmanJumpVy = impactVy * 0.25f
                                emitSnowmanPowder(5, 0f)
                            } else {
                                snowmanJumpVy = 0f
                            }
                        }
                    }
                } else if (!draggingSnowman && snowmanScale > 0.35f) {
                    tryMeltSnowmanOnFire()
                }
                if (snowmanGiantLevel > 0 && snowmanGiantTimer > 0f && !collapsed && !standingUp && !snowmanSinking && !snowmanMelted) {
                    snowmanGiantScale += (snowmanGiantTargetScale - snowmanGiantScale) * min(1f, dt * 7.5f)
                    snowmanGiantTimer -= dt
                    if (snowmanGiantTimer <= 4.0f) {
                        val pCrack = ((4.0f - snowmanGiantTimer) / 4.0f).coerceIn(0f, 1f)
                        snowmanStressCrack = pCrack
                        wobbleV += sin(t * (20f + pCrack * 18f)) * (95f + pCrack * 260f) * dt
                        if (Random.nextFloat() < dt * (2f + pCrack * 7f)) {
                            emitSnowBurstAt(
                                snowmanX + (Random.nextFloat() - 0.5f) * 26f * d * snowmanGiantScale,
                                snowmanY - (20f + Random.nextFloat() * 34f) * d * snowmanGiantScale,
                                1,
                                42f * d
                            )
                        }
                    } else {
                        snowmanStressCrack = 0f
                    }
                    if (snowmanGiantTimer <= 0f && !draggingSnowman) {
                        collapseSnowman(340f * d, 0f)
                    }
                } else if (snowmanGiantLevel == 0) {
                    snowmanGiantScale += (1f - snowmanGiantScale) * min(1f, dt * 8f)
                    snowmanStressCrack = 0f
                }

                if (!draggingSnowman && !snowmanSinking && !snowmanMelted && abs(snowmanIceSlideVx) > 2f * d) {
                    val rk = skatingRinks.firstOrNull { it.id == snowmanIceRinkId }
                    snowmanX += snowmanIceSlideVx * dt
                    snowmanIceSpin += (snowmanIceSlideVx / max(18f * d, 38f * d)) * dt * 2.8f
                    if (rk != null) {
                        val leftLim = rk.x - rk.rx * 0.86f
                        val rightLim = rk.x + rk.rx * 0.86f
                        if (snowmanX < leftLim) {
                            snowmanX = leftLim
                            snowmanIceSlideVx = abs(snowmanIceSlideVx) * 0.72f
                            emitSnowBurstAt(leftLim, snowmanY - 2f * d, 6, 48f * d)
                        } else if (snowmanX > rightLim) {
                            snowmanX = rightLim
                            snowmanIceSlideVx = -abs(snowmanIceSlideVx) * 0.72f
                            emitSnowBurstAt(rightLim, snowmanY - 2f * d, 6, 48f * d)
                        }
                        snowmanIceTrackAcc += dt * 16f
                        while (snowmanIceTrackAcc >= 1f) {
                            snowmanIceTrackAcc -= 1f
                            if (puffs.size < 340) {
                                puffs.add(Puff(snowmanX + (Random.nextFloat() - 0.5f) * 10f * d, snowmanY - 1f * d, -snowmanIceSlideVx * 0.25f + (Random.nextFloat() - 0.5f) * 20f * d, -(16f + Random.nextFloat() * 24f) * d, 0.32f + Random.nextFloat() * 0.22f, (1.2f + Random.nextFloat() * 1.4f) * d, false))
                            }
                        }
                    }
                    snowmanIceSlideVx *= max(0f, 1f - dt * 0.62f)
                    if (abs(snowmanIceSlideVx) <= 8f * d) {
                        snowmanIceSlideVx = 0f
                        snowmanIceSpin = 0f
                    }
                }

                // Bonhomme de neige : il apparait quand il y a assez de neige
                val sx = snowmanX
                val snowGroundY = h - 4f * d - pileAt(sx)
                val giftTopY = giftSurfaceYAt(sx)
                val target = if (giftTopY != null) min(snowGroundY, giftTopY) else snowGroundY
                if (!snowmanInit) {
                    snowmanY = target
                    snowmanInit = true
                } else if (!draggingSnowman && giftTopY == null && snowmanY < snowGroundY - 4f * d && snowmanJumpY <= 0f && snowmanJumpVy == 0f) {
                    // Gift beneath the snowman disappeared or snowman moved off its edge -> natural gravity drop!
                    snowmanJumpY = snowGroundY - snowmanY
                    snowmanY = snowGroundY
                    snowmanJumpVy = 0f
                    breakOnLand = false
                } else {
                    snowmanY += (target - snowmanY) * min(1f, 10f * dt)
                }
                if (snowmanRespawnTimer > 0f) snowmanRespawnTimer = max(0f, snowmanRespawnTimer - dt)
                val readyByPile = pileAt(sx) >= 6f * d
                val readyByTime = !snowmanHasAppeared && t >= 20f
                val alreadyGrowing = snowmanScale > 0f
                if (!collapsed && !standingUp && snowmanRespawnTimer <= 0f &&
                    (readyByPile || readyByTime || alreadyGrowing || snowmanPlowRespawnActive) &&
                    snowmanScale < 1f
                ) {
                    snowmanScale = min(1f, snowmanScale + dt / 1.5f)
                    if (snowmanScale >= 1f) {
                        snowmanHasAppeared = true
                        snowmanPlowRespawnActive = false
                    }
                }
            }
            if (collapsed || standingUp) {
                wobbleV = 0f; wobbleA = 0f
            } else if (!draggingSnowman && !elfPushingSnowman) {
                wobbleV += (-70f * wobbleA - 5f * wobbleV) * dt
                wobbleA += wobbleV * dt
            }
            if (collapsed) {
                if (collapseP < 1f) {
                    collapseP = min(1f, collapseP + dt / 0.24f)
                } else {
                    collapseWait += dt
                    if (collapseWait >= collapseRebuildDelay) {
                        collapsed = false
                        standingUp = true
                        collapseWait = 0f
                        snowmanScale = 1f
                        wobbleA = 0f
                        wobbleV = 0f
                    }
                }
            } else if (standingUp) {
                collapseP = max(0f, collapseP - dt / 0.75f)
                if (snowmanDebris.size < 260 && Random.nextFloat() < min(1f, dt * 42f)) {
                    val scD = max(0.5f, snowmanScale * snowmanSize)
                    val side = if (Random.nextBoolean()) 1f else -1f
                    val startOffset = (16f + Random.nextFloat() * 24f) * d * scD
                    snowmanDebris.add(
                        SnowDebris(
                            snowmanX + side * startOffset,
                            snowmanY - Random.nextFloat() * 14f * d * scD,
                            -side * (24f + Random.nextFloat() * 34f) * d,
                            -(38f + Random.nextFloat() * 54f) * d,
                            (0.9f + Random.nextFloat() * 1.4f) * d,
                            0, 0f, 0f,
                            0.42f + Random.nextFloat() * 0.25f,
                            0.78f, 1f, Random.nextFloat() * 10f
                        )
                    )
                }
                if (collapseP <= 0f) {
                    collapseP = 0f
                    standingUp = false
                    wobbleV = 0f
                    wobbleA = 0f
                }
            }

            // Mise a jour poudreuse, brume et mottes de l'eclatement du bonhomme
            for (i in snowmanDebris.indices.reversed()) {
                val db = snowmanDebris[i]
                db.life += dt
                when (db.kind) {
                    2 -> {
                        val drag = exp(-3.1f * dt)
                        db.vx = db.vx * drag + tilt * 50f * d * dt
                        db.vy = db.vy * drag - 10f * d * dt
                        db.x += db.vx * dt
                        db.y += db.vy * dt
                        db.r += 16f * d * dt
                    }
                    0 -> {
                        val drag = exp(-2.35f * dt)
                        val swirl = sin(t * 7.2f + db.seed) * 32f * d
                        db.vx = db.vx * drag + (swirl + tilt * 85f * d) * dt
                        db.vy = db.vy * exp(-1.25f * dt) + 235f * d * dt
                        db.x += db.vx * dt
                        db.y += db.vy * dt
                        val floorY = h - 4f * d - pileAt(db.x)
                        if (db.y >= floorY) {
                            db.y = floorY
                            db.vy = 0f
                            db.vx *= exp(-6f * dt)
                            db.life += dt * 1.4f
                        }
                    }
                    else -> {
                        if (!db.settled) {
                            db.vy += 880f * d * dt
                            db.vx *= exp(-0.85f * dt)
                            db.x += db.vx * dt
                            db.y += db.vy * dt
                            db.rot += db.vrot * dt
                            val floorY = h - 4f * d - pileAt(db.x) - db.r * 0.45f
                            if (db.y >= floorY) {
                                db.y = floorY
                                if (!db.bounced && abs(db.vy) > 90f * d) {
                                    db.bounced = true
                                    db.vy = -abs(db.vy) * 0.24f
                                    db.vx *= 0.48f
                                    db.vrot *= 0.35f
                                    for (k in 0..1) {
                                        if (snowmanDebris.size >= 260) break
                                        snowmanDebris.add(
                                            SnowDebris(
                                                db.x + (Random.nextFloat() - 0.5f) * 4f * d,
                                                floorY,
                                                (Random.nextFloat() - 0.5f) * 45f * d,
                                                -(18f + Random.nextFloat() * 34f) * d,
                                                (0.7f + Random.nextFloat() * 1.1f) * d,
                                                0, 0f, 0f,
                                                0.45f + Random.nextFloat() * 0.3f,
                                                0.65f, 1f, Random.nextFloat() * 10f
                                            )
                                        )
                                    }
                                } else {
                                    db.settled = true
                                    db.vy = 0f
                                    db.vx = 0f
                                    db.vrot = 0f
                                }
                            }
                        } else if (standingUp) {
                            db.life += dt * 1.8f
                        }
                    }
                }
                if (db.life >= db.maxLife || db.x < -60f * d || db.x > w + 60f * d) {
                    snowmanDebris.removeAt(i)
                }
            }

            // La neige du sol glisse vers le coin le plus bas quand on incline le telephone
            if (snowOn && tiltSnowOn && abs(tilt) > tiltThr) {
                val frac = min(0.4f, (abs(tilt) - tiltThr) * 6f * dt)
                val capP = maxPileH * 2.5f
                if (tilt > 0f) {
                    for (i in pile.size - 2 downTo 0) {
                        val mv = pile[i] * frac
                        pile[i] -= mv
                        pile[i + 1] = min(capP, pile[i + 1] + mv)
                    }
                } else {
                    for (i in 1 until pile.size) {
                        val mv = pile[i] * frac
                        pile[i] -= mv
                        pile[i - 1] = min(capP, pile[i - 1] + mv)
                    }
                }
            }

            // Etoiles filantes : nuit etoilee ou fond sombre, eventuellement selon l'heure reelle
            timeCheck -= dt
            if (timeCheck <= 0f) {
                timeCheck = 1f
                updateTime()
            }
            nightNow = hourNow >= 18f || hourNow < 7f
            val darkScene = if (bgBmp != null) {
                bgLuma * (1f - dimAlpha / 255f) < 0.35f && nightF > 0.5f
            } else {
                nightF > 0.6f
            }
            if (starsOn && (!starsNight || nightNow) && darkScene && t >= nextShootT) {
                spawnShoot()
                nextShootT = t + starsInterval * (0.6f + 0.8f * Random.nextFloat())
            }
            for (i in shoots.indices.reversed()) {
                val sh = shoots[i]
                sh.life += dt
                sh.x += sh.ux * sh.speed * dt
                sh.y += sh.uy * sh.speed * dt
                if (sh.life >= sh.maxLife) shoots.removeAt(i)
            }

            // Neige sur les icones + glissade fluide en poudreuse quand on incline le telephone
            val tiltLedgeThr = max(0.08f, tiltThr * 0.55f)
            val tiltSliding = tiltLedgeOn && abs(tilt) > tiltLedgeThr
            val slideDir = if (tilt >= 0f) 1f else -1f
            val slidePower = min(1.6f, abs(tilt) * 1.45f)
            if (ledgeOn && !lockOnly) {
                val cap = 9f * d
                val rate = 0.035f * d * ledgeF * densityF
                val hw = iconSize * 0.5f * 0.95f
                for (i in ledge.indices) {
                    if (ledgeDisabled.contains(i)) {
                        ledge[i] = 0f
                        if (i < ledgeSlide.size) ledgeSlide[i] = 0f
                        continue
                    }
                    ledge[i] += rate * ledgeRate[i] * dt
                    if (tiltSliding && ledge[i] > 0.5f * d) {
                        if (i < ledgeSlide.size) {
                            ledgeSlide[i] = (ledgeSlide[i] + (slideDir - ledgeSlide[i]) * min(1f, 5.5f * dt)).coerceIn(-1f, 1f)
                        }
                        val drain = (3.8f + 4.8f * slidePower) * d * dt
                        val taken = min(ledge[i], drain)
                        ledge[i] -= taken
                        if (chunks.size < 460 && Random.nextFloat() < min(0.95f, dt * (28f + 26f * slidePower))) {
                            ledgePos(i)
                            val emitCount = if (slidePower > 0.85f) 2 else 1
                            for (q in 0 until emitCount) {
                                val offsetFrac = 0.25f + 0.7f * Random.nextFloat()
                                chunks.add(
                                    Chunk(
                                        pos[0] + slideDir * hw * offsetFrac + (Random.nextFloat() - 0.5f) * 4f * d,
                                        pos[1] - Random.nextFloat() * taken * 0.9f,
                                        slideDir * (35f + Random.nextFloat() * 85f * slidePower) * d,
                                        (-12f + Random.nextFloat() * 30f) * d,
                                        (1.1f + Random.nextFloat() * 2.1f) * d,
                                        true,
                                        0.55f + Random.nextFloat() * 0.4f,
                                        1.3f + Random.nextFloat() * 1.1f,
                                        Random.nextFloat() * 6.283f
                                    )
                                )
                            }
                        }
                    } else if (i < ledgeSlide.size) {
                        ledgeSlide[i] *= (1f - 4.5f * dt).coerceAtLeast(0f)
                    }
                    if (ledge[i] >= cap) {
                        // Garde la neige au maximum sans jamais la remettre a zero : elle tombe des deux cotes en poussiere tres fine
                        ledge[i] = cap
                        val spillProb = min(0.92f, dt * (4.2f + 3.8f * ledgeF * densityF))
                        if (snowOn && chunks.size < 460 && Random.nextFloat() < spillProb) {
                            ledgePos(i)
                            for (side in intArrayOf(-1, 1)) {
                                if (chunks.size >= 460) break
                                for (d_idx in 0..1) {
                                    if (chunks.size >= 460) break
                                    chunks.add(
                                        Chunk(
                                            pos[0] + side * (hw + (Random.nextFloat() - 0.2f) * 2.5f * d),
                                            pos[1] + (1.2f + Random.nextFloat() * 6f) * d,
                                            side * (3.5f + Random.nextFloat() * 11f) * d,
                                            (10f + Random.nextFloat() * 14f) * d,
                                            (0.42f + Random.nextFloat() * 0.65f) * d,
                                            true,
                                            0.34f + Random.nextFloat() * 0.38f,
                                            1.85f,
                                            Random.nextFloat() * 6.283f
                                        )
                                    )
                                }
                            }
                        }
                    }
                }
            }
            for (i in chunks.indices.reversed()) {
                val ck = chunks[i]
                if (ck.powder) {
                    ck.vy += 220f * d * dt
                    val swirl = sin(t * 6.2f + ck.phase) * 28f * d
                    ck.vx = ck.vx * (1f - 1.55f * dt).coerceAtLeast(0f) + (swirl + tilt * 120f * d) * dt
                    ck.x = (ck.x + ck.vx * dt).coerceIn(-20f * d, w + 20f * d)
                    ck.y += ck.vy * dt
                } else {
                    ck.vy += 900f * d * dt
                    ck.vx *= (1f - 0.8f * dt).coerceAtLeast(0f)
                    ck.x += ck.vx * dt
                    ck.y += ck.vy * dt
                }
                val col = (ck.x / colW).toInt().coerceIn(0, pile.size - 1)
                if (ck.y >= h - 4f * d - pile[col]) {
                    // La neige des applications ne fait jamais monter le niveau de neige au sol
                    chunks.removeAt(i)
                }
            }

            // Pere Noel en vagues fluides + turbo + coucou personnages + cadeaux dores en parachute
            if (santaBubbleTimer > 0f) {
                santaBubbleTimer = max(0f, santaBubbleTimer - dt)
                if (santaBubbleTimer <= 0f) santaBubbleText = ""
            }
            if (santaWaveTimer > 0f) santaWaveTimer = max(0f, santaWaveTimer - dt)
            if (reindeerTurboTimer > 0f) reindeerTurboTimer = max(0f, reindeerTurboTimer - dt)
            if (santaSnowmanWaveCd > 0f) santaSnowmanWaveCd = max(0f, santaSnowmanWaveCd - dt)

            if (santaState == 0) {
                if (santaOn && santaInterval > 0f && t - lastSantaEnd > santaInterval) startSanta()
            } else {
                santaTimer += dt
                val depthSpd = 0.78f + 0.36f * santaDepth
                val turboMul = if (reindeerTurboTimer > 0f) 1f + 0.85f * min(1f, reindeerTurboTimer / 0.8f) else 1f
                val effScale = santaScale * santaDepth
                santaX += santaDir * santaSpeed * depthSpd * turboMul * dt
                val wave = santaWaveAt(santaX)
                val turboHop = if (reindeerTurboTimer > 0f) sin(min(1f, reindeerTurboTimer / 1.7f) * PI.toFloat()) * 14f * d else 0f
                santaFeetY = wave[0] - turboHop
                santaPitch = wave[1] + (if (reindeerTurboTimer > 0f) -0.08f * santaDir else 0f)

                if (snowmanOn && !collapsed && !standingUp && !draggingSnowman && snowmanJumpY < 1f &&
                    santaSnowmanWaveCd <= 0f && abs(santaX - snowmanX) < 105f * d
                ) {
                    snowmanJumpVy = 175f * d
                    wobbleV = (if (Random.nextBoolean()) 1f else -1f) * 105f
                    emitFunPopups(snowmanX, snowmanY - 76f * d * snowmanSize, 3, true)
                    santaSnowmanWaveCd = 2.8f
                }
                for (e in elves) {
                    if (!e.dragging && e.jumpY < 1f && abs(santaX - e.x) < 92f * d && Random.nextFloat() < dt * 2.8f) {
                        e.jumpVy = 148f * d
                        val egy = h - 4f * d - pileAt(e.x)
                        emitFunPopups(e.x, egy - 42f * d * e.size, 2, true)
                    }
                }

                val uS = d * effScale
                val rot = santaPitch * santaDir * 0.85f
                val cosR = cos(rot)
                val sinR = sin(rot)
                santaDustAcc += (if (reindeerTurboTimer > 0f) 320f else 195f) * dt
                while (santaDustAcc >= 1f) {
                    santaDustAcc -= 1f
                    if (santaDust.size < 560) {
                        val dustTurbo = reindeerTurboTimer > 0f
                        val dustStarChance = if (dustTurbo) 0.65f else 0.34f
                        val dustIsStar = dustStarChance > Random.nextFloat()
                        val dustRadiusSpan = if (dustTurbo) 1.55f else 1.05f
                        val lx = -santaDir * (26f + Random.nextFloat() * 24f) * uS
                        val ly = -(1f + Random.nextFloat() * 19f) * uS
                        santaDust.add(
                            SantaDust(
                                santaX + lx * cosR - ly * sinR,
                                santaFeetY + lx * sinR + ly * cosR,
                                -santaDir * (6f + Random.nextFloat() * 28f) * d + (Random.nextFloat() - 0.5f) * 16f * d,
                                (-12f + Random.nextFloat() * 34f) * d,
                                (0.45f + Random.nextFloat() * dustRadiusSpan) * d,
                                1.55f + Random.nextFloat() * 1.65f,
                                Random.nextFloat() * 6.283f,
                                dustIsStar,
                                Random.nextInt(3)
                            )
                        )
                    }
                }
                if (santaDrops < santaTotal && santaTimer >= santaNextDrop) {
                    dropGift()
                    santaDrops++
                    santaNextDrop += 0.72f + Random.nextFloat() * 0.42f
                }
                if ((santaDir > 0f && santaX > w + 165f * d * effScale) ||
                    (santaDir < 0f && santaX < -165f * d * effScale)
                ) {
                    santaState = 0
                    lastSantaEnd = t
                }
            }
            for (i in santaDust.indices.reversed()) {
                val sp = santaDust[i]
                sp.life += dt
                sp.vx = sp.vx * max(0f, 1f - 1.15f * dt) + sin(t * 2.6f + sp.phase) * 9f * d * dt
                sp.vy = sp.vy * max(0f, 1f - 0.9f * dt) + 26f * d * dt
                sp.x += sp.vx * dt
                sp.y += sp.vy * dt
                if (sp.life >= sp.maxLife) santaDust.removeAt(i)
            }
            for (i in gifts.indices.reversed()) {
                val g = gifts[i]
                val ground = h - 4f * d - pileAt(g.x)
                if (g.pushed) {
                    // moved by plow
                } else if (!g.landed) {
                    if (g.parachute) {
                        g.vy = 52f * d
                        g.y += g.vy * dt
                        val sw = sin(t * 2.2f + g.swayPhase)
                        g.x = (g.x + sw * 26f * d * dt).coerceIn(g.size, max(g.size + 1f, w - g.size))
                        g.rot = sw * 0.14f
                    } else {
                        g.vy += 1500f * d * dt
                        g.y += g.vy * dt
                        g.x += g.vx * dt
                        g.rot += g.vrot * dt
                        if ((g.vx > 0f && g.x >= g.tx) || (g.vx < 0f && g.x <= g.tx)) {
                            g.x = g.tx
                            g.vx = 0f
                        }
                    }
                    if (g.y >= ground) {
                        g.y = ground
                        if (g.parachute) {
                            g.parachute = false
                            g.landed = true
                            g.vy = 0f
                            g.vx = 0f
                            g.rot = g.landTilt
                            g.vrot = 0f
                        } else if (!g.bounced) {
                            g.bounced = true
                            g.vy = -g.vy * 0.35f
                            g.vrot *= 0.4f
                        } else {
                            g.landed = true
                            g.vy = 0f
                            g.vx = 0f
                            g.rot = g.landTilt
                            g.vrot = 0f
                        }
                    }
                } else {
                    g.y += (ground - g.y) * min(1f, 8f * dt)
                    g.rot += (g.landTilt - g.rot) * min(1f, 6f * dt)
                    if (snowOn && g.snowCap < 1f) g.snowCap = min(1f, g.snowCap + 0.045f * densityF * dt)
                }
                if (g.x < -60f * d || g.x > w + 60f * d) gifts.removeAt(i)
            }
            if (plowing && wakeOn) {
                puffAcc += 150f * dt
                while (puffAcc >= 1f) {
                    puffAcc -= 1f
                    if (puffs.size < 320) emitPuff()
                }
            }
            for (i in puffs.indices.reversed()) {
                val p = puffs[i]
                p.life += dt
                p.vy += 520f * d * dt
                p.vx *= (1f - 0.9f * dt).coerceAtLeast(0f)
                p.x += p.vx * dt
                p.y += p.vy * dt
                if (p.life >= p.maxLife || p.y > h) puffs.removeAt(i)
            }

            for (i in funPopups.indices.reversed()) {
                val fp = funPopups[i]
                fp.life += dt
                fp.x += fp.vx * dt
                fp.y += fp.vy * dt
                fp.vx *= max(0f, 1f - 1.6f * dt)
                fp.vy += 40f * d * dt
                fp.rot += fp.vrot * dt
                if (fp.life >= fp.maxLife) funPopups.removeAt(i)
            }

            screenShake = max(0f, screenShake - dt * 2.8f)
            // Chasse-neige (avec tour complet des 4 bords de l'ecran en option)
            if (!plowing && plowInterval > 0f && avgPile() > 2f * d && t - lastPlowEnd > plowInterval) {
                startPlow()
            }
            if (plowing) {
                val sS = plowS()
                val off = 145f * d * sS
                val stepDist = plowSpeed * dt
                plowMotion += stepDist / (d * max(0.35f, sS)) * 0.08f * (if (plowEdge == 0) plowDir else 1f)
                plowAngle += (plowTargetAngle - plowAngle) * min(1f, 14f * dt)

                when (plowEdge) {
                    0 -> {
                        plowY = h - 2f * d
                        plowTargetAngle = 0f
                        plowX += plowDir * stepDist
                        val bladeHeelRel = 54f * d * sS
                        val bladeTipRel = 84f * d * sS
                        val rearRel = -44f * d * sS
                        val frontRel = 88f * d * sS
                        val prog = (abs(plowX - plowStartX) / (w + 2f * off)).coerceIn(0f, 1f)

                        var scoopedAmount = 0f
                        var scoopedCols = 0
                        for (i in pile.indices) {
                            val xi = i * colW
                            val rel = (xi - plowX) * plowDir
                            if (rel >= rearRel && rel <= bladeHeelRel) {
                                if (pile[i] > 0f) {
                                    scoopedAmount += pile[i]
                                    scoopedCols++
                                    pile[i] = 0f
                                }
                            } else if (rel > bladeHeelRel && rel <= bladeTipRel + 12f * d * sS) {
                                val cutU = (rel - bladeHeelRel) / max(1f, bladeTipRel + 12f * d * sS - bladeHeelRel)
                                val maxAllowed = maxPileH * cutU.pow(1.35f)
                                if (pile[i] > maxAllowed) {
                                    scoopedAmount += pile[i] - maxAllowed
                                    scoopedCols++
                                    pile[i] = maxAllowed
                                }
                            }
                        }

                        val scoopNorm = min(
                            1f,
                            scoopedAmount / max(1f, max(1, scoopedCols) * max(8f * d, maxPileH * 0.65f))
                        )
                        val targetLoad = min(
                            1f,
                            0.14f * plowRatio + prog * 0.52f * plowRatio + scoopNorm * 0.5f
                        )
                        plowSnowLoad += (targetLoad - plowSnowLoad) * min(1f, (if (targetLoad > plowSnowLoad) 6.5f else 1.5f) * dt)
                        moundH = (6f + 34f * plowSnowLoad) * d * sS

                        for (g in gifts) {
                            val rel = (g.x - plowX) * plowDir
                            if (!g.pushed && g.landed && rel < frontRel + g.size * 0.5f && rel > rearRel) {
                                g.pushed = true
                            }
                            if (g.pushed) {
                                g.x = plowX + plowDir * (frontRel + g.size * 0.48f + 4f * d * sS)
                                g.y = h - 2f * d - moundH * 0.42f
                            }
                        }
                        for (i in elfSnowmen.indices.reversed()) {
                            val mini = elfSnowmen[i]
                            val relMini = (mini.x - plowX) * plowDir
                            if (relMini <= frontRel + 10f * d * sS && relMini >= rearRel) {
                                if (!rubbleOn) {
                                    rubbleOn = true
                                    rubbleSize = snowmanSize
                                }
                                elfSnowmen.removeAt(i)
                            }
                        }
                        val canSweepCollapsed = collapsed && collapseP >= 1f
                        val canSweepStanding = plowRemoveSnowman && snowmanOn && snowmanScale > 0.25f &&
                            !snowmanSinking && !snowmanMelted && !draggingSnowman
                        if ((canSweepCollapsed || canSweepStanding) && !rubbleOn) {
                            val rel2 = (snowmanX - plowX) * plowDir
                            if (rel2 < frontRel + 10f * d && rel2 > rearRel) {
                                rubbleOn = true
                                rubbleSize = snowmanSize
                                collapsed = false
                                standingUp = false
                                collapseP = 0f
                                collapseWait = 0f
                                snowmanScale = 0f
                                plowPassCount = 0
                                plowRemoveSnowman = false
                                snowmanPlowRespawnActive = true
                                snowmanRespawnTimer = if (snowmanRespawnDelay > 0f) {
                                    snowmanRespawnDelay
                                } else {
                                    25f + Random.nextFloat() * 20f
                                }
                                for (k in 0 until 16) {
                                    puffs.add(
                                        Puff(
                                            snowmanX + (Random.nextFloat() - 0.5f) * 30f * d,
                                            snowmanY - Random.nextFloat() * 20f * d,
                                            (Random.nextFloat() - 0.5f) * 160f * d,
                                            -(80f + Random.nextFloat() * 200f) * d,
                                            0.8f + Random.nextFloat() * 0.6f,
                                            (2f + Random.nextFloat() * 3f) * d,
                                            k % 3 == 0
                                        )
                                    )
                                }
                            }
                        }
                        if (rubbleOn) rubbleX = plowX + plowDir * (frontRel + 12f * d * sS)
                        if (plowLoop) {
                            val cornerX = if (plowDir > 0f) w - 18f * d else 18f * d
                            if ((plowDir > 0f && plowX >= cornerX) || (plowDir < 0f && plowX <= cornerX)) {
                                plowEdge = 1
                                plowX = if (plowDir > 0f) w - 2f * d else 2f * d
                                plowTargetAngle = if (plowDir > 0f) -90f else 90f
                                rubbleOn = false
                            }
                        } else if ((plowDir > 0f && plowX > w + off) || (plowDir < 0f && plowX < -off)) {
                            plowing = false
                            rubbleOn = false
                            lastPlowEnd = t
                        }
                    }
                    1 -> {
                        plowX = if (plowDir > 0f) w - 2f * d else 2f * d
                        plowY -= stepDist
                        plowTargetAngle = if (plowDir > 0f) -90f else 90f
                        if (plowY <= 18f * d) {
                            plowY = 2f * d
                            plowEdge = 2
                            plowTargetAngle = if (plowDir > 0f) -180f else 180f
                        }
                    }
                    2 -> {
                        plowY = 2f * d
                        plowX -= plowDir * stepDist
                        plowTargetAngle = if (plowDir > 0f) -180f else 180f
                        if (stalactitesOn) {
                            for (ice in icicles) {
                                if (ice.state == 0 && abs(ice.x * w - plowX) < 36f * d * sS) {
                                    ice.state = 1
                                    ice.y = 4f * d
                                    ice.vy = 45f * d
                                }
                            }
                        }
                        val cornerTopX = if (plowDir > 0f) 18f * d else w - 18f * d
                        if ((plowDir > 0f && plowX <= cornerTopX) || (plowDir < 0f && plowX >= cornerTopX)) {
                            plowX = if (plowDir > 0f) 2f * d else w - 2f * d
                            plowEdge = 3
                            plowTargetAngle = if (plowDir > 0f) -270f else 270f
                        }
                    }
                    else -> {
                        plowX = if (plowDir > 0f) 2f * d else w - 2f * d
                        plowY += stepDist
                        plowTargetAngle = if (plowDir > 0f) -270f else 270f
                        if (plowY >= h + off) {
                            plowing = false
                            plowEdge = 0
                            rubbleOn = false
                            lastPlowEnd = t
                        }
                    }
                }
            }

        }

        private fun draw() {
            var c: Canvas? = null
            try {
                c = try {
                    surfaceHolder.lockHardwareCanvas()
                } catch (e: Exception) {
                    surfaceHolder.lockCanvas()
                }
                if (c != null) render(c)
            } catch (e: Exception) {
            } finally {
                if (c != null) {
                    try {
                        surfaceHolder.unlockCanvasAndPost(c)
                    } catch (e: Exception) {
                    }
                }
            }
        }

        // ---------- Heure reelle, ciel et decors de Noel ----------
        private fun pc(s: String): Int = Color.parseColor(s)

        private fun lerpColor(a: Int, b: Int, f: Float): Int {
            val r = Color.red(a) + ((Color.red(b) - Color.red(a)) * f).toInt()
            val g = Color.green(a) + ((Color.green(b) - Color.green(a)) * f).toInt()
            val bl = Color.blue(a) + ((Color.blue(b) - Color.blue(a)) * f).toInt()
            return Color.rgb(r.coerceIn(0, 255), g.coerceIn(0, 255), bl.coerceIn(0, 255))
        }

        private fun multiplyColor(a: Int, b: Int): Int {
            val r = (Color.red(a) * Color.red(b)) / 255
            val g = (Color.green(a) * Color.green(b)) / 255
            val bl = (Color.blue(a) * Color.blue(b)) / 255
            return Color.rgb(r.coerceIn(0, 255), g.coerceIn(0, 255), bl.coerceIn(0, 255))
        }

        private fun withAlpha(col: Int, a: Int): Int =
            Color.argb(a.coerceIn(0, 255), Color.red(col), Color.green(col), Color.blue(col))

        private fun sampleSky(hr: Float) {
            var i = 0
            while (i < kfH.size - 2 && hr >= kfH[i + 1]) i++
            val f = ((hr - kfH[i]) / (kfH[i + 1] - kfH[i])).coerceIn(0f, 1f)
            skyTopC = lerpColor(kfTop[i], kfTop[i + 1], f)
            skyBotC = lerpColor(kfBot[i], kfBot[i + 1], f)
            mulSky = lerpColor(kfMul[i], kfMul[i + 1], f)
            nightF = kfNight[i] + (kfNight[i + 1] - kfNight[i]) * f
        }

        private fun updateTime() {
            if (w == 0 || h == 0) return
            val cal = Calendar.getInstance()
            hourNow = if (simHour > 0) {
                (simHour - 1) + 0.5f
            } else {
                cal.get(Calendar.HOUR_OF_DAY) + cal.get(Calendar.MINUTE) / 60f +
                    cal.get(Calendar.SECOND) / 3600f
            }
            val active = cycleOn && (sceneIdx >= 0 || bgBmp != null)
            sampleSky(if (active) hourNow else 23f)
            var gradEnd = h * 0.62f
            if (!active && sceneIdx == 0 && bgBmp == null) {
                skyTopC = cSky1
                skyBotC = cSky2
                gradEnd = h.toFloat()
            }
            sky = LinearGradient(0f, 0f, 0f, gradEnd, skyTopC, skyBotC, Shader.TileMode.CLAMP)
            val mulFg = if (active) lerpColor(Color.WHITE, mulSky, 0.6f) else Color.WHITE
            lightFilter = if (active) LightingColorFilter(mulFg, 0) else null
            landFilter = LightingColorFilter(mulSky, 0)
            photoFilter = if (active) LightingColorFilter(lerpColor(Color.WHITE, mulSky, 0.8f), 0) else null
        }

        private fun ensureScene() {
            if (bgBmp != null || sceneIdx <= 0) {
                sceneBmp = null
                builtScene = -1
                winRects = FloatArray(0)
                lampPts = FloatArray(0)
                smokePts = FloatArray(0)
                treeLights = FloatArray(0)
                return
            }
            if (sceneBmp == null || builtScene != sceneIdx || builtW != w || builtH != h) buildScene()
        }

        private fun sMountains(cv: Canvas, p: Paint, baseY: Float, hgt: Float, col: Int, cap: Int, seed: Int) {
            val rnd = Random(seed)
            val n = 5
            val step = w.toFloat() / n
            val px = FloatArray(n + 1)
            val py = FloatArray(n + 1)
            path.reset()
            path.moveTo(-10f, h.toFloat())
            path.lineTo(-10f, baseY)
            for (i in 0..n) {
                px[i] = i * step + (rnd.nextFloat() - 0.5f) * step * 0.5f
                py[i] = baseY - hgt * (0.5f + 0.5f * rnd.nextFloat())
                path.lineTo(px[i], py[i])
                path.lineTo(px[i] + step * 0.5f, baseY - hgt * (0.05f + 0.2f * rnd.nextFloat()))
            }
            path.lineTo(w + 10f, baseY)
            path.lineTo(w + 10f, h.toFloat())
            path.close()
            p.style = Paint.Style.FILL
            p.color = col
            cv.drawPath(path, p)
            p.color = cap
            for (i in 0..n) {
                path.reset()
                path.moveTo(px[i], py[i])
                path.lineTo(px[i] - step * 0.13f, py[i] + hgt * 0.17f)
                path.lineTo(px[i] - step * 0.03f, py[i] + hgt * 0.13f)
                path.lineTo(px[i] + step * 0.04f, py[i] + hgt * 0.19f)
                path.lineTo(px[i] + step * 0.12f, py[i] + hgt * 0.14f)
                path.close()
                cv.drawPath(path, p)
            }
        }

        private fun sHill(cv: Canvas, p: Paint, topY: Float, amp: Float, col: Int, seed: Int) {
            val rnd = Random(seed)
            val n = 6
            val ys = FloatArray(n + 1) { topY + amp * (rnd.nextFloat() - 0.5f) * 2f }
            path.reset()
            path.moveTo(0f, h.toFloat())
            path.lineTo(0f, ys[0])
            for (i in 1..n) {
                val x0 = (i - 1) * w / n.toFloat()
                val x1 = i * w / n.toFloat()
                path.quadTo((x0 + x1) / 2f, (ys[i - 1] + ys[i]) / 2f - amp * 0.6f, x1, ys[i])
            }
            path.lineTo(w.toFloat(), h.toFloat())
            path.close()
            p.style = Paint.Style.FILL
            p.color = col
            cv.drawPath(path, p)
        }

        private fun sPine(cv: Canvas, p: Paint, x: Float, baseY: Float, hgt: Float, green: Int, snowC: Int) {
            p.style = Paint.Style.FILL
            p.color = pc("#4A3426")
            cv.drawRect(x - hgt * 0.03f, baseY - hgt * 0.10f, x + hgt * 0.03f, baseY, p)
            for (i in 0 until 4) {
                val ty = baseY - hgt * 0.08f - i * hgt * 0.21f
                val tw = hgt * 0.22f * (1f - i * 0.2f)
                val th = hgt * 0.30f
                path.reset()
                path.moveTo(x, ty - th)
                path.lineTo(x - tw, ty)
                path.lineTo(x + tw, ty)
                path.close()
                p.color = green
                cv.drawPath(path, p)
                path.reset()
                path.moveTo(x, ty - th)
                path.lineTo(x - tw * 0.55f, ty - th * 0.45f)
                path.lineTo(x - tw * 0.15f, ty - th * 0.55f)
                path.lineTo(x + tw * 0.2f, ty - th * 0.42f)
                path.lineTo(x + tw * 0.55f, ty - th * 0.45f)
                path.close()
                p.color = snowC
                cv.drawPath(path, p)
            }
        }

        private fun sHouse(
            cv: Canvas, p: Paint, x: Float, baseY: Float, wd: Float, ht: Float,
            wall: Int, roof: Int, logs: Boolean
        ) {
            p.style = Paint.Style.FILL
            p.color = wall
            cv.drawRect(x, baseY - ht, x + wd, baseY, p)
            if (logs) {
                p.style = Paint.Style.STROKE
                p.strokeWidth = ht * 0.025f
                p.color = Color.argb(70, 0, 0, 0)
                var ly = baseY - ht + ht * 0.14f
                while (ly < baseY) {
                    cv.drawLine(x, ly, x + wd, ly, p)
                    ly += ht * 0.14f
                }
                p.style = Paint.Style.FILL
            }
            val rh = ht * 0.6f
            path.reset()
            path.moveTo(x - wd * 0.07f, baseY - ht)
            path.lineTo(x + wd * 0.5f, baseY - ht - rh)
            path.lineTo(x + wd * 1.07f, baseY - ht)
            path.close()
            p.color = roof
            cv.drawPath(path, p)
            p.color = pc("#6B4A3A")
            cv.drawRect(x + wd * 0.70f, baseY - ht - rh * 0.95f, x + wd * 0.80f, baseY - ht - rh * 0.30f, p)
            p.color = pc("#F4F8FF")
            cv.drawRect(x + wd * 0.69f, baseY - ht - rh * 1.0f, x + wd * 0.81f, baseY - ht - rh * 0.93f, p)
            smokeL.add(x + wd * 0.75f)
            smokeL.add(baseY - ht - rh * 1.0f)
            p.style = Paint.Style.STROKE
            p.strokeWidth = ht * 0.16f
            p.strokeCap = Paint.Cap.ROUND
            p.color = pc("#F4F8FF")
            cv.drawLine(x - wd * 0.07f, baseY - ht, x + wd * 0.5f, baseY - ht - rh, p)
            cv.drawLine(x + wd * 0.5f, baseY - ht - rh, x + wd * 1.07f, baseY - ht, p)
            p.style = Paint.Style.FILL
            p.strokeCap = Paint.Cap.BUTT
            p.color = pc("#5A3A24")
            cv.drawRect(x + wd * 0.44f, baseY - ht * 0.55f, x + wd * 0.58f, baseY, p)
            p.color = pc("#2F3B55")
            val wy1 = baseY - ht * 0.80f
            val wy2 = baseY - ht * 0.42f
            cv.drawRect(x + wd * 0.10f, wy1, x + wd * 0.32f, wy2, p)
            cv.drawRect(x + wd * 0.70f, wy1, x + wd * 0.90f, wy2, p)
            winL.add(x + wd * 0.10f); winL.add(wy1); winL.add(x + wd * 0.32f); winL.add(wy2)
            winL.add(x + wd * 0.70f); winL.add(wy1); winL.add(x + wd * 0.90f); winL.add(wy2)
            lampL.add(x + wd * 0.64f)
            lampL.add(baseY - ht * 0.50f)
            lampL.add(ht * 0.06f)
        }

        private fun sLamp(cv: Canvas, p: Paint, x: Float, baseY: Float, hgt: Float) {
            p.style = Paint.Style.FILL
            p.color = pc("#2A2F3A")
            cv.drawRect(x - hgt * 0.02f, baseY - hgt, x + hgt * 0.02f, baseY, p)
            cv.drawRect(x - hgt * 0.07f, baseY - hgt - hgt * 0.02f, x + hgt * 0.07f, baseY - hgt + hgt * 0.02f, p)
            lampL.add(x)
            lampL.add(baseY - hgt - hgt * 0.06f)
            lampL.add(hgt * 0.05f)
        }

        private fun sStar(cv: Canvas, p: Paint, cx: Float, cy: Float, r: Float) {
            path.reset()
            for (k in 0 until 10) {
                val ang = (-90f + k * 36f) * 0.0174533f
                val rr = if (k % 2 == 0) r else r * 0.45f
                val px = cx + cos(ang) * rr
                val py = cy + sin(ang) * rr
                if (k == 0) path.moveTo(px, py) else path.lineTo(px, py)
            }
            path.close()
            p.style = Paint.Style.FILL
            p.color = pc("#FFD166")
            cv.drawPath(path, p)
        }

        private fun sGift(cv: Canvas, p: Paint, x: Float, baseY: Float, sz: Float, body: Int, rib: Int) {
            p.style = Paint.Style.FILL
            p.color = body
            cv.drawRect(x - sz / 2f, baseY - sz, x + sz / 2f, baseY, p)
            p.color = rib
            cv.drawRect(x - sz * 0.09f, baseY - sz, x + sz * 0.09f, baseY, p)
            cv.drawRect(x - sz / 2f, baseY - sz * 0.58f, x + sz / 2f, baseY - sz * 0.42f, p)
            cv.drawCircle(x - sz * 0.16f, baseY - sz * 1.07f, sz * 0.15f, p)
            cv.drawCircle(x + sz * 0.16f, baseY - sz * 1.07f, sz * 0.15f, p)
        }

        private fun buildScene() {
            sceneBmp = null
            builtScene = sceneIdx
            builtW = w
            builtH = h
            winL.clear()
            lampL.clear()
            smokeL.clear()
            treeL.clear()
            winRects = FloatArray(0)
            lampPts = FloatArray(0)
            smokePts = FloatArray(0)
            treeLights = FloatArray(0)
            if (sceneIdx <= 0 || w == 0 || h == 0) return
            val bmp = try {
                Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            } catch (e: Throwable) {
                return
            }
            val cv = Canvas(bmp)
            val p = Paint(Paint.ANTI_ALIAS_FLAG)
            val hf = h.toFloat()
            val wf = w.toFloat()
            val rnd = Random(sceneIdx * 31 + 7)
            val snow1 = pc("#DCE8F7")
            val snow2 = pc("#E8F0FB")
            val snow3 = pc("#F4F8FF")
            val pineFar = pc("#3F7561")
            val pineMid = pc("#2C5E4A")
            val pineNear = pc("#1E4D3A")
            val capCol = pc("#F4F8FF")
            when (sceneIdx) {
                1 -> {
                    sMountains(cv, p, hf * 0.50f, hf * 0.16f, pc("#A9B9D6"), capCol, 11)
                    sMountains(cv, p, hf * 0.55f, hf * 0.10f, pc("#8FA3C7"), capCol, 12)
                    sHill(cv, p, hf * 0.58f, hf * 0.015f, snow1, 13)
                    var x = wf * 0.02f
                    var k = 0
                    while (x < wf) {
                        sPine(cv, p, x, hf * 0.61f + (k % 3) * hf * 0.004f, hf * (0.07f + 0.03f * rnd.nextFloat()), pineFar, capCol)
                        x += wf * (0.05f + 0.04f * rnd.nextFloat())
                        k++
                    }
                    sHill(cv, p, hf * 0.68f, hf * 0.02f, snow2, 14)
                    x = 0f
                    while (x < wf) {
                        sPine(cv, p, x, hf * 0.74f, hf * (0.10f + 0.05f * rnd.nextFloat()), pineMid, capCol)
                        x += wf * (0.08f + 0.06f * rnd.nextFloat())
                    }
                    sHill(cv, p, hf * 0.80f, hf * 0.02f, snow3, 15)
                    sPine(cv, p, wf * 0.07f, hf * 0.88f, hf * 0.30f, pineNear, capCol)
                    sPine(cv, p, wf * 0.94f, hf * 0.87f, hf * 0.26f, pineNear, capCol)
                    sPine(cv, p, wf * 0.22f, hf * 0.86f, hf * 0.14f, pineNear, capCol)
                    sPine(cv, p, wf * 0.80f, hf * 0.86f, hf * 0.16f, pineNear, capCol)
                }
                2 -> {
                    sMountains(cv, p, hf * 0.52f, hf * 0.20f, pc("#A9B9D6"), capCol, 21)
                    sHill(cv, p, hf * 0.60f, hf * 0.012f, snow1, 22)
                    var x = wf * 0.02f
                    while (x < wf * 0.40f) {
                        sPine(cv, p, x, hf * 0.63f, hf * (0.07f + 0.03f * rnd.nextFloat()), pineFar, capCol)
                        x += wf * (0.05f + 0.04f * rnd.nextFloat())
                    }
                    sPine(cv, p, wf * 0.96f, hf * 0.64f, hf * 0.09f, pineFar, capCol)
                    sHill(cv, p, hf * 0.70f, hf * 0.015f, snow2, 23)
                    sPine(cv, p, wf * 0.10f, hf * 0.76f, hf * 0.15f, pineMid, capCol)
                    sPine(cv, p, wf * 0.24f, hf * 0.75f, hf * 0.12f, pineMid, capCol)
                    sHouse(cv, p, wf * 0.38f, hf * 0.745f, wf * 0.46f, hf * 0.085f, pc("#8A5A36"), pc("#4B3524"), true)
                    sPine(cv, p, wf * 0.92f, hf * 0.78f, hf * 0.17f, pineMid, capCol)
                    sHill(cv, p, hf * 0.80f, hf * 0.012f, snow3, 24)
                    sPine(cv, p, wf * 0.07f, hf * 0.89f, hf * 0.30f, pineNear, capCol)
                    sPine(cv, p, wf * 0.95f, hf * 0.88f, hf * 0.24f, pineNear, capCol)
                    p.color = pc("#6B4A2B")
                    var fx = wf * 0.30f
                    while (fx < wf * 0.86f) {
                        cv.drawRect(fx, hf * 0.775f, fx + wf * 0.008f, hf * 0.80f, p)
                        fx += wf * 0.06f
                    }
                    cv.drawRect(wf * 0.30f, hf * 0.783f, wf * 0.86f, hf * 0.788f, p)
                }
                3 -> {
                    sMountains(cv, p, hf * 0.50f, hf * 0.15f, pc("#A9B9D6"), capCol, 31)
                    sMountains(cv, p, hf * 0.54f, hf * 0.09f, pc("#8FA3C7"), capCol, 32)
                    sHill(cv, p, hf * 0.58f, hf * 0.012f, snow1, 33)
                    sHouse(cv, p, wf * 0.03f, hf * 0.66f, wf * 0.22f, hf * 0.05f, pc("#D9C6A3"), pc("#7A4A3A"), false)
                    sHouse(cv, p, wf * 0.40f, hf * 0.665f, wf * 0.24f, hf * 0.055f, pc("#B8C7D9"), pc("#4A5A78"), false)
                    sHouse(cv, p, wf * 0.74f, hf * 0.66f, wf * 0.22f, hf * 0.05f, pc("#E0B88A"), pc("#6B3F36"), false)
                    sHill(cv, p, hf * 0.70f, hf * 0.012f, snow2, 34)
                    sPine(cv, p, wf * 0.30f, hf * 0.72f, hf * 0.11f, pineMid, capCol)
                    sPine(cv, p, wf * 0.69f, hf * 0.72f, hf * 0.10f, pineMid, capCol)
                    sHouse(cv, p, wf * 0.10f, hf * 0.775f, wf * 0.30f, hf * 0.07f, pc("#C9593F"), pc("#4B3A33"), false)
                    sHouse(cv, p, wf * 0.55f, hf * 0.78f, wf * 0.32f, hf * 0.075f, pc("#E8D9B8"), pc("#8C3B2F"), false)
                    sLamp(cv, p, wf * 0.46f, hf * 0.79f, hf * 0.085f)
                    sLamp(cv, p, wf * 0.93f, hf * 0.80f, hf * 0.09f)
                    sHill(cv, p, hf * 0.83f, hf * 0.012f, snow3, 35)
                    sPine(cv, p, wf * 0.05f, hf * 0.92f, hf * 0.26f, pineNear, capCol)
                    sPine(cv, p, wf * 0.96f, hf * 0.92f, hf * 0.22f, pineNear, capCol)
                }
                4 -> {
                    sMountains(cv, p, hf * 0.50f, hf * 0.22f, pc("#9FB2D3"), capCol, 41)
                    sMountains(cv, p, hf * 0.55f, hf * 0.12f, pc("#8196BC"), capCol, 42)
                    sHill(cv, p, hf * 0.58f, hf * 0.012f, snow1, 43)
                    val ly = hf * 0.665f
                    val lrx = wf * 0.47f
                    val lry = hf * 0.065f
                    p.shader = LinearGradient(0f, ly - lry, 0f, ly + lry, pc("#D5E8F6"), pc("#9CC3E0"), Shader.TileMode.CLAMP)
                    p.style = Paint.Style.FILL
                    rect.set(wf * 0.5f - lrx, ly - lry, wf * 0.5f + lrx, ly + lry)
                    cv.drawOval(rect, p)
                    p.shader = null
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = hf * 0.004f
                    p.color = pc("#F4F8FF")
                    cv.drawOval(rect, p)
                    p.strokeWidth = hf * 0.0015f
                    p.color = Color.argb(110, 255, 255, 255)
                    for (k in 0 until 7) {
                        val sx = wf * (0.2f + 0.6f * rnd.nextFloat())
                        val sy = ly + (rnd.nextFloat() - 0.5f) * lry * 1.2f
                        cv.drawLine(sx, sy, sx + wf * (0.04f + 0.06f * rnd.nextFloat()), sy - hf * 0.003f, p)
                    }
                    p.style = Paint.Style.FILL
                    var x = wf * 0.02f
                    while (x < wf * 0.22f) {
                        sPine(cv, p, x, hf * 0.70f, hf * (0.08f + 0.04f * rnd.nextFloat()), pineMid, capCol)
                        x += wf * (0.05f + 0.03f * rnd.nextFloat())
                    }
                    x = wf * 0.78f
                    while (x < wf) {
                        sPine(cv, p, x, hf * 0.70f, hf * (0.08f + 0.04f * rnd.nextFloat()), pineMid, capCol)
                        x += wf * (0.05f + 0.03f * rnd.nextFloat())
                    }
                    sHill(cv, p, hf * 0.81f, hf * 0.015f, snow3, 44)
                    sPine(cv, p, wf * 0.06f, hf * 0.90f, hf * 0.28f, pineNear, capCol)
                    sPine(cv, p, wf * 0.94f, hf * 0.90f, hf * 0.24f, pineNear, capCol)
                }
                5 -> {
                    sMountains(cv, p, hf * 0.50f, hf * 0.14f, pc("#A9B9D6"), capCol, 51)
                    sHill(cv, p, hf * 0.58f, hf * 0.012f, snow1, 52)
                    var x = wf * 0.02f
                    while (x < wf) {
                        sPine(cv, p, x, hf * 0.62f, hf * (0.07f + 0.03f * rnd.nextFloat()), pineFar, capCol)
                        x += wf * (0.05f + 0.04f * rnd.nextFloat())
                    }
                    sHill(cv, p, hf * 0.70f, hf * 0.015f, snow2, 53)
                    sPine(cv, p, wf * 0.08f, hf * 0.78f, hf * 0.17f, pineMid, capCol)
                    sPine(cv, p, wf * 0.92f, hf * 0.78f, hf * 0.17f, pineMid, capCol)
                    sHill(cv, p, hf * 0.80f, hf * 0.012f, snow3, 54)
                    // grand sapin de Noel illumine
                    val tx = wf * 0.5f
                    val tb = hf * 0.86f
                    val th = hf * 0.40f
                    p.style = Paint.Style.FILL
                    p.color = pc("#5A3A24")
                    cv.drawRect(tx - th * 0.04f, tb - th * 0.10f, tx + th * 0.04f, tb, p)
                    val twList = FloatArray(5)
                    val tyList = FloatArray(5)
                    for (i in 0 until 5) {
                        val ty = tb - th * 0.08f - i * th * 0.17f
                        val tw = th * 0.34f * (1f - i * 0.17f)
                        twList[i] = tw
                        tyList[i] = ty
                        path.reset()
                        path.moveTo(tx, ty - th * 0.30f)
                        path.lineTo(tx - tw, ty)
                        path.lineTo(tx + tw, ty)
                        path.close()
                        p.color = if (i % 2 == 0) pc("#1D6B3C") else pc("#24803F")
                        cv.drawPath(path, p)
                        p.color = capCol
                        cv.drawCircle(tx - tw, ty, th * 0.012f, p)
                        cv.drawCircle(tx + tw, ty, th * 0.012f, p)
                    }
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = th * 0.012f
                    p.strokeCap = Paint.Cap.ROUND
                    p.color = pc("#F2C14E")
                    for (i in 0 until 5) {
                        path.reset()
                        path.moveTo(tx - twList[i] * 0.85f, tyList[i] - th * 0.02f)
                        path.quadTo(tx, tyList[i] + th * 0.05f, tx + twList[i] * 0.85f, tyList[i] - th * 0.02f)
                        cv.drawPath(path, p)
                    }
                    p.style = Paint.Style.FILL
                    p.strokeCap = Paint.Cap.BUTT
                    val orn = intArrayOf(pc("#D62F3A"), pc("#F2C14E"), pc("#3C8DDE"), pc("#F4F8FF"))
                    for (k in 0 until 18) {
                        val i = rnd.nextInt(5)
                        val ox = tx + (rnd.nextFloat() * 2f - 1f) * twList[i] * 0.7f
                        val oy = tyList[i] - rnd.nextFloat() * th * 0.12f
                        p.color = orn[k % orn.size]
                        cv.drawCircle(ox, oy, th * 0.015f, p)
                    }
                    for (k in 0 until 30) {
                        val i = rnd.nextInt(5)
                        treeL.add(tx + (rnd.nextFloat() * 2f - 1f) * twList[i] * 0.75f)
                        treeL.add(tyList[i] - rnd.nextFloat() * th * 0.12f)
                        treeL.add((k % 4).toFloat())
                    }
                    sStar(cv, p, tx, tb - th * 1.0f, th * 0.045f)
                    lampL.add(tx)
                    lampL.add(tb - th * 1.0f)
                    lampL.add(th * 0.03f)
                    sGift(cv, p, tx - th * 0.22f, tb + th * 0.005f, th * 0.09f, pc("#D62F3A"), pc("#FFD166"))
                    sGift(cv, p, tx + th * 0.16f, tb + th * 0.005f, th * 0.075f, pc("#2E9E5B"), pc("#F4F8FF"))
                    sGift(cv, p, tx + th * 0.30f, tb + th * 0.005f, th * 0.055f, pc("#3C8DDE"), pc("#FFD166"))
                    sGift(cv, p, tx - th * 0.09f, tb + th * 0.005f, th * 0.06f, pc("#F2B134"), pc("#D62F3A"))
                    sPine(cv, p, wf * 0.05f, hf * 0.92f, hf * 0.24f, pineNear, capCol)
                    sPine(cv, p, wf * 0.96f, hf * 0.92f, hf * 0.22f, pineNear, capCol)
                }
                6 -> {
                    sMountains(cv, p, hf * 0.51f, hf * 0.21f, pineFar, capCol, 61)
                    sMountains(cv, p, hf * 0.57f, hf * 0.11f, pineMid, capCol, 62)
                    sHill(cv, p, hf * 0.68f, hf * 0.014f, snow1, 63)
                    var x = wf * 0.02f
                    while (x < wf) {
                        sPine(cv, p, x, hf * 0.74f, hf * (0.08f + 0.03f * rnd.nextFloat()), pineMid, capCol)
                        x += wf * (0.06f + 0.04f * rnd.nextFloat())
                    }
                    sHill(cv, p, hf * 0.84f, hf * 0.016f, snow3, 64)
                    sPine(cv, p, wf * 0.08f, hf * 0.94f, hf * 0.28f, pineNear, capCol)
                    sPine(cv, p, wf * 0.92f, hf * 0.93f, hf * 0.25f, pineNear, capCol)
                }
                else -> {
                    sMountains(cv, p, hf * 0.52f, hf * 0.17f, pineFar, capCol, 71)
                    sHill(cv, p, hf * 0.65f, hf * 0.014f, snow1, 72)
                    sPine(cv, p, wf * 0.04f, hf * 0.80f, hf * 0.24f, pineNear, capCol)
                    sHouse(cv, p, wf * 0.12f, hf * 0.81f, wf * 0.22f, hf * 0.09f, cBody, cBodyDark, true)
                    sHouse(cv, p, wf * 0.40f, hf * 0.82f, wf * 0.24f, hf * 0.11f, cBody, cBodyDark, true)
                    sHouse(cv, p, wf * 0.70f, hf * 0.81f, wf * 0.22f, hf * 0.09f, cBody, cBodyDark, true)
                    sLamp(cv, p, wf * 0.36f, hf * 0.81f, hf * 0.10f)
                    sLamp(cv, p, wf * 0.65f, hf * 0.82f, hf * 0.10f)
                    sHill(cv, p, hf * 0.88f, hf * 0.015f, snow3, 73)
                    sPine(cv, p, wf * 0.94f, hf * 0.94f, hf * 0.27f, pineNear, capCol)
                }
            }
            sceneBmp = bmp
            winRects = winL.toFloatArray()
            lampPts = lampL.toFloatArray()
            smokePts = smokeL.toFloatArray()
            treeLights = treeL.toFloatArray()
        }

        private fun drawSunMoon(c: Canvas) {
            val hrn = hourNow
            val horizon = h * 0.52f
            val rr = 26f * d
            if (hrn >= 5.8f && hrn <= 18.8f) {
                val fr = ((hrn - 5.8f) / 13f).coerceIn(0f, 1f)
                val sx = w * (0.1f + 0.8f * fr)
                val sy = horizon - sin(fr * 3.14159f) * h * 0.30f
                val low = 1f - sin(fr * 3.14159f)
                val sc = lerpColor(cSunHigh, cSunLow, low * low)
                paint.color = withAlpha(sc, 22)
                c.drawCircle(sx, sy, rr * 6f, paint)
                paint.color = withAlpha(sc, 40)
                c.drawCircle(sx, sy, rr * 3.6f, paint)
                paint.color = withAlpha(sc, 80)
                c.drawCircle(sx, sy, rr * 2f, paint)
                paint.color = sc
                c.drawCircle(sx, sy, rr, paint)
            }
            if (hrn >= 18f || hrn <= 6.5f) {
                val mh = if (hrn >= 18f) hrn - 18f else hrn + 6f
                val fr = (mh / 12.5f).coerceIn(0f, 1f)
                val mx = w * (0.1f + 0.8f * fr)
                val my = horizon - sin(fr * 3.14159f) * h * 0.30f
                val mr = rr * 0.98f
                drawRealisticMoon(c, mx, my, mr)
            }
        }

        private fun ensureMoonSprite(): Bitmap {
            moonSpriteBmp?.let { if (!it.isRecycled) return it }
            val size = 256
            val cx = size * 0.5f
            val cy = size * 0.5f
            val mr = size / 7.6f
            val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
            val mc = Canvas(bmp)
            val mp = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

            // 1. Wide atmospheric winter moonlight halo
            mp.shader = RadialGradient(
                cx, cy, size * 0.49f,
                intArrayOf(
                    Color.argb(122, 255, 248, 224),
                    Color.argb(56, 218, 232, 255),
                    Color.argb(20, 176, 206, 248),
                    Color.argb(0, 160, 195, 242)
                ),
                floatArrayOf(0f, 0.25f, 0.52f, 1f),
                Shader.TileMode.CLAMP
            )
            mc.drawCircle(cx, cy, size * 0.49f, mp)

            // Faint icy corona ring
            mp.shader = RadialGradient(
                cx, cy, mr * 2.75f,
                intArrayOf(
                    Color.argb(0, 205, 228, 255),
                    Color.argb(19, 220, 235, 255),
                    Color.argb(0, 205, 228, 255)
                ),
                floatArrayOf(0.68f, 0.85f, 1f),
                Shader.TileMode.CLAMP
            )
            mc.drawCircle(cx, cy, mr * 2.75f, mp)
            mp.shader = null

            // 2. Spherical lunar body clipped to disc
            mc.save()
            val clipP = Path()
            clipP.addCircle(cx, cy, mr, Path.Direction.CW)
            mc.clipPath(clipP)

            mp.shader = RadialGradient(
                cx - mr * 0.26f, cy - mr * 0.24f, mr * 1.18f,
                intArrayOf(
                    Color.rgb(255, 253, 246),
                    Color.rgb(242, 238, 223),
                    Color.rgb(213, 216, 223),
                    Color.rgb(170, 178, 194),
                    Color.rgb(132, 143, 166)
                ),
                floatArrayOf(0f, 0.36f, 0.70f, 0.90f, 1f),
                Shader.TileMode.CLAMP
            )
            mc.drawRect(cx - mr, cy - mr, cx + mr, cy + mr, mp)
            mp.shader = null

            // 3. Recognizable organic lunar maria (basalt plains)
            val maria = arrayOf(
                floatArrayOf(-0.44f, -0.10f, 0.36f, 0.26f),
                floatArrayOf(-0.22f, -0.32f, 0.30f, 0.24f),
                floatArrayOf(0.18f, -0.28f, 0.20f, 0.22f),
                floatArrayOf(0.34f, -0.02f, 0.24f, 0.22f),
                floatArrayOf(0.58f, -0.16f, 0.14f, 0.18f),
                floatArrayOf(0.44f, 0.22f, 0.18f, 0.16f),
                floatArrayOf(-0.14f, 0.22f, 0.22f, 0.20f),
                floatArrayOf(-0.36f, 0.18f, 0.16f, 0.15f)
            )
            for (m in maria) {
                val lx = cx + m[0] * mr
                val ly = cy + m[1] * mr
                val lr = m[2] * mr
                val ma = m[3]
                mp.shader = RadialGradient(
                    lx, ly, lr,
                    intArrayOf(
                        Color.argb((ma * 1.45f * 255f).toInt().coerceIn(0, 255), 102, 112, 130),
                        Color.argb((ma * 0.9f * 255f).toInt().coerceIn(0, 255), 116, 126, 142),
                        Color.argb(0, 130, 140, 155)
                    ),
                    floatArrayOf(0.1f, 0.65f, 1f),
                    Shader.TileMode.CLAMP
                )
                mc.drawCircle(lx, ly, lr, mp)
            }
            mp.shader = null

            // Fine organic highland/regolith mottling (deterministic)
            var seed = 4219L
            fun rng(): Float {
                seed = (seed * 16807L) % 2147483647L
                return (seed - 1L).toFloat() / 2147483646f
            }
            for (i in 0 until 65) {
                val ang = rng() * (PI.toFloat() * 2f)
                val rad = sqrt(rng()) * mr * 0.92f
                val px = cx + cos(ang) * rad
                val py = cy + sin(ang) * rad
                val pr = (0.02f + rng() * 0.065f) * mr
                val dark = rng() > 0.42f
                mp.color = if (dark) Color.argb(26, 98, 108, 126) else Color.argb(28, 255, 252, 240)
                mc.drawCircle(px, py, pr, mp)
            }

            // 4. Delicate bright Tycho ejecta ray system
            val tx = cx - 0.10f * mr
            val ty = cy + 0.62f * mr
            mp.style = Paint.Style.STROKE
            mp.strokeWidth = max(0.7f, mr * 0.022f)
            mp.color = Color.argb(46, 255, 254, 244)
            for (r in 0 until 9) {
                val ang = -PI.toFloat() * 0.92f + r * 0.34f
                val rLen = (0.38f + (r % 3) * 0.24f) * mr
                mc.drawLine(tx, ty, tx + cos(ang) * rLen, ty + sin(ang) * rLen, mp)
            }

            // 5. Realistic sunlit craters (shadowed bowl + bright sunlit rim + central peaks)
            val craters = arrayOf(
                floatArrayOf(-0.10f, 0.62f, 0.068f),
                floatArrayOf(-0.31f, -0.02f, 0.058f),
                floatArrayOf(-0.50f, -0.04f, 0.038f),
                floatArrayOf(0.06f, -0.46f, 0.044f),
                floatArrayOf(0.24f, 0.18f, 0.040f),
                floatArrayOf(-0.18f, -0.18f, 0.034f),
                floatArrayOf(0.32f, 0.42f, 0.032f),
                floatArrayOf(-0.42f, 0.36f, 0.036f),
                floatArrayOf(0.02f, 0.04f, 0.028f),
                floatArrayOf(-0.06f, -0.58f, 0.030f)
            )
            val cRect = RectF()
            for (cr in craters) {
                val x0 = cx + cr[0] * mr
                val y0 = cy + cr[1] * mr
                val r0 = cr[2] * mr
                mp.style = Paint.Style.STROKE
                mp.strokeWidth = max(0.6f, r0 * 0.24f)
                mp.color = Color.argb(108, 255, 254, 242)
                cRect.set(x0 + r0 * 0.08f - r0, y0 + r0 * 0.08f - r0, x0 + r0 * 0.08f + r0, y0 + r0 * 0.08f + r0)
                mc.drawArc(cRect, 130f, 180f, false, mp)
                mp.style = Paint.Style.FILL
                mp.color = Color.argb(72, 92, 102, 122)
                mc.drawCircle(x0 - r0 * 0.06f, y0 - r0 * 0.06f, r0 * 0.88f, mp)
                if (cr[2] >= 0.055f) {
                    mp.color = Color.argb(140, 255, 253, 242)
                    mc.drawCircle(x0, y0, r0 * 0.25f, mp)
                }
            }

            // Subtle cool-blue earthshine shading on bottom-right limb
            mp.style = Paint.Style.FILL
            mp.shader = LinearGradient(
                cx - mr * 0.9f, cy - mr * 0.9f, cx + mr, cy + mr,
                intArrayOf(
                    Color.argb(16, 255, 255, 245),
                    Color.argb(0, 20, 30, 56),
                    Color.argb(72, 26, 40, 74)
                ),
                floatArrayOf(0f, 0.65f, 1f),
                Shader.TileMode.CLAMP
            )
            mc.drawRect(cx - mr, cy - mr, cx + mr, cy + mr, mp)
            mp.shader = null
            mc.restore()

            // Soft silver-ivory outer rim kiss
            mp.style = Paint.Style.STROKE
            mp.strokeWidth = 1.2f
            mp.color = Color.argb(90, 255, 252, 235)
            mc.drawCircle(cx, cy, mr, mp)

            moonSpriteBmp = bmp
            return bmp
        }

        private fun drawRealisticMoon(c: Canvas, mx: Float, my: Float, mr: Float) {
            val bmp = ensureMoonSprite()
            val sprSz = mr * 7.6f
            rect.set(mx - sprSz * 0.5f, my - sprSz * 0.5f, mx + sprSz * 0.5f, my + sprSz * 0.5f)
            glowBmpPaint.alpha = 255
            c.drawBitmap(bmp, null, rect, glowBmpPaint)

            // Subtle living cloud wisps drifting slowly across the moon face
            c.save()
            path.reset()
            path.addCircle(mx, my, mr * 0.99f, Path.Direction.CW)
            c.clipPath(path)
            paint.style = Paint.Style.FILL
            for (wi in 0..1) {
                val drift = (((t * (0.018f + wi * 0.008f) + wi * 0.53f) % 1f) * 2.8f - 1.4f) * mr
                val wy = my + (if (wi == 0) -0.22f else 0.28f) * mr
                val rx = mr * (0.58f + wi * 0.12f)
                val ry = mr * (0.12f + wi * 0.03f)
                paint.color = Color.argb(if (wi == 0) 20 else 30, 22, 34, 62)
                c.save()
                c.translate(mx + drift, wy)
                c.rotate(-4.6f)
                rect.set(-rx, -ry, rx, ry)
                c.drawOval(rect, paint)
                c.restore()
            }
            c.restore()
        }

        private fun drawSceneLights(c: Canvas) {
            val lv = nightF.coerceIn(0f, 1f)
            val si = sceneIdx
            val wf = w.toFloat()
            val hf = h.toFloat()
            val glowBmp = softGoldGlowBmp
            paint.colorFilter = null

            // 1. Drifting valley snow-mist ribbons across winter scenes
            val mistBaseY = when (si) {
                4 -> hf * 0.655f
                6 -> hf * 0.62f
                1 -> hf * 0.63f
                else -> hf * 0.59f
            }
            val mistCount = if (si == 4 || si == 1 || si == 6) 3 else 2
            val mistR = if (lv > 0.45f) 176 else 236
            val mistG = if (lv > 0.45f) 206 else 244
            val mistB = if (lv > 0.45f) 242 else 255
            paint.style = Paint.Style.FILL
            for (m in 0 until mistCount) {
                val speed = (6f + m * 2.5f) * d + snowGust * 0.45f
                val rw = wf * (0.42f + (m % 2) * 0.16f)
                val rh = (if (si == 4) 14f else 18f + m * 5f) * d
                val rawX = t * speed + m * wf * 0.47f
                val span = wf + rw
                val mx = ((rawX % span) + span) % span - rw * 0.5f
                val my = mistBaseY + (m - 1) * 18f * d + sin(t * 0.35f + m * 1.9f) * 5f * d
                val ma = (if (si == 4) 0.085f else 0.055f) * (0.65f + 0.35f * sin(t * 0.5f + m))
                paint.color = Color.argb((ma * 255f).toInt().coerceIn(0, 255), mistR, mistG, mistB)
                rect.set(mx - rw * 0.5f, my - rh * 0.5f, mx + rw * 0.5f, my + rh * 0.5f)
                c.drawOval(rect, paint)
            }

            // 2. Frozen lake (scene 4): aurora reflections, shimmer streaks, diagonal gleam, glints
            if (si == 4) {
                val ly = hf * 0.665f
                val lrx = wf * 0.47f
                val lry = hf * 0.065f
                c.save()
                path.reset()
                rect.set(wf * 0.5f - max(1f, lrx - 2f * d), ly - max(1f, lry - 1.5f * d), wf * 0.5f + max(1f, lrx - 2f * d), ly + max(1f, lry - 1.5f * d))
                path.addOval(rect, Path.Direction.CW)
                c.clipPath(path)

                if (auroraOn && lv > 0.12f) {
                    val ac = auroraCrestRgb(auroraColor)
                    val aa = ((lv - 0.12f) / 0.6f).coerceIn(0f, 1f) * (0.14f + 0.08f * sin(t * 0.7f))
                    for (b in 0..2) {
                        val bx = wf * (0.3f + 0.2f * b) + sin(t * 0.45f + b * 2.1f) * wf * 0.06f
                        val by = ly + (b - 1) * lry * 0.38f
                        val ba = aa * (0.65f + 0.35f * sin(t * 1.1f + b))
                        paint.color = withAlpha(ac, (ba * 255f).toInt().coerceIn(0, 255))
                        rect.set(bx - lrx * 0.38f, by - lry * 0.42f, bx + lrx * 0.38f, by + lry * 0.42f)
                        c.drawOval(rect, paint)
                    }
                }

                val gR = if (lv > 0.45f) 220 else 255
                val gG = if (lv > 0.45f) 238 else 252
                val gB = if (lv > 0.45f) 255 else 240
                for (g in 0..8) {
                    val seed = g * 1.73f + 0.5f
                    val gx = wf * (0.16f + ((seed * 0.37f) % 0.68f)) + sin(t * 0.6f + seed) * 14f * d
                    val gy = ly + sin(seed * 3.1f) * lry * 0.68f
                    val gw = (16f + (g % 3) * 12f) * d * (0.85f + 0.25f * sin(t * 1.8f + g))
                    val sq = 0.5f + 0.5f * sin(t * 2.4f + g * 2.2f)
                    val ga = (0.14f + 0.24f * sq * sq) * (0.65f + 0.35f * lv)
                    paint.color = Color.argb((ga * 255f).toInt().coerceIn(0, 255), gR, gG, gB)
                    rect.set(gx - gw * 0.5f, gy - 0.9f * d, gx + gw * 0.5f, gy + 0.9f * d)
                    c.drawRect(rect, paint)
                }

                val sweep = (t * 0.14f) % 1.4f - 0.2f
                val sx = wf * 0.5f - lrx + sweep * lrx * 2f
                paint.color = Color.argb(((0.07f + 0.05f * lv) * 255f).toInt().coerceIn(0, 255), 255, 255, 255)
                path.reset()
                path.moveTo(sx - 18f * d, ly - lry)
                path.lineTo(sx + 10f * d, ly - lry)
                path.lineTo(sx - 12f * d, ly + lry)
                path.lineTo(sx - 40f * d, ly + lry)
                path.close()
                c.drawPath(path, paint)

                for (k in 0..5) {
                    val sRaw = sin(t * (2.6f + k * 0.35f) + k * 2.7f).coerceAtLeast(0f)
                    val tw = sRaw * sRaw * sRaw * sRaw * sRaw * sRaw
                    if (tw > 0.08f) {
                        val px = wf * (0.2f + ((k * 0.173f) % 0.6f))
                        val py = ly + cos(k * 2.3f) * lry * 0.55f
                        paint.color = Color.argb((tw * 230f).toInt().coerceIn(0, 255), 255, 255, 255)
                        c.drawCircle(px, py, (1.2f + tw * 1.4f) * d, paint)
                    }
                }
                c.restore()
            }

            // 3. Festive swaying garlands on Village (3) and Christmas Market (7)
            if (si == 3 || si == 7) {
                val spans = if (si == 7) {
                    arrayOf(
                        floatArrayOf(0.34f, 0.72f, 0.40f, 0.71f),
                        floatArrayOf(0.64f, 0.71f, 0.70f, 0.72f),
                        floatArrayOf(0.12f, 0.72f, 0.36f, 0.715f),
                        floatArrayOf(0.65f, 0.72f, 0.92f, 0.72f)
                    )
                } else {
                    arrayOf(
                        floatArrayOf(0.40f, 0.705f, 0.46f, 0.705f),
                        floatArrayOf(0.46f, 0.705f, 0.55f, 0.705f),
                        floatArrayOf(0.87f, 0.705f, 0.93f, 0.71f)
                    )
                }
                val sway = sin(t * 1.55f) * (2.2f * d + abs(snowGust) * 0.12f)
                val bulbs = if (si == 7) 7 else 5
                for (spIdx in spans.indices) {
                    val sp = spans[spIdx]
                    val x0 = wf * sp[0]
                    val y0 = hf * sp[1]
                    val x1 = wf * sp[2]
                    val y1 = hf * sp[3]
                    val cx = (x0 + x1) * 0.5f + sway * 0.45f
                    val cy = (y0 + y1) * 0.5f + (if (si == 7) 14f else 10f) * d + abs(sway) * 0.25f
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.9f, d)
                    paint.color = Color.argb(((0.55f + 0.2f * lv) * 255f).toInt().coerceIn(0, 255), 38, 42, 48)
                    path.reset()
                    path.moveTo(x0, y0)
                    path.quadTo(cx, cy, x1, y1)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    for (b in 1..bulbs) {
                        val u = b.toFloat() / (bulbs + 1).toFloat()
                        val inv = 1f - u
                        val bx = inv * inv * x0 + 2f * inv * u * cx + u * u * x1
                        val by = inv * inv * y0 + 2f * inv * u * cy + u * u * y1
                        val col = treeColors[(b + spIdx * 2) % treeColors.size]
                        val tw = 0.55f + 0.45f * sin(t * 3.4f + b * 1.3f + spIdx * 2.1f)
                        val ba = (0.3f + 0.7f * lv) * (0.55f + 0.45f * tw)
                        if (glowBmp != null && lv > 0.15f) {
                            bgPaint.alpha = (ba * 0.26f * 255f).toInt().coerceIn(0, 255)
                            val gr = 9f * d
                            rect.set(bx - gr, by - gr, bx + gr, by + gr)
                            c.drawBitmap(glowBmp, null, rect, bgPaint)
                        }
                        paint.color = withAlpha(col, (ba * 255f).toInt().coerceIn(0, 255))
                        c.drawCircle(bx, by + 1.2f * d, 1.9f * d, paint)
                    }
                }
                bgPaint.alpha = 255
            }

            // 4. Warm flickering windows + mullions + snow reflection pools
            if (lv > 0.05f) {
                var i = 0
                while (i + 3 < winRects.size) {
                    val x1 = winRects[i]
                    val y1 = winRects[i + 1]
                    val x2 = winRects[i + 2]
                    val y2 = winRects[i + 3]
                    val ww = x2 - x1
                    val wh = y2 - y1
                    val wcx = (x1 + x2) * 0.5f
                    val wcy = (y1 + y2) * 0.5f
                    val wi = i * 0.25f
                    val flick = 0.86f + 0.09f * sin(t * 5.2f + wi * 3.1f) + 0.05f * sin(t * 11.7f + wi * 1.9f)
                    val wLv = lv * flick.coerceIn(0.68f, 1.06f)
                    if (glowBmp != null) {
                        val grx = ww * 1.15f + 10f * d
                        val gry = wh * 1.05f + 10f * d
                        bgPaint.alpha = (min(0.45f, 0.28f * wLv) * 255f).toInt().coerceIn(0, 255)
                        rect.set(wcx - grx, wcy - gry * 0.85f, wcx + grx, wcy + gry * 1.15f)
                        c.drawBitmap(glowBmp, null, rect, bgPaint)
                        bgPaint.alpha = (min(0.32f, 0.16f * wLv) * 255f).toInt().coerceIn(0, 255)
                        rect.set(wcx - grx * 1.15f, y2 + wh * 0.15f, wcx + grx * 1.15f, y2 + wh * 1.45f)
                        c.drawBitmap(glowBmp, null, rect, bgPaint)
                    }
                    paint.color = Color.argb((36f * wLv).toInt().coerceIn(0, 255), 255, 200, 100)
                    rect.set(x1 - 4f * d, y1 - 4f * d, x2 + 4f * d, y2 + 4f * d)
                    c.drawRoundRect(rect, 4f * d, 4f * d, paint)
                    paint.color = Color.argb(
                        (238f * wLv).toInt().coerceIn(0, 255),
                        255,
                        (198f + 20f * flick).toInt().coerceIn(0, 255),
                        (98f + 28f * flick).toInt().coerceIn(0, 255)
                    )
                    rect.set(x1, y1, x2, y2)
                    c.drawRect(rect, paint)
                    paint.color = Color.argb((140f * lv).toInt().coerceIn(0, 255), 92, 54, 30)
                    val mw = max(0.6f, d * 0.55f)
                    c.drawRect(wcx - mw, y1, wcx + mw, y2, paint)
                    c.drawRect(x1, wcy - mw, x2, wcy + mw, paint)
                    i += 4
                }

                // 5. Lamps with cached warm radial pools & snow ground glow
                i = 0
                while (i + 2 < lampPts.size) {
                    val lx = lampPts[i]
                    val ly = lampPts[i + 1]
                    val lr = lampPts[i + 2]
                    val lLv = lv * (0.92f + 0.08f * sin(t * 3.1f + i * 1.7f))
                    if (glowBmp != null) {
                        val gr = lr * 7.2f
                        bgPaint.alpha = (min(0.62f, 0.42f * lLv) * 255f).toInt().coerceIn(0, 255)
                        rect.set(lx - gr, ly - gr, lx + gr, ly + gr)
                        c.drawBitmap(glowBmp, null, rect, bgPaint)
                        if (si != 5) {
                            bgPaint.alpha = (min(0.35f, 0.2f * lLv) * 255f).toInt().coerceIn(0, 255)
                            rect.set(lx - lr * 6.5f, ly + lr * 6f, lx + lr * 6.5f, ly + lr * 11.2f)
                            c.drawBitmap(glowBmp, null, rect, bgPaint)
                        }
                    }
                    paint.color = Color.argb((52f * lLv).toInt().coerceIn(0, 255), 255, 214, 130)
                    c.drawCircle(lx, ly, lr * 3.2f, paint)
                    paint.color = Color.argb((238f * lLv).toInt().coerceIn(0, 255), 255, 240, 182)
                    c.drawCircle(lx, ly, lr, paint)
                    i += 3
                }
                bgPaint.alpha = 255
            }

            // 6. Sapin (scene 5): breathing gift glow & twinkling star halo
            if (si == 5 && glowBmp != null) {
                val tx = wf * 0.5f
                val tb = hf * 0.86f
                val th = hf * 0.40f
                val breath = 0.86f + 0.14f * sin(t * 1.9f)
                bgPaint.alpha = ((0.12f + 0.24f * lv) * breath * 255f).toInt().coerceIn(0, 255)
                rect.set(tx - th * 0.48f, tb - th * 0.22f, tx + th * 0.48f, tb + th * 0.20f)
                c.drawBitmap(glowBmp, null, rect, bgPaint)
                bgPaint.alpha = ((0.18f + 0.34f * lv) * (0.8f + 0.2f * sin(t * 3.2f)) * 255f).toInt().coerceIn(0, 255)
                val sr = th * 0.15f
                rect.set(tx - sr, tb - th - sr, tx + sr, tb - th + sr)
                c.drawBitmap(glowBmp, null, rect, bgPaint)
                bgPaint.alpha = 255
            }

            // 7. Tree fairy lights (scene 5)
            for (j in 0 until treeLights.size / 3) {
                val tx = treeLights[j * 3]
                val ty = treeLights[j * 3 + 1]
                val col = treeColors[treeLights[j * 3 + 2].toInt() % treeColors.size]
                val tw = 0.5f + 0.5f * sin(t * 3.2f + j * 1.7f)
                val a = ((0.28f + 0.72f * lv) * (120f + 135f * tw)).toInt().coerceIn(0, 255)
                paint.color = withAlpha(col, a)
                c.drawCircle(tx, ty, (2.4f + 0.7f * tw) * d, paint)
                paint.color = withAlpha(col, (a * 0.32f).toInt())
                c.drawCircle(tx, ty, (6.0f + 1.8f * tw) * d, paint)
            }

            // 8. Wind-reactive chimney smoke with tiny warm rising embers at night
            val windPush = 16f * d + snowGust * 1.15f
            var s = 0
            while (s + 1 < smokePts.size) {
                val sx0 = smokePts[s]
                val sy0 = smokePts[s + 1]
                for (q in 0..7) {
                    val ph = (t * 0.2f + q * 0.125f + s * 0.07f) % 1f
                    val alpha = (1f - ph) * (0.28f + 0.1f * lv) * min(1f, ph * 6f)
                    val px = sx0 + ph * ph * windPush * 1.25f + sin(ph * 6.5f + q + t * 0.8f) * (3f + ph * 4f) * d
                    val py = sy0 - ph * 52f * d
                    paint.color = Color.argb((alpha * 255f).toInt().coerceIn(0, 255), 218, 226, 238)
                    c.drawCircle(px, py, (2.2f + ph * 8.2f) * d, paint)
                }
                if (lv > 0.25f) {
                    for (e in 0..1) {
                        val ep = (t * 0.42f + e * 0.48f + s * 0.19f) % 1f
                        val ea = (1f - ep) * lv * 0.85f
                        val ex = sx0 + ep * windPush * 0.9f + sin(ep * 11f + e * 3f + t * 2f) * 3.2f * d
                        val ey = sy0 - ep * 34f * d
                        paint.color = Color.argb((ea * 255f).toInt().coerceIn(0, 255), 255, 194, 98)
                        c.drawCircle(ex, ey, (1.1f - ep * 0.5f) * d, paint)
                    }
                }
                s += 2
            }

            // 9. Ambient drifting frost sparkles / winter light-dust
            val moteCount = if (si == 1 || si == 6 || si == 5) 16 else 10
            val moteCol = if (si == 6 && auroraOn && lv > 0.2f) auroraCrestRgb(auroraColor) else Color.rgb(232, 244, 255)
            for (k in 0 until moteCount) {
                val seed = k * 3.71f + si * 1.13f
                val rawF = k * 0.193f + t * (0.008f + (k % 3) * 0.004f) + snowGust * 0.0004f * t
                val mx = (((rawF % 1f) + 1f) % 1f) * wf
                val my = hf * (0.50f + 0.36f * (sin(seed * 2.1f) * 0.5f + 0.5f)) + sin(t * 0.9f + seed) * 10f * d
                val sTw = 0.5f + 0.5f * sin(t * (1.8f + (k % 4) * 0.5f) + seed)
                val tw = sTw * sTw * sTw
                if (tw > 0.15f) {
                    val ma = tw * (0.28f + 0.45f * lv)
                    paint.color = withAlpha(moteCol, (ma * 255f).toInt().coerceIn(0, 255))
                    c.drawCircle(mx, my, (1.0f + tw * 1.3f) * d, paint)
                }
            }
        }

        private fun auroraCrestRgb(idx: Int): Int = when (idx) {
            1 -> Color.rgb(110, 232, 255)
            2 -> Color.rgb(204, 152, 255)
            3 -> Color.rgb(255, 160, 206)
            4 -> Color.rgb(255, 138, 138)
            5 -> Color.rgb(255, 222, 138)
            6 -> Color.rgb(134, 242, 188)
            7 -> Color.rgb(152, 214, 255)
            8 -> Color.rgb(176, 224, 242)
            9 -> Color.rgb(178, 250, 222)
            else -> Color.rgb(108, 248, 198)
        }

        private fun ensureAuroraSprites() {
            if (auroraSpriteColor == auroraColor && auroraRayBmps != null && auroraRimBmp != null && auroraWashBmp != null) return
            auroraSpriteColor = auroraColor
            auroraRayBmps?.forEach { it.recycle() }
            auroraRimBmp?.recycle()
            auroraWashBmp?.recycle()

            fun makeRay(stops: Array<FloatArray>): Bitmap {
                val rw = 24
                val rh = 160
                val bmp = Bitmap.createBitmap(rw, rh, Bitmap.Config.ARGB_8888)
                val px = IntArray(rw * rh)
                for (py in 0 until rh) {
                    val v = 1f - py.toFloat() / (rh - 1)
                    var r = 0f
                    var g = 0f
                    var b = 0f
                    var a = 0f
                    for (s in 0 until stops.size - 1) {
                        val s0 = stops[s]
                        val s1 = stops[s + 1]
                        if (v >= s0[0] && v <= s1[0]) {
                            val f = (v - s0[0]) / max(0.0001f, s1[0] - s0[0])
                            val sm = f * f * (3f - 2f * f)
                            r = s0[1] + (s1[1] - s0[1]) * sm
                            g = s0[2] + (s1[2] - s0[2]) * sm
                            b = s0[3] + (s1[3] - s0[3]) * sm
                            a = s0[4] + (s1[4] - s0[4]) * sm
                            break
                        }
                    }
                    val ri = r.toInt().coerceIn(0, 255)
                    val gi = g.toInt().coerceIn(0, 255)
                    val bi = b.toInt().coerceIn(0, 255)
                    for (pxX in 0 until rw) {
                        val nx = (pxX.toFloat() / (rw - 1)) * 2f - 1f
                        val hFalloff = exp(-(nx * nx) * 4.2f)
                        val ai = (a * hFalloff * 255f).toInt().coerceIn(0, 255)
                        px[py * rw + pxX] = Color.argb(ai, ri, gi, bi)
                    }
                }
                bmp.setPixels(px, 0, rw, 0, 0, rw, rh)
                return bmp
            }

            fun st(vararg vals: Float): FloatArray = vals

            val ray0: Array<FloatArray>
            val ray1: Array<FloatArray>
            val ray2: Array<FloatArray>
            val rimRgb: IntArray
            val wash0: IntArray
            val wash1: IntArray
            val wash2: IntArray

            when (auroraColor) {
                1 -> { // Cyan boréal
                    ray0 = arrayOf(st(0f, 56f, 228f, 255f, 0f), st(0.09f, 68f, 238f, 255f, 0.9f), st(0.3f, 36f, 146f, 248f, 0.68f), st(0.58f, 72f, 92f, 238f, 0.44f), st(0.82f, 124f, 66f, 224f, 0.22f), st(1f, 124f, 58f, 205f, 0f))
                    ray1 = arrayOf(st(0f, 118f, 252f, 255f, 0f), st(0.07f, 112f, 248f, 255f, 1f), st(0.18f, 42f, 216f, 252f, 0.9f), st(0.4f, 38f, 132f, 245f, 0.62f), st(0.68f, 96f, 78f, 236f, 0.34f), st(1f, 124f, 58f, 210f, 0f))
                    ray2 = arrayOf(st(0f, 164f, 255f, 255f, 0f), st(0.08f, 108f, 244f, 255f, 0.96f), st(0.22f, 34f, 196f, 248f, 0.8f), st(0.5f, 56f, 118f, 242f, 0.48f), st(0.8f, 132f, 72f, 232f, 0.2f), st(1f, 132f, 62f, 215f, 0f))
                    rimRgb = intArrayOf(176, 250, 255); wash0 = intArrayOf(44, 212, 246); wash1 = intArrayOf(34, 112, 220); wash2 = intArrayOf(82, 54, 185)
                }
                2 -> { // Violet cosmique
                    ray0 = arrayOf(st(0f, 168f, 98f, 255f, 0f), st(0.09f, 186f, 112f, 255f, 0.9f), st(0.3f, 126f, 58f, 238f, 0.68f), st(0.58f, 212f, 58f, 178f, 0.44f), st(0.82f, 244f, 72f, 132f, 0.22f), st(1f, 212f, 48f, 112f, 0f))
                    ray1 = arrayOf(st(0f, 212f, 152f, 255f, 0f), st(0.07f, 206f, 136f, 255f, 1f), st(0.18f, 152f, 82f, 248f, 0.9f), st(0.42f, 118f, 52f, 235f, 0.62f), st(0.68f, 224f, 62f, 164f, 0.34f), st(1f, 240f, 62f, 118f, 0f))
                    ray2 = arrayOf(st(0f, 232f, 178f, 255f, 0f), st(0.08f, 196f, 126f, 255f, 0.96f), st(0.22f, 148f, 72f, 244f, 0.8f), st(0.5f, 228f, 68f, 172f, 0.48f), st(0.8f, 244f, 78f, 122f, 0.2f), st(1f, 210f, 52f, 108f, 0f))
                    rimRgb = intArrayOf(232, 192, 255); wash0 = intArrayOf(154, 86, 242); wash1 = intArrayOf(136, 52, 206); wash2 = intArrayOf(214, 58, 136)
                }
                3 -> { // Rose aurore
                    ray0 = arrayOf(st(0f, 255f, 118f, 186f, 0f), st(0.09f, 255f, 136f, 198f, 0.9f), st(0.3f, 236f, 72f, 156f, 0.68f), st(0.58f, 168f, 68f, 238f, 0.44f), st(0.82f, 128f, 62f, 228f, 0.22f), st(1f, 112f, 52f, 204f, 0f))
                    ray1 = arrayOf(st(0f, 255f, 176f, 216f, 0f), st(0.07f, 255f, 154f, 204f, 1f), st(0.18f, 248f, 92f, 172f, 0.9f), st(0.42f, 212f, 68f, 188f, 0.62f), st(0.68f, 148f, 76f, 242f, 0.34f), st(1f, 124f, 62f, 220f, 0f))
                    ray2 = arrayOf(st(0f, 255f, 192f, 226f, 0f), st(0.08f, 255f, 136f, 194f, 0.96f), st(0.22f, 238f, 82f, 168f, 0.8f), st(0.52f, 176f, 78f, 238f, 0.48f), st(0.8f, 132f, 68f, 228f, 0.2f), st(1f, 118f, 56f, 206f, 0f))
                    rimRgb = intArrayOf(255, 204, 232); wash0 = intArrayOf(244, 108, 178); wash1 = intArrayOf(206, 66, 156); wash2 = intArrayOf(128, 66, 208)
                }
                4 -> { // Rouge solaire
                    ray0 = arrayOf(st(0f, 255f, 116f, 98f, 0f), st(0.09f, 255f, 108f, 96f, 0.9f), st(0.3f, 224f, 48f, 58f, 0.7f), st(0.58f, 168f, 42f, 148f, 0.46f), st(0.82f, 128f, 38f, 192f, 0.22f), st(1f, 108f, 32f, 164f, 0f))
                    ray1 = arrayOf(st(0f, 255f, 162f, 132f, 0f), st(0.07f, 255f, 134f, 112f, 1f), st(0.18f, 244f, 72f, 74f, 0.92f), st(0.42f, 198f, 38f, 88f, 0.64f), st(0.68f, 152f, 46f, 178f, 0.34f), st(1f, 124f, 36f, 168f, 0f))
                    ray2 = arrayOf(st(0f, 255f, 178f, 144f, 0f), st(0.08f, 255f, 124f, 104f, 0.96f), st(0.22f, 232f, 58f, 66f, 0.82f), st(0.52f, 184f, 46f, 142f, 0.48f), st(0.8f, 138f, 42f, 188f, 0.2f), st(1f, 112f, 34f, 164f, 0f))
                    rimRgb = intArrayOf(255, 188, 164); wash0 = intArrayOf(232, 74, 72); wash1 = intArrayOf(186, 42, 82); wash2 = intArrayOf(116, 38, 156)
                }
                5 -> { // Or impérial
                    ray0 = arrayOf(st(0f, 255f, 220f, 112f, 0f), st(0.09f, 255f, 214f, 102f, 0.9f), st(0.3f, 244f, 154f, 38f, 0.68f), st(0.58f, 234f, 82f, 62f, 0.42f), st(0.82f, 186f, 56f, 108f, 0.2f), st(1f, 154f, 42f, 92f, 0f))
                    ray1 = arrayOf(st(0f, 255f, 240f, 162f, 0f), st(0.07f, 255f, 226f, 124f, 1f), st(0.18f, 252f, 184f, 58f, 0.9f), st(0.42f, 242f, 124f, 36f, 0.62f), st(0.68f, 222f, 68f, 72f, 0.32f), st(1f, 182f, 48f, 86f, 0f))
                    ray2 = arrayOf(st(0f, 255f, 246f, 184f, 0f), st(0.08f, 255f, 218f, 112f, 0.96f), st(0.22f, 248f, 168f, 48f, 0.8f), st(0.52f, 232f, 96f, 54f, 0.46f), st(0.8f, 194f, 58f, 92f, 0.2f), st(1f, 158f, 42f, 78f, 0f))
                    rimRgb = intArrayOf(255, 244, 188); wash0 = intArrayOf(246, 182, 58); wash1 = intArrayOf(218, 114, 38); wash2 = intArrayOf(156, 52, 72)
                }
                6 -> { // Émeraude & rose
                    ray0 = arrayOf(st(0f, 68f, 236f, 146f, 0f), st(0.09f, 76f, 244f, 154f, 0.9f), st(0.28f, 36f, 198f, 178f, 0.7f), st(0.54f, 244f, 108f, 182f, 0.48f), st(0.8f, 248f, 118f, 196f, 0.24f), st(1f, 226f, 86f, 172f, 0f))
                    ray1 = arrayOf(st(0f, 132f, 255f, 168f, 0f), st(0.07f, 118f, 255f, 164f, 1f), st(0.18f, 46f, 232f, 156f, 0.9f), st(0.38f, 34f, 196f, 188f, 0.66f), st(0.62f, 244f, 104f, 178f, 0.4f), st(0.84f, 248f, 128f, 202f, 0.2f), st(1f, 228f, 92f, 178f, 0f))
                    ray2 = arrayOf(st(0f, 152f, 255f, 186f, 0f), st(0.08f, 106f, 248f, 172f, 0.96f), st(0.24f, 42f, 212f, 182f, 0.8f), st(0.52f, 238f, 98f, 178f, 0.52f), st(0.8f, 246f, 118f, 194f, 0.22f), st(1f, 224f, 86f, 172f, 0f))
                    rimRgb = intArrayOf(176, 255, 206); wash0 = intArrayOf(48, 218, 158); wash1 = intArrayOf(52, 154, 178); wash2 = intArrayOf(218, 86, 162)
                }
                7 -> { // Bleu arctique
                    ray0 = arrayOf(st(0f, 126f, 212f, 255f, 0f), st(0.09f, 138f, 218f, 255f, 0.9f), st(0.3f, 76f, 154f, 252f, 0.68f), st(0.58f, 128f, 122f, 250f, 0.44f), st(0.82f, 172f, 132f, 252f, 0.22f), st(1f, 162f, 116f, 238f, 0f))
                    ray1 = arrayOf(st(0f, 186f, 232f, 255f, 0f), st(0.07f, 168f, 224f, 255f, 1f), st(0.18f, 92f, 178f, 255f, 0.9f), st(0.42f, 62f, 126f, 246f, 0.62f), st(0.68f, 146f, 128f, 250f, 0.34f), st(1f, 168f, 122f, 244f, 0f))
                    ray2 = arrayOf(st(0f, 204f, 238f, 255f, 0f), st(0.08f, 154f, 218f, 255f, 0.96f), st(0.22f, 82f, 162f, 250f, 0.8f), st(0.52f, 132f, 126f, 248f, 0.48f), st(0.8f, 172f, 134f, 250f, 0.2f), st(1f, 158f, 118f, 238f, 0f))
                    rimRgb = intArrayOf(214, 240, 255); wash0 = intArrayOf(104, 184, 248); wash1 = intArrayOf(62, 114, 224); wash2 = intArrayOf(134, 108, 226)
                }
                8 -> { // Arc-en-ciel polaire
                    ray0 = arrayOf(st(0f, 94f, 234f, 212f, 0f), st(0.09f, 98f, 242f, 216f, 0.9f), st(0.3f, 66f, 178f, 248f, 0.7f), st(0.56f, 166f, 122f, 252f, 0.48f), st(0.82f, 252f, 118f, 162f, 0.24f), st(1f, 248f, 102f, 142f, 0f))
                    ray1 = arrayOf(st(0f, 126f, 252f, 222f, 0f), st(0.08f, 94f, 242f, 206f, 1f), st(0.24f, 112f, 188f, 252f, 0.86f), st(0.46f, 176f, 132f, 252f, 0.62f), st(0.7f, 252f, 118f, 168f, 0.36f), st(1f, 255f, 164f, 112f, 0f))
                    ray2 = arrayOf(st(0f, 255f, 198f, 138f, 0f), st(0.08f, 255f, 178f, 126f, 0.94f), st(0.26f, 252f, 112f, 164f, 0.8f), st(0.52f, 172f, 118f, 252f, 0.5f), st(0.78f, 72f, 216f, 238f, 0.24f), st(1f, 78f, 232f, 214f, 0f))
                    rimRgb = intArrayOf(198, 255, 240); wash0 = intArrayOf(88, 218, 212); wash1 = intArrayOf(132, 118, 236); wash2 = intArrayOf(224, 98, 152)
                }
                9 -> { // Menthe glacée
                    ray0 = arrayOf(st(0f, 148f, 248f, 210f, 0f), st(0.09f, 168f, 250f, 216f, 0.9f), st(0.3f, 62f, 224f, 182f, 0.68f), st(0.58f, 92f, 228f, 246f, 0.44f), st(0.82f, 166f, 236f, 252f, 0.22f), st(1f, 156f, 224f, 246f, 0f))
                    ray1 = arrayOf(st(0f, 196f, 255f, 228f, 0f), st(0.07f, 178f, 252f, 220f, 1f), st(0.18f, 72f, 238f, 182f, 0.9f), st(0.42f, 68f, 216f, 222f, 0.62f), st(0.68f, 134f, 236f, 252f, 0.34f), st(1f, 164f, 242f, 255f, 0f))
                    ray2 = arrayOf(st(0f, 212f, 255f, 236f, 0f), st(0.08f, 166f, 248f, 218f, 0.96f), st(0.22f, 58f, 226f, 196f, 0.8f), st(0.52f, 108f, 234f, 248f, 0.48f), st(0.8f, 176f, 242f, 252f, 0.2f), st(1f, 158f, 232f, 248f, 0f))
                    rimRgb = intArrayOf(216, 255, 238); wash0 = intArrayOf(124, 240, 198); wash1 = intArrayOf(64, 206, 216); wash2 = intArrayOf(122, 198, 232)
                }
                else -> { // Émeraude polaire
                    ray0 = arrayOf(st(0f, 48f, 226f, 178f, 0f), st(0.09f, 52f, 232f, 184f, 0.88f), st(0.28f, 42f, 178f, 214f, 0.68f), st(0.54f, 118f, 92f, 238f, 0.44f), st(0.78f, 212f, 74f, 198f, 0.24f), st(1f, 195f, 58f, 165f, 0f))
                    ray1 = arrayOf(st(0f, 96f, 255f, 186f, 0f), st(0.07f, 112f, 255f, 190f, 1f), st(0.16f, 48f, 246f, 172f, 0.9f), st(0.36f, 36f, 206f, 188f, 0.64f), st(0.6f, 88f, 128f, 236f, 0.36f), st(0.82f, 182f, 78f, 226f, 0.16f), st(1f, 196f, 68f, 185f, 0f))
                    ray2 = arrayOf(st(0f, 140f, 255f, 198f, 0f), st(0.08f, 126f, 255f, 204f, 0.98f), st(0.2f, 46f, 238f, 198f, 0.84f), st(0.44f, 48f, 178f, 228f, 0.54f), st(0.72f, 152f, 92f, 242f, 0.26f), st(1f, 214f, 82f, 192f, 0f))
                    rimRgb = intArrayOf(182, 255, 222); wash0 = intArrayOf(34, 218, 168); wash1 = intArrayOf(36, 152, 192); wash2 = intArrayOf(84, 68, 164)
                }
            }

            auroraRayBmps = arrayOf(makeRay(ray0), makeRay(ray1), makeRay(ray2))

            // Bordure d'ionisation inférieure assortie à la palette
            val rim = Bitmap.createBitmap(32, 18, Bitmap.Config.ARGB_8888)
            val rCv = Canvas(rim)
            val rPt = Paint(Paint.ANTI_ALIAS_FLAG)
            rPt.shader = RadialGradient(
                16f, 9f, 16f,
                intArrayOf(
                    Color.argb(235, rimRgb[0], rimRgb[1], rimRgb[2]),
                    Color.argb(148, wash0[0], wash0[1], wash0[2]),
                    Color.argb(41, wash1[0], wash1[1], wash1[2]),
                    Color.argb(0, wash1[0], wash1[1], wash1[2])
                ),
                floatArrayOf(0f, 0.35f, 0.75f, 1f), Shader.TileMode.CLAMP
            )
            rCv.save()
            rCv.scale(1f, 0.52f, 16f, 9f)
            rCv.drawRect(0f, 0f, 32f, 32f, rPt)
            rCv.restore()
            auroraRimBmp = rim

            // Dôme de lueur polaire diffuse assorti à la palette
            val wash = Bitmap.createBitmap(256, 128, Bitmap.Config.ARGB_8888)
            val wCv = Canvas(wash)
            val wPt = Paint(Paint.ANTI_ALIAS_FLAG)
            wPt.shader = RadialGradient(
                128f, 86f, 128f,
                intArrayOf(
                    Color.argb(77, wash0[0], wash0[1], wash0[2]),
                    Color.argb(46, wash1[0], wash1[1], wash1[2]),
                    Color.argb(20, wash2[0], wash2[1], wash2[2]),
                    Color.argb(0, wash2[0], wash2[1], wash2[2])
                ),
                floatArrayOf(0f, 0.42f, 0.76f, 1f), Shader.TileMode.CLAMP
            )
            wCv.drawRect(0f, 0f, 256f, 128f, wPt)
            auroraWashBmp = wash
        }

        private fun ensurePerfSprites() {
            if (softWhiteGlowBmp == null) {
                val bmp = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
                val cv = Canvas(bmp)
                val pt = Paint(Paint.ANTI_ALIAS_FLAG)
                pt.shader = RadialGradient(
                    32f, 32f, 32f,
                    intArrayOf(
                        Color.argb(255, 255, 255, 255),
                        Color.argb(184, 255, 255, 255),
                        Color.argb(62, 255, 255, 255),
                        Color.argb(0, 255, 255, 255)
                    ),
                    floatArrayOf(0f, 0.28f, 0.62f, 1f), Shader.TileMode.CLAMP
                )
                cv.drawRect(0f, 0f, 64f, 64f, pt)
                softWhiteGlowBmp = bmp
            }
            if (softGoldGlowBmp == null) {
                val bmp = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
                val cv = Canvas(bmp)
                val pt = Paint(Paint.ANTI_ALIAS_FLAG)
                pt.shader = RadialGradient(
                    32f, 32f, 32f,
                    intArrayOf(
                        Color.argb(255, 255, 246, 200),
                        Color.argb(166, 255, 212, 108),
                        Color.argb(56, 255, 176, 66),
                        Color.argb(0, 255, 155, 48)
                    ),
                    floatArrayOf(0f, 0.32f, 0.68f, 1f), Shader.TileMode.CLAMP
                )
                cv.drawRect(0f, 0f, 64f, 64f, pt)
                softGoldGlowBmp = bmp
            }
            if (smokeSoftBmp == null) {
                val bmp = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
                val cv = Canvas(bmp)
                val pt = Paint(Paint.ANTI_ALIAS_FLAG)
                pt.shader = RadialGradient(
                    32f, 32f, 32f,
                    intArrayOf(
                        Color.argb(255, 176, 188, 208),
                        Color.argb(115, 148, 162, 186),
                        Color.argb(0, 138, 150, 170)
                    ),
                    floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
                )
                cv.drawRect(0f, 0f, 64f, 64f, pt)
                smokeSoftBmp = bmp
            }
            if (craterDayBmp == null) {
                val bmp = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
                val cv = Canvas(bmp)
                val pt = Paint(Paint.ANTI_ALIAS_FLAG)
                pt.shader = RadialGradient(
                    32f, 35f, 32f,
                    intArrayOf(
                        Color.argb(189, 54, 86, 128),
                        Color.argb(143, 108, 144, 186),
                        Color.argb(0, 186, 210, 236)
                    ),
                    floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
                )
                cv.drawRect(0f, 0f, 64f, 64f, pt)
                craterDayBmp = bmp
            }
            if (craterNightBmp == null) {
                val bmp = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
                val cv = Canvas(bmp)
                val pt = Paint(Paint.ANTI_ALIAS_FLAG)
                pt.shader = RadialGradient(
                    32f, 35f, 32f,
                    intArrayOf(
                        Color.argb(224, 18, 34, 62),
                        Color.argb(184, 48, 78, 122),
                        Color.argb(0, 116, 152, 198)
                    ),
                    floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
                )
                cv.drawRect(0f, 0f, 64f, 64f, pt)
                craterNightBmp = bmp
            }
        }

        private fun getGlowFilter(color: Int): LightingColorFilter {
            val rq = (Color.red(color) and 0xF0)
            val gq = (Color.green(color) and 0xF0)
            val bq = (Color.blue(color) and 0xF0)
            val key = Color.rgb(rq, gq, bq)
            val cached = glowColorFilters[key]
            if (cached != null) return cached
            if (glowColorFilters.size >= 32) glowColorFilters.clear()
            val f = LightingColorFilter(key, 0)
            glowColorFilters[key] = f
            return f
        }

        private fun drawBackground(c: Canvas) {
            paint.shader = null
            paint.colorFilter = null
            paint.xfermode = null
            paint.alpha = 255
            paint.style = Paint.Style.FILL
            bgPaint.shader = null
            bgPaint.colorFilter = null
            bgPaint.xfermode = null
            bgPaint.alpha = 255

            val bg = bgBmp
            if (bg != null) {
                bgPaint.colorFilter = photoFilter
                c.drawBitmap(bg, 0f, 0f, bgPaint)
                bgPaint.colorFilter = null
                bgPaint.alpha = 255
                if (dimAlpha > 0) {
                    paint.color = Color.argb(dimAlpha, 0, 0, 0)
                    c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), paint)
                }
                return
            }
            if (sky != null) {
                paint.shader = sky
            } else {
                paint.color = cSky1
            }
            c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), paint)
            paint.shader = null
            paint.alpha = 255
            if (nightF > 0.02f) {
                for (i in 0 until stars.size / 3) {
                    val a = ((110 + 90 * sin(t * 1.3f + i)) * nightF).toInt().coerceIn(0, 255)
                    paint.color = Color.argb(a, 255, 255, 255)
                    c.drawCircle(stars[i * 3], stars[i * 3 + 1], stars[i * 3 + 2], paint)
                }
            }
            if (cycleOn && sceneIdx >= 0) {
                drawSunMoon(c)
            } else {
                val mx = w * 0.76f
                val my = h * 0.14f
                val mr = 26f * d
                drawRealisticMoon(c, mx, my, mr)
            }
            // Aurores boréales photoréalistes : mise à jour hors-écran cadencée (~30fps) et blit fluide 60/90/120Hz
            if (auroraOn && nightF > 0.06f) {
                ensureAuroraSprites()
                val slowDev = avgFrameMs > 26f
                val aw = if (slowDev) (w * 0.25f).toInt().coerceIn(192, 288) else (w * 0.31f).toInt().coerceIn(240, 352)
                val ah = if (slowDev) (h * 0.31f).toInt().coerceIn(108, 168) else (h * 0.36f).toInt().coerceIn(128, 196)
                var sizeChanged = false
                if (auroraBmp == null || auroraW != aw || auroraH != ah) {
                    auroraBmp?.recycle()
                    auroraBmp = Bitmap.createBitmap(aw, ah, Bitmap.Config.ARGB_8888)
                    auroraCanvas = Canvas(auroraBmp!!)
                    auroraW = aw
                    auroraH = ah
                    sizeChanged = true
                }
                val nf = min(1f, nightF)
                val auroraInterval = if (slowDev) 0.048f else 0.032f
                val needsRedraw = sizeChanged || lastAuroraT < 0f || lastAuroraColor != auroraColor ||
                    abs(nf - lastAuroraNightF) > 0.015f || (t - lastAuroraT) >= auroraInterval
                val ab = auroraBmp
                if (needsRedraw && ab != null) {
                    lastAuroraT = t
                    lastAuroraColor = auroraColor
                    lastAuroraNightF = nf
                    val ac = auroraCanvas
                    val sprites = auroraRayBmps
                    val rimBmp = auroraRimBmp
                    val washBmp = auroraWashBmp
                    if (ac != null && sprites != null && rimBmp != null && washBmp != null) {
                        ab.eraseColor(Color.TRANSPARENT)
                        auroraSpritePaint.xfermode = addXfer
                        val washDrift = 0.09f * sin(t * 0.13f)
                        val washBreath = 0.78f + 0.22f * sin(t * 0.28f + 0.9f)
                        auroraSpritePaint.alpha = (nf * 158f * washBreath).toInt().coerceIn(0, 255)
                        auroraRect.set(
                            aw * (-0.18f + washDrift), ah * -0.06f,
                            aw * (1.18f + washDrift), ah * 1.12f
                        )
                        ac.drawBitmap(washBmp, null, auroraRect, auroraSpritePaint)

                        val zenithX = aw * 0.5f
                        val rayScale = if (slowDev) 0.72f else 1f
                        for (li in 0..3) {
                            val sp = sprites[auroraSpriteIdxs[li]]
                            val spW = sp.width.toFloat()
                            val spH = sp.height.toFloat()
                            val nRays = max(16, (auroraRayCounts[li] * rayScale).toInt())
                            val stepW = aw.toFloat() / nRays
                            val rayW = stepW * 3.25f
                            val ybBase = auroraYBases[li]
                            val hFrac = auroraHeights[li]
                            val speed = auroraSpeeds[li]
                            val phase = auroraPhases[li]
                            val lAlpha = auroraBaseAlphas[li]
                            val swayAmp = auroraSwayAmps[li]
                            val rimAlpha = auroraRimAlphas[li]

                            for (i in 0 until nRays) {
                                val u = (i + 0.5f) / nRays
                                val edgeS = sin(u * 3.1415927f).coerceAtLeast(0f)
                                val edgeFade = 0.22f + 0.78f * edgeS * sqrt(edgeS)

                                val a1 = u * 4.2f + t * speed + phase
                                val a2 = u * 9.3f - t * speed * 1.38f + phase * 1.4f
                                val a3 = u * 16.5f + t * speed * 2.1f + li * 1.7f
                                val wave = sin(a1) * 0.62f + sin(a2) * 0.28f + sin(a3) * 0.10f

                                val slope = cos(a1) * 0.55f + cos(a2) * 0.32f + cos(a3) * 0.13f
                                val s2 = min(1f, slope * slope * 1.5f)
                                val foldBoost = 0.56f + 0.92f * s2

                                val sh1 = 0.5f + 0.5f * sin(u * 18.0f - t * (0.78f + li * 0.22f) + phase)
                                val sh2 = 0.5f + 0.5f * sin(u * 35.0f + t * (1.28f + li * 0.19f) + li * 2.5f)
                                val shimmer = 0.38f + 0.62f * sh1 * sh1 * (0.68f + 0.32f * sh2)

                                val rayAlpha = nf * lAlpha * edgeFade * foldBoost * shimmer
                                if (rayAlpha < 0.015f) continue

                                val xBot = u * aw + cos(a1) * aw * 0.022f * (if (li == 0) 0.6f else 1f)
                                val yBot = ah * (ybBase + swayAmp * wave)
                                val curH = ah * hFrac * (0.66f + 0.44f * sh1 + 0.14f * sh2)
                                val tiltSkew = ((xBot - zenithX) / aw) * 0.28f
                                val drawW = rayW * (0.85f + 0.35f * (1f - abs(slope)))

                                auroraMatrix.reset()
                                auroraMatrix.setTranslate(-spW * 0.5f, -spH)
                                auroraMatrix.postScale(drawW / spW, curH / spH)
                                auroraMatrix.postSkew(tiltSkew, 0f)
                                auroraMatrix.postTranslate(xBot, yBot)
                                auroraSpritePaint.alpha = (rayAlpha.coerceAtMost(0.95f) * 255f).toInt()
                                ac.drawBitmap(sp, auroraMatrix, auroraSpritePaint)

                                if (rimAlpha > 0f && (i and 1) == 0 && rayAlpha > 0.025f) {
                                    val rA = (rayAlpha * (rimAlpha / lAlpha) * 1.25f).coerceAtMost(0.88f)
                                    auroraSpritePaint.alpha = (rA * 255f).toInt()
                                    val rw = stepW * 3.55f
                                    val rh = ah * (0.052f + 0.028f * sh1)
                                    auroraRect.set(xBot - rw * 0.5f, yBot - rh * 0.62f, xBot + rw * 0.5f, yBot + rh * 0.38f)
                                    ac.drawBitmap(rimBmp, null, auroraRect, auroraSpritePaint)
                                }
                            }
                        }
                        auroraSpritePaint.xfermode = null
                        auroraSpritePaint.alpha = 255
                    }
                }
                if (ab != null) {
                    auroraPaint.xfermode = screenXfer
                    auroraPaint.alpha = 255
                    auroraRect.set(-w * 0.06f, -h * 0.01f, w * 1.06f, h * 0.55f)
                    c.drawBitmap(ab, null, auroraRect, auroraPaint)
                    auroraPaint.xfermode = null
                }
            }
            // Voile de brume hivernale douce à l'horizon (dégradé mis en cache)
            val isNightMist = nightF > 0.45f
            val mgKey = if (isNightMist) "$h,N${(nightF * 20f).toInt()}" else "$h,D"
            if (mistGradCached == null || mistGradKey != mgKey) {
                mistGradCached = if (isNightMist) {
                    LinearGradient(
                        0f, h * 0.42f, 0f, h * 0.78f,
                        intArrayOf(
                            Color.argb(0, 140, 176, 224),
                            Color.argb(((0.08f + nightF * 0.05f) * 255f).toInt().coerceIn(0, 255), 130, 165, 215),
                            Color.argb(0, 130, 165, 215)
                        ),
                        floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
                    )
                } else {
                    LinearGradient(
                        0f, h * 0.42f, 0f, h * 0.78f,
                        intArrayOf(
                            Color.argb(0, 255, 250, 242),
                            Color.argb(36, 232, 242, 255),
                            Color.argb(0, 232, 242, 255)
                        ),
                        floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
                    )
                }
                mistGradKey = mgKey
            }
            paint.shader = mistGradCached
            c.drawRect(0f, h * 0.42f, w.toFloat(), h * 0.78f, paint)
            paint.shader = null
            val sb = sceneBmp
            if (sb != null) {
                bgPaint.colorFilter = landFilter
                c.drawBitmap(sb, 0f, 0f, bgPaint)
                bgPaint.colorFilter = null
                bgPaint.alpha = 255
                drawSceneLights(c)
            }
        }

        private fun render(c: Canvas) {
            paint.shader = null
            paint.colorFilter = null
            paint.xfermode = null
            paint.alpha = 255
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT
            paint.strokeJoin = Paint.Join.MITER
            bgPaint.shader = null
            bgPaint.colorFilter = null
            bgPaint.xfermode = null
            bgPaint.alpha = 255

            val shaking = screenShake > 0.01f
            if (shaking) {
                val mag = screenShake * screenShake * 6.5f * d
                val ox = (sin(t * 78f) + cos(t * 113f)) * 0.5f * mag
                val oy = (cos(t * 91f) + sin(t * 67f)) * 0.5f * mag
                c.save()
                c.translate(w * 0.5f + ox, h * 0.5f + oy)
                c.scale(1.018f, 1.018f)
                c.translate(-w * 0.5f, -h * 0.5f)
            }

            drawBackground(c)
            drawWeatherSky(c)
            drawStalactites(c)
            drawShoots(c)
            paint.colorFilter = lightFilter
            paint.style = Paint.Style.FILL
            if (!snowmanFront) {
                drawMainSnowman(c)
                drawSnowmanDebris(c)
            }

            if (snowOn && !weatherSuppressSnow) {
                drawFlakes(c)
                drawLedges(c)
            } else if (gridShow || (snowOn && weatherSuppressSnow)) {
                drawLedges(c)
            }

            var minPileY = h - 14f * d
            for (i in pile.indices) {
                val py = h - 4f * d - pile[i]
                if (py < minPileY) minPileY = py
            }
            path.reset()
            path.moveTo(0f, h.toFloat())
            for (i in pile.indices) {
                path.lineTo(i * colW, h - 4f * d - pile[i])
            }
            path.lineTo(w + colW, h.toFloat())
            path.close()
            paint.style = Paint.Style.FILL
            val auroraPulse = 0.78f + 0.22f * sin(t * 0.65f)
            val auroraActive = auroraOn && bgBmp == null && nightF > 0.14f
            val auroraGlow = if (auroraActive) min(1f, (nightF - 0.14f) / 0.55f) * auroraPulse * (if (sceneIdx == 6) 1f else 0.78f) else 0f
            val rawCrest = lerpColor(cSnow, Color.WHITE, 0.35f)
            val crestSnow = if (auroraGlow > 0f) lerpColor(rawCrest, auroraCrestRgb(auroraColor), 0.30f * auroraGlow) else rawCrest
            val deepSnow = lerpColor(cSnow, Color.rgb(162, 192, 226), 0.38f)
            val minYBucket = ((minPileY / 3f).toInt()) * 3
            val sgKey = "$minYBucket,$h,$crestSnow,$cSnow,$deepSnow"
            if (snowGradCached == null || snowGradKey != sgKey) {
                snowGradCached = LinearGradient(
                    0f, minYBucket.toFloat(), 0f, h.toFloat(),
                    intArrayOf(crestSnow, cSnow, deepSnow),
                    floatArrayOf(0f, 0.42f, 1f), Shader.TileMode.CLAMP
                )
                snowGradKey = sgKey
            }
            paint.shader = snowGradCached
            c.drawPath(path, paint)
            paint.shader = null

            // Liseré lumineux sur la crête de la neige
            path.reset()
            for (i in pile.indices) {
                val px = i * colW
                val py = h - 4f * d - pile[i]
                if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
            }
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(1.2f, 2.0f * d)
            paint.color = if (nightF > 0.5f) Color.argb(140, 205, 228, 255) else Color.argb(200, 255, 255, 255)
            c.drawPath(path, paint)

            // Micro-scintillements discrets sur le tapis de neige
            val glintBoost = if (nightF > 0.45f) 0.68f else 0.92f
            paint.strokeWidth = max(0.7f, 0.95f * d)
            for (g in 0 until 16) {
                val gx = ((g * 0.6180339f + 0.07f) % 1f) * w
                val pDepth = pileAt(gx)
                if (pDepth < 2f * d) continue
                val gy = h - 3f * d - pDepth * (0.28f + ((g * 37) % 10) * 0.058f)
                val sv = max(0f, sin(t * (1.8f + (g % 5) * 0.35f) + g * 2.4f))
                val tw = sv * sv * sv * sv * sv * sv
                if (tw < 0.08f) continue
                val ga = (tw * glintBoost * 255f).toInt().coerceIn(0, 255)
                val arm = (1.6f + tw * 2.2f) * d
                paint.color = Color.argb(ga, 255, 255, 255)
                c.drawLine(gx - arm, gy, gx + arm, gy, paint)
                c.drawLine(gx, gy - arm, gx, gy + arm, paint)
            }
            paint.style = Paint.Style.FILL

            drawSnowmanLanternGroundGlow(c)
            drawIcicleCraters(c)

            if (snowmanFront) {
                drawMainSnowman(c)
                drawSnowmanDebris(c)
            }

            drawGifts(c)
            drawWaterSplashes(c)
            drawPuffs(c)
            drawSmoke(c)
            drawChairlift(c)
            drawSantaDust(c)
            drawSanta(c)
            drawPlow(c)
            drawPlowClods(c)
            drawElves(c)
            drawFunPopups(c)
            drawSnowSplats(c)
            paint.colorFilter = null
            paint.alpha = 255
            drawFireworks(c)
            drawIceShards(c)
            drawWeatherRain(c)
            drawBell(c)
            if (shaking) {
                c.restore()
            }
            if (weatherOn && weatherThermoOn && weatherCity.isNotEmpty() && weatherFetchedMs > 0L) {
                drawWeatherThermometer(c)
                if (weatherPopupAnim > 0.01f) {
                    drawWeatherForecastPopup(c)
                }
            }
        }

        private fun drawHat(c: Canvas, cx: Float, cy: Float, rot: Float) {
            c.save()
            c.translate(cx, cy)
            c.rotate(rot)
            paint.style = Paint.Style.FILL
            paint.color = cHat
            rect.set(-10f * d, -1.5f * d, 10f * d, 1.5f * d)
            c.drawRoundRect(rect, d, d, paint)
            rect.set(-6f * d, -11f * d, 6f * d, -0.5f * d)
            c.drawRoundRect(rect, d, d, paint)
            paint.color = cRed
            rect.set(-6f * d, -4f * d, 6f * d, -1.5f * d)
            c.drawRect(rect, paint)
            c.restore()
        }

        private fun drawSnowmanLanternGroundGlow(c: Canvas) {
            if (!snowmanOn || snowmanScale <= 0f) return
            val nightGlow = if (nightF > 0.45f) min(1f, (nightF - 0.45f) / 0.25f) else 0f
            if (nightGlow <= 0.02f) return

            val x = snowmanX
            val p = collapseP
            val q = p * p * (3f - 2f * p)
            val sc = snowmanScale * snowmanSize
            val style = snowmanStyle
            val mr = (if (style == 2) 11.8f else 12.6f) * d
            fun hop(tv: Float, hv: Float): Float = sin(min(1f, tv * 1.15f) * PI.toFloat()) * hv * d

            val standBy = -15f * d
            val standMy = standBy - 24.5f * d
            val mry = mr * (1f - 0.35f * q)
            val mcxRel = lerp(0f, 10f * d, q)
            val mcyRel = lerp(standMy, -mry * 0.7f, q)
            val lHandRelX = mcxRel - mr - 11f * d
            val handRelY = mcyRel + lerp(-8f * d, 4f * d, q)
            val lanternRelX = lerp(lHandRelX, -16f * d, q) * sc
            val lanternRelY = (lerp(handRelY, -3.5f * d, q) - hop(q, 8f)) * sc

            val wobbleRad = wobbleA.coerceIn(-25f, 25f) * (PI.toFloat() / 180f)
            val worldLanternX = x + lanternRelX * cos(wobbleRad) - lanternRelY * sin(wobbleRad)
            val snowLightX = worldLanternX + 3f * d * sc
            val snowLightY = h - 4f * d - pileAt(snowLightX) - 1f * d

            val liftH = max(0f, snowmanJumpY)
            val maxLightHeight = 78f * d * max(0.65f, sc)
            if (liftH >= maxLightHeight) return

            val hFrac = liftH / maxLightHeight
            val heightAtten = (1f - hFrac).pow(1.6f)
            val rx = max(4f, (62f + 26f * hFrac) * d * max(0.7f, sc))
            val ry = max(2f, (18f + 7f * hFrac) * d * max(0.7f, sc))

            val flicker = 0.88f + 0.12f * sin(t * 9.5f + x * 0.05f)
            val gAlpha = nightGlow * flicker * (1f - 0.35f * q) * heightAtten

            ensurePerfSprites()
            val goldBmp = softGoldGlowBmp
            if (goldBmp != null) {
                glowBmpPaint.xfermode = null
                glowBmpPaint.colorFilter = null
                glowBmpPaint.alpha = (0.62f * gAlpha * 255f).toInt().coerceIn(0, 255)
                rect.set(snowLightX - rx, snowLightY - ry, snowLightX + rx, snowLightY + ry)
                c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                glowBmpPaint.alpha = 255
            }
        }

        private fun drawMainSnowman(c: Canvas) {
            if (snowmanMelted) {
                drawMeltedSnowmanAccessories(c)
                return
            }
            if (!snowmanSinking) {
                if (abs(snowmanIceSlideVx) > 8f * d) {
                    val rawSX = cos(snowmanIceSpin)
                    val sx = if (abs(rawSX) < 0.22f) (if (rawSX < 0f) -0.22f else 0.22f) else rawSX
                    c.save()
                    c.translate(snowmanX, snowmanY)
                    c.rotate((snowmanIceSlideVx / (450f * d)).coerceIn(-0.14f, 0.14f) * 57.29578f)
                    c.scale(sx, 1f)
                    c.translate(-snowmanX, -snowmanY)
                    drawSnowman(c)
                    c.restore()
                    return
                }
                drawSnowman(c)
                return
            }
            val p = snowmanSinkP.coerceIn(0f, 1f)
            val waterY = snowmanY + 4.5f * d
            val sinkY = p * p * 98f * d * max(0.6f, snowmanSize)
            val narrow = 1f - p * 0.28f
            val wobbleDeg = sin(p * 18f) * 9f * (1f - p)
            c.save()
            c.clipRect(0f, 0f, w.toFloat(), waterY)
            c.translate(0f, sinkY)
            c.rotate(wobbleDeg, snowmanX, snowmanY)
            c.scale(narrow, 1f, snowmanX, snowmanY)
            drawSnowman(c)
            c.restore()
        }

        private fun drawMeltedSnowmanAccessories(c: Canvas) {
            if (!snowmanOn) return
            val x = snowmanMeltedX
            val gy = h - 4f * d - pileAt(x)
            val sc = max(0.65f, snowmanSize)
            val style = snowmanStyle
            val nightGlow = if (nightF > 0.45f) ((nightF - 0.45f) / 0.25f).coerceIn(0f, 1f) else 0f

            c.save()
            c.translate(x, gy)
            c.scale(sc, sc)
            c.translate(-x, -gy)

            // Stick arms lying flat on the snow (NO snowballs left!)
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeWidth = 1.8f * d
            paint.color = cArm
            c.drawLine(x - 24f * d, gy - 1.2f * d, x - 11f * d, gy - 3.6f * d, paint)
            c.drawLine(x + 12f * d, gy - 3.2f * d, x + 25f * d, gy - 0.8f * d, paint)
            paint.style = Paint.Style.FILL

            if (style == 1) {
                paint.color = cRed
                c.drawCircle(x - 25f * d, gy - 1.2f * d, 2.8f * d, paint)
                c.drawCircle(x + 25.5f * d, gy - 0.8f * d, 2.8f * d, paint)
            } else if (style == 4) {
                c.save()
                c.translate(x + 21f * d, gy - 2f * d)
                c.rotate(81f)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.4f * d
                paint.color = Color.parseColor("#9BD8FF")
                c.drawLine(0f, 5f * d, 0f, -10f * d, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#FFE484")
                c.drawCircle(0f, -11.5f * d, 2.4f * d, paint)
                c.restore()
            } else if (style == 6) {
                c.save()
                c.translate(x + 21f * d, gy - 2f * d)
                c.rotate(81f)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.3f * d
                paint.color = Color.parseColor("#5C3D2E")
                c.drawLine(0f, 4f * d, 1.5f * d, -10f * d, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#FFD166")
                c.drawCircle(1.8f * d, -11.5f * d, 2.6f * d, paint)
                c.restore()
            }

            // Scarf draped flat on the snow matching style
            val scarfCol = when (style) {
                1 -> Color.parseColor("#16A34A")
                2 -> Color.parseColor("#7C2D12")
                3 -> Color.parseColor("#0284C7")
                4 -> Color.parseColor("#0EA5E9")
                5 -> Color.parseColor("#B91C1C")
                6 -> Color.parseColor("#4338CA")
                7 -> Color.parseColor("#DC2626")
                8 -> Color.parseColor("#92400E")
                9 -> Color.parseColor("#475569")
                else -> Color.parseColor("#E63946")
            }
            val stripeCol = when (style) {
                1, 5, 7 -> Color.WHITE
                2, 4, 6, 8 -> Color.parseColor("#FCD34D")
                else -> Color.parseColor("#B02A37")
            }
            c.save()
            c.translate(x - 1f * d, gy - 1.2f * d)
            c.rotate(-4.6f)
            paint.color = scarfCol
            rect.set(-12f * d, -2.1f * d, 12f * d, 2.1f * d)
            c.drawRoundRect(rect, 1.4f * d, 1.4f * d, paint)
            rect.set(7f * d, 0.2f * d, 16.5f * d, 3.8f * d)
            c.drawRoundRect(rect, 1.3f * d, 1.3f * d, paint)
            paint.color = stripeCol
            c.drawRect(-6f * d, -2.0f * d, -3.8f * d, 2.0f * d, paint)
            c.drawRect(3f * d, -2.0f * d, 5.2f * d, 2.0f * d, paint)
            c.drawRect(11.5f * d, 0.3f * d, 13.3f * d, 3.7f * d, paint)
            c.restore()

            // Coal eyes & buttons scattered on the snow
            paint.color = cDark
            c.drawCircle(x - 6.5f * d, gy - 2.8f * d, 1.8f * d, paint)
            c.drawCircle(x + 4.5f * d, gy - 3.2f * d, 1.7f * d, paint)
            c.drawCircle(x - 2.2f * d, gy - 0.2f * d, 1.9f * d, paint)
            c.drawCircle(x + 1.8f * d, gy + 0.8f * d, 1.7f * d, paint)
            c.drawCircle(x + 8.5f * d, gy - 1.6f * d, 1.6f * d, paint)

            // Carrot nose lying sideways
            c.save()
            c.translate(x + 2.5f * d, gy - 3.6f * d)
            c.rotate(14f)
            paint.color = cCarrot
            path.reset()
            path.moveTo(-4.5f * d, -1.8f * d)
            path.lineTo(5.8f * d, 0f)
            path.lineTo(-4.5f * d, 1.8f * d)
            path.close()
            c.drawPath(path, paint)
            c.restore()

            // Exact hat / crown / helmet tilted on the snow
            val hatX = x - 14f * d
            val hatY = gy - 2.6f * d
            if (style == 0) {
                drawHat(c, hatX, hatY, -34f)
            } else {
                c.save()
                c.translate(hatX, hatY)
                c.rotate(-34f)
                when (style) {
                    1 -> {
                        paint.color = Color.parseColor("#D32F2F")
                        path.reset()
                        path.moveTo(-8.5f * d, 0f)
                        path.quadTo(0f, -16f * d, 8.5f * d, 0f)
                        path.close()
                        c.drawPath(path, paint)
                        paint.color = cBall
                        rect.set(-9.2f * d, -2f * d, 9.2f * d, 2f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                        c.drawCircle(2.5f * d, -12.5f * d, 2.8f * d, paint)
                    }
                    2 -> {
                        paint.color = Color.parseColor("#3B2A22")
                        rect.set(-10.5f * d, -2.2f * d, 10.5f * d, 2.2f * d)
                        c.drawOval(rect, paint)
                        rect.set(-7.2f * d, -8.2f * d, 7.2f * d, 6.2f * d)
                        c.drawArc(rect, 180f, 180f, true, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawRect(-7.1f * d, -2.8f * d, 7.1f * d, -1.0f * d, paint)
                    }
                    3 -> {
                        paint.color = Color.parseColor("#2B6CB0")
                        rect.set(-8f * d, -10.5f * d, 8f * d, 0f)
                        c.drawRoundRect(rect, 4f * d, 4f * d, paint)
                        paint.color = Color.parseColor("#DCE8F5")
                        rect.set(-9.8f * d, -4f * d, -5.6f * d, 4.5f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                        rect.set(5.6f * d, -4f * d, 9.8f * d, 4.5f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                        rect.set(-7.8f * d, -5.5f * d, 7.8f * d, -0.5f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                    }
                    4 -> {
                        paint.color = Color.parseColor("#FFD166")
                        path.reset()
                        path.moveTo(-7.5f * d, 0f); path.lineTo(-8.5f * d, -8f * d)
                        path.lineTo(-3.8f * d, -3.5f * d); path.lineTo(0f, -10.5f * d)
                        path.lineTo(3.8f * d, -3.5f * d); path.lineTo(8.5f * d, -8f * d)
                        path.lineTo(7.5f * d, 0f); path.close()
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.STROKE; paint.strokeWidth = 0.8f * d
                        paint.color = Color.parseColor("#B87212"); c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL; paint.color = Color.parseColor("#38BDF8")
                        c.drawCircle(0f, -3.2f * d, 1.5f * d, paint)
                    }
                    5 -> {
                        paint.color = Color.parseColor("#1E1B24")
                        path.reset()
                        path.moveTo(-12.5f * d, -1f * d)
                        path.quadTo(-8f * d, -9f * d, 0f, -10.5f * d)
                        path.quadTo(8f * d, -9f * d, 12.5f * d, -1f * d)
                        path.quadTo(6f * d, 1.6f * d, 0f, 1.2f * d)
                        path.quadTo(-6f * d, 1.6f * d, -12.5f * d, -1f * d)
                        path.close(); c.drawPath(path, paint)
                        paint.color = Color.parseColor("#C81E1E"); c.drawRect(-8f * d, -1.6f * d, 8f * d, 0.6f * d, paint)
                        paint.color = Color.parseColor("#FFD166"); c.drawCircle(0f, -5.2f * d, 1.8f * d, paint)
                    }
                    6 -> {
                        paint.color = Color.parseColor("#1E2B6B")
                        rect.set(-12.2f * d, -2.5f * d, 12.2f * d, 2.5f * d); c.drawOval(rect, paint)
                        path.reset()
                        path.moveTo(-7.2f * d, -0.5f * d)
                        path.quadTo(-1f * d, -10.5f * d, 4.5f * d, -18.5f * d)
                        path.quadTo(3.8f * d, -9.5f * d, 7.2f * d, -0.5f * d)
                        path.close(); c.drawPath(path, paint)
                        paint.color = Color.parseColor("#F59E0B"); c.drawRect(-6.8f * d, -2.5f * d, 6.8f * d, -0.6f * d, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawCircle(0.5f * d, -7.8f * d, 1.4f * d, paint); c.drawCircle(2.4f * d, -12.5f * d, 0.9f * d, paint)
                    }
                    7 -> {
                        paint.color = Color.parseColor("#FFFDF9")
                        c.drawCircle(-4.5f * d, -9.5f * d, 4.2f * d, paint)
                        c.drawCircle(4.5f * d, -9.5f * d, 4.2f * d, paint)
                        c.drawCircle(0f, -11.5f * d, 4.8f * d, paint)
                        rect.set(-7.2f * d, -8.5f * d, 7.2f * d, 0.3f * d)
                        c.drawRoundRect(rect, 1.6f * d, 1.6f * d, paint)
                        paint.color = Color.parseColor("#DC2626"); c.drawRect(-7.0f * d, -2.2f * d, 7.0f * d, -0.4f * d, paint)
                    }
                    8 -> {
                        paint.color = Color.parseColor("#6B4226")
                        path.reset()
                        path.moveTo(-12.8f * d, -3.2f * d)
                        path.quadTo(-8.5f * d, 2.2f * d, 0f, 1.6f * d)
                        path.quadTo(8.5f * d, 2.2f * d, 12.8f * d, -3.2f * d)
                        path.quadTo(8f * d, -1.2f * d, 0f, -1.6f * d)
                        path.quadTo(-8f * d, -1.2f * d, -12.8f * d, -3.2f * d)
                        path.close(); c.drawPath(path, paint)
                        path.reset()
                        path.moveTo(-6.8f * d, -0.5f * d); path.lineTo(-5.8f * d, -8.8f * d)
                        path.quadTo(0f, -7.0f * d, 5.8f * d, -8.8f * d); path.lineTo(6.8f * d, -0.5f * d)
                        path.close(); c.drawPath(path, paint)
                        paint.color = Color.parseColor("#3B2214"); c.drawRect(-6.5f * d, -2.8f * d, 6.5f * d, -0.8f * d, paint)
                        paint.color = Color.parseColor("#FFD166"); c.drawRect(-1.8f * d, -3.1f * d, 1.8f * d, -0.6f * d, paint)
                    }
                    else -> {
                        paint.color = Color.parseColor("#F5EFE0")
                        path.reset()
                        path.moveTo(-7.2f * d, -4f * d)
                        path.quadTo(-13.5f * d, -6.5f * d, -11.5f * d, -13.5f * d)
                        path.quadTo(-9.5f * d, -8.5f * d, -5.8f * d, -7.5f * d)
                        path.close(); c.drawPath(path, paint)
                        path.reset()
                        path.moveTo(7.2f * d, -4f * d)
                        path.quadTo(13.5f * d, -6.5f * d, 11.5f * d, -13.5f * d)
                        path.quadTo(9.5f * d, -8.5f * d, 5.8f * d, -7.5f * d)
                        path.close(); c.drawPath(path, paint)
                        paint.color = Color.parseColor("#8A9BB0")
                        rect.set(-8.2f * d, -9.2f * d, 8.2f * d, 7.2f * d)
                        c.drawArc(rect, 180f, 180f, true, paint)
                        paint.color = Color.parseColor("#475569"); c.drawRect(-8.4f * d, -2.6f * d, 8.4f * d, -0.4f * d, paint)
                        paint.color = Color.parseColor("#E2E8F0")
                        rect.set(-8.8f * d, -1.2f * d, 8.8f * d, 1.4f * d)
                        c.drawRoundRect(rect, 1.3f * d, 1.3f * d, paint)
                    }
                }
                c.restore()
            }

            if (nightGlow > 0.02f) {
                c.save()
                c.translate(x + 17f * d, gy - 11.5f * d)
                c.rotate(26f)
                paint.color = Color.parseColor("#B87A14")
                c.drawRect(-4f * d, 2.5f * d, 4f * d, 4.3f * d, paint)
                paint.color = Color.argb((0.92f * nightGlow * 255f).toInt().coerceIn(0, 255), 255, 214, 102)
                rect.set(-3.4f * d, 4.2f * d, 3.4f * d, 11.8f * d)
                c.drawRoundRect(rect, 1.2f * d, 1.2f * d, paint)
                paint.color = Color.parseColor("#9C6214")
                c.drawRect(-4f * d, 11.4f * d, 4f * d, 13.2f * d, paint)
                c.restore()
            }

            c.restore()
            paint.strokeCap = Paint.Cap.BUTT
        }

        private fun drawWaterSplashes(c: Canvas) {
            if (waterSplashes.isEmpty()) return
            paint.style = Paint.Style.FILL
            paint.shader = null
            paint.colorFilter = null
            for (ws in waterSplashes) {
                val p = (ws.life / max(0.05f, ws.maxLife)).coerceIn(0f, 1f)
                val alpha = max(0f, 1f - p * p)
                if (alpha <= 0.02f) continue
                val angDeg = atan2(ws.vy, ws.vx) * 57.29578f
                val spd = hypot(ws.vx, ws.vy)
                val stretch = min(2.1f, 1f + spd / (240f * d))
                c.save()
                c.translate(ws.x, ws.y)
                c.rotate(angDeg)
                paint.color = withAlpha(ws.color, (alpha * 0.9f * 255f).toInt().coerceIn(0, 255))
                rect.set(-ws.r * stretch, -ws.r * 0.68f, ws.r * stretch, ws.r * 0.68f)
                c.drawOval(rect, paint)
                c.restore()
            }
        }

        private fun drawSnowman(c: Canvas) {
            if (!snowmanOn || snowmanScale <= 0f) return
            val x = snowmanX
            val gy = snowmanY - snowmanJumpY
            val p = collapseP
            val q = p * p * (3f - 2f * p)
            val sc = snowmanScale * snowmanSize * max(1f, snowmanGiantScale)
            val style = snowmanStyle
            val showSunglasses = nightF <= 0.45f
            val nightGlow = if (nightF > 0.45f) min(1f, (nightF - 0.45f) / 0.25f) else 0f

            c.save()
            c.rotate(wobbleA.coerceIn(-25f, 25f), x, gy)
            if (!collapsed && !standingUp && abs(rollAngle) > 0.5f) c.rotate(rollAngle, x, gy - 36f * d * sc)
            c.scale(sc, sc, x, gy)

            val br = (if (style == 2) 16f else 17.5f) * d
            val mr = (if (style == 2) 11.8f else 12.6f) * d
            val hr = (if (style == 4) 9.4f else 9.0f) * d
            val standBy = gy - 15f * d
            val standMy = standBy - 24.5f * d
            val standHy = standMy - 17.5f * d
            val isRebuilding = standingUp

            fun hop(tv: Float, hv: Float): Float = sin(min(1f, tv * 1.15f) * PI.toFloat()) * hv * d
            val bReform = if (isRebuilding) ((1f - q) / 0.45f).coerceIn(0f, 1f) else max(0f, 1f - q * 1.85f)
            val mReform = if (isRebuilding) ((0.78f - q) / 0.45f).coerceIn(0f, 1f) else max(0f, 1f - q * 2.15f)
            val hReform = if (isRebuilding) ((0.58f - q) / 0.48f).coerceIn(0f, 1f) else max(0f, 1f - q * 2.45f)

            val ry = br * (1f - 0.55f * q)
            val mry = mr * (1f - 0.35f * q)
            val mrx = mr * (1f + 0.16f * q)
            val hry = hr * (1f - 0.28f * q)
            val hrx = hr * (1f + 0.12f * q)
            val bcx = x
            val bcy = lerp(standBy, gy - ry * 0.72f, q)
            val mcx = lerp(x, x + 10f * d, q)
            val mcy = lerp(standMy, gy - mry * 0.7f, q)
            val hcx = lerp(x, x - 12f * d, q)
            val hcy = lerp(standHy, gy - hry * 0.75f, q)

            val lHandX = mcx - mr - 11f * d
            val rHandX = mcx + mr + 11f * d
            val handY = mcy + lerp(-8f * d, 4f * d, q)
            val lanternAnchorX = lerp(lHandX, x - 16f * d, q)
            val lanternAnchorY = lerp(handY, gy - 3.5f * d, q) - hop(q, 8f)

            val ballC = if (style == 4) Color.parseColor("#EAF4FF") else cBall
            val lineC = if (style == 4) Color.parseColor("#8CBCE8") else cOutline
            val shadeC = if (style == 4) Color.parseColor("#B6D8FA") else Color.parseColor("#D4E2F6")

            // Tas de neige irregulier et fragments quand le bonhomme s'effondre
            if (q > 0.05f) {
                val moundT = min(1f, q * 1.18f)
                val mw = 46f * d * (0.45f + 0.55f * moundT)
                val mh = 17f * d * sin(min(1f, moundT) * PI.toFloat() * 0.5f)

                paint.style = Paint.Style.FILL
                paint.color = withAlpha(ballC, (moundT * 0.36f * 255f).toInt().coerceIn(0, 255))
                rect.set(x - mw * 1.24f, gy - 1f * d - 5.5f * d * moundT, x + mw * 1.24f, gy - 1f * d + 5.5f * d * moundT)
                c.drawOval(rect, paint)

                path.reset()
                path.moveTo(x - mw, gy + 0.5f * d)
                path.quadTo(x - mw * 0.78f, gy - mh * 0.58f, x - mw * 0.42f, gy - mh * 0.66f)
                path.quadTo(x - mw * 0.14f, gy - mh * 1.08f, x + mw * 0.1f, gy - mh * 0.86f)
                path.quadTo(x + mw * 0.45f, gy - mh * 0.96f, x + mw * 0.72f, gy - mh * 0.48f)
                path.quadTo(x + mw * 0.92f, gy - mh * 0.2f, x + mw, gy + 0.5f * d)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(ballC, (min(0.98f, moundT * 1.05f) * 255f).toInt().coerceIn(0, 255))
                c.drawPath(path, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 0.9f * d
                paint.color = withAlpha(lineC, (moundT * 0.72f * 255f).toInt().coerceIn(0, 255))
                c.drawPath(path, paint)

                path.reset()
                path.moveTo(x - mw * 0.68f, gy - 0.5f * d)
                path.quadTo(x - mw * 0.18f, gy - mh * 0.42f, x + mw * 0.22f, gy - mh * 0.28f)
                path.quadTo(x + mw * 0.55f, gy - mh * 0.36f, x + mw * 0.76f, gy - 0.5f * d)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(shadeC, (moundT * 0.55f * 255f).toInt().coerceIn(0, 255))
                c.drawPath(path, paint)

                val lumps = floatArrayOf(
                    -31f, -2.5f, 5.2f, 3.6f,
                    -17f, -5.2f, 4.5f, 3.2f,
                    14f, -4.8f, 5.6f, 3.8f,
                    29f, -2.8f, 4.6f, 3.1f,
                    -41f, -1.2f, 3.2f, 2.2f,
                    40f, -1.4f, 3.4f, 2.3f,
                    2f, -8.5f, 4.1f, 2.9f
                )
                var li = 0
                while (li + 3 < lumps.size) {
                    val lx = lumps[li]; val ly = lumps[li + 1]
                    val rxL = lumps[li + 2] * d * moundT
                    val ryL = lumps[li + 3] * d * moundT
                    val cxL = x + lx * d * moundT
                    val cyL = gy + ly * d * moundT
                    c.save()
                    c.translate(cxL, cyL)
                    c.rotate(lx * 0.04f * 57.2958f)
                    rect.set(-rxL, -ryL, rxL, ryL)
                    paint.style = Paint.Style.FILL
                    paint.color = withAlpha(ballC, (moundT * 0.95f * 255f).toInt().coerceIn(0, 255))
                    c.drawOval(rect, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.75f * d
                    paint.color = withAlpha(lineC, (moundT * 0.6f * 255f).toInt().coerceIn(0, 255))
                    c.drawOval(rect, paint)
                    c.restore()
                    li += 4
                }
            }

            // Bras : branches qui se detachent et rebondissent dans la neige
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeWidth = 1.8f * d
            paint.color = cArm
            if (q < 0.25f) {
                c.drawLine(mcx - mr + d, mcy, lHandX, handY, paint)
                c.drawLine(mcx + mr - d, mcy, rHandX, handY, paint)
            } else {
                val tw = (q - 0.25f) / 0.75f
                val armHop = hop(tw, 7f)
                c.drawLine(
                    lerp(mcx - mr + d, x - 28f * d, tw),
                    lerp(mcy, gy - 4.5f * d, tw) - armHop,
                    lerp(lHandX, x - 39f * d, tw),
                    lerp(handY, gy - 1.5f * d, tw) - armHop * 0.6f,
                    paint
                )
                c.drawLine(
                    lerp(mcx + mr - d, x + 22f * d, tw),
                    lerp(mcy, gy - 5f * d, tw) - armHop * 0.8f,
                    lerp(rHandX, x + 36f * d, tw),
                    lerp(handY, gy - 1.8f * d, tw) - armHop * 0.5f,
                    paint
                )
            }

            if (style == 1) {
                paint.style = Paint.Style.FILL
                paint.color = cRed
                val mx1 = lerp(lHandX, x - 39f * d, q)
                val mx2 = lerp(rHandX, x + 36f * d, q)
                val myM = lerp(handY, gy - 2f * d, q)
                c.drawCircle(mx1, myM, 2.8f * d, paint)
                c.drawCircle(mx2, myM, 2.8f * d, paint)
            } else if (style == 4) {
                c.save()
                c.translate(lerp(rHandX, x + 35f * d, q), lerp(handY, gy - 2.5f * d, q))
                c.rotate(84f * q)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.4f * d
                paint.color = Color.parseColor("#9BD8FF")
                c.drawLine(0f, 5f * d, 0f, -10f * d, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#FFE484")
                c.drawCircle(0f, -11.5f * d, 2.4f * d, paint)
                c.restore()
            } else if (style == 6) {
                c.save()
                c.translate(lerp(rHandX, x + 35f * d, q), lerp(handY, gy - 2.5f * d, q))
                c.rotate(84f * q)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.3f * d
                paint.color = Color.parseColor("#5C3D2E")
                c.drawLine(0f, 4f * d, 1.5f * d, -10f * d, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#FFD166")
                path.reset()
                val wx = 1.8f * d
                val wy = -11.5f * d
                for (si in 0 until 8) {
                    val ang = si * (PI / 4.0) - PI / 2.0
                    val rad = if (si % 2 == 0) 3.0f * d else 1.2f * d
                    val px = wx + cos(ang).toFloat() * rad
                    val py = wy + sin(ang).toFloat() * rad
                    if (si == 0) path.moveTo(px, py) else path.lineTo(px, py)
                }
                path.close()
                c.drawPath(path, paint)
                c.restore()
            }

            // Petite lanterne doree tenue la nuit
            if (nightGlow > 0.02f) {
                val flicker = 0.88f + 0.12f * sin(t * 9.5f + x * 0.05f)
                val swayDeg = ((1f - q) * sin(t * 2.2f) * 0.08f + q * 1.15f) * 57.2958f
                c.save()
                c.translate(lanternAnchorX, lanternAnchorY)
                c.rotate(swayDeg)
                paint.colorFilter = null

                ensurePerfSprites()
                val goldBmp = softGoldGlowBmp
                if (goldBmp != null) {
                    val hr = 20f * d
                    glowBmpPaint.xfermode = null
                    glowBmpPaint.colorFilter = null
                    glowBmpPaint.alpha = (0.58f * nightGlow * flicker * 255f).toInt().coerceIn(0, 255)
                    rect.set(-hr, 9.5f * d - hr, hr, 9.5f * d + hr)
                    c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                    glowBmpPaint.alpha = 255
                }

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.1f * d
                paint.color = Color.parseColor("#D99B26")
                c.drawCircle(0f, 1.8f * d, 1.8f * d, paint)

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#B87A14")
                path.reset()
                path.moveTo(-4.2f * d, 5.2f * d)
                path.lineTo(4.2f * d, 5.2f * d)
                path.quadTo(0f, 2.2f * d, -4.2f * d, 5.2f * d)
                path.close()
                c.drawPath(path, paint)

                paint.color = Color.argb((0.92f * nightGlow * 255f).toInt().coerceIn(0, 255), 255, 214, 102)
                rect.set(-3.4f * d, 5.2f * d, 3.4f * d, 13.4f * d)
                c.drawRoundRect(rect, 1.2f * d, 1.2f * d, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 0.9f * d
                paint.color = Color.parseColor("#9C6214")
                c.drawRoundRect(rect, 1.2f * d, 1.2f * d, paint)

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#FFFBEA")
                rect.set(-1.45f * d * flicker, 9.4f * d - 2.3f * d * flicker, 1.45f * d * flicker, 9.4f * d + 2.3f * d * flicker)
                c.drawOval(rect, paint)

                paint.color = Color.parseColor("#9C6214")
                rect.set(-4.2f * d, 13.2f * d, 4.2f * d, 15.0f * d)
                c.drawRoundRect(rect, 0.8f * d, 0.8f * d, paint)

                paint.colorFilter = lightFilter
                c.restore()
            }

            // 3 boules de neige (se fissurent a l'impact, se reforment en sequence)
            if (bReform > 0.02f) {
                val brx = br * (1f + 0.16f * q)
                val bry = ry * (if (isRebuilding) 0.65f + 0.35f * bReform else 1f)
                val aInt = (bReform * 255f).toInt().coerceIn(0, 255)
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(ballC, aInt)
                rect.set(bcx - brx, bcy - bry, bcx + brx, bcy + bry)
                c.drawOval(rect, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = d
                paint.color = withAlpha(lineC, aInt)
                c.drawOval(rect, paint)
            }

            if (mReform > 0.02f) {
                val mScale = if (isRebuilding) 0.65f + 0.35f * mReform else 1f
                val aInt = (mReform * 255f).toInt().coerceIn(0, 255)
                c.save()
                c.translate(mcx, mcy)
                c.rotate(0.18f * q * 57.2958f)
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(ballC, aInt)
                rect.set(-mrx * mScale, -mry * mScale, mrx * mScale, mry * mScale)
                c.drawOval(rect, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = d
                paint.color = withAlpha(lineC, aInt)
                c.drawOval(rect, paint)
                c.restore()
            }

            if (hReform > 0.02f) {
                val hScale = if (isRebuilding) 0.65f + 0.35f * hReform else 1f
                val aInt = (hReform * 255f).toInt().coerceIn(0, 255)
                c.save()
                c.translate(hcx, hcy)
                c.rotate(-0.25f * q * 57.2958f)
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(ballC, aInt)
                rect.set(-hrx * hScale, -hry * hScale, hrx * hScale, hry * hScale)
                c.drawOval(rect, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = d
                paint.color = withAlpha(lineC, aInt)
                c.drawOval(rect, paint)
                c.restore()
            }
            paint.style = Paint.Style.FILL

            // Fissures de fracture pendant l'eclatement ou la surcharge d'un bonhomme geant
            if (!isRebuilding && ((q > 0.03f && q < 0.6f) || snowmanStressCrack > 0.02f)) {
                val shatterA = if (q > 0.03f && q < 0.6f) min(1f, q * 4f) * max(0f, 1f - max(0f, q - 0.25f) / 0.35f) else 0f
                val crackA = max(shatterA, snowmanStressCrack)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = (1.35f + snowmanStressCrack * 0.55f) * d
                paint.color = withAlpha(lineC, (crackA * 0.95f * 255f).toInt().coerceIn(0, 255))
                path.reset()
                path.moveTo(bcx - 7f * d, bcy - ry * 0.75f)
                path.lineTo(bcx - 2f * d, bcy - ry * 0.15f)
                path.lineTo(bcx + 5f * d, bcy + ry * 0.28f)
                if (crackA > 0.28f) {
                    path.moveTo(bcx + 4f * d, bcy - ry * 0.55f)
                    path.lineTo(bcx - 1f * d, bcy - ry * 0.1f)
                    path.moveTo(mcx + 4f * d, mcy - mry * 0.65f)
                    path.lineTo(mcx - 1.5f * d, mcy - mry * 0.05f)
                    path.lineTo(mcx + 3f * d, mcy + mry * 0.4f)
                }
                if (snowmanStressCrack > 0.55f) {
                    path.moveTo(bcx - 2f * d, bcy - ry * 0.15f)
                    path.lineTo(bcx - 8f * d, bcy + ry * 0.35f)
                    path.moveTo(mcx - 1.5f * d, mcy - mry * 0.05f)
                    path.lineTo(mcx - 7f * d, mcy + mry * 0.28f)
                }
                c.drawPath(path, paint)
                paint.style = Paint.Style.FILL
            }

            // Boutons disperses sur le tas de neige
            val btnDys = floatArrayOf(-4.2f, 0.8f, 5.8f)
            val btnXScatter = floatArrayOf(-16f, 5f, -6f)
            val btnYRest = floatArrayOf(-3.5f, -2.2f, -4.8f)
            for (bi in btnDys.indices) {
                val scatterT = ((q - 0.15f) / 0.85f).coerceIn(0f, 1f)
                val bxBtn = if (q > 0.15f) lerp(mcx, x + btnXScatter[bi] * d, scatterT) else mcx
                val by = if (q > 0.15f) lerp(mcy + btnDys[bi] * d, gy + btnYRest[bi] * d, scatterT) - hop(scatterT, 6f) else mcy + btnDys[bi] * d
                if (style == 2) {
                    paint.color = Color.parseColor("#F2B134")
                    c.drawCircle(bxBtn, by, 1.45f * d, paint)
                } else if (style == 4) {
                    paint.color = Color.parseColor("#4FA8FF")
                    path.reset()
                    path.moveTo(bxBtn, by - 1.7f * d)
                    path.lineTo(bxBtn + 1.5f * d, by)
                    path.lineTo(bxBtn, by + 1.7f * d)
                    path.lineTo(bxBtn - 1.5f * d, by)
                    path.close()
                    c.drawPath(path, paint)
                } else if (style == 5) {
                    paint.color = Color.parseColor("#F59E0B")
                    c.drawCircle(bxBtn, by, 1.55f * d, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.6f * d
                    paint.color = Color.parseColor("#92400E")
                    c.drawCircle(bxBtn, by, 1.55f * d, paint)
                    paint.style = Paint.Style.FILL
                } else if (style == 6) {
                    paint.color = Color.parseColor("#FFD166")
                    path.reset()
                    path.moveTo(bxBtn, by - 1.9f * d)
                    path.lineTo(bxBtn + 0.6f * d, by - 0.6f * d)
                    path.lineTo(bxBtn + 1.9f * d, by)
                    path.lineTo(bxBtn + 0.6f * d, by + 0.6f * d)
                    path.lineTo(bxBtn, by + 1.9f * d)
                    path.lineTo(bxBtn - 0.6f * d, by + 0.6f * d)
                    path.lineTo(bxBtn - 1.9f * d, by)
                    path.lineTo(bxBtn - 0.6f * d, by - 0.6f * d)
                    path.close()
                    c.drawPath(path, paint)
                } else if (style == 7) {
                    paint.color = Color.parseColor("#DC2626")
                    c.drawCircle(bxBtn, by, 1.4f * d, paint)
                } else if (style == 8) {
                    paint.color = Color.parseColor("#B45309")
                    c.drawCircle(bxBtn, by, 1.45f * d, paint)
                } else if (style == 9) {
                    paint.color = Color.parseColor("#64748B")
                    c.drawCircle(bxBtn, by, 1.5f * d, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.6f * d
                    paint.color = Color.parseColor("#334155")
                    c.drawCircle(bxBtn, by, 1.5f * d, paint)
                    paint.style = Paint.Style.FILL
                } else {
                    paint.color = if (style == 1) cRed else cDark
                    c.drawCircle(bxBtn, by, 1.3f * d, paint)
                }
            }

            // Visage (disparait progressivement si casse, reapparait avec la tete)
            if (hReform > 0.04f) {
                c.save()
                c.translate(hcx, hcy)
                c.rotate(65f * q)
                val fAlpha = hReform
                if (style == 3 || style == 1) {
                    paint.color = Color.argb((0.45f * fAlpha * 255f).toInt().coerceIn(0, 255), 244, 114, 134)
                    c.drawCircle(-4.6f * d, 1.2f * d, 1.6f * d, paint)
                    c.drawCircle(4.6f * d, 1.2f * d, 1.6f * d, paint)
                }
                paint.color = withAlpha(cDark, (fAlpha * 255f).toInt().coerceIn(0, 255))
                c.drawCircle(-3.2f * d, -2f * d, 1.2f * d, paint)
                c.drawCircle(3.2f * d, -2f * d, 1.2f * d, paint)
                if (style == 2) {
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.85f * d
                    paint.color = withAlpha(Color.parseColor("#FFD166"), (fAlpha * 255f).toInt().coerceIn(0, 255))
                    c.drawCircle(3.2f * d, -2f * d, 2.3f * d, paint)
                    path.reset()
                    path.moveTo(5.4f * d, -1.5f * d)
                    path.quadTo(6.2f * d, 2.5f * d, 4.8f * d, 5.5f * d)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                } else if (style == 5) {
                    val epC = withAlpha(Color.parseColor("#111827"), (fAlpha * 255f).toInt().coerceIn(0, 255))
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.9f * d
                    paint.color = epC
                    c.drawLine(-7.8f * d, -4.8f * d, 6.2f * d, 0.8f * d, paint)
                    paint.style = Paint.Style.FILL
                    c.drawCircle(-3.2f * d, -2f * d, 2.1f * d, paint)
                }
                if (showSunglasses) {
                    val frameC = when (style) {
                        1 -> Color.parseColor("#D62839")
                        4 -> Color.parseColor("#1E3A8A")
                        else -> Color.parseColor("#1E242E")
                    }
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 1.15f * d
                    paint.color = withAlpha(frameC, (fAlpha * 255f).toInt().coerceIn(0, 255))
                    c.drawLine(-7.8f * d, -2.5f * d, -6.2f * d, -2.3f * d, paint)
                    c.drawLine(6.2f * d, -2.3f * d, 7.8f * d, -2.5f * d, paint)
                    c.drawLine(-0.8f * d, -2.5f * d, 0.8f * d, -2.5f * d, paint)
                    for (lx in floatArrayOf(-3.4f * d, 3.4f * d)) {
                        rect.set(lx - 2.6f * d, -3.9f * d, lx + 2.6f * d, -0.5f * d)
                        paint.style = Paint.Style.FILL
                        paint.color = withAlpha(Color.parseColor("#0F172A"), (fAlpha * 255f).toInt().coerceIn(0, 255))
                        c.drawRoundRect(rect, 1.3f * d, 1.3f * d, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 1.05f * d
                        paint.color = withAlpha(frameC, (fAlpha * 255f).toInt().coerceIn(0, 255))
                        c.drawRoundRect(rect, 1.3f * d, 1.3f * d, paint)
                        paint.strokeWidth = 0.75f * d
                        paint.color = Color.argb((0.78f * fAlpha * 255f).toInt().coerceIn(0, 255), 255, 255, 255)
                        c.drawLine(lx - 1.5f * d, -3.2f * d, lx - 0.1f * d, -1.4f * d, paint)
                    }
                    paint.style = Paint.Style.FILL
                }
                path.reset()
                path.moveTo(0f, 0f)
                path.lineTo((if (style == 3) 7.2f else 9f) * d, 1.5f * d)
                path.lineTo(0f, 2.5f * d)
                path.close()
                paint.color = withAlpha(cCarrot, (fAlpha * 255f).toInt().coerceIn(0, 255))
                c.drawPath(path, paint)

                paint.color = withAlpha(cDark, (fAlpha * 255f).toInt().coerceIn(0, 255))
                val smileX = floatArrayOf(-2.8f, -1.4f, 0f, 1.4f, 2.8f)
                val smileY = floatArrayOf(3.6f, 4.3f, 4.5f, 4.3f, 3.6f)
                for (si in smileX.indices) {
                    c.drawCircle(smileX[si] * d, smileY[si] * d, 0.55f * d, paint)
                }
                c.restore()
            }

            // Carotte et lunettes de soleil posees sur le tas de neige quand le bonhomme est eclate
            if (q >= 0.2f) {
                val sT = min(1f, (q - 0.2f) / 0.8f)
                val sAlpha = (sT * 255f).toInt().coerceIn(0, 255)
                c.save()
                c.translate(lerp(hcx, x + 16f * d, sT), lerp(hcy, gy - 5f * d, sT) - hop(sT, 9f))
                c.rotate(0.32f * sT * 57.2958f)
                paint.color = withAlpha(cCarrot, sAlpha)
                path.reset()
                path.moveTo(0f, -1f * d)
                path.lineTo(8f * d, 0.5f * d)
                path.lineTo(0f, 1.5f * d)
                path.close()
                c.drawPath(path, paint)
                c.restore()

                if (showSunglasses) {
                    c.save()
                    c.translate(lerp(hcx, x - 9f * d, sT), lerp(hcy, gy - 4f * d, sT) - hop(sT, 7f))
                    c.rotate(-0.42f * sT * 57.2958f)
                    val frameC = when (style) {
                        1 -> Color.parseColor("#D62839")
                        4 -> Color.parseColor("#1E3A8A")
                        else -> Color.parseColor("#1E242E")
                    }
                    for (lx in floatArrayOf(-3.1f * d, 3.1f * d)) {
                        rect.set(lx - 2.3f * d, -1.6f * d, lx + 2.3f * d, 1.4f * d)
                        paint.style = Paint.Style.FILL
                        paint.color = withAlpha(Color.parseColor("#0F172A"), sAlpha)
                        c.drawRoundRect(rect, 1.1f * d, 1.1f * d, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 0.95f * d
                        paint.color = withAlpha(frameC, sAlpha)
                        c.drawRoundRect(rect, 1.1f * d, 1.1f * d, paint)
                    }
                    paint.style = Paint.Style.FILL
                    c.restore()
                }
            }

            // Echarpe affaissee sur le tas / noeud papillon
            val neckY = lerp(hcy + hr - 3f * d, gy - 11.5f * d, q) - hop(q, 5f)
            val scarfX = lerp(hcx, x - 2f * d, q)
            val tail = lerp(9.5f * d, 6f * d, q)
            if (style == 2) {
                paint.color = Color.parseColor("#C62828")
                path.reset()
                path.moveTo(scarfX, neckY + 2f * d)
                path.lineTo(scarfX - 5.5f * d, neckY - 0.5f * d)
                path.lineTo(scarfX - 5.5f * d, neckY + 4.5f * d)
                path.close()
                c.drawPath(path, paint)
                path.reset()
                path.moveTo(scarfX, neckY + 2f * d)
                path.lineTo(scarfX + 5.5f * d, neckY - 0.5f * d)
                path.lineTo(scarfX + 5.5f * d, neckY + 4.5f * d)
                path.close()
                c.drawPath(path, paint)
                c.drawCircle(scarfX, neckY + 2f * d, 1.5f * d, paint)
            } else {
                val scarfC = when (style) {
                    1 -> Color.parseColor("#2E9E5B")
                    3 -> Color.parseColor("#2B6CB0")
                    4 -> Color.parseColor("#1D3557")
                    5 -> Color.parseColor("#B91C1C")
                    6 -> Color.parseColor("#6D28D9")
                    7 -> Color.parseColor("#9F1239")
                    8 -> Color.parseColor("#C2410C")
                    9 -> Color.parseColor("#0E7490")
                    else -> Color.parseColor("#D64550")
                }
                val stripeC = when (style) {
                    1 -> Color.parseColor("#D62F3A")
                    3 -> Color.parseColor("#90CDF4")
                    4 -> Color.parseColor("#FFD166")
                    5 -> Color.parseColor("#1F2937")
                    6 -> Color.parseColor("#FFD166")
                    7 -> Color.parseColor("#FFF7ED")
                    8 -> Color.parseColor("#FEF3C7")
                    9 -> Color.parseColor("#FCD34D")
                    else -> Color.parseColor("#B02A37")
                }
                paint.color = scarfC
                rect.set(scarfX - 8f * d, neckY, scarfX + 8f * d, neckY + 4.5f * d)
                c.drawRoundRect(rect, d, d, paint)
                rect.set(scarfX + 3f * d, neckY + 2f * d, scarfX + 7f * d, neckY + 2f * d + tail + d)
                c.drawRoundRect(rect, d, d, paint)
                paint.color = stripeC
                c.drawRect(scarfX - 4f * d, neckY + 0.5f * d, scarfX - 1.8f * d, neckY + 4f * d, paint)
                c.drawRect(scarfX + 2f * d, neckY + 0.5f * d, scarfX + 4.2f * d, neckY + 4f * d, paint)
                c.drawRect(scarfX + 3.2f * d, neckY + tail * 0.55f, scarfX + 6.8f * d, neckY + tail * 0.55f + 1.8f * d, paint)
            }

            // Chapeau / Bonnet / Couronne projete dans la neige avec un arc realiste
            val hatX = lerp(x, x - 34f * d, q)
            val hatY = lerp(standHy - hr + 2f * d, gy - 4f * d, q) - hop(q, 14f)
            val hatRot = lerp(0f, -112f, q)
            if (style == 0) {
                drawHat(c, hatX, hatY, hatRot)
            } else {
                c.save()
                c.translate(hatX, hatY)
                c.rotate(hatRot)
                when (style) {
                    1 -> {
                        paint.color = Color.parseColor("#D32F2F")
                        path.reset()
                        path.moveTo(-8.5f * d, 0f)
                        path.quadTo(0f, -16f * d, 8.5f * d, 0f)
                        path.close()
                        c.drawPath(path, paint)
                        paint.color = cBall
                        rect.set(-9.2f * d, -2f * d, 9.2f * d, 2f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                        c.drawCircle(2.5f * d, -12.5f * d, 2.8f * d, paint)
                    }
                    2 -> {
                        paint.color = Color.parseColor("#3B2A22")
                        rect.set(-10.5f * d, -2.2f * d, 10.5f * d, 2.2f * d)
                        c.drawOval(rect, paint)
                        rect.set(-7.2f * d, -8.2f * d, 7.2f * d, 6.2f * d)
                        c.drawArc(rect, 180f, 180f, true, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawRect(-7.1f * d, -2.8f * d, 7.1f * d, -1.0f * d, paint)
                    }
                    3 -> {
                        paint.color = Color.parseColor("#2B6CB0")
                        rect.set(-8f * d, -10.5f * d, 8f * d, 0f)
                        c.drawRoundRect(rect, 4f * d, 4f * d, paint)
                        paint.color = Color.parseColor("#DCE8F5")
                        rect.set(-9.8f * d, -4f * d, -5.6f * d, 4.5f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                        rect.set(5.6f * d, -4f * d, 9.8f * d, 4.5f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                        rect.set(-7.8f * d, -5.5f * d, 7.8f * d, -0.5f * d)
                        c.drawRoundRect(rect, 2f * d, 2f * d, paint)
                    }
                    4 -> {
                        paint.color = Color.parseColor("#FFD166")
                        path.reset()
                        path.moveTo(-7.5f * d, 0f)
                        path.lineTo(-8.5f * d, -8f * d)
                        path.lineTo(-3.8f * d, -3.5f * d)
                        path.lineTo(0f, -10.5f * d)
                        path.lineTo(3.8f * d, -3.5f * d)
                        path.lineTo(8.5f * d, -8f * d)
                        path.lineTo(7.5f * d, 0f)
                        path.close()
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 0.8f * d
                        paint.color = Color.parseColor("#B87212")
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#38BDF8")
                        c.drawCircle(0f, -3.2f * d, 1.5f * d, paint)
                    }
                    5 -> {
                        paint.color = Color.parseColor("#1E1B24")
                        path.reset()
                        path.moveTo(-12.5f * d, -1f * d)
                        path.quadTo(-8f * d, -9f * d, 0f, -10.5f * d)
                        path.quadTo(8f * d, -9f * d, 12.5f * d, -1f * d)
                        path.quadTo(6f * d, 1.6f * d, 0f, 1.2f * d)
                        path.quadTo(-6f * d, 1.6f * d, -12.5f * d, -1f * d)
                        path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.parseColor("#C81E1E")
                        c.drawRect(-8f * d, -1.6f * d, 8f * d, 0.6f * d, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawCircle(0f, -5.2f * d, 1.8f * d, paint)
                    }
                    6 -> {
                        paint.color = Color.parseColor("#1E2B6B")
                        rect.set(-12.2f * d, -2.5f * d, 12.2f * d, 2.5f * d)
                        c.drawOval(rect, paint)
                        path.reset()
                        path.moveTo(-7.2f * d, -0.5f * d)
                        path.quadTo(-1f * d, -10.5f * d, 4.5f * d, -18.5f * d)
                        path.quadTo(3.8f * d, -9.5f * d, 7.2f * d, -0.5f * d)
                        path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.parseColor("#F59E0B")
                        c.drawRect(-6.8f * d, -2.5f * d, 6.8f * d, -0.6f * d, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawCircle(0.5f * d, -7.8f * d, 1.4f * d, paint)
                        c.drawCircle(2.4f * d, -12.5f * d, 0.9f * d, paint)
                    }
                    7 -> {
                        paint.color = Color.parseColor("#FFFDF9")
                        c.drawCircle(-4.5f * d, -9.5f * d, 4.2f * d, paint)
                        c.drawCircle(4.5f * d, -9.5f * d, 4.2f * d, paint)
                        c.drawCircle(0f, -11.5f * d, 4.8f * d, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 0.7f * d
                        paint.color = Color.parseColor("#B9CBE6")
                        c.drawCircle(-4.5f * d, -9.5f * d, 4.2f * d, paint)
                        c.drawCircle(4.5f * d, -9.5f * d, 4.2f * d, paint)
                        c.drawCircle(0f, -11.5f * d, 4.8f * d, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#FFFDF9")
                        rect.set(-7.2f * d, -8.5f * d, 7.2f * d, 0.3f * d)
                        c.drawRoundRect(rect, 1.6f * d, 1.6f * d, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 0.7f * d
                        paint.color = Color.parseColor("#B9CBE6")
                        c.drawRoundRect(rect, 1.6f * d, 1.6f * d, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#DC2626")
                        c.drawRect(-7.0f * d, -2.2f * d, 7.0f * d, -0.4f * d, paint)
                    }
                    8 -> {
                        paint.color = Color.parseColor("#6B4226")
                        path.reset()
                        path.moveTo(-12.8f * d, -3.2f * d)
                        path.quadTo(-8.5f * d, 2.2f * d, 0f, 1.6f * d)
                        path.quadTo(8.5f * d, 2.2f * d, 12.8f * d, -3.2f * d)
                        path.quadTo(8f * d, -1.2f * d, 0f, -1.6f * d)
                        path.quadTo(-8f * d, -1.2f * d, -12.8f * d, -3.2f * d)
                        path.close()
                        c.drawPath(path, paint)
                        path.reset()
                        path.moveTo(-6.8f * d, -0.5f * d)
                        path.lineTo(-5.8f * d, -8.8f * d)
                        path.quadTo(0f, -7.0f * d, 5.8f * d, -8.8f * d)
                        path.lineTo(6.8f * d, -0.5f * d)
                        path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.parseColor("#3B2214")
                        c.drawRect(-6.5f * d, -2.8f * d, 6.5f * d, -0.8f * d, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawRect(-1.8f * d, -3.1f * d, 1.8f * d, -0.6f * d, paint)
                    }
                    else -> {
                        paint.color = Color.parseColor("#F5EFE0")
                        path.reset()
                        path.moveTo(-7.2f * d, -4f * d)
                        path.quadTo(-13.5f * d, -6.5f * d, -11.5f * d, -13.5f * d)
                        path.quadTo(-9.5f * d, -8.5f * d, -5.8f * d, -7.5f * d)
                        path.close()
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 0.7f * d
                        paint.color = Color.parseColor("#BFA988")
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#F5EFE0")
                        path.reset()
                        path.moveTo(7.2f * d, -4f * d)
                        path.quadTo(13.5f * d, -6.5f * d, 11.5f * d, -13.5f * d)
                        path.quadTo(9.5f * d, -8.5f * d, 5.8f * d, -7.5f * d)
                        path.close()
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.STROKE
                        paint.color = Color.parseColor("#BFA988")
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#8A9BB0")
                        rect.set(-8.2f * d, -9.2f * d, 8.2f * d, 7.2f * d)
                        c.drawArc(rect, 180f, 180f, true, paint)
                        paint.color = Color.parseColor("#475569")
                        c.drawRect(-8.4f * d, -2.6f * d, 8.4f * d, -0.4f * d, paint)
                        paint.color = Color.parseColor("#E2E8F0")
                        rect.set(-8.8f * d, -1.2f * d, 8.8f * d, 1.4f * d)
                        c.drawRoundRect(rect, 1.3f * d, 1.3f * d, paint)
                    }
                }
                c.restore()
            }

            c.restore()
            paint.strokeCap = Paint.Cap.BUTT
        }

        private fun drawSnowmanDebris(c: Canvas) {
            if (snowmanDebris.isEmpty()) return
            val brightSnow = cBall
            val shadeSnow = cOutline
            for (db in snowmanDebris) {
                val frac = (db.life / db.maxLife).coerceIn(0f, 1f)
                when (db.kind) {
                    2 -> {
                        val fade = if (frac < 0.14f) frac / 0.14f else max(0f, 1f - (frac - 0.14f) / 0.86f)
                        val a = db.alpha * fade
                        if (a <= 0.01f) continue
                        c.save()
                        c.translate(db.x, db.y)
                        c.rotate(db.rot * 57.2958f)
                        c.scale(db.stretch, 1f)
                        val rad = max(2f, db.r)
                        paint.style = Paint.Style.FILL
                        paint.shader = RadialGradient(
                            0f, 0f, rad,
                            intArrayOf(
                                withAlpha(brightSnow, (a * 255f).toInt().coerceIn(0, 255)),
                                withAlpha(brightSnow, (a * 0.45f * 255f).toInt().coerceIn(0, 255)),
                                withAlpha(brightSnow, 0)
                            ),
                            floatArrayOf(0f, 0.5f, 1f),
                            Shader.TileMode.CLAMP
                        )
                        c.drawCircle(0f, 0f, rad, paint)
                        paint.shader = null
                        c.restore()
                    }
                    0 -> {
                        val fade = if (frac < 0.08f) frac / 0.08f else max(0f, 1f - (frac - 0.08f) / 0.92f)
                        val a = db.alpha * fade
                        if (a <= 0.01f) continue
                        paint.style = Paint.Style.FILL
                        paint.color = withAlpha(brightSnow, (a * 0.28f * 255f).toInt().coerceIn(0, 255))
                        c.drawCircle(db.x, db.y, db.r * 1.9f, paint)
                        paint.color = withAlpha(brightSnow, (a * 255f).toInt().coerceIn(0, 255))
                        c.drawCircle(db.x, db.y, db.r * 0.9f, paint)
                    }
                    else -> {
                        val fade = if (frac > 0.72f) max(0f, 1f - (frac - 0.72f) / 0.28f) else 1f
                        val a = db.alpha * fade
                        if (a <= 0.01f) continue
                        c.save()
                        c.translate(db.x, db.y)
                        c.rotate(db.rot * 57.2958f)
                        c.scale(1f, db.stretch)
                        path.reset()
                        path.moveTo(-db.r, 0.1f * db.r)
                        path.quadTo(-db.r * 0.65f, -db.r * 0.95f, 0.1f * db.r, -db.r * 0.85f)
                        path.quadTo(db.r * 0.95f, -db.r * 0.72f, db.r * 0.92f, 0.15f * db.r)
                        path.quadTo(db.r * 0.45f, db.r * 0.88f, -db.r * 0.25f, db.r * 0.75f)
                        path.quadTo(-db.r * 0.9f, db.r * 0.6f, -db.r, 0.1f * db.r)
                        path.close()
                        paint.style = Paint.Style.FILL
                        paint.color = withAlpha(brightSnow, (a * 255f).toInt().coerceIn(0, 255))
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 0.75f * d
                        paint.color = withAlpha(shadeSnow, (a * 0.75f * 255f).toInt().coerceIn(0, 255))
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        c.restore()
                    }
                }
            }
            paint.shader = null
            paint.style = Paint.Style.FILL
        }

        private fun drawPlowSnowBank(c: Canvas, s: Float, load: Float, lamp: Float) {
            val bankH = 7f + 23f * load
            val bankLen = 36f + 24f * load
            val roll = plowMotion * 2.1f
            val snowLit = cSnow
            val snowMid = lerpColor(cSnow, Color.rgb(175, 205, 236), 0.32f)
            val snowShadow = lerpColor(cSnow, Color.rgb(130, 165, 205), 0.55f)

            c.save()
            c.translate(plowX, h - 2f * d)
            c.scale(s * d * plowDir, s * d)

            paint.style = Paint.Style.FILL
            paint.color = Color.argb(61, 12, 24, 42)
            rect.set(76f + bankLen * 0.44f - (20f + bankLen * 0.48f), -1.7f, 76f + bankLen * 0.44f + (20f + bankLen * 0.48f), 3.7f)
            c.drawOval(rect, paint)

            val xStart = 58f
            val xPeak = 82f + 6f * load
            val xMid = xPeak + bankLen * 0.45f
            val xToe = 84f + bankLen
            val lump1 = sin(roll) * 2.2f * load
            val lump2 = cos(roll * 1.35f + 1.1f) * 2.0f * load

            path.reset()
            path.moveTo(xStart, 0.6f)
            path.lineTo(xStart + 3f, -bankH * 0.72f)
            path.quadTo(xPeak - 6f, -bankH * 1.06f + lump1, xPeak + 4f, -bankH * 0.96f + lump2)
            path.cubicTo(
                xPeak + bankLen * 0.22f, -bankH * 0.86f - lump1 * 0.7f,
                xMid, -bankH * 0.5f + lump2 * 0.8f,
                xToe, 0.6f
            )
            path.close()

            paint.shader = LinearGradient(0f, -bankH, 0f, 1f, intArrayOf(snowLit, snowMid, snowShadow), floatArrayOf(0f, 0.62f, 1f), Shader.TileMode.CLAMP)
            c.drawPath(path, paint)
            paint.shader = null

            paint.color = withAlpha(snowLit, 235)
            for (k in 0..2) {
                val u = (k + ((roll * 0.14f) % 1f)) / 3f
                val px = xPeak - 2f + u * (bankLen * 0.72f)
                val py = -bankH * (0.72f * (1f - u * 0.72f))
                val rx = (6.5f + 4.5f * load) * (1f - u * 0.35f)
                val ry = (4.2f + 3.2f * load) * (1f - u * 0.3f)
                c.save()
                c.translate(px, py)
                c.rotate(18.3f)
                rect.set(-rx, -ry, rx, ry)
                c.drawOval(rect, paint)
                c.restore()
            }

            paint.color = withAlpha(snowShadow, 115)
            path.reset()
            path.moveTo(xPeak - 4f, -bankH * 0.42f)
            path.quadTo(xPeak + bankLen * 0.25f, -bankH * 0.26f + lump1 * 0.5f, xToe - 8f, -1.2f)
            path.quadTo(xPeak + bankLen * 0.2f, -bankH * 0.1f, xPeak - 2f, -bankH * 0.18f)
            path.close()
            c.drawPath(path, paint)

            if (lamp > 0.08f) {
                val cf = paint.colorFilter
                paint.colorFilter = null
                c.save()
                path.reset()
                path.moveTo(xStart, 0.6f)
                path.lineTo(xStart + 3f, -bankH * 0.72f)
                path.quadTo(xPeak - 6f, -bankH * 1.06f + lump1, xPeak + 4f, -bankH * 0.96f + lump2)
                path.cubicTo(
                    xPeak + bankLen * 0.22f, -bankH * 0.86f - lump1 * 0.7f,
                    xMid, -bankH * 0.5f + lump2 * 0.8f,
                    xToe, 0.6f
                )
                path.close()
                c.clipPath(path)
                val rad = max(4f, 34f + bankLen * 0.45f)
                paint.shader = RadialGradient(
                    86f, -bankH * 0.55f, rad,
                    intArrayOf(
                        Color.argb((118f * lamp).toInt().coerceIn(0, 255), 255, 240, 178),
                        Color.argb((56f * lamp).toInt().coerceIn(0, 255), 255, 228, 148),
                        Color.argb(0, 255, 228, 148)
                    ),
                    floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
                )
                c.drawRect(xStart, -bankH * 1.4f, xToe + 12f, bankH * 0.2f, paint)
                paint.shader = null
                c.restore()
                paint.colorFilter = cf
            }

            c.restore()
        }

        private fun drawPlowBladeCurl(c: Canvas, load: Float, lamp: Float) {
            val waveH = 7.5f + 16.5f * load
            val roll = plowMotion * 2.4f
            val snowLit = cSnow
            val snowMid = lerpColor(cSnow, Color.rgb(178, 207, 238), 0.30f)
            val snowDeep = lerpColor(cSnow, Color.rgb(122, 158, 200), 0.58f)

            paint.style = Paint.Style.FILL
            paint.color = Color.argb(82, 22, 42, 68)
            path.reset()
            path.moveTo(53.5f, -0.8f)
            path.quadTo(68f, -2.5f, 84.5f, -2.2f)
            path.lineTo(83f, -0.2f)
            path.quadTo(67f, -0.2f, 53.5f, 0.2f)
            path.close()
            c.drawPath(path, paint)

            val curlShift = sin(roll) * 1.3f * load
            fun buildCurlPath() {
                path.reset()
                path.moveTo(54.5f, -1.0f)
                path.quadTo(53.5f, -waveH * 0.56f, 60.5f, -waveH * 0.96f)
                path.cubicTo(68.5f, -waveH * 1.14f + curlShift, 79.5f, -waveH * 1.04f - curlShift * 0.7f, 85.5f + 6f * load, -waveH * 0.56f)
                path.quadTo(91f + 9f * load, -waveH * 0.2f, 92f + 10f * load, -1.1f)
                path.quadTo(72f, -1.4f, 54.5f, -1.0f)
                path.close()
            }

            buildCurlPath()
            paint.shader = LinearGradient(54f, -waveH, 92f, -1f, intArrayOf(snowDeep, snowMid, snowLit, snowMid), floatArrayOf(0f, 0.32f, 0.68f, 1f), Shader.TileMode.CLAMP)
            c.drawPath(path, paint)
            paint.shader = null

            c.save()
            buildCurlPath()
            c.clipPath(path)

            paint.color = withAlpha(snowDeep, 148)
            path.reset()
            path.moveTo(61f, -waveH * 0.65f)
            path.quadTo(73f, -waveH * 0.82f + curlShift * 0.6f, 84f, -waveH * 0.45f)
            path.quadTo(75f, -waveH * 0.56f, 63f, -waveH * 0.4f)
            path.close()
            c.drawPath(path, paint)

            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeWidth = 2.4f
            paint.color = withAlpha(snowLit, 198)
            for (r in 0..2) {
                val ph = (roll * 0.22f + r * 0.33f) % 1f
                val rx = 59f + ph * (24f + 5f * load)
                val ry = -2.2f - sin(ph * PI.toFloat()) * (waveH * 0.74f) + 3.2f
                val arcR = 3.6f + 1.8f * load
                rect.set(rx - arcR, ry - arcR, rx + arcR, ry + arcR)
                c.drawArc(rect, 194f, 144f, false, paint)
            }
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT

            if (lamp > 0.08f) {
                val cf = paint.colorFilter
                paint.colorFilter = null
                paint.shader = RadialGradient(
                    73f, -waveH * 0.82f, 24f,
                    Color.argb((132f * lamp).toInt().coerceIn(0, 255), 255, 242, 185),
                    Color.argb(0, 255, 242, 185),
                    Shader.TileMode.CLAMP
                )
                c.drawRect(52f, -waveH * 1.3f, 104f, waveH * 0.1f, paint)
                paint.shader = null
                paint.colorFilter = cf
            }
            c.restore()

            paint.color = withAlpha(snowMid, 235)
            path.reset()
            path.moveTo(47f, 0.4f)
            path.quadTo(51.5f, -3.8f - 1.8f * load, 57f, -1.5f)
            path.quadTo(54f, 0.6f, 47f, 0.4f)
            path.close()
            c.drawPath(path, paint)
        }

        private fun drawPlowClods(c: Canvas) {
            if (plowClods.isEmpty()) return
            val snowLit = cSnow
            val snowShade = lerpColor(cSnow, Color.rgb(145, 180, 220), 0.45f)
            val lamp = 0.35f + 0.65f * nightF
            val s = plowS()
            paint.style = Paint.Style.FILL

            for (clod in plowClods) {
                val k = 1f - clod.life / clod.maxLife
                val alpha = (k * 1.25f).coerceIn(0f, 1f)
                var warmMix = 0f
                if (plowing && lamp > 0.1f) {
                    val dx = (clod.x - plowX) * plowDir
                    val dy = clod.y - plowY
                    if (dx > 40f * d * s && dx < 145f * d * s && dy > -35f * d * s && dy < 5f * d * s) {
                        warmMix = 0.38f * lamp
                    }
                }
                if (clod.isSpray) {
                    val col = if (warmMix > 0f) lerpColor(snowLit, Color.rgb(255, 242, 192), warmMix) else snowLit
                    paint.color = withAlpha(col, (224f * alpha).toInt())
                    c.drawCircle(clod.x, clod.y, clod.r * (0.75f + 0.35f * k), paint)
                } else {
                    val topCol = if (warmMix > 0f) lerpColor(snowLit, Color.rgb(255, 240, 185), warmMix) else snowLit
                    c.save()
                    c.translate(clod.x, clod.y)
                    c.rotate(clod.rot * 57.29578f)
                    val r = clod.r * (0.65f + 0.35f * k)
                    paint.color = withAlpha(snowShade, (235f * alpha).toInt())
                    rect.set(0.25f * r - r * 1.05f, 0.25f * r - r * 0.78f, 0.25f * r + r * 1.05f, 0.25f * r + r * 0.78f)
                    c.drawOval(rect, paint)
                    paint.color = withAlpha(topCol, (245f * alpha).toInt())
                    c.drawCircle(-0.22f * r, -0.18f * r, r * 0.72f, paint)
                    c.drawCircle(0.32f * r, -0.08f * r, r * 0.62f, paint)
                    c.drawCircle(0.05f * r, 0.20f * r, r * 0.56f, paint)
                    c.restore()
                }
            }
        }

        private fun drawPlow(c: Canvas) {
            if (!plowing) return
            val s = plowS()
            val gy = h - 2f * d
            val cf = lightFilter
            val lamp = 0.35f + 0.65f * nightF
            val load = max(0.08f, plowSnowLoad)
            paint.style = Paint.Style.FILL

            if (plowEdge == 0) {
                drawPlowSnowBank(c, s, load, lamp)
                if (rubbleOn) {
                    val r = rubbleSize
                    val by = gy - moundH * 0.45f
                    paint.color = cBall
                    c.drawCircle(rubbleX, by - 12f * d * r, 12f * d * r, paint)
                    c.drawCircle(rubbleX - plowDir * 15f * d * r, by - 8f * d * r, 8f * d * r, paint)
                    c.drawCircle(rubbleX + plowDir * 6f * d * r, by - 26f * d * r, 7f * d * r, paint)
                    paint.color = cHat
                    rect.set(rubbleX - 9f * d * r, by - 4f * d * r, rubbleX - 1f * d * r, by - 1f * d * r)
                    c.drawRect(rect, paint)
                }
            }

            val bounce = abs(sin(t * 24f)) * plowBounceAmp
            c.save()
            c.translate(plowX, plowY)
            c.rotate(plowAngle)
            c.translate(0f, -bounce)
            c.scale(s * d * plowDir, s * d)

            // phares : faisceau degrade + flaques sur la neige devant
            paint.colorFilter = null
            path.reset()
            path.moveTo(41f, -30f)
            path.lineTo(152f, -16f)
            path.lineTo(152f, 4f)
            path.lineTo(41f, -20f)
            path.close()
            paint.shader = LinearGradient(
                41f, -24f, 152f, -4f,
                intArrayOf(
                    Color.argb((86f * lamp).toInt().coerceIn(0, 255), 255, 241, 176),
                    Color.argb((56f * lamp).toInt().coerceIn(0, 255), 255, 238, 168),
                    Color.argb(0, 255, 236, 160)
                ),
                floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP
            )
            c.drawPath(path, paint)
            paint.shader = null
            for (k in 0..3) {
                val rx = 56f - k * 10f
                val ry = 10f - k * 1.5f
                paint.color = Color.argb(((18f + 14f * k) * lamp).toInt().coerceIn(0, 255), 255, 236, 170)
                rect.set(106f - rx, -3f - ry, 106f + rx, -3f + ry)
                c.drawOval(rect, paint)
            }
            paint.colorFilter = cf

            // ombre au sol sous les chenilles
            paint.color = Color.argb(69, 0, 0, 0)
            rect.set(-38f, -1.8f, 54f, 2.6f)
            c.drawOval(rect, paint)

            val photo = plowPhoto
            if (photo != null) {
                paint.colorFilter = cf
                paint.color = Color.WHITE
                paint.alpha = 255
                rect.set(-44f, -60f, 89f, 0f)
                c.drawBitmap(photo, null, rect, paint)
                val wheelX = floatArrayOf(-28.5f, -11f, 7f, 25f)
                for (i in wheelX.indices) {
                    c.save()
                    c.translate(wheelX[i], -9.5f)
                    c.rotate(plowMotion * 57.3f)
                    paint.color = Color.argb(150, 88, 52, 33)
                    c.drawCircle(0f, 0f, 4.5f, paint)
                    paint.color = Color.rgb(215, 166, 109)
                    c.drawCircle(0f, 0f, 3.2f, paint)
                    paint.color = Color.rgb(82, 58, 43)
                    c.drawCircle(0f, 0f, 1.8f, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.9f
                    paint.color = Color.rgb(255, 240, 200)
                    for (spoke in 0..3) { c.drawLine(0f, -1.5f, 0f, -3f, paint); c.rotate(90f) }
                    paint.style = Paint.Style.FILL
                    c.restore()
                }
                paint.colorFilter = null
                val flash = (0.25f + 0.75f * (0.5f + 0.5f * sin(beaconPhase * 8f))).coerceIn(0f, 1f)
                paint.color = Color.argb((235f * flash).toInt(), 255, 172, 20)
                c.drawCircle(8f, -54f, 5.3f, paint)
                paint.color = Color.argb((100f * flash).toInt(), 255, 218, 90)
                c.drawCircle(8f, -54f, 8f, paint)
                paint.colorFilter = cf
                if (plowEdge == 0) drawPlowBladeCurl(c, load, lamp)
                c.restore()
                paint.colorFilter = cf
                paint.alpha = 255
                paint.strokeCap = Paint.Cap.BUTT
                return
            }

            // Procedural fallback deneigeuse
            paint.color = cDark
            rect.set(-42f, -19f, 41f, 0f)
            c.drawRoundRect(rect, 8.5f, 8.5f, paint)

            paint.color = cBodyDark
            rect.set(-38f, -29f, 42f, -16f)
            c.drawRoundRect(rect, 3f, 3f, paint)
            paint.color = cBody
            rect.set(-38f, -30f, 42f, -20f)
            c.drawRoundRect(rect, 3f, 3f, paint)

            path.reset()
            path.moveTo(-36f, -29f); path.lineTo(-36f, -50f); path.lineTo(-8f, -54f); path.lineTo(7f, -29f); path.close()
            c.drawPath(path, paint)

            paint.color = cBodyLight
            rect.set(5f, -36f, 31f, -30f)
            c.drawRect(rect, paint)

            paint.color = cGlass
            path.reset()
            path.moveTo(-32f, -50f); path.lineTo(-10f, -50f); path.lineTo(-5f, -32f); path.lineTo(-32f, -32f); path.close()
            c.drawPath(path, paint)

            // Bras hydrauliques poussant la pelle concave
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 4.2f
            paint.strokeCap = Paint.Cap.ROUND
            paint.color = cBodyDark
            c.drawLine(35f, -10f, 54f, -4f, paint)
            c.drawLine(38f, -19f, 56f, -15f, paint)
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT

            // Pelle concave metallique
            paint.shader = LinearGradient(
                50f, -28f, 84f, -2f,
                intArrayOf(Color.rgb(107, 116, 130), Color.rgb(188, 197, 209), Color.rgb(141, 151, 166)),
                floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP
            )
            path.reset()
            path.moveTo(55f, -27f)
            path.lineTo(86f, -27f)
            path.quadTo(75f, -14f, 83f, -1.5f)
            path.lineTo(52f, -0.5f)
            path.quadTo(48f, -14f, 55f, -27f)
            path.close()
            c.drawPath(path, paint)
            paint.shader = null

            paint.color = Color.rgb(157, 123, 90)
            path.reset()
            path.moveTo(52f, -0.5f); path.lineTo(83f, -1.5f); path.lineTo(84f, -4.5f); path.lineTo(51.5f, -3.5f); path.close()
            c.drawPath(path, paint)

            if (plowEdge == 0) drawPlowBladeCurl(c, load, lamp)

            paint.colorFilter = null
            paint.color = cLamp
            rect.set(39f, -32f, 43f, -26f)
            c.drawRoundRect(rect, 1.2f, 1.2f, paint)
            val rotA = t * 5.5f
            val lit = max(0f, cos(rotA))
            val li = lit * lit * lit
            paint.color = Color.rgb((105f + 150f * li).toInt(), (64f + 126f * li).toInt(), (14f + 40f * li).toInt())
            c.drawCircle(-17f, -50.6f, 2.4f, paint)

            c.restore()
            paint.colorFilter = cf
            paint.strokeCap = Paint.Cap.BUTT
        }

        private fun drawPuffs(c: Canvas) {
            if (puffs.isEmpty()) return
            paint.style = Paint.Style.FILL
            for (p in puffs) {
                val k = 1f - p.life / p.maxLife
                val a = (k * (if (p.big) 70f else 200f)).toInt().coerceIn(0, 255)
                paint.color = Color.argb(a, 255, 255, 255)
                c.drawCircle(p.x, p.y, p.r * (1.2f - 0.4f * k), paint)
            }
        }

        private fun giftDimensions(sz: Float, shape: Int): FloatArray = when (shape) {
            1 -> floatArrayOf(sz * 1.28f, sz * 0.74f, sz * 0.08f) // wide
            2 -> floatArrayOf(sz * 0.82f, sz * 1.16f, sz * 0.08f) // tall
            3 -> floatArrayOf(sz * 1.08f, sz * 0.82f, sz * 0.16f) // hatbox
            else -> floatArrayOf(sz, sz * 0.94f, sz * 0.08f)      // cube
        }

        private fun giftSurfaceYAt(x: Float): Float? {
            var bestTop: Float? = null
            for (g in gifts) {
                if (!g.landed || g.pushed) continue
                val st = giftStyles[g.styleIdx.mod(giftStyles.size)]
                val dims = giftDimensions(g.size, st.shape)
                if (abs(x - g.x) <= dims[0] * 0.5f + 8f * d) {
                    val topY = g.y - dims[1] * 1.03f
                    if (bestTop == null || topY < bestTop) {
                        bestTop = topY
                    }
                }
            }
            return bestTop
        }

        private fun snowmanSupportYAt(x: Float): Float {
            val snowGroundY = h - 4f * d - pileAt(x)
            val giftTop = giftSurfaceYAt(x)
            return if (giftTop != null) min(snowGroundY, giftTop) else snowGroundY
        }

        private fun drawGiftPattern(c: Canvas, x: Float, y: Float, gw: Float, gh: Float, pat: Int, patCol: Int) {
            if (pat == 0) return
            when (pat) {
                1 -> { // stripes
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(1.2f, gw * 0.09f)
                    paint.color = withAlpha(patCol, 122)
                    val step = max(3.5f, gw * 0.22f)
                    var sx = -gh
                    while (sx < gw + gh) {
                        c.drawLine(x + sx, y, x + sx - gh * 0.55f, y + gh, paint)
                        sx += step
                    }
                }
                2 -> { // plaid
                    val step = max(4f, gw * 0.28f)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb(87, 165, 24, 36)
                    var sx = x + step * 0.3f
                    while (sx < x + gw) { c.drawRect(sx, y, sx + step * 0.32f, y + gh, paint); sx += step }
                    var sy = y + step * 0.3f
                    while (sy < y + gh) { c.drawRect(x, sy, x + gw, sy + step * 0.32f, paint); sy += step }
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.8f, gw * 0.035f)
                    paint.color = withAlpha(patCol, 140)
                    sx = x + step * 0.46f
                    while (sx < x + gw) { c.drawLine(sx, y, sx, y + gh, paint); sx += step }
                    sy = y + step * 0.46f
                    while (sy < y + gh) { c.drawLine(x, sy, x + gw, sy, paint); sy += step }
                }
                3 -> { // kraft
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.7f, gw * 0.025f)
                    paint.color = withAlpha(patCol, 72)
                    var sy = y + 2f
                    val step = max(2.6f, gh * 0.14f)
                    while (sy < y + gh - 1f) { c.drawLine(x + 1f, sy, x + gw - 1f, sy + 0.6f, paint); sy += step }
                }
                5 -> { // polka
                    paint.style = Paint.Style.FILL
                    paint.color = withAlpha(patCol, 184)
                    val stepX = max(4f, gw * 0.26f)
                    val stepY = max(4f, gh * 0.28f)
                    val dotR = max(1.0f, gw * 0.048f)
                    var row = 0
                    var py = y + stepY * 0.45f
                    while (py < y + gh) {
                        val off = (row % 2) * (stepX * 0.5f)
                        var px = x + stepX * 0.35f + off
                        while (px < x + gw) { c.drawCircle(px, py, dotR, paint); px += stepX }
                        py += stepY; row++
                    }
                }
                4, 6 -> { // stars or snowflakes
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.8f, gw * 0.038f)
                    paint.color = withAlpha(patCol, 199)
                    val stepX = max(5f, gw * 0.31f)
                    val stepY = max(5f, gh * 0.33f)
                    val arm = max(1.6f, gw * 0.075f)
                    var row = 0
                    var py = y + stepY * 0.48f
                    while (py < y + gh) {
                        val off = (row % 2) * (stepX * 0.5f)
                        var px = x + stepX * 0.4f + off
                        while (px < x + gw) {
                            c.drawLine(px - arm, py, px + arm, py, paint)
                            c.drawLine(px, py - arm, px, py + arm, paint)
                            if (pat == 6) {
                                val da = arm * 0.7f
                                c.drawLine(px - da, py - da, px + da, py + da, paint)
                                c.drawLine(px + da, py - da, px - da, py + da, paint)
                            }
                            px += stepX
                        }
                        py += stepY; row++
                    }
                }
                7 -> { // chevron
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(1.1f, gw * 0.065f)
                    paint.color = withAlpha(patCol, 118)
                    val stepY = max(4f, gh * 0.26f)
                    val zigW = max(4f, gw * 0.25f)
                    var py = y
                    while (py < y + gh + stepY) {
                        path.reset()
                        var up = true
                        var px = x
                        while (px <= x + gw + zigW) {
                            val yy = py + if (up) 0f else stepY * 0.42f
                            if (px == x) path.moveTo(px, yy) else path.lineTo(px, yy)
                            up = !up
                            px += zigW * 0.5f
                        }
                        c.drawPath(path, paint)
                        py += stepY
                    }
                }
            }
            paint.style = Paint.Style.FILL
        }

        private fun drawGiftBow(c: Canvas, cx: Float, cy: Float, sz: Float, ribCol: Int) {
            val hi = lerpColor(ribCol, Color.WHITE, 0.36f)
            val sh = lerpColor(ribCol, Color.rgb(10, 12, 24), 0.32f)
            c.save()
            c.translate(cx, cy)

            for (dir in intArrayOf(-1, 1)) {
                paint.style = Paint.Style.FILL
                paint.color = sh
                path.reset()
                path.moveTo(dir * sz * 0.03f, sz * 0.02f)
                path.lineTo(dir * sz * 0.24f, sz * 0.23f)
                path.lineTo(dir * sz * 0.17f, sz * 0.18f)
                path.lineTo(dir * sz * 0.14f, sz * 0.26f)
                path.lineTo(dir * sz * 0.01f, sz * 0.04f)
                path.close()
                c.drawPath(path, paint)

                paint.color = ribCol
                path.reset()
                path.moveTo(dir * sz * 0.02f, 0f)
                path.lineTo(dir * sz * 0.22f, sz * 0.21f)
                path.lineTo(dir * sz * 0.16f, sz * 0.17f)
                path.lineTo(dir * sz * 0.12f, sz * 0.24f)
                path.lineTo(0f, sz * 0.03f)
                path.close()
                c.drawPath(path, paint)
            }

            for (dir in intArrayOf(-1, 1)) {
                c.save()
                c.rotate(dir * 12.6f)
                paint.style = Paint.Style.FILL
                paint.color = ribCol
                path.reset()
                path.moveTo(0f, 0f)
                path.cubicTo(dir * sz * 0.14f, -sz * 0.22f, dir * sz * 0.34f, -sz * 0.20f, dir * sz * 0.31f, -sz * 0.04f)
                path.cubicTo(dir * sz * 0.28f, sz * 0.06f, dir * sz * 0.10f, sz * 0.04f, 0f, 0f)
                c.drawPath(path, paint)

                paint.color = withAlpha(sh, 132)
                rect.set(dir * sz * 0.18f - sz * 0.09f, -sz * 0.06f - sz * 0.038f, dir * sz * 0.18f + sz * 0.09f, -sz * 0.06f + sz * 0.038f)
                c.drawOval(rect, paint)

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(0.8f, sz * 0.025f)
                paint.color = withAlpha(hi, 166)
                path.reset()
                path.moveTo(dir * sz * 0.05f, -sz * 0.06f)
                path.quadTo(dir * sz * 0.20f, -sz * 0.18f, dir * sz * 0.28f, -sz * 0.07f)
                c.drawPath(path, paint)
                c.restore()
            }

            paint.style = Paint.Style.FILL
            paint.color = withAlpha(hi, 217)
            for (dir in intArrayOf(-1, 1)) {
                c.save()
                c.translate(dir * sz * 0.10f, -sz * 0.09f)
                c.rotate(dir * 25.8f)
                rect.set(-sz * 0.09f, -sz * 0.05f, sz * 0.09f, sz * 0.05f)
                c.drawOval(rect, paint)
                c.restore()
            }

            paint.color = sh
            rect.set(-sz * 0.065f, -sz * 0.06f, sz * 0.065f, sz * 0.05f)
            c.drawRoundRect(rect, sz * 0.035f, sz * 0.035f, paint)
            paint.color = withAlpha(hi, 230)
            rect.set(-sz * 0.055f, -sz * 0.05f, sz * 0.055f, sz * 0.035f)
            c.drawRoundRect(rect, sz * 0.03f, sz * 0.03f, paint)
            c.restore()
        }

        private fun drawGiftTag(c: Canvas, cx: Float, cy: Float, sz: Float) {
            c.save()
            c.translate(cx + sz * 0.14f, cy + sz * 0.06f)
            c.rotate(18.3f)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(0.7f, sz * 0.02f)
            paint.color = Color.argb(217, 235, 220, 203)
            c.drawLine(-sz * 0.11f, -sz * 0.05f, 0f, 0f, paint)

            val tw = sz * 0.24f
            val th = sz * 0.15f
            paint.style = Paint.Style.FILL
            paint.color = Color.rgb(247, 235, 214)
            path.reset()
            path.moveTo(0f, -th * 0.35f)
            path.lineTo(tw * 0.2f, -th * 0.5f)
            path.lineTo(tw, -th * 0.5f)
            path.lineTo(tw, th * 0.5f)
            path.lineTo(tw * 0.2f, th * 0.5f)
            path.lineTo(0f, th * 0.35f)
            path.close()
            c.drawPath(path, paint)

            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(0.6f, sz * 0.015f)
            paint.color = Color.argb(90, 130, 95, 65)
            c.drawPath(path, paint)

            paint.style = Paint.Style.FILL
            paint.color = Color.rgb(217, 169, 78)
            c.drawCircle(tw * 0.18f, 0f, max(0.8f, sz * 0.022f), paint)
            paint.style = Paint.Style.STROKE
            paint.color = Color.argb(115, 115, 80, 55)
            c.drawLine(tw * 0.36f, -th * 0.14f, tw * 0.85f, -th * 0.14f, paint)
            c.drawLine(tw * 0.36f, th * 0.16f, tw * 0.74f, th * 0.16f, paint)
            paint.style = Paint.Style.FILL
            c.restore()
        }

        private fun drawGifts(c: Canvas) {
            for (g in gifts) {
                val st = giftStyles[g.styleIdx.mod(giftStyles.size)]
                val sz = g.size
                val dims = giftDimensions(sz, st.shape)
                val gw = dims[0]; val gh = dims[1]; val gr = dims[2]
                val bodyCol = if (g.golden) Color.parseColor("#FFD166") else st.body
                val ribCol = if (g.golden) Color.parseColor("#DC2626") else st.ribbon
                val bodyHi = lerpColor(bodyCol, Color.WHITE, 0.22f)
                val bodySh = lerpColor(bodyCol, Color.rgb(10, 14, 28), 0.34f)
                val ribHi = lerpColor(ribCol, Color.WHITE, 0.32f)
                val ribSh = lerpColor(ribCol, Color.rgb(10, 12, 24), 0.26f)

                c.save()
                c.translate(g.x, g.y)

                val groundY = this.h - 4f * d - pileAt(g.x)
                val distAbove = max(0f, groundY - g.y)
                if (distAbove < 70f * d) {
                    val shAlpha = (1f - distAbove / (70f * d)) * 0.34f
                    val shScale = 1f - distAbove / (140f * d)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((255f * shAlpha).toInt().coerceIn(0, 255), 14, 22, 42)
                    val rx = gw * 0.56f * shScale
                    val ry = max(1.5f, sz * 0.13f * shScale)
                    rect.set(-rx, distAbove + 1f * d - ry, rx, distAbove + 1f * d + ry)
                    c.drawOval(rect, paint)
                }

                val tiltDeg = if (g.pushed) 6f * sin(t * 9f + g.x * 0.05f) else g.rot * 57.29578f
                c.translate(0f, -gh * 0.5f)
                c.rotate(tiltDeg)
                c.translate(0f, gh * 0.5f)

                val sideW = gw * 0.12f
                paint.style = Paint.Style.FILL
                paint.color = bodySh
                rect.set(gw * 0.5f - sideW * 0.5f, -gh, gw * 0.5f + sideW * 0.5f, 0f)
                c.drawRoundRect(rect, gr * 0.7f, gr * 0.7f, paint)

                c.save()
                path.reset()
                rect.set(-gw * 0.5f, -gh, gw * 0.5f, 0f)
                path.addRoundRect(rect, gr, gr, Path.Direction.CW)
                c.clipPath(path)

                paint.shader = LinearGradient(-gw * 0.5f, -gh, gw * 0.5f, 0f, intArrayOf(bodyHi, bodyCol, bodySh), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
                c.drawRect(-gw * 0.5f, -gh, gw * 0.5f, 0f, paint)
                paint.shader = null

                drawGiftPattern(c, -gw * 0.5f, -gh, gw, gh, st.pattern, st.patternColor)

                paint.color = Color.argb(36, 0, 0, 0)
                c.drawRect(-gw * 0.5f, -gh * 0.14f, gw * 0.5f, 0f, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(0.7f, sz * 0.02f)
                paint.color = Color.argb(41, 255, 255, 255)
                c.drawRect(-gw * 0.5f + 0.5f, -gh + 0.5f, gw * 0.5f - 0.5f, -0.5f, paint)
                paint.style = Paint.Style.FILL

                val ribW = max(2.2f, gw * 0.16f)
                paint.shader = LinearGradient(-ribW * 0.5f, 0f, ribW * 0.5f, 0f, intArrayOf(ribSh, ribHi, ribSh), floatArrayOf(0f, 0.42f, 1f), Shader.TileMode.CLAMP)
                c.drawRect(-ribW * 0.5f, -gh, ribW * 0.5f, 0f, paint)
                paint.shader = null

                if (st.doubleRibbon) {
                    val ribH = max(2.0f, gh * 0.15f)
                    val ry = -gh * 0.54f
                    paint.shader = LinearGradient(0f, ry, 0f, ry + ribH, intArrayOf(ribHi, st.ribbon, ribSh), floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP)
                    c.drawRect(-gw * 0.5f, ry, gw * 0.5f, ry + ribH, paint)
                    paint.shader = null
                }

                val lidW = gw * (if (st.shape == 3) 1.07f else 1.08f)
                val lidH = gh * 0.25f
                val lidY = -gh - gh * 0.02f
                paint.color = Color.argb(72, 10, 14, 28)
                c.drawRect(-gw * 0.5f, -gh + lidH * 0.96f, gw * 0.5f, -gh + lidH * 0.96f + max(1.5f, gh * 0.07f), paint)
                c.restore()

                c.save()
                path.reset()
                rect.set(-lidW * 0.5f, lidY, lidW * 0.5f, lidY + lidH)
                path.addRoundRect(rect, gr * 0.85f, gr * 0.85f, Path.Direction.CW)
                c.clipPath(path)

                paint.shader = LinearGradient(-lidW * 0.5f, lidY, lidW * 0.5f, lidY + lidH, intArrayOf(lerpColor(bodyHi, Color.WHITE, 0.12f), st.body, bodySh), floatArrayOf(0f, 0.6f, 1f), Shader.TileMode.CLAMP)
                c.drawRect(-lidW * 0.5f, lidY, lidW * 0.5f, lidY + lidH, paint)
                paint.shader = null

                drawGiftPattern(c, -lidW * 0.5f, lidY, lidW, lidH, st.pattern, st.patternColor)

                paint.color = Color.argb(56, 255, 255, 255)
                c.drawRect(-lidW * 0.5f, lidY, lidW * 0.5f, lidY + max(1f, lidH * 0.18f), paint)

                paint.shader = LinearGradient(-ribW * 0.5f, 0f, ribW * 0.5f, 0f, intArrayOf(ribSh, ribHi, ribSh), floatArrayOf(0f, 0.42f, 1f), Shader.TileMode.CLAMP)
                c.drawRect(-ribW * 0.5f, lidY, ribW * 0.5f, lidY + lidH, paint)
                paint.shader = null
                c.restore()

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(0.6f, sz * 0.02f)
                paint.color = Color.argb(61, 10, 14, 28)
                rect.set(-lidW * 0.5f, lidY, lidW * 0.5f, lidY + lidH)
                c.drawRoundRect(rect, gr * 0.85f, gr * 0.85f, paint)
                paint.style = Paint.Style.FILL

                drawGiftBow(c, 0f, lidY, sz, st.ribbon)
                if (st.hasTag) drawGiftTag(c, 0f, lidY, sz)

                if (g.snowCap > 0.04f) {
                    paint.color = withAlpha(cBall, min(224, (224f * g.snowCap).toInt()))
                    val r1y = max(1.2f, sz * 0.055f * g.snowCap)
                    rect.set(-lidW * 0.24f - lidW * 0.22f, lidY + 0.5f * d - r1y, -lidW * 0.24f + lidW * 0.22f, lidY + 0.5f * d + r1y)
                    c.drawOval(rect, paint)
                    val r2y = max(1.1f, sz * 0.05f * g.snowCap)
                    rect.set(lidW * 0.24f - lidW * 0.20f, lidY + 0.5f * d - r2y, lidW * 0.24f + lidW * 0.20f, lidY + 0.5f * d + r2y)
                    c.drawOval(rect, paint)
                }

                if (g.parachute && !g.landed) {
                    val pw = sz * 1.15f
                    val pTopY = -gh - sz * 1.05f
                    paint.style = Paint.Style.FILL
                    paint.shader = RadialGradient(
                        0f, pTopY + sz * 0.2f, max(2f, pw * 1.15f),
                        intArrayOf(Color.argb(108, 255, 224, 120), Color.argb(0, 255, 224, 120)),
                        floatArrayOf(0f, 1f), Shader.TileMode.CLAMP
                    )
                    c.drawCircle(0f, pTopY + sz * 0.2f, pw * 1.15f, paint)
                    paint.shader = null
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.8f, 0.9f * d)
                    paint.color = Color.argb(215, 255, 245, 210)
                    for (px in floatArrayOf(-pw * 0.9f, -pw * 0.35f, pw * 0.35f, pw * 0.9f)) {
                        c.drawLine(px, pTopY + sz * 0.34f, 0f, -gh, paint)
                    }
                    path.reset()
                    path.moveTo(-pw, pTopY + sz * 0.36f)
                    path.quadTo(0f, pTopY - sz * 0.65f, pw, pTopY + sz * 0.36f)
                    path.quadTo(pw * 0.5f, pTopY + sz * 0.2f, 0f, pTopY + sz * 0.34f)
                    path.quadTo(-pw * 0.5f, pTopY + sz * 0.2f, -pw, pTopY + sz * 0.36f)
                    path.close()
                    paint.style = Paint.Style.FILL
                    paint.color = Color.parseColor("#FFFDF5")
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.9f, 1.0f * d)
                    paint.color = Color.parseColor("#F59E0B")
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.parseColor("#FFD166")
                    path.reset()
                    path.moveTo(-pw * 0.36f, pTopY + sz * 0.28f)
                    path.quadTo(0f, pTopY - sz * 0.56f, pw * 0.36f, pTopY + sz * 0.28f)
                    path.close()
                    c.drawPath(path, paint)
                }

                c.restore()
            }
        }

        private fun drawSkyReindeerLeg(
            c: Canvas, hipX: Float, hipY: Float, phase: Float, frontLeg: Boolean, coatColor: Int, shade: Boolean
        ) {
            val thighAngle = (if (frontLeg) -0.35f else 0.35f) + sin(phase) * 0.85f
            val kneeBend = max(0f, cos(phase)) * 0.95f + 0.35f
            val kneeX = hipX + sin(thighAngle) * 7.2f
            val kneeY = hipY + cos(thighAngle) * 7.2f
            val shinAngle = thighAngle - kneeBend
            val footX = kneeX + sin(shinAngle) * 6.8f
            val footY = kneeY + cos(shinAngle) * 6.8f

            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeJoin = Paint.Join.ROUND
            paint.color = Color.parseColor("#1D1410")
            paint.strokeWidth = if (shade) 3.2f else 3.6f
            path.reset()
            path.moveTo(hipX, hipY)
            path.lineTo(kneeX, kneeY)
            path.lineTo(footX, footY)
            c.drawPath(path, paint)

            paint.color = coatColor
            paint.strokeWidth = if (shade) 1.9f else 2.3f
            c.drawPath(path, paint)

            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#2B1E16")
            c.drawCircle(footX, footY, 1.3f, paint)
        }

        private fun drawSantaDust(c: Canvas) {
            if (santaDust.isEmpty()) return
            paint.colorFilter = null
            for (p in santaDust) {
                val prog = p.life / p.maxLife
                val fadeIn = min(1f, p.life * 6f)
                val fadeOut = (1f - prog).coerceAtLeast(0f)
                val sq = 0.5f + 0.5f * sin(t * 8.5f + p.phase)
                val twinkle = 0.42f + 0.58f * sq * sq
                val a = fadeIn * fadeOut * twinkle
                if (a <= 0.01f) continue

                paint.style = Paint.Style.FILL
                val alphaCore = (255f * min(0.96f, a)).toInt().coerceIn(0, 255)
                paint.color = when (p.hue) {
                    0 -> Color.argb(alphaCore, 255, 240, 175)
                    1 -> Color.argb(alphaCore, 255, 250, 224)
                    else -> Color.argb(alphaCore, 255, 255, 255)
                }
                c.drawCircle(p.x, p.y, p.r, paint)

                if (p.star && twinkle > 0.52f) {
                    val arm = p.r * (2.6f + 1.4f * twinkle)
                    paint.style = Paint.Style.STROKE
                    paint.strokeCap = Paint.Cap.ROUND
                    paint.strokeWidth = max(0.55f, p.r * 0.62f)
                    paint.color = Color.argb((255f * a * 0.92f).toInt().coerceIn(0, 255), 255, 253, 242)
                    c.drawLine(p.x - arm, p.y, p.x + arm, p.y, paint)
                    c.drawLine(p.x, p.y - arm, p.x, p.y + arm, paint)
                }
            }
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT
            paint.alpha = 255
        }

        private fun drawSantaOverlays(c: Canvas, u: Float, overrideNoseX: Float? = null, overrideNoseY: Float? = null) {
            val turboBoost = if (reindeerTurboTimer > 0f) min(1f, reindeerTurboTimer / 0.6f) else 0f
            val nosePulse = 0.72f + 0.28f * sin(t * (if (turboBoost > 0f) 18f else 6f))
            val sprite = santaArrivalFrames.firstOrNull()
            val noseX = overrideNoseX ?: if (sprite != null && sprite.height > 0) {
                santaX + santaDir * ((-0.26f + 349.5f / 355f) * (64f * u * sprite.width.toFloat() / sprite.height.toFloat()))
            } else {
                santaX + santaDir * 114f * u
            }
            val noseY = overrideNoseY ?: if (sprite != null && sprite.height > 0) {
                santaFeetY + (-0.84f + 80.5f / 138f) * (64f * u)
            } else {
                santaWaveAt(santaX + santaDir * 98f * u)[0] - 25f * u
            }
            val glowR = max(2f, (if (turboBoost > 0f) 22f else 9f) * u * nosePulse)
            paint.style = Paint.Style.FILL
            if (nightF > 0.25f) {
                val lampX = noseX + santaDir * 10f * u
                val lampY = noseY + 4f * u
                val lRad = 54f * u
                paint.shader = RadialGradient(
                    lampX + santaDir * 14f * u, lampY + 2f * u, lRad,
                    intArrayOf(
                        Color.argb((0.18f * nightF * 255f).toInt().coerceIn(0, 255), 255, 232, 168),
                        Color.argb((0.07f * nightF * 255f).toInt().coerceIn(0, 255), 255, 214, 130),
                        Color.argb(0, 255, 214, 130)
                    ),
                    floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP
                )
                c.drawCircle(lampX + santaDir * 14f * u, lampY + 2f * u, lRad, paint)
                paint.shader = null
            }
            paint.shader = RadialGradient(
                noseX, noseY, glowR,
                intArrayOf(
                    Color.argb((if (turboBoost > 0f) 242 else 166), 255, 70, 70),
                    Color.argb((if (turboBoost > 0f) 140 else 52), 255, 45, 55),
                    Color.argb(0, 255, 45, 55)
                ),
                floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP
            )
            c.drawCircle(noseX, noseY, glowR, paint)
            paint.shader = null
            paint.color = if (turboBoost > 0f) Color.parseColor("#FFEDED") else Color.parseColor("#FF3B30")
            c.drawCircle(noseX, noseY, max(1.2f, (if (turboBoost > 0f) 2.6f else 1.7f) * u), paint)

            if (santaWaveTimer > 0f) {
                val waveDeg = (santaDir * (-0.5f + sin(t * 16f) * 0.45f)) * 57.29578f
                c.save()
                c.translate(santaX - santaDir * 4f * u, santaFeetY - 40f * u)
                c.rotate(waveDeg)
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = max(2f, 4.2f * u)
                paint.color = Color.parseColor("#DC2626")
                c.drawLine(0f, 0f, 0f, -14f * u, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.WHITE
                c.drawCircle(0f, -12f * u, 2.7f * u, paint)
                paint.color = Color.parseColor("#B91C1C")
                c.drawCircle(0f, -16f * u, 3.2f * u, paint)
                c.restore()
            }

            if (santaBubbleTimer > 0f && santaBubbleText.isNotEmpty()) {
                val alphaI = (min(1f, santaBubbleTimer / 0.45f) * 255f).toInt().coerceIn(0, 255)
                val isTurbo = santaBubbleText == "Turbo !"
                val bob = sin(t * 5f) * 1.8f * d
                val targetX = if (isTurbo) santaX + santaDir * 72f * u else santaX - santaDir * 6f * u
                val targetY = if (isTurbo) santaFeetY - 58f * u else santaFeetY - 72f * u
                paint.textSize = 12.5f * d
                paint.typeface = Typeface.DEFAULT_BOLD
                paint.textAlign = Paint.Align.CENTER
                val tw = paint.measureText(santaBubbleText)
                val bw = tw + 18f * d
                val bh = 22f * d
                val bx = targetX.coerceIn(bw * 0.5f + 8f * d, max(bw * 0.5f + 9f * d, w - bw * 0.5f - 8f * d))
                val by = max(bh * 0.5f + 10f * d, targetY + bob)
                val tailX = targetX.coerceIn(bx - bw * 0.28f, bx + bw * 0.28f)
                val tailTipY = by + bh * 0.5f + 5.5f * d
                rect.set(bx - bw * 0.5f, by - bh * 0.5f, bx + bw * 0.5f, by + bh * 0.5f)
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((alphaI * 0.96f).toInt(), 255, 252, 240)
                c.drawRoundRect(rect, bh * 0.5f, bh * 0.5f, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.6f * d
                paint.color = Color.argb(alphaI, 220, 38, 38)
                c.drawRoundRect(rect, bh * 0.5f, bh * 0.5f, paint)
                path.reset()
                path.moveTo(tailX - 4.2f * d, by + bh * 0.5f - 1.2f * d)
                path.lineTo(tailX, tailTipY)
                path.lineTo(tailX + 4.2f * d, by + bh * 0.5f - 1.2f * d)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((alphaI * 0.96f).toInt(), 255, 252, 240)
                c.drawPath(path, paint)
                path.reset()
                path.moveTo(tailX - 4.2f * d, by + bh * 0.5f - 0.2f * d)
                path.lineTo(tailX, tailTipY)
                path.lineTo(tailX + 4.2f * d, by + bh * 0.5f - 0.2f * d)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.6f * d
                paint.color = Color.argb(alphaI, 220, 38, 38)
                c.drawPath(path, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.argb(alphaI, 185, 28, 28)
                c.drawText(santaBubbleText, bx, by + 4.2f * d, paint)
                paint.typeface = Typeface.DEFAULT
            }
        }

        private fun drawSanta(c: Canvas) {
            if (santaState == 0) return
            val u = d * santaScale * santaDepth
            val sleighAnchorY = santaFeetY
            paint.colorFilter = null

            // Fine poussiere d'etoiles scintillante juste derriere les patins (sans halo orange)
            paint.style = Paint.Style.FILL
            for (k in 1..26) {
                val tx = santaX - santaDir * (26f + k * 5.2f) * u
                val wv = santaWaveAt(tx)
                val baseA = (0.72f * (1f - k / 27f)).coerceAtLeast(0f)
                for (lane in -1..1) {
                    val sq = 0.5f + 0.5f * sin(t * 9.5f + k * 1.9f + lane * 2.1f)
                    val twinkle = sq * sq
                    val a = baseA * (0.32f + 0.68f * twinkle)
                    val oy = lane * 3.8f * u + sin(t * 6f + k * 0.9f + lane) * 2.1f * u
                    val rDot = max(0.35f, (1.05f - k * 0.03f) * (if (lane == 0) 1f else 0.68f) * u)
                    paint.color = if (lane == 0) {
                        Color.argb((255f * a).toInt().coerceIn(0, 255), 255, 255, 255)
                    } else {
                        Color.argb((255f * a * 0.78f).toInt().coerceIn(0, 255), 255, 246, 200)
                    }
                    c.drawCircle(tx, wv[0] - 6f * u + oy, rDot, paint)
                }
            }

            val sprite = santaArrivalFrames.firstOrNull()
            val rig = santaPhotoRig
            if (sprite != null && sprite.height > 0) {
                val sh = 64f * u
                val sw = sh * sprite.width.toFloat() / sprite.height.toFloat()
                val legSpeed = if (reindeerTurboTimer > 0f) 13.5f else 7.8f
                val gallopBob = abs(sin(t * legSpeed)) * (if (reindeerTurboTimer > 0f) 1.8f else 0.95f) * u
                val gallopRockDeg = sin(t * legSpeed) * 1.15f

                val rotRad = santaPitch * santaDir * 0.55f + gallopRockDeg / 57.29578f
                c.save()
                c.translate(santaX, sleighAnchorY - gallopBob)
                c.rotate(rotRad * 57.29578f)
                c.scale(santaDir, 1f)

                bgPaint.colorFilter = null
                bgPaint.alpha = 255
                val dx = -0.26f * sw
                val dy = -0.84f * sh
                if (rig != null) {
                    val rx = sw / 355f
                    val ry = sh / 138f
                    for (leg in rig.legs) {
                        val phase = t * legSpeed + leg.deer * 1.15f + leg.phaseOffset
                        val isFront = leg.phaseOffset > 2.5f
                        val stride = sin(phase) + sin(phase * 2f) * 0.12f
                        val angDeg = stride * (leg.ampDeg * 0.85f) + (if (isFront) 7.0f else -7.0f)
                        val kickY = -max(0f, cos(phase)) * 1.1f * ry
                        c.save()
                        c.translate(dx + leg.px * rx, dy + leg.py * ry + kickY)
                        c.rotate(angDeg)
                        val lx = (leg.ox - leg.px) * rx
                        val ly = (leg.oy - leg.py) * ry
                        rect.set(lx, ly, lx + leg.w * rx, ly + leg.h * ry)
                        c.drawBitmap(leg.bmp, null, rect, bgPaint)
                        c.restore()
                    }
                    rect.set(dx, dy, dx + sw, dy + sh)
                    c.drawBitmap(rig.body, null, rect, bgPaint)
                } else {
                    rect.set(dx, dy, dx + sw, dy + sh)
                    c.drawBitmap(sprite, null, rect, bgPaint)
                }
                c.restore()

                val noseLx = dx + (349.5f / 355f) * sw
                val noseLy = dy + (80.5f / 138f) * sh
                val cosR = cos(rotRad)
                val sinR = sin(rotRad)
                val noseSx = noseLx * santaDir
                val noseX = santaX + noseSx * cosR - noseLy * sinR
                val noseY = sleighAnchorY - gallopBob + noseSx * sinR + noseLy * cosR
                drawSantaOverlays(c, u, noseX, noseY)
                paint.colorFilter = null
                paint.alpha = 255
                paint.strokeCap = Paint.Cap.BUTT
                paint.style = Paint.Style.FILL
                return
            }

            // Renes dorees reliant le traineau aux rennes
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(1f, 1.3f * u)
            paint.color = Color.argb(215, 255, 214, 110)
            path.reset()
            path.moveTo(santaX - santaDir * 2f * u, sleighAnchorY - 19f * u)
            for (i in 0..2) {
                val rx = santaX + santaDir * (34f + i * 32f) * u
                val rw = santaWaveAt(rx)
                path.lineTo(rx, rw[0] - 16f * u)
            }
            c.drawPath(path, paint)

            // Traineau et Pere Noel inclines selon la vague
            c.save()
            c.translate(santaX, sleighAnchorY)
            c.rotate(santaPitch * santaDir * 0.85f * 57.29578f)
            c.scale(u * santaDir, u)

            // Patins dores
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 2.4f
            paint.strokeCap = Paint.Cap.ROUND
            paint.color = Color.parseColor("#FFD166")
            path.reset()
            path.moveTo(-42f, 4f); path.lineTo(13f, 4f); path.quadTo(21f, 3f, 22f, -4f)
            path.moveTo(-36f, 4f); path.lineTo(-44f, -2f)
            path.moveTo(-29f, 4f); path.lineTo(-27f, -3f)
            path.moveTo(3f, 4f); path.lineTo(5f, -3f)
            c.drawPath(path, paint)

            // Cadeaux visibles qui depassent de la hotte ouverte derriere le Pere Noel
            fun drawSackGift(gx: Float, gy: Float, gw: Float, gh: Float, rotDeg: Float, boxHex: String, ribHex: String) {
                c.save()
                c.translate(gx, gy)
                c.rotate(rotDeg)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor(boxHex)
                rect.set(-gw * 0.5f, -gh * 0.5f, gw * 0.5f, gh * 0.5f)
                c.drawRoundRect(rect, 1.4f, 1.4f, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1f
                paint.color = Color.parseColor("#3B2313")
                c.drawRoundRect(rect, 1.4f, 1.4f, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor(ribHex)
                c.drawRect(-1.1f, -gh * 0.5f, 1.1f, gh * 0.5f, paint)
                c.drawRect(-gw * 0.5f, -1.1f, gw * 0.5f, 1.1f, paint)
                c.drawCircle(-1.8f, -gh * 0.5f - 1f, 1.5f, paint)
                c.drawCircle(1.8f, -gh * 0.5f - 1f, 1.5f, paint)
                c.restore()
            }

            // Sucre d'orge qui depasse a l'arriere de la hotte
            c.save()
            c.translate(-34f, -27f)
            c.rotate(-24f)
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeWidth = 2.6f
            paint.color = Color.WHITE
            path.reset()
            path.moveTo(0f, 6f)
            path.lineTo(0f, -4f)
            rect.set(-5f, -6.5f, 0f, -1.5f)
            path.arcTo(rect, 0f, -180f, false)
            c.drawPath(path, paint)
            paint.strokeWidth = 1.6f
            paint.color = Color.parseColor("#E53935")
            c.drawLine(-0.3f, 3f, 0.4f, 1.5f, paint)
            c.drawLine(-0.3f, -1f, 0.4f, -2.5f, paint)
            c.drawLine(-2.5f, -6.3f, -4f, -5.2f, paint)
            c.restore()

            // Trois cadeaux colores bien visibles dans la hotte
            drawSackGift(-30f, -28f, 9.5f, 9.5f, -14f, "#2E9E5B", "#FFD166")
            drawSackGift(-23.5f, -31f, 10f, 9.5f, 7f, "#E53935", "#FFFFFF")
            drawSackGift(-18.5f, -26f, 8.5f, 8.5f, 16f, "#3C8DDE", "#FFD166")

            // Hotte marron ouverte + bordure + cordon dore
            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#8D5A36")
            path.reset()
            path.moveTo(-36f, -24f)
            path.quadTo(-39f, -11f, -28f, -5f)
            path.lineTo(-17f, -5f)
            path.quadTo(-11f, -12f, -14f, -23f)
            path.quadTo(-25f, -20f, -36f, -24f)
            path.close()
            c.drawPath(path, paint)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 1.3f
            paint.color = Color.parseColor("#4A2B18")
            c.drawPath(path, paint)

            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#A36B43")
            rect.set(-36.2f, -26.3f, -13.8f, -20.7f)
            c.drawOval(rect, paint)
            paint.style = Paint.Style.STROKE
            c.drawOval(rect, paint)

            paint.strokeWidth = 1.4f
            paint.color = Color.parseColor("#FFD166")
            path.reset()
            path.moveTo(-34.5f, -21f)
            path.quadTo(-25f, -18.5f, -15f, -20.5f)
            c.drawPath(path, paint)

            // Coque du traineau rouge et or
            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#B71C1C")
            path.reset()
            path.moveTo(-36f, -12f)
            path.quadTo(-24f, -4f, -6f, -9f)
            path.lineTo(15f, -15f)
            path.quadTo(18f, -2f, 8f, 1f)
            path.lineTo(-32f, 1f)
            path.quadTo(-40f, -3f, -36f, -12f)
            path.close()
            c.drawPath(path, paint)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 1.6f
            paint.color = Color.parseColor("#FFD166")
            c.drawPath(path, paint)

            // Pere Noel + manteau + ceinture
            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#D32F2F")
            rect.set(-16f, -34f, 3f, -10f)
            c.drawRoundRect(rect, 6f, 6f, paint)
            paint.color = Color.WHITE
            c.drawRect(-16f, -15f, 3f, -11f, paint)
            paint.color = Color.parseColor("#1E1E24")
            c.drawRect(-16f, -22f, 3f, -18.5f, paint)
            paint.color = Color.parseColor("#FFD166")
            c.drawRect(-9f, -22.5f, -4f, -18f, paint)

            // Bras qui salue
            val waveArmDeg = (-0.9f + sin(t * 8f) * 0.35f) * 57.29578f
            c.save()
            c.translate(-8f, -28f)
            c.rotate(waveArmDeg)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 5f
            paint.strokeCap = Paint.Cap.ROUND
            paint.color = Color.parseColor("#D32F2F")
            c.drawLine(0f, 0f, 0f, -11f, paint)
            paint.style = Paint.Style.FILL
            paint.color = Color.WHITE
            c.drawCircle(0f, -12f, 2.8f, paint)
            c.restore()

            // Tete et visage joyeux du Pere Noel (yeux, joues roses, nez, moustache, sourire, barbe)
            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#F7CAA6")
            c.drawCircle(-5.5f, -40.5f, 7.2f, paint)

            // Grande barbe blanche
            paint.color = Color.WHITE
            path.reset()
            path.moveTo(-11.5f, -39.5f)
            path.quadTo(-11.5f, -29.5f, -4f, -28.5f)
            path.quadTo(3.5f, -29.5f, 2.2f, -39.5f)
            path.quadTo(-4.5f, -36.5f, -11.5f, -39.5f)
            path.close()
            c.drawPath(path, paint)

            // Joues roses
            paint.color = Color.argb(140, 240, 100, 120)
            c.drawCircle(-7.5f, -39.2f, 1.5f, paint)
            c.drawCircle(0.4f, -39.2f, 1.4f, paint)

            // Yeux brillants et sourcils blancs
            paint.color = Color.parseColor("#1E1E26")
            c.drawCircle(-5.2f, -41.4f, 1.05f, paint)
            c.drawCircle(-0.9f, -41.4f, 1.05f, paint)
            paint.color = Color.WHITE
            c.drawCircle(-5.5f, -41.8f, 0.35f, paint)
            c.drawCircle(-1.2f, -41.8f, 0.35f, paint)
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeWidth = 1.3f
            c.drawLine(-6.7f, -43.3f, -4.1f, -43.6f, paint)
            c.drawLine(-2.1f, -43.6f, 0.4f, -43.2f, paint)

            // Sourire sous la moustache
            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor("#9E2A2B")
            rect.set(-4.3f, -38.0f, -1.1f, -34.8f)
            c.drawArc(rect, 0f, 180f, true, paint)

            // Moustache blanche recourbee
            paint.color = Color.WHITE
            c.save()
            c.translate(-5.3f, -37.5f)
            c.rotate(-10f)
            rect.set(-2.7f, -1.4f, 2.7f, 1.4f)
            c.drawOval(rect, paint)
            c.restore()
            c.save()
            c.translate(-0.3f, -37.5f)
            c.rotate(10f)
            rect.set(-2.7f, -1.4f, 2.7f, 1.4f)
            c.drawOval(rect, paint)
            c.restore()

            // Nez rouge et rond
            paint.color = Color.parseColor("#E56B6F")
            c.drawCircle(-2.7f, -39.3f, 1.6f, paint)

            // Bonnet du Pere Noel
            paint.color = Color.parseColor("#D32F2F")
            path.reset()
            path.moveTo(-13.5f, -44.5f); path.lineTo(2.5f, -44.5f); path.lineTo(-8.5f, -58.5f); path.close()
            c.drawPath(path, paint)
            paint.color = Color.WHITE
            rect.set(-14.2f, -46.5f, 3.3f, -42.9f)
            c.drawRoundRect(rect, 1.8f, 1.8f, paint)
            c.drawCircle(-8.5f, -58.5f, 2.9f, paint)
            c.restore()

            // 3 Rennes qui galopent doucement dans le ciel en suivant les petites vagues
            val gallopSpeed = 7.2f
            for (i in 0..2) {
                val rx = santaX + santaDir * (34f + i * 32f) * u
                val rw = santaWaveAt(rx)
                val stridePhase = t * gallopSpeed - i * 0.9f
                val bodyPitch = rw[1] * santaDir * 0.55f + sin(stridePhase) * 0.08f
                val strideLift = sin(stridePhase + 0.6f) * 1.4f

                c.save()
                c.translate(rx, rw[0] - (13f + strideLift) * u)
                c.rotate(bodyPitch * 57.29578f)
                c.scale(u * santaDir, u)

                drawSkyReindeerLeg(c, -8f, 2f, stridePhase + 2.67f, false, Color.parseColor("#65422B"), true)
                drawSkyReindeerLeg(c, 7f, 1f, stridePhase + 0.35f, true, Color.parseColor("#65422B"), true)

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#87593A")
                rect.set(-10.5f, -5.4f, 10.5f, 5.4f)
                c.drawOval(rect, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.3f
                paint.color = Color.parseColor("#1D1410")
                c.drawOval(rect, paint)

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#E5D3B8")
                rect.set(-13.5f, -3.5f, -8.5f, -0.5f)
                c.drawOval(rect, paint)

                paint.color = Color.parseColor("#CC2428")
                c.drawRect(-2f, -5.2f, 1.2f, 5.2f, paint)
                paint.color = Color.parseColor("#FFD166")
                c.drawCircle(-0.4f, 0f, 1.1f, paint)

                paint.color = Color.parseColor("#87593A")
                path.reset()
                path.moveTo(5f, -1f); path.lineTo(10f, -10f); path.lineTo(14f, -8f); path.lineTo(9f, 2f); path.close()
                c.drawPath(path, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.2f
                paint.color = Color.parseColor("#1D1410")
                c.drawPath(path, paint)

                // Oreille du renne
                c.save()
                c.translate(9.2f, -13.1f)
                c.rotate(-26f)
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#754C30")
                rect.set(-2.3f, -1.15f, 2.3f, 1.15f)
                c.drawOval(rect, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.0f
                paint.color = Color.parseColor("#1D1410")
                c.drawOval(rect, paint)
                c.restore()

                // Tete et museau creme
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#87593A")
                rect.set(8f, -13.9f, 18f, -7.1f)
                c.drawOval(rect, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.2f
                paint.color = Color.parseColor("#1D1410")
                c.drawOval(rect, paint)

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#DEC8AA")
                rect.set(14.0f, -11.5f, 18.2f, -8.1f)
                c.drawOval(rect, paint)

                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = 1.5f
                paint.color = Color.parseColor("#B89572")
                c.drawLine(10f, -13f, 8f, -20f, paint)
                c.drawLine(9f, -17f, 13f, -19f, paint)

                // Oeil expressif (blanc + pupille + reflet)
                paint.style = Paint.Style.FILL
                paint.color = Color.WHITE
                c.drawCircle(14.1f, -11.4f, 1.35f, paint)
                paint.color = Color.parseColor("#141418")
                c.drawCircle(14.4f, -11.4f, 0.9f, paint)
                paint.color = Color.WHITE
                c.drawCircle(14.65f, -11.7f, 0.35f, paint)
                if (i == 2) {
                    paint.color = Color.argb(115, 255, 65, 65)
                    c.drawCircle(18f, -10f, 3.8f, paint)
                    paint.color = Color.parseColor("#FF2E2E")
                    c.drawCircle(18f, -10f, 1.8f, paint)
                } else {
                    paint.color = Color.parseColor("#2A1B14")
                    c.drawCircle(18f, -10f, 1.2f, paint)
                }

                drawSkyReindeerLeg(c, -6f, 2f, stridePhase + 3.61f, false, Color.parseColor("#87593A"), false)
                drawSkyReindeerLeg(c, 8f, 1f, stridePhase, true, Color.parseColor("#87593A"), false)

                paint.style = Paint.Style.FILL
                c.restore()
            }
            drawSantaOverlays(c, u)
            paint.colorFilter = null
            paint.strokeCap = Paint.Cap.BUTT
        }
        private fun drawShoots(c: Canvas) {
            if (shoots.isEmpty()) return
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            for (sh in shoots) {
                val k = sh.life / sh.maxLife
                val fade = if (k < 0.15f) k / 0.15f else (1f - k) / 0.85f
                val segs = 8
                for (j in 0 until segs) {
                    val f0 = j.toFloat() / segs
                    val f1 = (j + 1f) / segs
                    val a = (255f * fade * (1f - f0)).toInt().coerceIn(0, 255)
                    paint.color = withAlpha(sh.color, a)
                    paint.strokeWidth = 2.6f * d * (1f - f0) + 0.6f
                    c.drawLine(
                        sh.x - sh.ux * sh.len * f0, sh.y - sh.uy * sh.len * f0,
                        sh.x - sh.ux * sh.len * f1, sh.y - sh.uy * sh.len * f1, paint
                    )
                }
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(sh.color, (255f * fade).toInt())
                c.drawCircle(sh.x, sh.y, 2.4f * d, paint)
                paint.color = Color.argb((200f * fade).toInt().coerceIn(0, 255), 255, 255, 255)
                c.drawCircle(sh.x, sh.y, 1.2f * d, paint)
                paint.style = Paint.Style.STROKE
            }
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT
        }

        private fun updatePlowEffects(dt: Float) {
            if (plowing) {
                plowSmokeTimer += dt
                while (plowSmokeTimer >= 0.12f) {
                    plowSmokeTimer -= 0.12f
                    if (smokePuffs.size < 36) {
                        val scale = plowS()
                        val rad = plowAngle * 0.017453292f
                        val cosA = cos(rad)
                        val sinA = sin(rad)
                        val lx = -plowDir * 23f * d * scale
                        val ly = -46f * d * scale
                        val vxl = -plowDir * (8f + Random.nextFloat() * 18f) * d
                        val vyl = -(26f + Random.nextFloat() * 35f) * d
                        smokePuffs.add(Puff(
                            plowX + lx * cosA - ly * sinA,
                            plowY + lx * sinA + ly * cosA,
                            vxl * cosA - vyl * sinA,
                            vxl * sinA + vyl * cosA,
                            1.1f + Random.nextFloat() * 0.7f,
                            (1.3f + Random.nextFloat() * 1.4f) * d, false
                        ))
                    }
                }

                if (plowEdge == 0 && plowSnowLoad > 0.06f) {
                    val sS = plowS()
                    val speedNorm = (plowSpeed / (160f * d)).coerceIn(0.4f, 1.8f)
                    val spawnRate = (if (wakeOn) 38f else 14f) * (0.35f + 0.65f * plowSnowLoad) * speedNorm
                    plowClodAcc += spawnRate * dt
                    while (plowClodAcc >= 1f) {
                        plowClodAcc -= 1f
                        if (plowClods.size >= 160) break
                        val load = plowSnowLoad
                        val isClod = Random.nextFloat() < 0.42f
                        if (isClod) {
                            val lx = (72f + Random.nextFloat() * 24f) * d * sS
                            val ly = -(7f + load * 17f + Random.nextFloat() * 5f) * d * sS
                            plowClods.add(PlowClod(
                                plowX + plowDir * lx,
                                plowY + ly,
                                plowDir * (plowSpeed * (0.48f + Random.nextFloat() * 0.42f) + (15f + Random.nextFloat() * 48f) * d),
                                -(48f + Random.nextFloat() * 88f * (0.55f + load * 0.55f)) * d * speedNorm,
                                (1.7f + Random.nextFloat() * 2.5f * (0.65f + load * 0.45f)) * d * max(0.75f, sS),
                                Random.nextFloat() * 6.283f,
                                (if (Random.nextBoolean()) -1f else 1f) * (5f + Random.nextFloat() * 9f),
                                0.75f + Random.nextFloat() * 0.45f,
                                false,
                                false
                            ))
                        } else {
                            val lx = (60f + Random.nextFloat() * 24f) * d * sS
                            val ly = -(12f + load * 14f + Random.nextFloat() * 6f) * d * sS
                            plowClods.add(PlowClod(
                                plowX + plowDir * lx,
                                plowY + ly,
                                plowDir * (plowSpeed * 0.22f + (Random.nextFloat() - 0.45f) * 95f * d * speedNorm),
                                -(70f + Random.nextFloat() * 105f * (0.6f + load * 0.5f)) * d * speedNorm,
                                (0.85f + Random.nextFloat() * 1.45f) * d * max(0.75f, sS),
                                Random.nextFloat() * 6.283f,
                                (Random.nextFloat() - 0.5f) * 8f,
                                0.52f + Random.nextFloat() * 0.42f,
                                false,
                                true
                            ))
                        }
                    }
                }
            }
            for (i in smokePuffs.indices.reversed()) {
                val p = smokePuffs[i]
                p.life += dt
                p.x += p.vx * dt
                p.y += p.vy * dt
                p.r += 2.5f * d * dt
                if (p.life >= p.maxLife) smokePuffs.removeAt(i)
            }
            for (i in plowClods.indices.reversed()) {
                val clod = plowClods[i]
                clod.life += dt
                val gAcc = if (clod.isSpray) 340f * d else 620f * d
                clod.vy += gAcc * dt
                clod.vx *= max(0f, 1f - (if (clod.isSpray) 1.8f else 0.8f) * dt)
                clod.x += clod.vx * dt
                clod.y += clod.vy * dt
                clod.rot += clod.vrot * dt
                val groundY = h - 2.5f * d - pileAt(clod.x)
                if (!clod.isSpray && clod.y >= groundY && clod.vy > 0f) {
                    if (!clod.bounced) {
                        clod.bounced = true
                        clod.y = groundY
                        clod.vy = -clod.vy * (0.26f + Random.nextFloat() * 0.14f)
                        clod.vx *= 0.65f
                        clod.vrot *= 0.5f
                        clod.r *= 0.82f
                    } else {
                        clod.y = groundY
                        clod.vy = 0f
                        clod.vx *= 0.82f
                        clod.vrot *= 0.5f
                    }
                }
                if (clod.life >= clod.maxLife || clod.y > h + 12f * d) plowClods.removeAt(i)
            }
        }

        private fun updateFireworks(dt: Float) {
            for (i in giftOpenBoxes.indices.reversed()) {
                val box = giftOpenBoxes[i]
                box.life += dt
                box.lidVy += 520f * d * dt
                box.lidX += box.lidVx * dt
                box.lidY += box.lidVy * dt
                box.lidRot += box.lidVrot * dt
                if (box.life >= box.maxLife) giftOpenBoxes.removeAt(i)
            }

            val goldCol = Color.rgb(255, 217, 125)
            val propCol = Color.rgb(255, 224, 138)
            val breeze = (sin(t * 0.45f) * 14f + tilt * 22f) * d

            for (i in fireworkRockets.indices.reversed()) {
                val rk = fireworkRockets[i]
                rk.life += dt
                rk.vy += rk.gravity * dt
                rk.x += rk.vx * dt
                rk.y += rk.vy * dt

                rk.trailAcc += dt
                if (rk.trailAcc >= 0.014f) {
                    rk.trailAcc = 0f
                    rk.trail.add(rk.x); rk.trail.add(rk.y)
                    if (rk.trail.size > 28) { rk.trail.removeAt(0); rk.trail.removeAt(0) }
                }

                rk.sparkAcc += dt * 42f
                while (rk.sparkAcc >= 1f) {
                    rk.sparkAcc -= 1f
                    if (fireworkSparks.size < 1300) {
                        val sp = FireworkSpark(
                            rk.x + (Random.nextFloat() - 0.5f) * 2.5f * d,
                            rk.y + (Random.nextFloat() - 0.5f) * 2.5f * d,
                            -rk.vx * 0.14f + (Random.nextFloat() - 0.5f) * 32f * d,
                            -rk.vy * 0.14f + (15f + Random.nextFloat() * 25f) * d,
                            (1.0f + Random.nextFloat() * 0.9f) * d,
                            propCol, 0f, 0.22f + Random.nextFloat() * 0.18f,
                            Random.nextFloat() * 10f, 3.0f, 110f * d, 5
                        )
                        sp.trail.add(rk.x); sp.trail.add(rk.y)
                        fireworkSparks.add(sp)
                    }
                }

                rk.smokeAcc += dt * 16f
                while (rk.smokeAcc >= 1f) {
                    rk.smokeAcc -= 1f
                    if (fireworkSmoke.size < 160) {
                        fireworkSmoke.add(FireworkSmoke(
                            rk.x, rk.y,
                            (Random.nextFloat() - 0.5f) * 14f * d + breeze * 0.25f,
                            (Random.nextFloat() - 0.5f) * 10f * d,
                            (4f + Random.nextFloat() * 3.5f) * d,
                            12f * d, 0.85f + Random.nextFloat() * 0.35f, 0.14f, goldCol
                        ))
                    }
                }

                if (rk.life >= rk.flightTime) {
                    fireworkRockets.removeAt(i)
                    detonateFirework(rk.x, rk.y, rk.color, rk.secondaryColor, rk.style)
                }
            }

            for (i in fireworkFlashes.indices.reversed()) {
                val fl = fireworkFlashes[i]
                fl.life += dt
                if (fl.life >= fl.maxLife) fireworkFlashes.removeAt(i)
            }

            for (i in fireworkSmoke.indices.reversed()) {
                val sm = fireworkSmoke[i]
                sm.life += dt
                sm.x += (sm.vx + breeze * 0.22f) * dt
                sm.y += sm.vy * dt
                sm.vx *= max(0f, 1f - 1.2f * dt)
                sm.vy *= max(0f, 1f - 1.2f * dt)
                sm.r += sm.grow * dt
                if (sm.life >= sm.maxLife) fireworkSmoke.removeAt(i)
            }

            val crackleCol = Color.rgb(255, 243, 196)
            val emberCol = Color.rgb(255, 158, 68)
            for (i in fireworkSparks.indices.reversed()) {
                val sp = fireworkSparks[i]
                sp.life += dt
                val dragFactor = exp(-sp.drag * dt)
                sp.vx = sp.vx * dragFactor + breeze * 0.16f * dt
                sp.vy = sp.vy * dragFactor + sp.gravity * dt
                sp.x += sp.vx * dt
                sp.y += sp.vy * dt

                sp.trailAcc += dt
                val trailStep = if (sp.kind == 1) 0.018f else 0.016f
                if (sp.trailAcc >= trailStep) {
                    sp.trailAcc = 0f
                    sp.trail.add(sp.x); sp.trail.add(sp.y)
                    val maxPts = if (sp.kind == 1) 28 else if (sp.kind == 0 || sp.kind == 3) 18 else 10
                    if (sp.trail.size > maxPts) { sp.trail.removeAt(0); sp.trail.removeAt(0) }
                }

                if ((sp.kind == 1 || sp.kind == 0) && sp.emberAcc >= 0f && sp.life < sp.maxLife * 0.85f && fireworkSparks.size < 1300) {
                    sp.emberAcc += dt * (if (sp.kind == 1) 18f else 7f)
                    while (sp.emberAcc >= 1f) {
                        sp.emberAcc -= 1f
                        val em = FireworkSpark(
                            sp.x + (Random.nextFloat() - 0.5f) * 2f * d,
                            sp.y + (Random.nextFloat() - 0.5f) * 2f * d,
                            sp.vx * 0.15f + (Random.nextFloat() - 0.5f) * 18f * d,
                            sp.vy * 0.15f + (Random.nextFloat() - 0.5f) * 18f * d,
                            (0.75f + Random.nextFloat() * 0.65f) * d,
                            if (sp.kind == 1) goldCol else emberCol,
                            0f, 0.25f + Random.nextFloat() * 0.25f, Random.nextFloat() * 10f,
                            3.4f, 90f * d, 4
                        )
                        em.trail.add(sp.x); em.trail.add(sp.y)
                        fireworkSparks.add(em)
                    }
                }

                if (sp.kind == 3 && !sp.splitDone && sp.splitTime >= 0f && sp.life >= sp.splitTime) {
                    sp.splitDone = true
                    val baseAng = atan2(sp.vy, sp.vx)
                    val subSpd = (78f + Random.nextFloat() * 34f) * d
                    for (k in 0..3) {
                        val a = baseAng + k * (PI.toFloat() * 0.5f) + PI.toFloat() * 0.25f
                        val sub = FireworkSpark(
                            sp.x, sp.y,
                            sp.vx * 0.35f + cos(a) * subSpd,
                            sp.vy * 0.35f + sin(a) * subSpd,
                            sp.r * 0.68f, sp.color, 0f, 0.48f + Random.nextFloat() * 0.22f,
                            Random.nextFloat() * 12f, 2.2f, 130f * d, 0
                        )
                        sub.trail.add(sp.x); sub.trail.add(sp.y)
                        fireworkSparks.add(sub)
                    }
                    fireworkSparks.removeAt(i)
                    continue
                }

                if (sp.kind == 2 && !sp.splitDone && sp.splitTime >= 0f && sp.life >= sp.splitTime) {
                    sp.splitDone = true
                    for (k in 0..2) {
                        val a = Random.nextFloat() * 6.283185f
                        val spd = (32f + Random.nextFloat() * 58f) * d
                        val sub = FireworkSpark(
                            sp.x, sp.y,
                            sp.vx * 0.22f + cos(a) * spd,
                            sp.vy * 0.22f + sin(a) * spd,
                            (1.5f + Random.nextFloat() * 1.1f) * d,
                            crackleCol, 0f, 0.22f + Random.nextFloat() * 0.16f,
                            Random.nextFloat() * 15f, 2.9f, 95f * d, 4, strobeFreq = 48f
                        )
                        sub.trail.add(sp.x); sub.trail.add(sp.y)
                        fireworkSparks.add(sub)
                    }
                    fireworkSparks.removeAt(i)
                    continue
                }

                if (sp.life >= sp.maxLife) fireworkSparks.removeAt(i)
            }
        }

        private fun drawFireworks(c: Canvas) {
            if (giftOpenBoxes.isEmpty() && fireworkRockets.isEmpty() && fireworkFlashes.isEmpty() && fireworkSmoke.isEmpty() && fireworkSparks.isEmpty()) return

            ensurePerfSprites()
            val glowWhite = softWhiteGlowBmp
            val glowGold = softGoldGlowBmp
            val smokeSp = smokeSoftBmp

            // 1. Reflets colores sur la neige au sol (sprites pré-calculés, 0 RadialGradient/frame)
            if (glowWhite != null) {
                glowBmpPaint.xfermode = null
                for (fl in fireworkFlashes) {
                    if (!fl.groundGlow) continue
                    val k = fl.life / fl.maxLife
                    val a = max(0f, 1f - k) * 0.34f
                    if (a <= 0.005f) continue
                    val gy = this.h - 4f * d - pileAt(fl.x)
                    val rx = max(2f, fl.maxR * 2.4f)
                    val ry = max(1f, fl.maxR * 0.52f)
                    glowBmpPaint.colorFilter = getGlowFilter(fl.color)
                    glowBmpPaint.alpha = (255f * a).toInt().coerceIn(0, 255)
                    rect.set(fl.x - rx, gy - ry, fl.x + rx, gy + ry)
                    c.drawBitmap(glowWhite, null, rect, glowBmpPaint)
                }
                glowBmpPaint.colorFilter = null
                glowBmpPaint.alpha = 255
            }

            // 2. Nuages de fumee eclaires (sprite pré-calculé)
            if (smokeSp != null) {
                glowBmpPaint.xfermode = null
                glowBmpPaint.colorFilter = null
                for (sm in fireworkSmoke) {
                    val k = (sm.life / sm.maxLife).coerceIn(0f, 1f)
                    val fade = sin(min(1f, k * 4.5f) * PI.toFloat() * 0.5f) * max(0f, 1f - k).pow(1.35f)
                    val a = sm.alpha * fade
                    if (a <= 0.006f) continue
                    val rad = max(1f, sm.r)
                    glowBmpPaint.alpha = (255f * a).toInt().coerceIn(0, 255)
                    rect.set(sm.x - rad, sm.y - rad, sm.x + rad, sm.y + rad)
                    c.drawBitmap(smokeSp, null, rect, glowBmpPaint)
                }
                glowBmpPaint.alpha = 255
            }

            // 3. Coffrets cadeaux qui s'ouvrent + couvercle qui s'envole
            paint.style = Paint.Style.FILL
            for (box in giftOpenBoxes) {
                val k = (box.life / box.maxLife).coerceIn(0f, 1f)
                val boxAlpha = if (k < 0.55f) 1f else max(0f, 1f - (k - 0.55f) / 0.45f)
                val st = giftStyles[box.styleIdx.mod(giftStyles.size)]
                val sz = box.size
                val dims = giftDimensions(sz, st.shape)
                val gw = dims[0]; val gh = dims[1]; val gr = dims[2]
                val bodyHi = lerpColor(st.body, Color.WHITE, 0.22f)
                val bodySh = lerpColor(st.body, Color.rgb(10, 14, 28), 0.34f)

                val glowA = max(0f, 1f - k * 1.35f) * 0.72f
                if (glowA > 0.01f && glowGold != null) {
                    val gRad = max(2f, sz * 2.3f)
                    glowBmpPaint.xfermode = null
                    glowBmpPaint.colorFilter = null
                    glowBmpPaint.alpha = (255f * glowA).toInt().coerceIn(0, 255)
                    val cy = box.y - gh * 0.75f
                    rect.set(box.x - gRad, cy - gRad, box.x + gRad, cy + gRad)
                    c.drawBitmap(glowGold, null, rect, glowBmpPaint)
                    glowBmpPaint.alpha = 255
                }

                if (boxAlpha > 0.01f) {
                    val alphaInt = (255f * boxAlpha).toInt().coerceIn(0, 255)
                    c.save()
                    c.translate(box.x, box.y)
                    val openH = gh * 0.84f
                    c.save()
                    path.reset()
                    rect.set(-gw * 0.5f, -openH, gw * 0.5f, 0f)
                    path.addRoundRect(rect, gr, gr, Path.Direction.CW)
                    c.clipPath(path)
                    paint.shader = LinearGradient(-gw * 0.5f, -openH, gw * 0.5f, 0f, intArrayOf(bodyHi, st.body, bodySh), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
                    paint.alpha = alphaInt
                    c.drawRect(-gw * 0.5f, -openH, gw * 0.5f, 0f, paint)
                    paint.shader = null
                    drawGiftPattern(c, -gw * 0.5f, -openH, gw, openH, st.pattern, st.patternColor)
                    paint.color = withAlpha(st.ribbon, alphaInt)
                    val ribW = max(2.2f, gw * 0.16f)
                    c.drawRect(-ribW * 0.5f, -openH, ribW * 0.5f, 0f, paint)
                    if (st.doubleRibbon) c.drawRect(-gw * 0.5f, -openH * 0.54f, gw * 0.5f, -openH * 0.54f + max(2f, openH * 0.16f), paint)
                    c.restore()

                    paint.color = Color.argb(((0.42f + 0.55f * max(0f, 1f - k * 1.4f)) * alphaInt).toInt().coerceIn(0, 255), 255, 232, 160)
                    val mouthRy = max(2f, gh * 0.11f)
                    rect.set(-gw * 0.44f, -openH - mouthRy, gw * 0.44f, -openH + mouthRy)
                    c.drawOval(rect, paint)
                    c.restore()

                    val lidW = gw * 1.08f
                    val lidH = gh * 0.24f
                    c.save()
                    c.translate(box.lidX, box.lidY)
                    c.rotate(box.lidRot * 57.29578f)
                    c.save()
                    path.reset()
                    rect.set(-lidW * 0.5f, -lidH * 0.5f, lidW * 0.5f, lidH * 0.5f)
                    path.addRoundRect(rect, gr * 0.85f, gr * 0.85f, Path.Direction.CW)
                    c.clipPath(path)
                    paint.color = withAlpha(st.body, alphaInt)
                    c.drawRect(-lidW * 0.5f, -lidH * 0.5f, lidW * 0.5f, lidH * 0.5f, paint)
                    drawGiftPattern(c, -lidW * 0.5f, -lidH * 0.5f, lidW, lidH, st.pattern, st.patternColor)
                    paint.color = withAlpha(st.ribbon, alphaInt)
                    c.drawRect(-ribW * 0.5f, -lidH * 0.5f, ribW * 0.5f, lidH * 0.5f, paint)
                    c.restore()
                    drawGiftBow(c, 0f, -lidH * 0.5f, sz * 0.95f, withAlpha(st.ribbon, alphaInt))
                    c.restore()
                }
            }

            // 4. Lueur pyrotechnique additive (flashes, ondes, fusees, etoiles)
            paint.xfermode = addXfer
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeJoin = Paint.Join.ROUND
            glowBmpPaint.xfermode = addXfer

            for (fl in fireworkFlashes) {
                val k = (fl.life / fl.maxLife).coerceIn(0f, 1f)
                val flashA = max(0f, 1f - k).pow(1.65f)
                val r = max(2f, fl.maxR * (0.28f + 0.72f * sqrt(k)))
                if (glowWhite != null) {
                    glowBmpPaint.colorFilter = getGlowFilter(fl.color)
                    glowBmpPaint.alpha = (255f * flashA * 0.96f).toInt().coerceIn(0, 255)
                    rect.set(fl.x - r, fl.y - r, fl.x + r, fl.y + r)
                    c.drawBitmap(glowWhite, null, rect, glowBmpPaint)
                }

                if (k < 0.45f) {
                    val sk = k / 0.45f
                    val sr = fl.shockMaxR * (0.18f + 0.82f * sqrt(sk))
                    paint.style = Paint.Style.STROKE
                    paint.color = withAlpha(fl.color, (255f * (1f - sk) * 0.34f).toInt().coerceIn(0, 255))
                    paint.strokeWidth = (2.2f * (1f - sk) + 0.5f) * d
                    c.drawCircle(fl.x, fl.y, sr, paint)
                }
            }

            for (rk in fireworkRockets) {
                val pts = rk.trail.size / 2
                paint.style = Paint.Style.STROKE
                if (pts >= 2) {
                    for (tIdx in 1 until pts) {
                        val frac = tIdx.toFloat() / pts
                        val x0 = rk.trail[(tIdx - 1) * 2]; val y0 = rk.trail[(tIdx - 1) * 2 + 1]
                        val x1 = rk.trail[tIdx * 2]; val y1 = rk.trail[tIdx * 2 + 1]
                        paint.color = Color.argb((255f * frac * 0.78f).toInt().coerceIn(0, 255), 255, 224, 150)
                        paint.strokeWidth = (0.7f + 2.1f * frac) * d
                        c.drawLine(x0, y0, x1, y1, paint)
                    }
                }
                if (pts >= 1) {
                    paint.color = Color.argb(230, 255, 248, 220)
                    paint.strokeWidth = 2.6f * d
                    c.drawLine(rk.trail[(pts - 1) * 2], rk.trail[(pts - 1) * 2 + 1], rk.x, rk.y, paint)
                }
                if (glowGold != null) {
                    val hRad = max(2f, 9.5f * d)
                    glowBmpPaint.colorFilter = null
                    glowBmpPaint.alpha = 250
                    rect.set(rk.x - hRad, rk.y - hRad, rk.x + hRad, rk.y + hRad)
                    c.drawBitmap(glowGold, null, rect, glowBmpPaint)
                }
            }

            val hotWhite = Color.rgb(255, 252, 240)
            val coolEmber = Color.rgb(255, 118, 42)
            for (sp in fireworkSparks) {
                val k = (sp.life / sp.maxLife).coerceIn(0f, 1f)
                val baseFade = max(0f, 1f - k.pow(1.85f))
                val twinkle = when {
                    sp.strobeFreq > 0f -> {
                        val s = 0.5f + 0.5f * sin(t * sp.strobeFreq + sp.twinkleOffset)
                        0.25f + 0.75f * s * s
                    }
                    sp.kind == 1 -> 0.72f + 0.28f * sin(t * 28f + sp.twinkleOffset)
                    else -> 0.76f + 0.24f * sin(t * 22f + sp.twinkleOffset)
                }
                val alpha = baseFade * twinkle
                if (alpha <= 0.015f) continue

                val headCol = when {
                    k < 0.14f -> lerpColor(hotWhite, sp.color, k / 0.14f)
                    k < 0.72f || sp.kind == 6 -> sp.color
                    else -> lerpColor(sp.color, coolEmber, ((k - 0.72f) / 0.28f) * 0.65f)
                }

                val pts = sp.trail.size / 2
                if (pts >= 1) {
                    paint.style = Paint.Style.STROKE
                    for (tIdx in 0 until pts) {
                        val x0 = sp.trail[tIdx * 2]; val y0 = sp.trail[tIdx * 2 + 1]
                        val x1 = if (tIdx + 1 < pts) sp.trail[(tIdx + 1) * 2] else sp.x
                        val y1 = if (tIdx + 1 < pts) sp.trail[(tIdx + 1) * 2 + 1] else sp.y
                        val segFrac = (tIdx + 1).toFloat() / (pts + 1)
                        val segCol = lerpColor(coolEmber, headCol, min(1f, 0.25f + segFrac * 0.75f))
                        val lineA = alpha * segFrac * (if (sp.kind == 1) 0.92f else 0.78f)
                        paint.color = withAlpha(segCol, (255f * lineA).toInt().coerceIn(0, 255))
                        paint.strokeWidth = max(0.5f * d, sp.r * (0.35f + 0.65f * segFrac) * (1f - 0.35f * k))
                        c.drawLine(x0, y0, x1, y1, paint)
                    }
                }

                val headR = sp.r * (1f - 0.35f * k)
                if (sp.kind != 4 && sp.kind != 5 && glowWhite != null) {
                    val haloR = max(1.5f, headR * (if (k < 0.22f) 4.4f else 3.2f))
                    glowBmpPaint.colorFilter = getGlowFilter(headCol)
                    glowBmpPaint.alpha = (255f * alpha * 0.92f).toInt().coerceIn(0, 255)
                    rect.set(sp.x - haloR, sp.y - haloR, sp.x + haloR, sp.y + haloR)
                    c.drawBitmap(glowWhite, null, rect, glowBmpPaint)
                } else {
                    paint.style = Paint.Style.FILL
                    paint.color = withAlpha(headCol, (255f * alpha).toInt().coerceIn(0, 255))
                    c.drawCircle(sp.x, sp.y, headR, paint)
                }
            }

            glowBmpPaint.colorFilter = null
            glowBmpPaint.xfermode = null
            glowBmpPaint.alpha = 255
            paint.shader = null
            paint.xfermode = null
            paint.strokeCap = Paint.Cap.BUTT
            paint.strokeJoin = Paint.Join.MITER
            paint.style = Paint.Style.FILL
            paint.alpha = 255
        }

        private fun tapStalactite(x: Float, y: Float) {
            if (!stalactitesOn || y > 115f * d || x < 40f * d || x > w - 40f * d) return
            if (bellOn) {
                val ba = bellAnchor()
                val bdx = x - ba[3]
                val bdy = y - ba[4]
                if (bdx * bdx + bdy * bdy <= 42f * d * 42f * d) return
            }
            val ice = icicles.filter { it.state == 0 }.minByOrNull { abs(it.x * w - x) } ?: return
            if (abs(ice.x * w - x) < 40f * d) { ice.state = 1; ice.y = 0f; ice.vy = 0f }
        }

        private fun dropRandomIcicles(amount: Int) {
            if (stalactitesOn) icicles.filter { it.state == 0 }.shuffled().take(amount).forEach { it.state = 1; it.y = 0f; it.vy = 0f }
        }

        private fun carveSnowCrater(x: Float, radiusPx: Float, depthPx: Float) {
            if (pile.isEmpty() || colW <= 0f) return
            val center = x / colW
            val rCols = radiusPx / colW
            val iMin = max(0, (center - rCols * 1.9f).toInt())
            val iMax = min(pile.size - 1, ceil(center + rCols * 1.9f).toInt())
            for (i in iMin..iMax) {
                val dist = abs(i - center) / max(0.5f, rCols)
                if (dist <= 1f) {
                    val k = 1f - dist * dist
                    pile[i] = max(0f, pile[i] - depthPx * k)
                } else if (dist <= 1.85f) {
                    val u = (dist - 1f) / 0.85f
                    val rim = sin(u * 3.1415927f)
                    pile[i] = min(maxPileH, pile[i] + depthPx * 0.42f * rim)
                }
            }
        }

        private fun shatterIcicle(
            x: Float, groundY: Float, scale: Float, widthFactor: Float,
            isGround: Boolean = false, lenPx: Float = 40f
        ) {
            val sc = max(0.75f, scale * 0.9f)
            val wF = widthFactor.coerceIn(0.55f, 1.5f)
            if (isGround) {
                val sClamp = scale.coerceIn(0.72f, 1.38f)
                val rx = (13f + 12f * wF) * d * sClamp
                val pileHere = pileAt(x)
                val depth = min(max(pileHere * 0.82f, 4f * d), (8f + 0.22f * lenPx) * scale.coerceIn(0.72f, 1.35f))
                carveSnowCrater(x, rx, depth)
                if (icicleCraters.size >= 16) icicleCraters.removeAt(0)
                icicleCraters.add(
                    IcicleImpact(
                        x, rx, depth, 4f,
                        Random.nextFloat() * 100f,
                        (Random.nextFloat() - 0.5f) * 0.42f,
                        (8f + Random.nextFloat() * 9f) * d * scale.coerceIn(0.75f, 1.35f),
                        (3.2f + 2.6f * wF) * d * scale.coerceIn(0.72f, 1.25f)
                    )
                )
            }

            val count = 16 + Random.nextInt(6)
            for (k in 0 until count) {
                if (iceShards.size >= 340) iceShards.removeAt(0)
                val spread = (Random.nextFloat() - 0.5f) * 2.1f
                val spd = (65f + Random.nextFloat() * 155f) * d * sc
                iceShards.add(
                    IceShard(
                        x + (Random.nextFloat() - 0.5f) * 7f * d * wF,
                        groundY - (1f + Random.nextFloat() * 4f) * d,
                        spread * spd,
                        -(95f + Random.nextFloat() * 185f) * d * sc,
                        (2.2f + Random.nextFloat() * 4.5f) * d * sc,
                        Random.nextFloat() * 6.283f,
                        (Random.nextFloat() - 0.5f) * 15f,
                        0.78f + Random.nextFloat() * 0.55f,
                        false,
                        false,
                        0
                    )
                )
            }

            val clodCount = if (isGround) 12 + Random.nextInt(5) else 4
            for (cl in 0 until clodCount) {
                if (iceShards.size >= 340) iceShards.removeAt(0)
                val side = if (cl % 2 == 0) -1f else 1f
                val fan = side * (0.28f + Random.nextFloat() * 0.95f)
                val spd = (80f + Random.nextFloat() * 150f) * d * sc
                iceShards.add(
                    IceShard(
                        x + side * (2f + Random.nextFloat() * 8f) * d * wF,
                        groundY - (1f + Random.nextFloat() * 3f) * d,
                        fan * spd,
                        -(110f + Random.nextFloat() * 205f) * d * sc,
                        (2.6f + Random.nextFloat() * 4.2f) * d * sc,
                        Random.nextFloat() * 6.283f,
                        (Random.nextFloat() - 0.5f) * 10f,
                        0.65f + Random.nextFloat() * 0.45f,
                        false,
                        false,
                        2
                    )
                )
            }

            val plumeCount = if (isGround) 13 + Random.nextInt(4) else 7
            for (m in 0 until plumeCount) {
                if (iceShards.size >= 340) iceShards.removeAt(0)
                val isSideSplash = m >= plumeCount - 5
                val side = if (m % 2 == 0) -1f else 1f
                iceShards.add(
                    IceShard(
                        x + (if (isSideSplash) side * (6f + Random.nextFloat() * 10f) * d * wF else (Random.nextFloat() - 0.5f) * 10f * d),
                        groundY - (2f + Random.nextFloat() * 3f) * d,
                        if (isSideSplash) side * (75f + Random.nextFloat() * 85f) * d * sc else (Random.nextFloat() - 0.5f) * 95f * d * sc,
                        if (isSideSplash) -(18f + Random.nextFloat() * 38f) * d * sc else -(48f + Random.nextFloat() * 105f) * d * sc,
                        (5.2f + Random.nextFloat() * 6.8f) * d * sc,
                        0f,
                        0f,
                        0.58f + Random.nextFloat() * 0.45f,
                        true,
                        true,
                        if (isGround) 3 else 1
                    )
                )
            }
        }

        private fun handleIcicleHitElf(e: ElfActor, hitX: Float, iceWidth: Float, len: Float) {
            val egy = h - 4f * d - pileAt(e.x) - e.jumpY
            val hitY = egy - 34f * d * e.size
            // Shatter falling icicle softly on elf (zero screen shake)
            shatterIcicle(hitX, hitY, stalactiteScale, iceWidth, false, len)
            emitSnowBurstAt(e.x, hitY, 9, 72f * d)

            if (e.mode == 7 || e.mode == 8) {
                if (e.mode == 7) {
                    val pax = if (e.sledRole == "passenger") e else elves.firstOrNull { it.mode == 7 && it.sledRole == "passenger" }
                    if (pax != null) {
                        pax.sledJumpVy = max(pax.sledJumpVy, 155f * d)
                        pax.sledBumpCd = 1.2f
                    }
                } else {
                    e.skiSubPhase = "jump"
                    e.skiTimer = 0f
                    e.jumpVy = max(e.jumpVy, 175f * d)
                }
                emitFunPopups(e.x, egy - 40f * d * e.size, 3, true)
                return
            }

            val canStartle = e.phase == 1 && (e.mode == 1 || e.mode == 3 || e.mode == 4 || e.mode == 5 || e.mode == 6)
            val pick = if (canStartle && Random.nextFloat() < 0.25f) {
                "startle"
            } else {
                when (Random.nextInt(4)) {
                    0 -> "dizzy"
                    1 -> "flee"
                    2 -> "freeze"
                    else -> "revenge"
                }
            }
            e.iceReact = pick
            e.iceReactTimer = 0f
            e.iceRevengeShot = false
            e.iceStartleMode = e.mode

            when (pick) {
                "dizzy" -> {
                    e.iceReactDur = 2.35f
                    e.jumpVy = 115f * d
                    emitFunPopups(e.x, egy - 42f * d * e.size, 3, true)
                }
                "flee" -> {
                    e.iceReactDur = 0.92f
                    e.jumpVy = 215f * d
                    e.scurryTimer = 3.5f
                    e.phase = 2
                    e.exitDir = if (e.x < w * 0.5f) -1f else 1f
                    e.dir = e.exitDir
                    emitFunPopups(e.x, egy - 44f * d * e.size, 3, false)
                }
                "freeze" -> {
                    e.iceReactDur = 2.5f
                    e.jumpVy = 0f
                    e.jumpY = 0f
                }
                "revenge" -> {
                    e.iceReactDur = 1.25f
                    e.jumpVy = 125f * d
                }
                else -> {
                    e.iceReactDur = 1.15f
                    e.jumpVy = 145f * d
                    when (e.mode) {
                        3 -> {
                            e.fishRipple = 0.01f
                            emitSnowBurstAt(e.fishHoleX, egy - 2f * d, 10, 68f * d)
                        }
                        4 -> {
                            campfires.find { it.id == e.campFireId }?.flare = 1f
                            emitFunPopups(e.x, egy - 38f * d * e.size, 3, true)
                        }
                        5 -> {
                            e.skateVx = -e.skateVx * 0.6f
                            emitSnowBurstAt(e.x, egy - 2f * d, 12, 82f * d)
                        }
                        else -> emitSnowBurstAt(e.x, egy - 14f * d * e.size, 10, 74f * d)
                    }
                }
            }
        }

        private fun updateIcicles(dt: Float) {
            for (ice in icicles) {
                if (ice.state == 1) {
                    ice.vy += 1000f * d * dt
                    ice.y += ice.vy * dt
                    val x = ice.x * w
                    val len = (20f + 48f * ice.length) * d * stalactiteScale
                    val groundY = h - 4f * d - pileAt(x)
                    if (isSnowmanStanding() && abs(x - snowmanX) < 36f * d * snowmanSize &&
                        ice.y + len >= snowmanY - 65f * d * snowmanSize
                    ) {
                        collapseSnowman()
                        burst(snowmanX, snowmanY - 24f * d)
                        shatterIcicle(x, snowmanY - 42f * d * snowmanSize, stalactiteScale, ice.width, false, len)
                        ice.state = 2
                        ice.timer = 0f
                    } else {
                        var hitElfSm: ElfSnowman? = null
                        var hitElfSmBaseY = 0f
                        if (snowmanOn) {
                            for (m in elfSnowmen) {
                                if (m.endMode != 0 || m.collapsed || m.standingUp || m === draggingElfSnowman) continue
                                val mBaseY = (m.y ?: (h - 4f * d - pileAt(m.x))) - m.jumpY
                                if (abs(x - m.x) < 36f * d * snowmanSize &&
                                    ice.y + len >= mBaseY - 65f * d * snowmanSize &&
                                    ice.y <= mBaseY + 4f * d
                                ) {
                                    hitElfSm = m
                                    hitElfSmBaseY = mBaseY
                                    break
                                }
                            }
                        }
                        if (hitElfSm != null) {
                            collapseElfSnowman(hitElfSm, 520f * d, 0f)
                            burst(hitElfSm.x, hitElfSmBaseY - 24f * d)
                            shatterIcicle(x, hitElfSmBaseY - 42f * d * snowmanSize, stalactiteScale, ice.width, false, len)
                            ice.state = 2
                            ice.timer = 0f
                            continue
                        }
                        var hitElf: ElfActor? = null
                        for (e in elves) {
                            if (e.dragging || e.iceReact != "none") continue
                            val egy = h - 4f * d - pileAt(e.x) - e.jumpY
                            if (abs(x - e.x) < 22f * d * e.size && ice.y + len >= egy - 38f * d * e.size && ice.y <= egy + 4f * d) {
                                hitElf = e
                                break
                            }
                        }
                        if (hitElf != null) {
                            handleIcicleHitElf(hitElf, x, ice.width, len)
                            ice.state = 2
                            ice.timer = 0f
                        } else {
                            var hitGiftIdx = -1
                            for (gi in gifts.indices.reversed()) {
                                val g = gifts[gi]
                                if (!g.landed && !g.parachute) continue
                                val hitHalfW = max(14f * d, g.size * 0.65f)
                                if (abs(x - g.x) <= hitHalfW && ice.y + len >= g.y - g.size && ice.y <= g.y + 4f * d) {
                                    hitGiftIdx = gi
                                    break
                                }
                            }
                            if (hitGiftIdx >= 0) {
                                val g = gifts.removeAt(hitGiftIdx)
                                val cy = g.y - g.size * 0.5f
                                shatterIcicle(x, cy, stalactiteScale, ice.width, false, len)
                                launchGiftFirework(g)
                                if (g.golden) {
                                    val gL = Gift(max(24f * d, g.x - 34f * d), g.y, g.size, g.body, g.ribbon, g.styleIdx)
                                    val gR = Gift(min(w - 24f * d, g.x + 34f * d), g.y, g.size, g.body, g.ribbon, g.styleIdx)
                                    launchGiftFirework(gL)
                                    launchGiftFirework(gR)
                                    emitFunPopups(g.x, cy - 10f * d, 10, true)
                                }
                                burst(g.x, cy)
                                ice.state = 2
                                ice.timer = 0f
                            } else if (ice.y + len >= groundY) {
                                shatterIcicle(x, groundY, stalactiteScale, ice.width, true, len)
                                ice.state = 2
                                ice.timer = 0f
                            }
                        }
                    }
                } else if (ice.state == 2) {
                    ice.timer += dt
                    if (ice.timer >= stalactiteRegenDelay) {
                        ice.x = Random.nextFloat()
                        ice.length = 0.22f + Math.pow(Random.nextFloat().toDouble(), 1.25).toFloat() * 1.45f
                        ice.width = 0.32f + Random.nextFloat() * 1.15f
                        ice.seed = Random.nextFloat() * 100f
                        ice.style = Random.nextInt(5)
                        ice.state = 0
                        ice.y = 0f
                        ice.timer = 0f
                    }
                }
            }

            for (i in icicleCraters.indices.reversed()) {
                val cr = icicleCraters[i]
                cr.life += dt
                if (cr.life >= cr.maxLife) icicleCraters.removeAt(i)
            }

            for (i in iceShards.indices.reversed()) {
                val sh = iceShards[i]
                sh.life += dt
                if (sh.kind == 3) {
                    sh.vx *= max(0f, 1f - 2.3f * dt)
                    sh.vy += 120f * d * dt
                    sh.vy *= max(0f, 1f - 1.7f * dt)
                    sh.x += sh.vx * dt
                    sh.y += sh.vy * dt
                } else if (sh.mist) {
                    sh.vx *= max(0f, 1f - 2.6f * dt)
                    sh.vy *= max(0f, 1f - 2.0f * dt)
                    sh.x += sh.vx * dt
                    sh.y += sh.vy * dt
                } else {
                    sh.vy += (if (sh.kind == 2) 920f else 820f) * d * dt
                    sh.vx *= max(0f, 1f - 0.55f * dt)
                    sh.x += sh.vx * dt
                    sh.y += sh.vy * dt
                    sh.rot += sh.vrot * dt
                    val gy = h - 4f * d - pileAt(sh.x)
                    if (sh.y >= gy) {
                        sh.y = gy
                        if (!sh.bounced && sh.vy > 45f * d) {
                            sh.bounced = true
                            sh.vy = -sh.vy * (if (sh.kind == 2) 0.24f else 0.36f)
                            sh.vx *= if (sh.kind == 2) 0.56f else 0.72f
                            sh.vrot *= 0.65f
                        } else {
                            sh.vy = 0f
                            sh.vx *= max(0f, 1f - 8f * dt)
                            sh.vrot *= 0.4f
                        }
                    }
                }
                if (sh.life >= sh.maxLife) iceShards.removeAt(i)
            }
        }

        private fun drawSingleIcicleSpire(
            c: Canvas, x: Float, top: Float, len: Float, half: Float,
            seed: Float, kind: Int, alpha: Int, size: Float
        ) {
            if (kind == 3) {
                val bend = sin(seed) * half * 0.18f
                val midY1 = top + len * 0.28f
                val midY2 = top + len * 0.64f
                val tipX = x + bend * 0.6f
                path.reset()
                path.moveTo(x - half * 1.05f, top)
                path.lineTo(x - half * 0.72f + bend * 0.2f, midY1)
                path.lineTo(x - half * 0.42f + bend * 0.45f, midY2)
                path.lineTo(tipX, top + len)
                path.lineTo(x + half * 0.36f + bend * 0.45f, midY2)
                path.lineTo(x + half * 0.78f + bend * 0.2f, midY1)
                path.lineTo(x + half * 1.05f, top)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((alpha * 0.86f).toInt().coerceIn(0, 255), 184, 229, 253)
                c.drawPath(path, paint)

                path.reset()
                path.moveTo(x + half * 0.08f, top)
                path.lineTo(x - half * 0.04f + bend * 0.3f, midY1)
                path.lineTo(x + half * 0.06f + bend * 0.45f, midY2)
                path.lineTo(tipX, top + len)
                path.lineTo(x + half * 0.36f + bend * 0.45f, midY2)
                path.lineTo(x + half * 0.78f + bend * 0.2f, midY1)
                path.lineTo(x + half * 1.05f, top)
                path.close()
                paint.color = Color.argb((alpha * 0.34f).toInt().coerceIn(0, 255), 105, 172, 220)
                c.drawPath(path, paint)

                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = max(0.9f, 1.15f * d * size)
                paint.color = Color.argb((alpha * 0.82f).toInt().coerceIn(0, 255), 255, 255, 255)
                path.reset()
                path.moveTo(x - half * 0.52f, top + len * 0.05f)
                path.lineTo(x - half * 0.36f + bend * 0.2f, midY1)
                path.lineTo(x - half * 0.16f + bend * 0.45f, midY2)
                path.lineTo(tipX, top + len * 0.96f)
                c.drawPath(path, paint)
                return
            }

            val steps = 9
            path.reset()
            var lastLeftX = x - half
            for (k in 0..steps) {
                val p = k.toFloat() / steps
                val taperExp = if (kind == 4) 0.72 else if (kind == 1) 0.88 else 0.9
                val baseRadius = half * Math.pow((1f - p).toDouble().coerceAtLeast(0.0), taperExp).toFloat()
                var ripple = 1f
                var asym = 0f
                if (k == 0) {
                    ripple = if (kind == 4) 1.25f else 1.12f
                } else if (k == steps) {
                    ripple = 0f
                } else if (kind == 1) {
                    ripple = 1f + 0.26f * sin(p * PI.toFloat() * 7.5f + seed)
                    asym = sin(p * PI.toFloat() * 4.0f + seed) * half * 0.14f * (1f - p)
                } else if (kind == 4) {
                    val d1 = ((p - 0.34f) / 0.11f).toDouble()
                    val d2 = ((p - 0.65f) / 0.10f).toDouble()
                    val lump = exp(-d1 * d1).toFloat() * 0.34f + exp(-d2 * d2).toFloat() * 0.26f
                    ripple = 1f + lump + 0.12f * sin(p * PI.toFloat() * 5f + seed)
                    asym = sin(p * PI.toFloat() * 1.4f + seed) * half * 0.22f
                } else {
                    ripple = 1f + 0.08f * sin(p * PI.toFloat() * 4.5f + seed)
                    asym = sin(p * PI.toFloat() + seed) * half * 0.06f
                }
                val wAtY = max(0.35f * d, baseRadius * ripple)
                val lx = x - wAtY + asym
                val ly = top + len * p
                if (k == 0) path.moveTo(lx, ly) else path.lineTo(lx, ly)
                if (k == steps) lastLeftX = lx
            }
            for (k in steps downTo 0) {
                val p = k.toFloat() / steps
                val taperExp = if (kind == 4) 0.72 else if (kind == 1) 0.88 else 0.9
                val baseRadius = half * Math.pow((1f - p).toDouble().coerceAtLeast(0.0), taperExp).toFloat()
                var ripple = 1f
                var asym = 0f
                if (k == 0) {
                    ripple = if (kind == 4) 1.25f else 1.12f
                } else if (k == steps) {
                    ripple = 0f
                } else if (kind == 1) {
                    ripple = 1f + 0.26f * sin(p * PI.toFloat() * 7.5f + seed)
                    asym = sin(p * PI.toFloat() * 4.0f + seed) * half * 0.14f * (1f - p)
                } else if (kind == 4) {
                    val d1 = ((p - 0.34f) / 0.11f).toDouble()
                    val d2 = ((p - 0.65f) / 0.10f).toDouble()
                    val lump = exp(-d1 * d1).toFloat() * 0.34f + exp(-d2 * d2).toFloat() * 0.26f
                    ripple = 1f + lump + 0.12f * sin(p * PI.toFloat() * 5f + seed)
                    asym = sin(p * PI.toFloat() * 1.4f + seed) * half * 0.22f
                } else {
                    ripple = 1f + 0.08f * sin(p * PI.toFloat() * 4.5f + seed)
                    asym = sin(p * PI.toFloat() + seed) * half * 0.06f
                }
                val wAtY = max(0.35f * d, baseRadius * ripple)
                path.lineTo(x + wAtY + asym, top + len * p)
            }
            path.close()

            paint.style = Paint.Style.FILL
            paint.color = Color.argb((alpha * 0.84f).toInt().coerceIn(0, 255), 184, 227, 252)
            c.drawPath(path, paint)

            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeWidth = max(1f, half * 0.22f)
            paint.color = Color.argb((alpha * 0.85f).toInt().coerceIn(0, 255), 255, 255, 255)
            c.drawLine(x - half * 0.42f, top + len * 0.08f, lastLeftX + half * 0.08f, top + len * 0.84f, paint)

            if (kind == 1) {
                paint.strokeWidth = max(0.75f, 0.95f * d)
                paint.color = Color.argb((alpha * 0.45f).toInt().coerceIn(0, 255), 255, 255, 255)
                for (r in 1..4) {
                    val f = r * 0.18f
                    val hw = half * (1f - f) * 0.78f
                    val ry = top + len * f
                    c.drawLine(x - hw, ry, x + hw, ry + len * 0.045f, paint)
                }
            } else {
                paint.strokeWidth = max(0.8f, half * 0.14f)
                paint.color = Color.argb((alpha * 0.35f).toInt().coerceIn(0, 255), 115, 175, 220)
                c.drawLine(x + half * 0.56f, top + len * 0.08f, x + half * 0.16f, top + len * 0.86f, paint)
            }

            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT
            paint.color = Color.argb((alpha * 0.85f).toInt().coerceIn(0, 255), 235, 250, 255)
            c.drawCircle(lastLeftX, top + len, max(0.85f * d, half * 0.18f), paint)
        }

        private fun drawStalactites(c: Canvas) {
            if (!stalactitesOn || icicles.isEmpty()) return
            val size = stalactiteScale
            paint.shader = null
            for (ice in icicles) {
                if (ice.state == 2) continue
                val x = ice.x * w
                val len = (16f + 52f * ice.length) * d * size
                val half = (2.6f + 5.2f * ice.width) * d * size
                val top = if (ice.state == 1) ice.y else 0f
                val alpha = (255f * stalactiteOpacity).toInt().coerceIn(0, 255)
                if (alpha <= 2) continue
                val kind = if (stalactiteStyle == 0) ice.style else stalactiteStyle - 1

                if (kind == 2) {
                    val dirSide = if (sin(ice.seed) >= 0f) 1f else -1f
                    drawSingleIcicleSpire(c, x + dirSide * half * 0.78f, top, len * 0.66f, half * 0.65f, ice.seed + 2.1f, 0, (alpha * 0.92f).toInt(), size)
                    if (cos(ice.seed * 1.7f) > -0.25f) {
                        drawSingleIcicleSpire(c, x - dirSide * half * 0.85f, top, len * 0.48f, half * 0.54f, ice.seed + 4.3f, 4, (alpha * 0.88f).toInt(), size)
                    }
                    drawSingleIcicleSpire(c, x, top, len, half * 0.9f, ice.seed, 0, alpha, size)
                } else {
                    drawSingleIcicleSpire(c, x, top, len, half, ice.seed, kind, alpha, size)
                }

                if (ice.state == 0) {
                    val collarW = if (kind == 2) half * 1.65f else half * 1.25f
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((alpha * 0.9f).toInt().coerceIn(0, 255), 240, 248, 255)
                    rect.set(x - collarW, -half * 0.35f, x + collarW, half * 0.55f)
                    c.drawOval(rect, paint)
                }
            }
            paint.alpha = 255
            paint.strokeCap = Paint.Cap.BUTT
        }

        private fun drawIceShards(c: Canvas) {
            if (iceShards.isEmpty()) return
            paint.shader = null
            val baseAlpha = max(0.35f, min(1f, stalactiteOpacity + 0.15f))
            for (sh in iceShards) {
                val prog = sh.life / sh.maxLife
                val fade = max(0f, 1f - prog * prog)
                if (fade <= 0.02f) continue
                if (sh.kind == 3) {
                    val rad = sh.size * (0.72f + prog * 1.42f)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((fade * 142f).toInt().coerceIn(0, 255), 244, 250, 255)
                    c.drawCircle(sh.x, sh.y, rad, paint)
                    paint.color = Color.argb((fade * 72f).toInt().coerceIn(0, 255), 186, 214, 240)
                    c.drawCircle(sh.x, sh.y + rad * 0.18f, rad * 0.78f, paint)
                    continue
                }
                if (sh.mist) {
                    val rad = sh.size * (0.7f + prog * 1.15f)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((255f * fade * 0.34f).toInt().coerceIn(0, 255), 220, 244, 255)
                    c.drawCircle(sh.x, sh.y, rad, paint)
                    continue
                }
                if (sh.kind == 2) {
                    c.save()
                    c.translate(sh.x, sh.y)
                    c.rotate(sh.rot * 57.29578f)
                    val s = sh.size
                    val a = min(1f, fade * 0.96f)
                    path.reset()
                    path.moveTo(-s * 0.82f, s * 0.08f)
                    path.quadTo(-s * 0.45f, -s * 0.78f, s * 0.22f, -s * 0.62f)
                    path.quadTo(s * 0.88f, -s * 0.42f, s * 0.76f, s * 0.28f)
                    path.quadTo(s * 0.2f, s * 0.82f, -s * 0.56f, s * 0.54f)
                    path.close()
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((255f * a).toInt().coerceIn(0, 255), 248, 252, 255)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.65f, 0.85f * d)
                    paint.color = Color.argb((255f * a * 0.65f).toInt().coerceIn(0, 255), 162, 194, 224)
                    c.drawPath(path, paint)
                    c.restore()
                    continue
                }
                c.save()
                c.translate(sh.x, sh.y)
                c.rotate(sh.rot * 57.29578f)
                val s = sh.size
                val a = min(1f, fade * baseAlpha)
                path.reset()
                path.moveTo(0f, -s * 0.95f)
                path.lineTo(s * 0.58f, -s * 0.15f)
                path.lineTo(s * 0.16f, s * 0.85f)
                path.lineTo(-s * 0.45f, s * 0.28f)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((255f * a * 0.88f).toInt().coerceIn(0, 255), 186, 232, 255)
                c.drawPath(path, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(0.7f, 0.9f * d)
                paint.color = Color.argb((255f * a * 0.92f).toInt().coerceIn(0, 255), 255, 255, 255)
                c.drawPath(path, paint)

                path.reset()
                path.moveTo(0f, -s * 0.8f)
                path.lineTo(s * 0.25f, -s * 0.1f)
                path.lineTo(-s * 0.12f, s * 0.15f)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((255f * a * 0.55f).toInt().coerceIn(0, 255), 255, 255, 255)
                c.drawPath(path, paint)
                c.restore()
            }
            paint.style = Paint.Style.FILL
            paint.alpha = 255
        }

        private fun drawIcicleCraters(c: Canvas) {
            if (icicleCraters.isEmpty()) return
            for (cr in icicleCraters) {
                val prog = cr.life / cr.maxLife
                val fade = if (prog < 0.7f) 1f else max(0f, 1f - (prog - 0.7f) / 0.3f)
                if (fade <= 0.02f) continue

                val gy = h - 4f * d - pileAt(cr.x)
                val ry = max(4.5f * d, cr.depth * 0.62f)

                if (cr.life < 0.48f) {
                    val sp = cr.life / 0.48f
                    val ease = 1f - (1f - sp).toDouble().pow(2.2).toFloat()
                    val srx = cr.rx * (0.9f + ease * 1.9f)
                    val sry = ry * (0.75f + ease * 1.35f)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(1.2f, (3.4f - sp * 2.2f) * d)
                    paint.color = Color.argb(((1f - sp) * 184f).toInt().coerceIn(0, 255), 235, 248, 255)
                    rect.set(cr.x - srx, gy + 1.5f * d - sry, cr.x + srx, gy + 1.5f * d + sry)
                    c.drawOval(rect, paint)
                }

                val fa = (fade * 255f).toInt().coerceIn(0, 255)
                paint.style = Paint.Style.FILL
                paint.color = if (nightF > 0.45f) Color.argb((fa * 0.42f).toInt(), 98, 128, 174) else Color.argb((fa * 0.42f).toInt(), 138, 168, 206)
                rect.set(cr.x - cr.rx * 1.28f, gy + 1.8f * d - ry * 1.25f, cr.x + cr.rx * 1.28f, gy + 1.8f * d + ry * 1.25f)
                c.drawOval(rect, paint)

                paint.color = if (nightF > 0.45f) Color.argb((fa * 0.72f).toInt(), 202, 224, 248) else Color.argb((fa * 0.88f).toInt(), 255, 255, 255)
                rect.set(cr.x - cr.rx * 1.18f, gy + 0.6f * d - ry * 1.04f, cr.x + cr.rx * 1.18f, gy + 0.6f * d + ry * 1.04f)
                c.drawOval(rect, paint)

                ensurePerfSprites()
                val holeBmp = if (nightF > 0.45f) craterNightBmp else craterDayBmp
                if (holeBmp != null) {
                    glowBmpPaint.xfermode = null
                    glowBmpPaint.colorFilter = null
                    glowBmpPaint.alpha = fa
                    rect.set(cr.x - cr.rx * 0.94f, gy + 1.6f * d - ry * 0.84f, cr.x + cr.rx * 0.94f, gy + 1.6f * d + ry * 0.84f)
                    c.drawBitmap(holeBmp, null, rect, glowBmpPaint)
                    glowBmpPaint.alpha = 255
                }

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(0.8f, 1.05f * d)
                paint.color = if (nightF > 0.45f) Color.argb((fa * 0.46f).toInt(), 72, 106, 154) else Color.argb((fa * 0.52f).toInt(), 128, 162, 202)
                for (k in 0..4) {
                    val ang = cr.seed + k * 1.26f
                    val dx = cos(ang)
                    val dy = sin(ang) * 0.45f
                    val r0 = cr.rx * 0.75f
                    val r1 = cr.rx * (1.28f + 0.35f * ((k * 7) % 3) * 0.5f)
                    c.drawLine(cr.x + dx * r0, gy + 1.4f * d + dy * r0, cr.x + dx * r1, gy + 1.4f * d + dy * r1, paint)
                }

                val sink = if (prog > 0.45f) (prog - 0.45f) / 0.55f else 0f
                val sLen = cr.stubLen * (1f - sink * 0.55f)
                if (sLen > 2.2f * d) {
                    c.save()
                    c.translate(cr.x, gy + 1.2f * d)
                    c.rotate(cr.stubTilt * 57.29578f)
                    val sw = cr.stubW
                    path.reset()
                    path.moveTo(-sw * 0.58f, 1.2f * d)
                    path.lineTo(-sw * 0.32f, -sLen * 0.72f)
                    path.lineTo(sw * 0.08f, -sLen)
                    path.lineTo(sw * 0.38f, -sLen * 0.52f)
                    path.lineTo(sw * 0.58f, 1.2f * d)
                    path.close()
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((fa * 0.82f * (1f - sink * 0.5f)).toInt().coerceIn(0, 255), 176, 228, 255)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.7f, 0.9f * d)
                    paint.color = Color.argb((fa * 0.90f * (1f - sink * 0.5f)).toInt().coerceIn(0, 255), 255, 255, 255)
                    c.drawPath(path, paint)
                    c.restore()
                }
            }
            paint.style = Paint.Style.FILL
            paint.alpha = 255
        }

        private fun drawSmoke(c: Canvas) {
            for (p in smokePuffs) {
                val fade = (1f - p.life / p.maxLife).coerceIn(0f, 1f)
                paint.color = Color.argb((120f * fade).toInt(), 175, 181, 185)
                c.drawCircle(p.x, p.y, p.r * (0.7f + p.life / p.maxLife), paint)
                paint.color = Color.argb((72f * fade).toInt(), 220, 225, 228)
                c.drawCircle(p.x - p.r * 0.25f, p.y - p.r * 0.25f, p.r * 0.45f, paint)
            }
        }
        private fun drawLedges(c: Canvas) {
            paint.style = Paint.Style.FILL
            paint.color = cSnow
            if (ledgeOn && !lockOnly) {
                val hw = iconSize * 0.5f * 0.95f
                val cap = 9f * d
                for (i in ledge.indices) {
                    if (ledgeDisabled.contains(i)) continue
                    val hgt = ledge[i]
                    if (hgt < 0.4f * d) continue
                    ledgePos(i)
                    val x = pos[0]
                    val y = pos[1]
                    val slideShift = if (i < ledgeSlide.size) ledgeSlide[i] * hw * 0.45f else 0f
                    val fillRatio = (hgt / cap).coerceIn(0f, 1f)
                    val spill = if (fillRatio > 0.45f) (fillRatio - 0.45f) / 0.55f else 0f
                    val spillL = spill * (iconSize * 0.34f + sin(i * 1.7f + 0.6f) * 3.5f * d)
                    val spillR = spill * (iconSize * 0.34f + cos(i * 2.1f + 0.3f) * 3.5f * d)
                    path.reset()
                    path.moveTo(x - hw, y + 3f * d)
                    if (spillL > 1.5f * d) {
                        path.quadTo(x - hw - 2.6f * d, y + spillL * 0.55f, x - hw - 0.6f * d, y + spillL)
                        path.quadTo(x - hw + 2.4f * d, y + spillL * 0.45f, x - hw + 2.8f * d, y + 2.2f * d)
                    }
                    path.lineTo(x - hw, y)
                    path.quadTo(x + slideShift, y - 2f * hgt, x + hw, y)
                    if (spillR > 1.5f * d) {
                        path.lineTo(x + hw - 2.8f * d, y + 2.2f * d)
                        path.quadTo(x + hw - 2.4f * d, y + spillR * 0.45f, x + hw + 0.6f * d, y + spillR)
                        path.quadTo(x + hw + 2.6f * d, y + spillR * 0.55f, x + hw, y + 3f * d)
                    } else {
                        path.lineTo(x + hw, y + 3f * d)
                    }
                    path.close()
                    c.drawPath(path, paint)
                }
            }
            for (ck in chunks) {
                if (ck.powder) {
                    val a = ck.alpha
                    paint.color = withAlpha(cSnow, (255f * a * 0.35f).toInt())
                    c.drawCircle(ck.x, ck.y, ck.r * ck.wisp, paint)
                    paint.color = withAlpha(cSnow, (255f * a).toInt())
                    c.drawCircle(ck.x, ck.y, ck.r * 0.85f, paint)
                } else {
                    paint.color = cSnow
                    c.drawCircle(ck.x, ck.y, ck.r, paint)
                }
            }
            if (gridShow) {
                paint.style = Paint.Style.STROKE
                val hw = iconSize * 0.5f
                for (i in ledge.indices) {
                    ledgePos(i)
                    val isOff = ledgeDisabled.contains(i)
                    paint.strokeWidth = if (isOff) 1.3f * d else 2f * d
                    paint.color = if (isOff) Color.argb(95, 160, 180, 200) else Color.argb(220, 255, 64, 129)
                    rect.set(pos[0] - hw, pos[1], pos[0] + hw, pos[1] + iconSize)
                    c.drawRoundRect(rect, 8f * d, 8f * d, paint)
                }
                paint.style = Paint.Style.FILL
            }
        }


        private fun drawSnowSplats(c: Canvas) {
            paint.colorFilter = null
            paint.shader = null
            paint.style = Paint.Style.FILL
            val brightSnow = cBall
            val midSnow = cSnow
            val shadeSnow = cOutline

            for (sp in splatParticles) {
                val prog = (sp.life / max(0.01f, sp.maxLife)).coerceIn(0f, 1f)
                if (sp.kind == 0 || sp.kind == 2) {
                    val fade = if (prog < 0.12f) prog / 0.12f else max(0f, 1f - (prog - 0.12f) / 0.88f)
                    val a = sp.alpha * fade
                    if (a <= 0.01f) continue
                    paint.color = withAlpha(brightSnow, (255f * a * 0.32f).toInt().coerceIn(0, 255))
                    c.drawCircle(sp.x, sp.y, sp.r * 1.85f, paint)
                    paint.color = withAlpha(brightSnow, (255f * a).toInt().coerceIn(0, 255))
                    c.drawCircle(sp.x, sp.y, sp.r * 0.9f, paint)
                } else {
                    val fade = if (prog > 0.65f) max(0f, 1f - (prog - 0.65f) / 0.35f) else 1f
                    val a = sp.alpha * fade
                    if (a <= 0.01f) continue
                    c.save()
                    c.translate(sp.x, sp.y)
                    c.rotate(sp.rot * 57.29578f)
                    path.reset()
                    path.moveTo(-sp.r, 0f)
                    path.lineTo(-sp.r * 0.35f, -sp.r * 0.82f)
                    path.lineTo(sp.r * 0.72f, -sp.r * 0.52f)
                    path.lineTo(sp.r * 0.88f, sp.r * 0.42f)
                    path.lineTo(-sp.r * 0.30f, sp.r * 0.80f)
                    path.close()
                    paint.style = Paint.Style.FILL
                    paint.color = withAlpha(brightSnow, (255f * a).toInt().coerceIn(0, 255))
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.65f * d
                    paint.color = withAlpha(shadeSnow, (255f * a * 0.65f).toInt().coerceIn(0, 255))
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    c.restore()
                }
            }

            if (snowSplats.isEmpty()) {
                paint.alpha = 255
                paint.strokeCap = Paint.Cap.BUTT
                return
            }

            val sprite = snowSplatFrames.firstOrNull()
            for (splat in snowSplats) {
                val baseR = max(4f, 26f * d * splat.size)
                val impactPop = min(1f, splat.life / 0.075f)
                val popScale = 0.55f + 0.45f * (1f - (1f - impactPop) * (1f - impactPop))
                val rimFadeOut = if (splat.life > 1.15f) ((splat.maxLife - 0.25f - splat.life) / 0.95f).coerceIn(0f, 1f) else 1f
                val coreFadeOut = if (splat.life > 1.45f) ((splat.maxLife - splat.life) / 0.9f).coerceIn(0f, 1f) else 1f
                val rimAlpha = impactPop * rimFadeOut
                val coreAlpha = impactPop * coreFadeOut

                if (coreAlpha > 0.01f) {
                    c.save()
                    c.translate(splat.x, splat.y)
                    c.scale(popScale, popScale)

                    if (rimAlpha > 0.01f) {
                        val hRad = max(2f, baseR * 1.45f)
                        paint.shader = RadialGradient(
                            0f, 0f, hRad,
                            intArrayOf(
                                withAlpha(midSnow, (255f * 0.32f * rimAlpha).toInt().coerceIn(0, 255)),
                                withAlpha(midSnow, (255f * 0.14f * rimAlpha).toInt().coerceIn(0, 255)),
                                withAlpha(midSnow, 0)
                            ),
                            floatArrayOf(0f, 0.65f, 1f), Shader.TileMode.CLAMP
                        )
                        c.drawCircle(0f, 0f, hRad, paint)
                        paint.shader = null
                    }

                    c.save()
                    c.rotate(splat.rot * 57.29578f)
                    if (rimAlpha > 0.01f) {
                        paint.color = withAlpha(midSnow, (255f * 0.78f * rimAlpha).toInt().coerceIn(0, 255))
                        for (lb in splat.lobes) {
                            val lx = cos(lb.ang) * baseR * lb.dist
                            val ly = sin(lb.ang) * baseR * lb.dist
                            c.save()
                            c.translate(lx, ly)
                            c.rotate(lb.rot * 57.29578f)
                            rect.set(-baseR * lb.rx, -baseR * lb.ry, baseR * lb.rx, baseR * lb.ry)
                            c.drawOval(rect, paint)
                            c.restore()
                        }
                        paint.color = withAlpha(brightSnow, (255f * 0.85f * rimAlpha).toInt().coerceIn(0, 255))
                        for (gr in splat.granules) {
                            c.drawCircle(gr.ox * baseR, gr.oy * baseR, gr.r * baseR, paint)
                        }
                    }
                    c.restore()

                    if (sprite != null && sprite.height > 0 && rimAlpha > 0.01f) {
                        val targetH = 56f * d * splat.size
                        val targetW = targetH * sprite.width / sprite.height
                        c.save()
                        c.rotate(splat.rot * 57.29578f)
                        paint.alpha = (255f * 0.24f * rimAlpha).toInt().coerceIn(0, 255)
                        rect.set(-targetW * 0.5f, -targetH * 0.5f, targetW * 0.5f, targetH * 0.5f)
                        c.drawBitmap(sprite, null, rect, paint)
                        paint.alpha = 255
                        c.restore()
                    }

                    val cRad = max(2f, baseR * 0.62f)
                    paint.shader = RadialGradient(
                        -baseR * 0.16f, -baseR * 0.18f, cRad,
                        intArrayOf(
                            withAlpha(brightSnow, (255f * 0.96f * coreAlpha).toInt().coerceIn(0, 255)),
                            withAlpha(midSnow, (255f * 0.90f * coreAlpha).toInt().coerceIn(0, 255)),
                            withAlpha(shadeSnow, (255f * 0.65f * coreAlpha).toInt().coerceIn(0, 255))
                        ),
                        floatArrayOf(0f, 0.65f, 1f), Shader.TileMode.CLAMP
                    )
                    c.save()
                    c.rotate(splat.rot * 0.3f * 57.29578f)
                    rect.set(-baseR * 0.54f, -baseR * 0.46f, baseR * 0.54f, baseR * 0.46f)
                    c.drawOval(rect, paint)
                    c.restore()
                    paint.shader = null

                    c.restore()
                }

                for (sl in splat.slides) {
                    val age = splat.life - sl.delay
                    if (age <= 0f || sl.yOff >= sl.maxSlide) continue
                    val lifeFrac = (1f - sl.yOff / max(1f, sl.maxSlide)).coerceIn(0f, 1f)
                    val alpha = min(1f, age / 0.1f) * lifeFrac * coreFadeOut
                    if (alpha <= 0.01f) continue

                    val sx = splat.x + sl.ox * baseR + sl.xOff
                    val sy = splat.y + sl.oy * baseR + sl.yOff

                    val trailLen = min(sl.yOff, 16f * d * splat.size)
                    if (trailLen > 2f * d) {
                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.strokeWidth = max(0.8f, sl.r * 0.95f)
                        paint.shader = LinearGradient(
                            sx, sy - trailLen, sx, sy,
                            withAlpha(midSnow, 0),
                            withAlpha(midSnow, (255f * 0.35f * alpha).toInt().coerceIn(0, 255)),
                            Shader.TileMode.CLAMP
                        )
                        c.drawLine(sx - sl.xOff * 0.3f, sy - trailLen, sx, sy, paint)
                        paint.shader = null
                    }

                    c.save()
                    c.translate(sx, sy)
                    c.rotate(sl.rot * 57.29578f)
                    c.scale(1f, sl.stretch)
                    path.reset()
                    path.moveTo(-sl.r, 0.1f * sl.r)
                    path.quadTo(-sl.r * 0.55f, -sl.r * 0.9f, 0.15f * sl.r, -sl.r * 0.8f)
                    path.quadTo(sl.r * 0.95f, -sl.r * 0.6f, sl.r * 0.88f, 0.2f * sl.r)
                    path.quadTo(sl.r * 0.35f, sl.r * 0.92f, -sl.r * 0.3f, sl.r * 0.78f)
                    path.quadTo(-sl.r * 0.92f, sl.r * 0.55f, -sl.r, 0.1f * sl.r)
                    path.close()
                    paint.style = Paint.Style.FILL
                    paint.color = withAlpha(brightSnow, (255f * 0.92f * alpha).toInt().coerceIn(0, 255))
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.7f * d
                    paint.color = withAlpha(shadeSnow, (255f * 0.65f * alpha).toInt().coerceIn(0, 255))
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    c.restore()
                }
            }
            paint.shader = null
            paint.alpha = 255
            paint.strokeCap = Paint.Cap.BUTT
        }

        private fun drawElfBoot(
            c: Canvas, hipX: Float, strideX: Float, liftY: Float, bootCol: Int, isBack: Boolean,
            hipDrop: Float = 0f, kneeForward: Float = 0f, hasSkates: Boolean = false
        ) {
            val footX = hipX + strideX
            val footY = -liftY - (if (hasSkates) 2.6f else 0f)
            val kneeX = hipX + strideX * 0.48f + kneeForward
            val kneeY = -9f + hipDrop * 0.72f - liftY * 0.45f

            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeJoin = Paint.Join.ROUND
            paint.strokeWidth = 4.2f
            paint.color = if (isBack) Color.rgb(27, 36, 48) else Color.rgb(37, 51, 66)
            path.reset()
            path.moveTo(hipX, -15f + hipDrop)
            path.lineTo(kneeX, kneeY)
            path.lineTo(footX, footY - 3.5f)
            c.drawPath(path, paint)

            paint.style = Paint.Style.FILL
            paint.strokeJoin = Paint.Join.MITER
            paint.color = bootCol
            path.reset()
            path.moveTo(footX - 3.5f, footY - 6f)
            path.lineTo(footX + 3.2f, footY - 6f)
            path.quadTo(footX + 7.2f, footY - 3.5f, footX + 8.6f, footY - 5.8f)
            path.quadTo(footX + 7.6f, footY - 0.5f, footX + 3.2f, footY)
            path.lineTo(footX - 4.0f, footY)
            path.close()
            c.drawPath(path, paint)

            paint.color = Color.rgb(244, 248, 255)
            rect.set(footX - 3.8f, footY - 7.2f, footX + 3.8f, footY - 4.8f)
            c.drawRoundRect(rect, 1.2f, 1.2f, paint)

            paint.color = Color.rgb(255, 209, 102)
            c.drawCircle(footX + 8.7f, footY - 5.8f, 1.45f, paint)
            paint.color = Color.rgb(255, 249, 214)
            c.drawCircle(footX + 8.4f, footY - 6.2f, 0.5f, paint)

            if (hasSkates) {
                // Crisscross boot laces on instep
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = 0.55f
                paint.color = Color.argb(218, 255, 255, 255)
                c.drawLine(footX + 1.0f, footY - 5.2f, footX + 2.8f, footY - 4.1f, paint)
                c.drawLine(footX + 2.8f, footY - 5.2f, footX + 1.0f, footY - 4.1f, paint)
                c.drawLine(footX + 1.4f, footY - 3.6f, footX + 3.2f, footY - 2.6f, paint)

                // Sole plate & twin sleek chrome stanchions
                paint.style = Paint.Style.FILL
                paint.color = if (isBack) Color.rgb(110, 127, 147) else Color.rgb(138, 158, 179)
                c.drawRect(footX - 3.4f, footY - 0.5f, footX + 4.2f, footY + 0.5f, paint)

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.25f
                paint.color = if (isBack) Color.rgb(138, 154, 176) else Color.rgb(183, 200, 219)
                c.drawLine(footX - 2.4f, footY + 0.3f, footX - 2.6f, footY + 2.5f, paint)
                c.drawLine(footX + 2.6f, footY + 0.3f, footX + 2.9f, footY + 2.5f, paint)

                // Longer rockered forged steel blade with curved front toe-pick
                paint.strokeWidth = 1.65f
                paint.color = if (isBack) Color.rgb(157, 178, 200) else Color.rgb(207, 226, 245)
                path.reset()
                path.moveTo(footX - 6.0f, footY + 2.25f)
                path.quadTo(footX + 0.4f, footY + 2.95f, footX + 7.2f, footY + 2.35f)
                path.quadTo(footX + 9.4f, footY + 2.0f, footX + 10.1f, footY + 0.4f)
                c.drawPath(path, paint)

                // Razor-sharp gleaming edge reflection & toe-pick sparkle
                paint.strokeWidth = 0.72f
                paint.color = Color.argb(245, 255, 255, 255)
                path.reset()
                path.moveTo(footX - 5.2f, footY + 2.05f)
                path.quadTo(footX + 0.6f, footY + 2.6f, footX + 6.8f, footY + 2.1f)
                c.drawPath(path, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.WHITE
                c.drawCircle(footX + 9.7f, footY + 0.95f, 0.55f, paint)
            }

            if (isBack) {
                paint.color = Color.argb(46, 0, 0, 0)
                c.drawCircle(footX + 1f, footY - 4f, 4.2f, paint)
            }
        }

        private fun drawFunPopups(c: Canvas) {
            if (funPopups.isEmpty()) return
            paint.colorFilter = null
            paint.shader = null
            paint.style = Paint.Style.FILL
            for (fp in funPopups) {
                val u = (fp.life / fp.maxLife).coerceIn(0f, 1f)
                val alpha = if (u < 0.18f) u / 0.18f else 1f - (u - 0.18f) / 0.82f
                val scale = if (u < 0.22f) 0.55f + (u / 0.22f) * 0.65f else 1.2f - 0.35f * ((u - 0.22f) / 0.78f)
                val s = fp.size * scale
                c.save()
                c.translate(fp.x, fp.y)
                c.rotate(fp.rot * 57.2958f)
                paint.color = withAlpha(fp.color, (alpha * 110f).toInt().coerceIn(0, 255))
                c.drawCircle(0f, 0f, s * 1.35f, paint)
                paint.color = withAlpha(fp.color, (alpha * 255f).toInt().coerceIn(0, 255))
                path.reset()
                if (!fp.isStar) {
                    path.moveTo(0f, s * 0.38f)
                    path.cubicTo(-s * 1.1f, -s * 0.25f, -s * 0.55f, -s * 1.1f, 0f, -s * 0.36f)
                    path.cubicTo(s * 0.55f, -s * 1.1f, s * 1.1f, -s * 0.25f, 0f, s * 0.38f)
                    path.close()
                } else {
                    for (i in 0 until 8) {
                        val r = if (i % 2 == 0) s * 1.05f else s * 0.36f
                        val a = (i / 8f) * 6.283185f - 1.570796f
                        val px = cos(a) * r
                        val py = sin(a) * r
                        if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
                    }
                    path.close()
                }
                c.drawPath(path, paint)
                c.restore()
            }
        }

        private fun pickElfSnowmanStyle(): Int {
            val candidates = ArrayList<Int>(9)
            for (i in 0..9) {
                if (i != snowmanStyle) candidates.add(i)
            }
            return if (candidates.isEmpty()) (snowmanStyle + 1) % 10 else candidates[Random.nextInt(candidates.size)]
        }

        private fun drawVolumetricSnowball(
            c: Canvas, cx: Float, cy: Float, r: Float,
            sx: Float, sy: Float, rotRad: Float, showGroundShadow: Boolean = false
        ) {
            if (r <= 0.4f) return
            paint.style = Paint.Style.FILL
            if (showGroundShadow) {
                paint.color = if (nightF > 0.45f) Color.argb(92, 18, 36, 62) else Color.argb(72, 98, 134, 174)
                val shW = r * sx * 1.08f
                val shH = max(1.2f, r * 0.24f)
                rect.set(cx - shW, cy + r * sy - 0.6f - shH, cx + shW, cy + r * sy - 0.6f + shH)
                c.drawOval(rect, paint)
            }
            c.save()
            c.translate(cx, cy)
            c.scale(sx, sy)

            paint.color = if (nightF > 0.45f) Color.rgb(220, 232, 248) else Color.rgb(248, 251, 255)
            c.drawCircle(0f, 0f, r, paint)

            c.save()
            path.reset()
            path.addCircle(0f, 0f, r, Path.Direction.CW)
            c.clipPath(path)

            paint.color = if (nightF > 0.45f) Color.argb(140, 116, 154, 202) else Color.argb(132, 166, 200, 234)
            c.drawCircle(r * 0.32f, r * 0.36f, r * 0.96f, paint)
            paint.color = if (nightF > 0.45f) Color.rgb(238, 245, 255) else Color.WHITE
            c.drawCircle(-r * 0.16f, -r * 0.18f, r * 0.86f, paint)

            if (abs(rotRad) > 0.001f) {
                c.rotate(rotRad * 57.29578f)
                paint.color = Color.argb(108, 150, 186, 222)
                c.drawCircle(r * 0.35f, -r * 0.12f, max(0.7f, r * 0.13f), paint)
                c.drawCircle(-r * 0.28f, r * 0.32f, max(0.6f, r * 0.11f), paint)
                c.drawCircle(-r * 0.15f, -r * 0.38f, max(0.6f, r * 0.10f), paint)
            }
            c.restore()

            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(0.65f, r * 0.08f)
            paint.color = if (nightF > 0.45f) Color.argb(184, 130, 166, 208) else Color.argb(210, 176, 206, 234)
            c.drawCircle(0f, 0f, r, paint)
            paint.style = Paint.Style.FILL
            c.restore()
        }

        private fun drawElfSnowmanBuild(
            c: Canvas, spotX: Float, spotGy: Float, bp: Float, style: Int, isDuo: Boolean, workDir: Float
        ) {
            // Seamless 0-pixel handoff: once bp >= 0.88f render the exact real full-size snowman!
            if (bp >= 0.88f) {
                val savedX = snowmanX
                val savedY = snowmanY
                val savedJumpY = snowmanJumpY
                val savedCollapseP = collapseP
                val savedWobbleA = wobbleA
                val savedRollAngle = rollAngle
                val savedStandingUp = standingUp
                val savedCollapsed = collapsed
                val savedStyle = snowmanStyle
                val savedScale = snowmanScale
                val bounce = if (bp < 0.94f) sin(((bp - 0.88f) / 0.06f) * PI.toFloat()) * 0.04f else 0f
                try {
                    snowmanX = spotX
                    snowmanY = spotGy
                    snowmanJumpY = bounce * 35f * d
                    collapseP = 0f
                    wobbleA = 0f
                    rollAngle = 0f
                    standingUp = false
                    collapsed = false
                    snowmanStyle = style
                    snowmanScale = 1f
                    drawSnowman(c)
                } finally {
                    snowmanX = savedX
                    snowmanY = savedY
                    snowmanJumpY = savedJumpY
                    collapseP = savedCollapseP
                    wobbleA = savedWobbleA
                    rollAngle = savedRollAngle
                    standingUp = savedStandingUp
                    collapsed = savedCollapsed
                    snowmanStyle = savedStyle
                    snowmanScale = savedScale
                }
                return
            }

            val sc = snowmanSize * d
            c.save()
            c.translate(spotX, spotGy)
            c.scale(sc * workDir, sc)

            val bx = 0f
            val by = 0f
            // Exact full-size snowman dimensions matching drawSnowman()!
            val br = if (style == 2) 16f else 17.5f
            val mr = if (style == 2) 11.8f else 12.6f
            val hr = if (style == 4) 9.4f else 9.0f
            val standBy = -15f
            val standMy = standBy - 24.5f
            val standHy = standMy - 17.5f

            if (bp < 0.30f) {
                val rp = bp / 0.30f
                val rollOffset = -(1f - rp) * 34f
                val curR = 6.2f + rp * (br - 6.2f)
                paint.style = Paint.Style.FILL
                paint.color = if (nightF > 0.45f) Color.argb(82, 72, 108, 152) else Color.argb(108, 150, 186, 220)
                rect.set(bx - 36f, by - 3.6f, bx - 36f + max(3f, 36f + rollOffset), by + 1.6f)
                c.drawRoundRect(rect, 2.5f, 2.5f, paint)
                drawVolumetricSnowball(c, bx + rollOffset, by - curR + 2.5f, curR, 1f, 1f, rp * PI.toFloat() * 2.8f, true)
                c.restore()
                return
            }

            // 1. Settled base snowball with squash on torso landing
            val baseSquash = if (bp in 0.44f..0.52f) sin(((bp - 0.44f) / 0.08f) * PI.toFloat()) * 0.12f else 0f
            drawVolumetricSnowball(c, bx, standBy, br, 1f + baseSquash, 1f - baseSquash, 0f, true)

            // 2. Torso lifted in an arc onto the base (0.30..0.44), then patted smooth (0.44..0.54)
            if (bp >= 0.30f) {
                if (bp < 0.44f) {
                    val lp = (bp - 0.30f) / 0.14f
                    val ease = 1f - (1f - lp) * (1f - lp)
                    val mx = bx - (1f - ease) * 24f
                    val my = standMy + (1f - ease) * 16f - sin(lp * PI.toFloat()) * 18f
                    drawVolumetricSnowball(c, mx, my, mr * (0.72f + 0.28f * ease), 1f, 1f, (1f - ease) * 1.4f)
                } else {
                    val sq = if (bp < 0.52f) sin(((bp - 0.44f) / 0.08f) * PI.toFloat()) * 0.14f else 0f
                    val pat = if (bp < 0.54f) sin(t * 28f) * 0.03f else 0f
                    drawVolumetricSnowball(c, bx, standMy, mr, 1f + sq + pat, 1f - sq - pat, 0f)
                }
            }

            // 3. Head lifted onto the torso (0.54..0.68) — from helper side in duo
            if (bp >= 0.54f) {
                if (bp < 0.68f) {
                    val hp = (bp - 0.54f) / 0.14f
                    val ease = 1f - (1f - hp) * (1f - hp)
                    val fromSide = if (isDuo) 1f else -1f
                    val hx = bx + fromSide * (1f - ease) * 24f
                    val hy = standHy + (1f - ease) * 12f - sin(hp * PI.toFloat()) * 20f
                    drawVolumetricSnowball(c, hx, hy, hr * (0.8f + 0.2f * ease), 1f, 1f, -fromSide * (1f - ease) * 1.5f)
                } else {
                    val hSq = if (bp < 0.75f) sin(((bp - 0.68f) / 0.07f) * PI.toFloat()) * 0.13f else 0f
                    drawVolumetricSnowball(c, bx, standHy, hr, 1f + hSq, 1f - hSq, 0f)
                }
            }

            val accScale = 1.76f
            c.save()
            c.scale(accScale, accScale)
            val abx = 0f
            val aTorsoY = standMy / accScale
            val aHeadY = standHy / accScale
            val amr = mr / accScale
            val ahr = hr / accScale

            // 4a. Twig arms (0.72..0.76)
            if (bp >= 0.72f) {
                val ap = min(1f, (bp - 0.72f) / 0.04f)
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = 1.4f
                paint.color = Color.rgb(107, 66, 38)
                for (side in floatArrayOf(-1f, 1f)) {
                    val ax0 = abx + side * (amr - 1.2f)
                    val ay0 = aTorsoY - 1f
                    val ax1 = ax0 + side * 8.2f * ap
                    val ay1 = ay0 - 4.2f * ap
                    c.drawLine(ax0, ay0, ax1, ay1, paint)
                    if (ap > 0.6f) {
                        c.drawLine(ax1 - side * 2.2f, ay1 + 1.1f, ax1 - side * 1.0f, ay1 - 2.6f, paint)
                    }
                }
                paint.style = Paint.Style.FILL
            }

            // 4b. Coal eyes, dotted smile & 3 buttons (0.76..0.80)
            if (bp >= 0.76f) {
                val cp = min(1f, (bp - 0.76f) / 0.04f)
                paint.color = Color.rgb(30, 36, 48)
                if (cp > 0.15f) {
                    c.drawCircle(abx - 1.7f, aHeadY - 1.0f, 0.8f, paint)
                    c.drawCircle(abx + 1.7f, aHeadY - 1.0f, 0.8f, paint)
                }
                if (cp > 0.45f) {
                    for (si in -2..2) {
                        c.drawCircle(abx + si * 0.95f, aHeadY + 1.4f - abs(si) * 0.18f, 0.42f, paint)
                    }
                }
                if (cp > 0.7f) {
                    for (bi in 0..2) {
                        c.drawCircle(abx, aTorsoY - 2.4f + bi * 2.6f, 0.72f, paint)
                    }
                }
            }

            // 4c. Carrot nose sliding gently into place (0.80..0.83)
            if (bp >= 0.80f) {
                val np = min(1f, (bp - 0.80f) / 0.03f)
                val slide = (1f - np) * 3.5f
                paint.color = Color.rgb(242, 125, 35)
                path.reset()
                path.moveTo(abx + slide, aHeadY - 0.2f)
                path.lineTo(abx + 5.4f + slide, aHeadY + 0.6f)
                path.lineTo(abx + slide, aHeadY + 1.6f)
                path.close()
                c.drawPath(path, paint)
            }

            // 4d. Scarf / bow tie matching buildStyle (0.83..0.86)
            if (bp >= 0.83f) {
                val sp = min(1f, (bp - 0.83f) / 0.03f)
                val scarfCol = when (style) {
                    1 -> Color.rgb(46, 158, 91)
                    3 -> Color.rgb(43, 108, 176)
                    4 -> Color.rgb(29, 53, 87)
                    5 -> Color.rgb(185, 28, 28)
                    6 -> Color.rgb(109, 40, 217)
                    7 -> Color.rgb(159, 18, 57)
                    8 -> Color.rgb(194, 65, 12)
                    9 -> Color.rgb(14, 116, 144)
                    else -> Color.rgb(214, 69, 80)
                }
                val stripeCol = when (style) {
                    1 -> Color.rgb(214, 47, 58)
                    3 -> Color.rgb(144, 205, 244)
                    4 -> Color.rgb(255, 209, 102)
                    5 -> Color.rgb(31, 41, 55)
                    6 -> Color.rgb(255, 209, 102)
                    7 -> Color.rgb(255, 247, 237)
                    8 -> Color.rgb(254, 243, 199)
                    9 -> Color.rgb(252, 211, 77)
                    else -> Color.rgb(176, 42, 55)
                }
                val neckY = aHeadY + ahr - 1.2f
                c.save()
                c.translate(abx, neckY)
                c.scale(sp, 1f)
                if (style == 2) {
                    paint.color = Color.rgb(198, 40, 40)
                    path.reset()
                    path.moveTo(0f, 1f); path.lineTo(-3.6f, -0.8f); path.lineTo(-3.6f, 2.8f); path.close()
                    path.moveTo(0f, 1f); path.lineTo(3.6f, -0.8f); path.lineTo(3.6f, 2.8f); path.close()
                    c.drawPath(path, paint)
                    c.drawCircle(0f, 1f, 1.1f, paint)
                } else {
                    paint.color = scarfCol
                    rect.set(-5.2f, -0.8f, 5.2f, 2.1f)
                    c.drawRoundRect(rect, 1f, 1f, paint)
                    rect.set(1.8f, 0.8f, 4.6f, 0.8f + 5.2f * sp)
                    c.drawRoundRect(rect, 1f, 1f, paint)
                    paint.color = stripeCol
                    c.drawRect(-2.8f, -0.5f, -1.4f, 1.8f, paint)
                    c.drawRect(1.0f, -0.5f, 2.4f, 1.8f, paint)
                }
                c.restore()
            }

            // 4e. Hat / headgear lowered gently with a tiny settle bounce (0.86+)
            if (bp >= 0.86f) {
                val hp = min(1f, (bp - 0.86f) / 0.03f)
                val ease = 1f - (1f - hp) * (1f - hp)
                val dropY = (1f - ease) * 9f
                val bounce = if (bp in 0.89f..0.94f) sin(((bp - 0.89f) / 0.05f) * PI.toFloat()) * 1.4f else 0f
                val hatY = aHeadY - ahr + 1.0f - dropY - bounce
                c.save()
                c.translate(abx, hatY)
                when (style) {
                    1 -> {
                        paint.color = Color.rgb(211, 47, 47)
                        path.reset(); path.moveTo(-5.2f, 0f); path.quadTo(0f, -10.5f, 5.2f, 0f); path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.WHITE
                        rect.set(-5.8f, -1.4f, 5.8f, 1.2f); c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                        c.drawCircle(1.6f, -7.8f, 1.7f, paint)
                    }
                    2 -> {
                        paint.color = Color.rgb(59, 42, 34)
                        rect.set(-6.4f, -1.4f, 6.4f, 1.4f); c.drawOval(rect, paint)
                        rect.set(-4.4f, -5.0f, 4.4f, 3.8f); c.drawArc(rect, 180f, 180f, true, paint)
                        paint.color = Color.rgb(255, 209, 102)
                        c.drawRect(-4.3f, -1.7f, 4.3f, -0.6f, paint)
                    }
                    3 -> {
                        paint.color = Color.rgb(43, 108, 176)
                        rect.set(-5.0f, -6.5f, 5.0f, 0f); c.drawRoundRect(rect, 2.4f, 2.4f, paint)
                        paint.color = Color.rgb(220, 232, 245)
                        rect.set(-6.0f, -2.5f, -3.4f, 2.7f); c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                        rect.set(3.4f, -2.5f, 6.0f, 2.7f); c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                        rect.set(-4.8f, -3.4f, 4.8f, -0.4f); c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                    }
                    4 -> {
                        paint.color = Color.rgb(255, 209, 102)
                        path.reset()
                        path.moveTo(-4.6f, 0f); path.lineTo(-5.2f, -5.0f); path.lineTo(-2.3f, -2.2f)
                        path.lineTo(0f, -6.5f); path.lineTo(2.3f, -2.2f); path.lineTo(5.2f, -5.0f)
                        path.lineTo(4.6f, 0f); path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.rgb(56, 189, 248)
                        c.drawCircle(0f, -2.0f, 1.0f, paint)
                    }
                    5 -> {
                        paint.color = Color.rgb(30, 27, 36)
                        path.reset(); path.moveTo(-7.6f, -0.6f); path.quadTo(-4.8f, -5.6f, 0f, -6.5f)
                        path.quadTo(4.8f, -5.6f, 7.6f, -0.6f); path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.rgb(200, 30, 30)
                        c.drawRect(-5.0f, -1.0f, 5.0f, 0.4f, paint)
                    }
                    6 -> {
                        paint.color = Color.rgb(30, 43, 107)
                        rect.set(-7.4f, -1.5f, 7.4f, 1.5f); c.drawOval(rect, paint)
                        path.reset(); path.moveTo(-4.4f, -0.3f); path.quadTo(-0.5f, -6.5f, 2.8f, -11.4f)
                        path.quadTo(2.3f, -5.8f, 4.4f, -0.3f); path.close()
                        c.drawPath(path, paint)
                        paint.color = Color.rgb(245, 158, 11)
                        c.drawRect(-4.2f, -1.5f, 4.2f, -0.3f, paint)
                    }
                    7 -> {
                        paint.color = Color.rgb(255, 253, 249)
                        c.drawCircle(-2.6f, -5.8f, 2.6f, paint)
                        c.drawCircle(2.6f, -5.8f, 2.6f, paint)
                        c.drawCircle(0f, -7.0f, 3.0f, paint)
                        rect.set(-4.4f, -5.2f, 4.4f, 0.2f); c.drawRoundRect(rect, 1.0f, 1.0f, paint)
                        paint.color = Color.rgb(220, 38, 38)
                        c.drawRect(-4.2f, -1.4f, 4.2f, -0.3f, paint)
                    }
                    8 -> {
                        paint.color = Color.rgb(107, 66, 38)
                        rect.set(-7.4f, -1.4f, 7.4f, 1.4f); c.drawOval(rect, paint)
                        c.drawRect(-4.0f, -5.2f, 4.0f, -0.2f, paint)
                        paint.color = Color.rgb(255, 209, 102)
                        c.drawRect(-1.2f, -2.0f, 1.2f, -0.5f, paint)
                    }
                    9 -> {
                        paint.color = Color.rgb(148, 163, 184)
                        rect.set(-4.8f, -4.8f, 4.8f, 4.8f); c.drawArc(rect, 180f, 180f, true, paint)
                        paint.color = Color.rgb(245, 239, 224)
                        path.reset(); path.moveTo(-4.6f, -2.6f); path.lineTo(-7.2f, -5.8f); path.lineTo(-3.4f, -4.0f); path.close()
                        path.moveTo(4.6f, -2.6f); path.lineTo(7.2f, -5.8f); path.lineTo(3.4f, -4.0f); path.close()
                        c.drawPath(path, paint)
                    }
                    else -> {
                        paint.color = Color.rgb(30, 36, 48)
                        rect.set(-7.2f, -1.2f, 7.2f, 1.0f); c.drawRoundRect(rect, 1f, 1f, paint)
                        rect.set(-4.6f, -8.8f, 4.6f, -0.8f); c.drawRoundRect(rect, 1f, 1f, paint)
                        paint.color = Color.rgb(220, 38, 38)
                        c.drawRect(-4.6f, -2.6f, 4.6f, -1.0f, paint)
                    }
                }
                c.restore()
            }
            c.restore() // close accScale
            c.restore() // close world-space snowman transform
        }

        private fun drawElves(c: Canvas) {
            if (snowmanOn && elfSnowmen.isNotEmpty()) {
                val savedX = snowmanX
                val savedY = snowmanY
                val savedJumpY = snowmanJumpY
                val savedCollapseP = collapseP
                val savedWobbleA = wobbleA
                val savedRollAngle = rollAngle
                val savedStandingUp = standingUp
                val savedCollapsed = collapsed
                val savedStyle = snowmanStyle
                val savedScale = snowmanScale
                val savedSize = snowmanSize
                val savedGiantScale = snowmanGiantScale
                val savedStressCrack = snowmanStressCrack
                try {
                    for (m in elfSnowmen) {
                        val gy = this.h - 4f * d - pileAt(m.x)
                        snowmanX = m.x
                        snowmanY = m.y ?: gy
                        snowmanJumpY = m.jumpY
                        wobbleA = m.lean
                        rollAngle = 0f
                        standingUp = false
                        snowmanStyle = if (m.style == savedStyle) pickElfSnowmanStyle() else m.style
                        snowmanScale = 1f
                        snowmanSize = savedSize
                        snowmanGiantScale = max(1f, m.giantScale)
                        snowmanStressCrack = m.stressCrack

                        when (m.endMode) {
                            1 -> {
                                val mp = m.endProg
                                val meltEase = mp * mp * (3f - 2f * mp)
                                val sy = max(0.06f, 1f - Math.pow(mp.toDouble(), 0.88).toFloat() * 0.94f)
                                val sxm = 1f + meltEase * 0.42f
                                val bodyAlpha = if (mp > 0.62f) max(0f, (1f - mp) / 0.38f) else 1f
                                val puddleGrow = min(1f, mp * 1.45f)
                                val puddleFade = if (mp > 0.78f) max(0f, (1f - mp) / 0.22f) else 1f
                                val pW = (18f + puddleGrow * 34f) * d * savedSize
                                val pH = (4.2f + puddleGrow * 4.5f) * d * max(0.85f, savedSize * 0.95f)
                                val px = m.x
                                val py = gy + 2f * d
                                val pAlpha = (puddleGrow * puddleFade * 255f).toInt().coerceIn(0, 255)

                                paint.colorFilter = null
                                paint.style = Paint.Style.FILL
                                // 1. Dark damp snow absorption rim
                                paint.shader = RadialGradient(
                                    px, py, max(2f, pW * 1.18f),
                                    intArrayOf(
                                        Color.argb((pAlpha * 0.45f).toInt(), 120, 165, 200),
                                        Color.argb((pAlpha * 0.32f).toInt(), 148, 184, 214),
                                        Color.argb(0, 148, 184, 214)
                                    ),
                                    floatArrayOf(0.25f, 0.68f, 1f),
                                    Shader.TileMode.CLAMP
                                )
                                rect.set(px - pW * 1.18f, py - pH * 1.45f, px + pW * 1.18f, py + pH * 1.45f)
                                c.drawOval(rect, paint)

                                // 2. Organic multi-lobed glossy water puddle with sky reflection
                                paint.shader = LinearGradient(
                                    px, py - pH, px, py + pH,
                                    intArrayOf(
                                        Color.argb((pAlpha * 0.80f).toInt(), 165, 224, 255),
                                        Color.argb((pAlpha * 0.74f).toInt(), 108, 186, 232),
                                        Color.argb((pAlpha * 0.68f).toInt(), 72, 148, 202)
                                    ),
                                    floatArrayOf(0f, 0.45f, 1f),
                                    Shader.TileMode.CLAMP
                                )
                                rect.set(px - pW, py - pH, px + pW, py + pH)
                                c.drawOval(rect, paint)
                                rect.set(px - pW * 1.04f, py + pH * 0.16f - pH * 0.78f, px + pW * 0.08f, py + pH * 0.16f + pH * 0.78f)
                                c.drawOval(rect, paint)
                                rect.set(px + pW * 0.02f, py - pH * 0.12f - pH * 0.72f, px + pW * 1.02f, py - pH * 0.12f + pH * 0.72f)
                                c.drawOval(rect, paint)
                                paint.shader = null

                                // Specular sun/sky highlight streaks
                                paint.color = Color.argb((pAlpha * 0.52f).toInt(), 255, 255, 255)
                                rect.set(px - pW * 0.56f, py - pH * 0.56f, px + pW * 0.12f, py - pH * 0.08f)
                                c.drawOval(rect, paint)
                                paint.color = Color.argb((pAlpha * 0.36f).toInt(), 255, 255, 255)
                                rect.set(px + pW * 0.08f, py + pH * 0.10f, px + pW * 0.48f, py + pH * 0.42f)
                                c.drawOval(rect, paint)

                                // Concentric expanding ripples
                                paint.style = Paint.Style.STROKE
                                paint.strokeWidth = max(0.7f, 1.0f * d)
                                for (ri in 0..2) {
                                    val rPhase = (t * 1.15f + ri * 0.33f + m.x * 0.01f) % 1f
                                    val rx = px + (ri - 1) * pW * 0.38f
                                    val ry = py + (if (ri == 1) -pH * 0.15f else pH * 0.12f)
                                    val ra = (pAlpha * (1f - rPhase) * 0.68f * (1f - mp * 0.4f)).toInt().coerceIn(0, 255)
                                    paint.color = Color.argb(ra, 235, 249, 255)
                                    val rw = 3f + rPhase * pW * 0.34f
                                    val rh = 0.8f + rPhase * pH * 0.52f
                                    rect.set(rx - rw, ry - rh, rx + rw, ry + rh)
                                    c.drawOval(rect, paint)
                                }
                                paint.style = Paint.Style.FILL

                                // 3. Softly slumping/unevenly leaning melting snowman body
                                if (bodyAlpha > 0.02f) {
                                    val slumpSkew = (if (sin(m.x * 0.07f) >= 0f) 1f else -1f) * meltEase * 0.16f
                                    val layer = c.saveLayerAlpha(
                                        m.x - 68f * d * savedSize, gy - 110f * d * savedSize,
                                        m.x + 68f * d * savedSize, gy + 26f * d * savedSize,
                                        (bodyAlpha * 255f).toInt().coerceIn(0, 255)
                                    )
                                    c.translate(px, gy + 1.5f * d)
                                    c.skew(slumpSkew, 0f)
                                    c.scale(sxm, sy)
                                    c.translate(-px, -gy)
                                    collapseP = 0f
                                    collapsed = false
                                    drawSnowman(c)
                                    c.restoreToCount(layer)

                                    // 4. Shiny falling water droplets running down into the puddle
                                    if (mp < 0.76f) {
                                        val topH = max(10f, 68f * d * savedSize * sy)
                                        val dropFade = (min(1f, mp * 3f) * (1f - mp / 0.85f)).coerceIn(0f, 1f)
                                        for (di in 0..4) {
                                            val sideSgn = if (di % 2 == 0) -1f else 1f
                                            val dropPhase = (t * (1.75f + (di % 3) * 0.38f) + di * 0.27f) % 1f
                                            val dx = px + sideSgn * (11f + (di * 4.5f) % 14f) * d * savedSize * (1f + meltEase * 0.18f)
                                            val dy = gy - topH * (0.68f - dropPhase * 0.68f)
                                            val dr = (1.3f + (di % 2) * 0.55f) * d
                                            paint.color = Color.argb((dropFade * 220f).toInt(), 202, 238, 255)
                                            rect.set(dx - dr * 0.78f, dy - dr * 1.45f, dx + dr * 0.78f, dy + dr * 1.45f)
                                            c.drawOval(rect, paint)
                                            paint.color = Color.argb((dropFade * 230f).toInt(), 255, 255, 255)
                                            c.drawCircle(dx - dr * 0.22f, dy - dr * 0.35f, dr * 0.32f, paint)
                                        }
                                    }
                                }

                                // 5. Floating slushy white snow remnants melting inside the puddle
                                if (mp > 0.22f) {
                                    val slushLife = if (mp > 0.72f) max(0f, (1f - mp) / 0.28f) else 1f
                                    val slushShrink = max(0.25f, 1f - max(0f, mp - 0.38f) * 1.15f)
                                    val sa = (min(1f, (mp - 0.22f) * 3f) * slushLife * 214f).toInt().coerceIn(0, 255)
                                    paint.color = Color.argb(sa, 241, 248, 255)
                                    rect.set(px - pW * 0.18f - 10f * d * savedSize * slushShrink, py - pH * 0.08f - 3.6f * d * slushShrink, px - pW * 0.18f + 10f * d * savedSize * slushShrink, py - pH * 0.08f + 3.6f * d * slushShrink)
                                    c.drawOval(rect, paint)
                                    rect.set(px + pW * 0.24f - 8f * d * savedSize * slushShrink, py + pH * 0.06f - 3.0f * d * slushShrink, px + pW * 0.24f + 8f * d * savedSize * slushShrink, py + pH * 0.06f + 3.0f * d * slushShrink)
                                    c.drawOval(rect, paint)
                                    rect.set(px + pW * 0.04f - 6.5f * d * savedSize * slushShrink, py - pH * 0.22f - 2.5f * d * slushShrink, px + pW * 0.04f + 6.5f * d * savedSize * slushShrink, py - pH * 0.22f + 2.5f * d * slushShrink)
                                    c.drawOval(rect, paint)
                                }
                            }
                            2 -> {
                                val bp = m.endProg
                                val alpha = if (bp > 0.68f) max(0f, (1f - bp) / 0.32f) else 1f
                                val layer = c.saveLayerAlpha(
                                    m.x - 68f * d * savedSize, gy - 108f * d * savedSize,
                                    m.x + 68f * d * savedSize, gy + 32f * d * savedSize,
                                    (alpha * 255f).toInt().coerceIn(0, 255)
                                )
                                collapseP = min(1f, bp * 1.25f)
                                collapsed = bp > 0f
                                drawSnowman(c)
                                c.restoreToCount(layer)
                            }
                            else -> {
                                collapseP = m.collapseP
                                collapsed = m.collapsed
                                standingUp = m.standingUp
                                drawSnowman(c)
                            }
                        }
                    }
                } finally {
                    snowmanX = savedX
                    snowmanY = savedY
                    snowmanJumpY = savedJumpY
                    collapseP = savedCollapseP
                    wobbleA = savedWobbleA
                    rollAngle = savedRollAngle
                    standingUp = savedStandingUp
                    collapsed = savedCollapsed
                    snowmanStyle = savedStyle
                    snowmanScale = savedScale
                    snowmanSize = savedSize
                    snowmanGiantScale = savedGiantScale
                    snowmanStressCrack = savedStressCrack
                }
            }
            paint.colorFilter = null
            paint.shader = null
            paint.style = Paint.Style.FILL

            // Trous gelés laissés après le départ des lutins pêcheurs
            if (frozenHoles.isNotEmpty()) {
                for (fh in frozenHoles) {
                    val prog = (fh.life / max(0.1f, fh.maxLife)).coerceIn(0f, 1f)
                    val fade = if (prog < 0.72f) 1f else max(0f, 1f - (prog - 0.72f) / 0.28f)
                    if (fade <= 0.02f) continue
                    val hgy = this.h - 4f * d - pileAt(fh.x)
                    val rx = fh.rx
                    val ry = rx * 0.34f
                    val freezeP = min(1f, prog * 1.45f)
                    // Raised snow rim
                    paint.style = Paint.Style.FILL
                    paint.color = if (nightF > 0.45f) Color.argb((0.76f * fade * 255f).toInt(), 198, 222, 248) else Color.argb((0.88f * fade * 255f).toInt(), 255, 255, 255)
                    rect.set(fh.x - rx * 1.24f, hgy + 1.5f * d - ry * 1.32f, fh.x + rx * 1.24f, hgy + 1.5f * d + ry * 1.32f)
                    c.drawOval(rect, paint)
                    // Arctic water base
                    paint.color = if (nightF > 0.45f) Color.argb((0.88f * fade * 255f).toInt(), 18, 56, 98) else Color.argb((0.84f * fade * 255f).toInt(), 34, 102, 148)
                    rect.set(fh.x - rx, hgy + 1.8f * d - ry, fh.x + rx, hgy + 1.8f * d + ry)
                    c.drawOval(rect, paint)
                    // Growing frost ice crust
                    val iceS = 0.4f + 0.6f * freezeP
                    paint.color = Color.argb(((0.25f + 0.55f * freezeP) * fade * 255f).toInt().coerceIn(0, 255), 210, 238, 255)
                    rect.set(fh.x - rx * iceS, hgy + 1.8f * d - ry * iceS, fh.x + rx * iceS, hgy + 1.8f * d + ry * iceS)
                    c.drawOval(rect, paint)
                    // Frost cracks
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.7f, 0.9f * d)
                    paint.color = Color.argb(((0.35f + 0.45f * freezeP) * fade * 255f).toInt().coerceIn(0, 255), 255, 255, 255)
                    for (k in 0 until 4) {
                        val ang = fh.seed + k * 1.57f
                        c.drawLine(fh.x, hgy + 1.8f * d, fh.x + cos(ang) * rx * 0.78f, hgy + 1.8f * d + sin(ang) * ry * 0.78f, paint)
                    }
                    if (fh.ripple > 0f) {
                        val rs = 0.3f + fh.ripple * 0.9f
                        paint.strokeWidth = max(0.8f, 1.1f * d)
                        paint.color = Color.argb(((1f - fh.ripple) * 0.7f * fade * 255f).toInt().coerceIn(0, 255), 235, 250, 255)
                        rect.set(fh.x - rx * rs, hgy + 1.8f * d - ry * rs, fh.x + rx * rs, hgy + 1.8f * d + ry * rs)
                        c.drawOval(rect, paint)
                    }
                    paint.style = Paint.Style.FILL
                }
            }

            // Feux de camp chaleureux (cercle de pierres, neige fondue, bûches empilées, flammes & halo doré en cache)
            if (campfires.isNotEmpty()) {
                ensurePerfSprites()
                val goldBmp = softGoldGlowBmp
                val logX = floatArrayOf(-1f, 1f, -3.5f, 3.5f, 0f, 0f)
                val logY = floatArrayOf(-1.5f, -2.0f, -4.2f, -4.2f, -5.5f, -5.2f)
                val logLen = floatArrayOf(18f, 18f, 16f, 16f, 15f, 15f)
                val logDeg = floatArrayOf(9.2f, -12.6f, 35.5f, -35.5f, 52.7f, -52.7f)
                for (cf in campfires) {
                    val cgy = this.h - 4f * d - pileAt(cf.x)
                    val fs = cf.size * d
                    val flicker = 0.88f + 0.12f * sin(t * 11.5f + cf.seed) * cos(t * 7.2f)
                    val heat = cf.burnLevel * (1f + cf.flare * 0.55f) * flicker
                    paint.style = Paint.Style.FILL
                    if (goldBmp != null && heat > 0.04f) {
                        val gr = (58f + 38f * min(1.4f, heat)) * fs
                        val ga = min(0.85f, (0.28f + 0.42f * nightF) * min(1.25f, heat))
                        glowBmpPaint.xfermode = null
                        glowBmpPaint.colorFilter = null
                        glowBmpPaint.alpha = (ga * 255f).toInt().coerceIn(0, 255)
                        rect.set(cf.x - gr, cgy - 12f * fs - gr * 0.72f, cf.x + gr, cgy - 12f * fs + gr * 0.83f)
                        c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                        glowBmpPaint.alpha = 255
                    }
                    // Melted snow depression appears only once the fire begins warming the ground
                    if (heat > 0.06f) {
                        val meltA = min(1f, (heat - 0.06f) * 2.2f)
                        paint.color = if (nightF > 0.45f) {
                            Color.argb((209f * meltA).toInt().coerceIn(0, 255), 32, 26, 24)
                        } else {
                            Color.argb((166f * meltA).toInt().coerceIn(0, 255), 62, 48, 38)
                        }
                        val mr = 16f * fs * min(1f, 0.55f + 0.45f * meltA)
                        rect.set(cf.x - mr, cgy + 1.4f * fs - 4.6f * fs, cf.x + mr, cgy + 1.4f * fs + 4.6f * fs)
                        c.drawOval(rect, paint)
                    }
                    // Ring of smooth river stones appearing one by one as elves place them!
                    val stoneCount = cf.stones.coerceIn(0, 7)
                    for (si in 0 until stoneCount) {
                        val ang = (si / 7f) * 6.283185f + 0.2f
                        val sx = cf.x + cos(ang) * 14.5f * fs
                        val sy = cgy + 1.4f * fs + sin(ang) * 3.6f * fs
                        val sr = (2.8f + (si % 2) * 0.7f) * fs
                        paint.color = Color.rgb(82, 91, 102)
                        rect.set(sx - sr * 1.15f, sy - sr * 0.72f, sx + sr * 1.15f, sy + sr * 0.72f)
                        c.drawOval(rect, paint)
                        if (heat > 0.08f) {
                            val wx = sx + (cf.x - sx) * 0.16f
                            val wy = sy - sr * 0.12f
                            paint.color = Color.argb((min(0.65f, heat * 0.55f) * 255f).toInt().coerceIn(0, 255), 255, 168, 72)
                            rect.set(wx - sr * 0.65f, wy - sr * 0.42f, wx + sr * 0.65f, wy + sr * 0.42f)
                            c.drawOval(rect, paint)
                        }
                    }
                    // Stacked firewood logs
                    val logCount = cf.logs.coerceIn(0, 6)
                    val isCharred = cf.state == "dying"
                    val barkCol = if (isCharred) Color.rgb(46, 35, 32) else Color.rgb(107, 66, 38)
                    val endCol = if (isCharred) Color.rgb(90, 52, 34) else Color.rgb(212, 163, 115)
                    for (li in 0 until logCount) {
                        c.save()
                        c.translate(cf.x + logX[li] * fs, cgy + logY[li] * fs)
                        c.rotate(logDeg[li])
                        val hl = logLen[li] * 0.5f * fs
                        paint.color = barkCol
                        rect.set(-hl, -2.1f * fs, hl, 2.1f * fs)
                        c.drawRoundRect(rect, 1.8f * fs, 1.8f * fs, paint)
                        paint.color = endCol
                        c.drawCircle(hl, 0f, 1.8f * fs, paint)
                        c.restore()
                    }
                    // Glowing coals
                    if (heat > 0.05f) {
                        for (ci in 0 until 5) {
                            val ex = cf.x + (-6f + ci * 3f) * fs
                            val ey = cgy - (1.2f + (ci % 2) * 1.4f) * fs
                            paint.color = if (ci % 2 == 0) {
                                Color.argb((min(0.95f, 0.45f + 0.5f * heat) * 255f).toInt().coerceIn(0, 255), 255, 110, 30)
                            } else {
                                Color.argb((min(0.9f, 0.3f + 0.5f * heat) * 255f).toInt().coerceIn(0, 255), 255, 210, 90)
                            }
                            c.drawCircle(ex, ey, (1.4f + (ci % 2) * 0.5f) * fs, paint)
                        }
                    }
                    // Layered animated crackling flames
                    if (heat > 0.14f && cf.state != "build") {
                        val fScale = min(1.55f, heat * (if (cf.state == "dying") 0.65f else 1.0f))
                        val sway1 = sin(t * 10.5f + cf.seed) * 2.6f * fs
                        val sway2 = sin(t * 14.2f + cf.seed + 1.4f) * 2.0f * fs
                        fun drawTongue(ox: Float, fh: Float, fw: Float, sway: Float, col: Int) {
                            paint.color = col
                            path.reset()
                            path.moveTo(cf.x + ox - fw, cgy - 2f * fs)
                            path.quadTo(cf.x + ox - fw * 0.9f, cgy - fh * 0.55f, cf.x + ox + sway, cgy - fh)
                            path.quadTo(cf.x + ox + fw * 0.9f, cgy - fh * 0.55f, cf.x + ox + fw, cgy - 2f * fs)
                            path.close()
                            c.drawPath(path, paint)
                        }
                        drawTongue(-3.5f * fs, 18f * fs * fScale, 5.5f * fs * fScale, sway2 * 0.8f, Color.rgb(217, 59, 20))
                        drawTongue(3.5f * fs, 16f * fs * fScale, 5.0f * fs * fScale, -sway1 * 0.7f, Color.rgb(232, 74, 26))
                        drawTongue(0f, 26f * fs * fScale, 7.6f * fs * fScale, sway1, Color.rgb(255, 109, 0))
                        drawTongue(0f, 19f * fs * fScale, 5.2f * fs * fScale, sway2, Color.rgb(255, 169, 31))
                        drawTongue(0f, 11.5f * fs * fScale, 3.2f * fs * fScale, sway1 * 0.5f, Color.rgb(255, 243, 176))
                    }
                }
            }

            val eTunics = intArrayOf(0xFF235B38.toInt(), 0xFFBE2D2F.toInt(), 0xFF2B6CB0.toInt(), 0xFF6B21A8.toInt(), 0xFFD62839.toInt(), 0xFFD99B26.toInt(), 0xFF4A6B35.toInt(), 0xFF172554.toInt(), 0xFFDB2777.toInt(), 0xFF0F766E.toInt())
            val eTunicsDark = intArrayOf(0xFF163C25.toInt(), 0xFF8B1D1F.toInt(), 0xFF1E4B7C.toInt(), 0xFF4C157A.toInt(), 0xFF9E1B28.toInt(), 0xFF9D6C14.toInt(), 0xFF2F4721.toInt(), 0xFF0F173D.toInt(), 0xFF9D174D.toInt(), 0xFF0A524C.toInt())
            val eBelts = intArrayOf(0xFFBE2D2F.toInt(), 0xFF1E6B3E.toInt(), 0xFFD6E8FA.toInt(), 0xFFFFD166.toInt(), 0xFF2E9E5B.toInt(), 0xFF6B4226.toInt(), 0xFF7B4B2A.toInt(), 0xFF93C5FD.toInt(), 0xFF34D399.toInt(), 0xFF78350F.toInt())
            val eBuckles = intArrayOf(0xFFFFD166.toInt(), 0xFFFFD166.toInt(), 0xFF7DD3FC.toInt(), 0xFFFFF4B8.toInt(), 0xFFFFD166.toInt(), 0xFFFFF3B0.toInt(), 0xFFE6A024.toInt(), 0xFFFFD166.toInt(), 0xFFFFFFFF.toInt(), 0xFFFBBF24.toInt())
            val eHats = intArrayOf(0xFFBE2D2F.toInt(), 0xFFBE2D2F.toInt(), 0xFF1E4E8C.toInt(), 0xFF581C87.toInt(), 0xFFD62839.toInt(), 0xFFB87A14.toInt(), 0xFF3A5328.toInt(), 0xFF1E3A8A.toInt(), 0xFFBE185D.toInt(), 0xFF115E59.toInt())
            val eHatsDark = intArrayOf(0xFF8A1B1D.toInt(), 0xFF8A1B1D.toInt(), 0xFF13345F.toInt(), 0xFF3B0D5C.toInt(), 0xFF9E1B28.toInt(), 0xFF84550A.toInt(), 0xFF253719.toInt(), 0xFF12245C.toInt(), 0xFF831043.toInt(), 0xFF0A3D3A.toInt())
            val eTrims = intArrayOf(0xFFFFD166.toInt(), 0xFFF4F8FF.toInt(), 0xFFFFFFFF.toInt(), 0xFFFFD166.toInt(), 0xFFFFFFFF.toInt(), 0xFFFFF8E1.toInt(), 0xFFD62839.toInt(), 0xFFFFD166.toInt(), 0xFFFDF2F8.toInt(), 0xFFFDE68A.toInt())
            val eBoots = intArrayOf(0xFF252A31.toInt(), 0xFF3B2314.toInt(), 0xFF2D3748.toInt(), 0xFF1F1B2E.toInt(), 0xFF2B2B2B.toInt(), 0xFF4E2E18.toInt(), 0xFF3E2723.toInt(), 0xFF0F172A.toInt(), 0xFF3F2E3E.toInt(), 0xFF292524.toInt())
            val eSkins = intArrayOf(0xFFECDCBB.toInt(), 0xFFF0DFC2.toInt(), 0xFFF3E5D0.toInt(), 0xFFECDCBB.toInt(), 0xFFF0DFC2.toInt(), 0xFFF2DEBE.toInt(), 0xFFEAD4B2.toInt(), 0xFFF3E5D0.toInt(), 0xFFFCE7D6.toInt(), 0xFFECCFA8.toInt())
            val eHairs = intArrayOf(0xFF8B5A2B.toInt(), 0xFF4A2C1D.toInt(), 0xFFD6C5A9.toInt(), 0xFF5C3D2E.toInt(), 0xFF9C5B2E.toInt(), 0xFF5A3825.toInt(), 0xFF6B4423.toInt(), 0xFFA5B4FC.toInt(), 0xFFF9A8D4.toInt(), 0xFF6B4F3B.toInt())
            val eScarves = intArrayOf(0xFFBE2D2F.toInt(), 0xFF1E6B3E.toInt(), 0xFF60A5FA.toInt(), 0xFFFDE047.toInt(), 0xFF2E9E5B.toInt(), 0xFFDC2626.toInt(), 0xFFD62839.toInt(), 0xFF38BDF8.toInt(), 0xFFF472B6.toInt(), 0xFFF59E0B.toInt())
            val eAccents = intArrayOf(0, 1, 1, 2, 3, 1, 4, 5, 7, 6)

            // Natural frozen skating rinks with snow rims, aurora reflection, carved tracks & night edge lanterns
            if (skatingRinks.isNotEmpty()) {
                val goldBmp = softGoldGlowBmp
                val auroraCol = auroraCrestRgb(auroraColor)
                for (rk in skatingRinks) {
                    val rgy = this.h - 4f * d - pileAt(rk.x)
                    val fade = if (rk.state == "cover") {
                        val cp = rk.life / rk.maxCoverLife
                        if (cp < 0.65f) 1f else max(0f, 1f - (cp - 0.65f) / 0.35f)
                    } else {
                        min(1f, rk.openProg * 1.15f)
                    }
                    if (fade <= 0.02f) continue
                    val snowCover = if (rk.state == "cover") min(1f, (rk.life / rk.maxCoverLife) * 1.1f) else 0f
                    val rx = rk.rx * (0.65f + 0.35f * min(1f, rk.openProg * 1.2f))
                    val ry = rk.ry
                    val fa = (fade * 255f).toInt().coerceIn(0, 255)

                    paint.style = Paint.Style.FILL
                    // Soft cool underside shadow beneath snow rims
                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.72f).toInt(), 130, 162, 200) else Color.argb((fa * 0.82f).toInt(), 182, 208, 232)
                    rect.set(rk.x - rx * 1.11f, rgy + 2.4f * d - ry * 1.44f, rk.x + rx * 1.11f, rgy + 2.4f * d + ry * 1.44f)
                    c.drawOval(rect, paint)

                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.90f).toInt(), 192, 218, 244) else Color.argb((fa * 0.96f).toInt(), 232, 242, 252)
                    rect.set(rk.x - rx * 1.08f, rgy + 1.0f * d - ry * 1.34f, rk.x + rx * 1.08f, rgy + 1.0f * d + ry * 1.34f)
                    c.drawOval(rect, paint)

                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.92f).toInt(), 218, 236, 255) else Color.argb((fa * 0.98f).toInt(), 255, 255, 255)
                    rect.set(rk.x - rx * 0.95f - 18f * d, rgy + 0.1f * d - 6f * d, rk.x - rx * 0.95f + 18f * d, rgy + 0.1f * d + 6f * d)
                    c.drawArc(rect, 180f, 180f, true, paint)
                    rect.set(rk.x + rx * 0.95f - 18f * d, rgy + 0.1f * d - 6f * d, rk.x + rx * 0.95f + 18f * d, rgy + 0.1f * d + 6f * d)
                    c.drawArc(rect, 180f, 180f, true, paint)

                    // Layered glacial ice thickness lip & subsurface depth
                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.92f).toInt(), 28, 72, 118) else Color.argb((fa * 0.90f).toInt(), 92, 152, 198)
                    rect.set(rk.x - rx, rgy + 1.8f * d - ry * 1.02f, rk.x + rx, rgy + 1.8f * d + ry * 1.02f)
                    c.drawOval(rect, paint)
                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.90f).toInt(), 58, 122, 174) else Color.argb((fa * 0.90f).toInt(), 138, 198, 236)
                    rect.set(rk.x - rx * 0.96f, rgy + 1.45f * d - ry * 0.90f, rk.x + rx * 0.96f, rgy + 1.45f * d + ry * 0.90f)
                    c.drawOval(rect, paint)
                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.34f).toInt(), 104, 168, 214) else Color.argb((fa * 0.48f).toInt(), 196, 234, 255)
                    rect.set(rk.x - rx * 0.72f, rgy + 0.9f * d - ry * 0.56f, rk.x + rx * 0.72f, rgy + 0.9f * d + ry * 0.56f)
                    c.drawOval(rect, paint)

                    c.save()
                    path.reset()
                    rect.set(rk.x - rx * 0.96f, rgy + 1.6f * d - ry * 0.94f, rk.x + rx * 0.96f, rgy + 1.6f * d + ry * 0.94f)
                    path.addOval(rect, Path.Direction.CW)
                    c.clipPath(path)

                    paint.color = if (nightF > 0.45f) Color.argb((fa * 0.28f).toInt(), 176, 224, 255) else Color.argb((fa * 0.46f).toInt(), 255, 255, 255)
                    for (hi in -1..1) {
                        val hx = rk.x + hi * rx * 0.48f + sin(t * 0.6f + rk.seed) * 6f * d
                        path.reset()
                        path.moveTo(hx - 14f * d, rgy - ry)
                        path.lineTo(hx + 8f * d, rgy - ry)
                        path.lineTo(hx - 12f * d, rgy + ry + 3f * d)
                        path.lineTo(hx - 34f * d, rgy + ry + 3f * d)
                        path.close()
                        c.drawPath(path, paint)
                    }

                    if (nightF > 0.45f && auroraOn) {
                        val aa = (fade * (0.16f + 0.09f * sin(t * 1.4f + rk.seed)) * 255f).toInt().coerceIn(0, 255)
                        paint.color = withAlpha(auroraCol, aa)
                        val ax = rk.x + sin(t * 0.8f) * rx * 0.25f
                        rect.set(ax - rx * 0.44f, rgy + 1.4f * d - ry * 0.68f, ax + rx * 0.44f, rgy + 1.4f * d + ry * 0.68f)
                        c.drawOval(rect, paint)
                    }

                    // Inverted soft skater silhouettes reflected in the polished ice
                    for (sk in elves) {
                        if (sk.mode != 5 || sk.phase != 1 || sk.skateRinkId != rk.id) continue
                        val rW = 7.5f * d * max(0.75f, sk.size)
                        val rH = min(ry * 0.9f, 10.5f * d * max(0.75f, sk.size))
                        val wave = sin(t * 6.2f + sk.x * 0.08f) * 1.1f * d
                        paint.color = if (nightF > 0.45f) Color.argb((fa * 0.26f).toInt(), 18, 38, 66) else Color.argb((fa * 0.22f).toInt(), 62, 114, 158)
                        rect.set(sk.x + wave - rW, rgy + 3.2f * d - rH * 0.42f, sk.x + wave + rW, rgy + 3.2f * d + rH * 0.42f)
                        c.drawOval(rect, paint)
                        rect.set(sk.x + wave * 1.3f - rW * 0.56f, rgy + 5.8f * d - rH * 0.28f, sk.x + wave * 1.3f + rW * 0.56f, rgy + 5.8f * d + rH * 0.28f)
                        c.drawOval(rect, paint)
                    }

                    // Delicate branching crystalline ice fractures
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.65f, 0.8f * d)
                    paint.color = Color.argb((fa * 0.42f).toInt(), 240, 250, 255)
                    for (k in 0..3) {
                        val fx = rk.x + (k - 1.5f) * rx * 0.38f
                        c.drawLine(fx - 12f * d, rgy + 0.6f * d, fx + 2f * d, rgy + 2.5f * d, paint)
                        c.drawLine(fx + 2f * d, rgy + 2.5f * d, fx + 14f * d, rgy + 0.4f * d, paint)
                        c.drawLine(fx + 2f * d, rgy + 2.5f * d, fx + 6f * d, rgy + 5.2f * d, paint)
                    }

                    // Dynamic carved white dual skate blade tracks
                    paint.strokeCap = Paint.Cap.ROUND
                    paint.strokeWidth = max(0.75f, 0.95f * d)
                    for (tr in skateTracks) {
                        if (tr.rinkId != rk.id) continue
                        val ta = max(0f, (1f - tr.life / tr.maxLife) * 0.66f * fade)
                        if (ta <= 0.02f) continue
                        paint.color = Color.argb((ta * 255f).toInt().coerceIn(0, 255), 255, 255, 255)
                        c.drawLine(tr.x1, rgy + tr.y1, tr.x2, rgy + tr.y2, paint)
                    }
                    paint.style = Paint.Style.FILL

                    // Tiny sparkling ice-crystal glints twinkling across the rink
                    for (gIdx in 0..4) {
                        val sVal = max(0f, sin(t * (2.5f + gIdx * 0.5f) + rk.seed + gIdx * 2.1f))
                        val tw = sVal * sVal * sVal * sVal * sVal * sVal
                        if (tw > 0.1f) {
                            val gx = rk.x + sin(gIdx * 2.9f + rk.seed) * rx * 0.72f
                            val gyGlint = rgy + 1.2f * d + cos(gIdx * 1.7f + rk.seed) * ry * 0.52f
                            paint.color = Color.argb((tw * 0.92f * fa).toInt().coerceIn(0, 255), 255, 255, 255)
                            c.drawCircle(gx, gyGlint, (1.0f + tw * 1.1f) * d, paint)
                        }
                    }

                    if (snowCover > 0.04f) {
                        paint.color = Color.argb((snowCover * 0.88f * fa).toInt().coerceIn(0, 255), 235, 244, 255)
                        c.drawRect(rk.x - rx, rgy - ry, rk.x + rx, rgy + ry * 1.5f, paint)
                    }
                    c.restore()

                    if (nightF > 0.45f && rk.openProg > 0.25f) {
                        val ls = max(0.75f, rk.size) * d
                        for (side in floatArrayOf(-1f, 1f)) {
                            val lx = rk.x + side * (rx + 8f * d)
                            val lgy = this.h - 4f * d - pileAt(lx)
                            if (goldBmp != null) {
                                val gr = 24f * ls
                                glowBmpPaint.alpha = (fade * (0.42f + 0.08f * sin(t * 5.2f + side)) * 255f).toInt().coerceIn(0, 255)
                                rect.set(lx - gr, lgy - 10f * ls - gr * 0.7f, lx + gr, lgy - 10f * ls + gr * 0.7f)
                                c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                                glowBmpPaint.alpha = 255
                            }
                            paint.style = Paint.Style.STROKE
                            paint.strokeWidth = max(1.4f, 1.8f * ls)
                            paint.color = Color.rgb(92, 61, 46)
                            c.drawLine(lx, lgy + 1f * ls, lx, lgy - 14f * ls, paint)
                            c.drawLine(lx, lgy - 14f * ls, lx - side * 4f * ls, lgy - 14f * ls, paint)
                            val bx = lx - side * 4f * ls
                            paint.style = Paint.Style.FILL
                            paint.color = Color.rgb(255, 228, 132)
                            rect.set(bx - 2.3f * ls, lgy - 12.2f * ls, bx + 2.3f * ls, lgy - 7.0f * ls)
                            c.drawRoundRect(rect, 1f * ls, 1f * ls, paint)
                            paint.style = Paint.Style.STROKE
                            paint.strokeWidth = 0.8f * ls
                            paint.color = Color.rgb(156, 98, 20)
                            c.drawRoundRect(rect, 1f * ls, 1f * ls, paint)
                            paint.style = Paint.Style.FILL
                            paint.color = Color.rgb(255, 249, 214)
                            c.drawCircle(bx, lgy - 9.6f * ls, 1.2f * ls, paint)
                        }
                    }
                }
            }

            // Drapeaux des 2 équipes lors de la bataille de boules de neige
            if (elves.any { it.mode == 6 }) {
                val fs = elfScale.coerceIn(0.75f, 1.25f) * d
                val poleH = 38f * fs
                val flags = arrayOf(
                    Triple(w * 0.20f, Color.rgb(230, 57, 70), Color.rgb(255, 209, 102)),
                    Triple(w * 0.80f, Color.rgb(37, 99, 235), Color.rgb(226, 232, 240))
                )
                for (fi in flags.indices) {
                    val fx = flags[fi].first
                    val mainCol = flags[fi].second
                    val trimCol = flags[fi].third
                    val waveDir = if (fi == 0) 1f else -1f
                    val fgy = this.h - 4f * d - pileAt(fx)
                    val wave = sin(t * 5.2f + waveDir) * 2.8f * fs
                    paint.style = Paint.Style.STROKE
                    paint.strokeCap = Paint.Cap.ROUND
                    paint.color = Color.rgb(107, 66, 38)
                    paint.strokeWidth = max(1.8f, 2.4f * fs)
                    c.drawLine(fx, fgy + 2f * d, fx, fgy - poleH, paint)
                    paint.style = Paint.Style.FILL
                    paint.color = trimCol
                    c.drawCircle(fx, fgy - poleH - 1.5f * fs, 2.2f * fs, paint)
                    path.reset()
                    path.moveTo(fx, fgy - poleH + 1f * fs)
                    path.quadTo(
                        fx + waveDir * 12f * fs, fgy - poleH + 3f * fs + wave * 0.6f,
                        fx + waveDir * 22f * fs, fgy - poleH + 7f * fs + wave
                    )
                    path.lineTo(fx, fgy - poleH + 13f * fs)
                    path.close()
                    paint.color = mainCol
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.color = trimCol
                    paint.strokeWidth = max(0.8f, 1.1f * fs)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                }
            }

            // Traces paralleles de luge et de ski qui s'estompent dans la neige
            if (snowTracks.isNotEmpty()) {
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                for (tr in snowTracks) {
                    val a = max(0f, 1f - tr.life / tr.maxLife)
                    if (a <= 0.02f) continue
                    paint.strokeWidth = max(0.8f, tr.width)
                    paint.color = if (nightF > 0.45f) {
                        Color.argb((a * 118f).toInt().coerceIn(0, 255), 88, 128, 178)
                    } else {
                        Color.argb((a * 102f).toInt().coerceIn(0, 255), 116, 152, 192)
                    }
                    c.drawLine(tr.x1, tr.y1, tr.x2, tr.y2, paint)
                    paint.strokeWidth = max(0.6f, tr.width * 0.52f)
                    paint.color = Color.argb((a * 144f).toInt().coerceIn(0, 255), 255, 255, 255)
                    c.drawLine(tr.x1, tr.y1 - 0.9f * d, tr.x2, tr.y2 - 0.9f * d, paint)
                }
            }

            // Luge en bois artisanale + corde tressee avant les lutins
            for (pax in elves) {
                if (pax.mode != 7 || pax.sledRole != "passenger") continue
                val es = pax.size * d
                val pGroundY = this.h - 4f * d - pileAt(pax.x)
                val jumpY = pax.sledJumpY
                val pitch = pax.sledPitch
                val dir = pax.dir
                val ps = pax.sledPhase

                // Ombre sous la luge
                c.save()
                val sScale = max(0.55f, 1f - jumpY / (90f * d))
                c.translate(pax.x, pGroundY)
                c.rotate(pitch * 57.29578f)
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((56f * sScale).toInt().coerceIn(0, 255), 15, 34, 62)
                rect.set(-25f * es * sScale, 1.5f * d - 3.0f * es * sScale, 25f * es * sScale, 1.5f * d + 3.0f * es * sScale)
                c.drawOval(rect, paint)
                c.restore()

                // Point d'attache avant de la corde sur le patin recourbe
                val cosP = cos(pitch)
                val sinP = sin(pitch)
                val lxHook = 22.5f * es * dir
                val lyHook = -9.6f * es
                val hookX = pax.x + lxHook * cosP - lyHook * sinP
                val hookY = pGroundY - jumpY + lxHook * sinP + lyHook * cosP

                val puller = if (ps == "pull") elves.firstOrNull { it.mode == 7 && it.sledRole == "puller" } else null
                val rEndX: Float
                val rEndY: Float
                val rCtrlX: Float
                val rCtrlY: Float
                if (ps == "pull" && puller != null) {
                    val plGy = this.h - 4f * d - pileAt(puller.x) - puller.jumpY
                    rEndX = puller.x - dir * 8.8f * es
                    rEndY = plGy - 20.5f * es
                    rCtrlX = (hookX + rEndX) * 0.5f
                    rCtrlY = (hookY + rEndY) * 0.5f + 1.8f * es + sin(t * 36f) * 0.8f * es
                } else {
                    val flutter = sin(t * 14f + pax.x * 0.04f) * 2.2f * es
                    rEndX = hookX + dir * (if (ps == "leap") 14f else 11f) * es
                    rEndY = hookY + (if (ps == "leap") 5.5f else 8.2f) * es + flutter * 0.5f
                    rCtrlX = (hookX + rEndX) * 0.5f - dir * 2.5f * es
                    rCtrlY = max(hookY, rEndY) + 4.5f * es + flutter
                }
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = max(1.6f, 2.3f * es)
                paint.color = Color.rgb(107, 66, 38)
                path.reset()
                path.moveTo(hookX, hookY)
                path.quadTo(rCtrlX, rCtrlY, rEndX, rEndY)
                c.drawPath(path, paint)
                // Brins de chanvre clairs sans allocation
                paint.strokeWidth = max(1.0f, 1.25f * es)
                paint.color = Color.rgb(230, 199, 156)
                var seg = 0
                while (seg < 9) {
                    val u0 = seg / 9f
                    val u1 = (seg + 0.52f) / 9f
                    val mu0 = 1f - u0; val mu1 = 1f - u1
                    val x0 = mu0 * mu0 * hookX + 2f * mu0 * u0 * rCtrlX + u0 * u0 * rEndX
                    val y0 = mu0 * mu0 * hookY + 2f * mu0 * u0 * rCtrlY + u0 * u0 * rEndY
                    val x1 = mu1 * mu1 * hookX + 2f * mu1 * u1 * rCtrlX + u1 * u1 * rEndX
                    val y1 = mu1 * mu1 * hookY + 2f * mu1 * u1 * rCtrlY + u1 * u1 * rEndY
                    c.drawLine(x0, y0, x1, y1, paint)
                    seg++
                }

                // Corps de la luge en bois
                c.save()
                c.translate(pax.x, pGroundY - jumpY)
                c.rotate(pitch * 57.29578f)
                c.scale(es * dir, es)
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeJoin = Paint.Join.ROUND
                paint.strokeWidth = 2.6f
                paint.color = Color.rgb(71, 85, 105)
                path.reset()
                path.moveTo(-24f, -1.2f)
                path.lineTo(14.5f, -1.2f)
                path.quadTo(23.5f, -1.4f, 24.5f, -8.5f)
                path.quadTo(24.6f, -12.2f, 20.6f, -11.4f)
                c.drawPath(path, paint)
                paint.strokeWidth = 0.9f
                paint.color = Color.rgb(203, 213, 225)
                path.reset()
                path.moveTo(-22.5f, -2.0f)
                path.lineTo(14.0f, -2.0f)
                path.quadTo(21.6f, -2.2f, 22.8f, -7.8f)
                c.drawPath(path, paint)
                paint.strokeWidth = 2.2f
                paint.color = Color.rgb(120, 53, 15)
                c.drawLine(-17f, -1.8f, -17f, -8.4f, paint)
                c.drawLine(-4f, -1.8f, -4f, -8.4f, paint)
                c.drawLine(9f, -1.8f, 9f, -8.4f, paint)
                c.drawLine(15f, -2.0f, 20.5f, -9.2f, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.rgb(146, 64, 14)
                rect.set(-24.5f, -10.8f, 18.5f, -7.2f)
                c.drawRoundRect(rect, 1.5f, 1.5f, paint)
                paint.color = Color.rgb(180, 83, 9)
                rect.set(-23.5f, -10.4f, 17.5f, -8.5f)
                c.drawRoundRect(rect, 0.9f, 0.9f, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 0.65f
                paint.color = Color.rgb(252, 211, 77)
                c.drawLine(-22.8f, -10.1f, 16.8f, -10.1f, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.rgb(69, 26, 3)
                c.drawCircle(-17f, -9.0f, 0.9f, paint)
                c.drawCircle(-4f, -9.0f, 0.9f, paint)
                c.drawCircle(9f, -9.0f, 0.9f, paint)
                // Ruban rouge & grelot dore
                val sway = sin(t * 14f + pax.x * 0.05f) * 9f + (if (jumpY > 2f * d) -11f else 0f)
                c.save()
                c.translate(22.2f, -9.6f)
                c.rotate(sway)
                paint.color = Color.rgb(220, 38, 38)
                rect.set(-4.2f, -2.2f, 0.2f, 0.2f); c.drawOval(rect, paint)
                rect.set(-0.2f, -2.2f, 4.2f, 0.2f); c.drawOval(rect, paint)
                paint.color = Color.rgb(255, 209, 102); c.drawCircle(0f, 1.4f, 1.65f, paint)
                paint.color = Color.rgb(255, 247, 214); c.drawCircle(-0.5f, 0.9f, 0.55f, paint)
                c.restore()
                c.restore()
            }

            for (e in elves) {
                val eIdx = e.style.coerceIn(0, 9)
                val cTunic = eTunics[eIdx]
                val cTunicDark = eTunicsDark[eIdx]
                val cBelt = eBelts[eIdx]
                val cBuckle = eBuckles[eIdx]
                val cHatE = eHats[eIdx]
                val cHatDark = eHatsDark[eIdx]
                val cTrim = eTrims[eIdx]
                val cBoot = eBoots[eIdx]
                val cSkin = eSkins[eIdx]
                val cHair = eHairs[eIdx]
                val cScarf = eScarves[eIdx]
                val acc = eAccents[eIdx]

                val isSled = e.mode == 7
                val isSkiing = e.mode == 8
                val sledPhase = e.sledPhase
                val isSledSeated = isSled && (e.sledRole == "passenger" || sledPhase == "glide")
                val isPullingSled = isSled && e.sledRole == "puller" && sledPhase == "pull"
                val isLeapingSled = isSled && e.sledRole == "puller" && sledPhase == "leap"
                val sledCheer = isSledSeated && e.sledJumpY > 6f * d
                val skiPose = e.skiSubPhase
                val isSkiStride = isSkiing && skiPose == "stride"
                val isSkiTuck = isSkiing && skiPose == "tuck"
                val isSkiJump = isSkiing && skiPose == "jump"
                val isSkiBrake = isSkiing && skiPose == "brake"

                val groundY = this.h - 4f * d - pileAt(e.x)
                val liftY = if (isSled) (if (isSledSeated) e.sledJumpY else e.jumpY) else e.jumpY
                val gy = groundY - liftY
                val iceReact = e.iceReact
                val isBattling = !e.dragging && e.phase == 1 && e.mode == 6
                val isBattleCheer = isBattling && e.battleSubPhase == "cheer"
                val isBattleDuck = isBattling && e.battleDuckTimer > 0f
                val isBattleRun = isBattling && !isBattleCheer && e.battleAction == "run"
                val isBattleBuild = isBattling && !isBattleCheer && e.battleAction == "build"
                val isBattleThrow = isBattling && !isBattleCheer && !isBattleDuck && !isBattleRun && !isBattleBuild && e.battleHitTimer <= 0.12f
                val ownWall = if (isBattling) battleWalls.firstOrNull { it.team == e.team } else null
                val isBattleBuildRun = isBattleBuild && ownWall != null &&
                    abs(e.x - (ownWall.x - (if (e.team == 0) 1f else -1f) * (17f * d * e.size + ownWall.width * 0.2f))) > 6f * d
                val running = e.dragging || e.phase == 0 || e.phase == 2 || iceReact == "flee" ||
                    isPullingSled ||
                    (isBattleRun && !isBattleDuck) ||
                    isBattleBuildRun ||
                    (e.phase == 1 && e.mode == 2 && e.pushSubPhase == "approach") ||
                    (e.phase == 1 && e.mode == 4 && e.campSubPhase == "fetch")
                val throwing = (!e.dragging && e.phase == 1 && e.mode == 0 && e.throwCount < 4) ||
                    isBattleThrow || iceReact == "revenge"
                val rolling = !e.dragging && e.phase == 1 && e.mode == 1
                val pushing = !e.dragging && e.phase == 1 && e.mode == 2 && e.pushSubPhase == "push"
                val fishing = !e.dragging && e.phase == 1 && e.mode == 3
                val fishPhase = e.fishSubPhase
                val camping = !e.dragging && e.phase == 1 && e.mode == 4
                val campPhase = e.campSubPhase
                val skating = !e.dragging && e.phase == 1 && e.mode == 5
                val skatePhase = e.skateSubPhase
                val isSkateGlide = skating && (skatePhase == "glide" || skatePhase == "depart")
                val isSkateSpin = skating && skatePhase == "spin"
                val isSkateBrake = skating && skatePhase == "brake"
                val isSkateFall = skating && skatePhase == "fall"
                val sp = e.stridePhase
                val polePh = e.polePhase
                val rollPh = t * 8.5f
                val pushPh = e.timer * 8.0f
                val blink = if (iceReact == "dizzy" || iceReact == "freeze" || e.blinkTimer < 0.14f) 1f else 0f
                val rawBreathA = if (e.breathTimer < 0.85f) sin((e.breathTimer / 0.85f) * PI.toFloat()) else 0f
                val breathA = if (camping && campPhase == "warm") rawBreathA * 0.25f else rawBreathA

                var crouch = 0f
                var lean = 0f
                var lookY = 0f
                var holdBall = 0f
                var snowHands = 0f
                val throwProg = when {
                    iceReact == "revenge" -> (e.iceReactTimer / 1.0f).coerceIn(0f, 1f)
                    isBattleThrow -> e.battleCycle.coerceIn(0f, 1f)
                    else -> e.actionCycle.coerceIn(0f, 1f)
                }

                if (isBattleDuck) {
                    crouch = 0.96f
                    lean = 0.62f
                    lookY = 0.55f
                    holdBall = 0f
                    snowHands = 0.2f
                } else if (isBattleBuild && !running) {
                    crouch = 0.72f + sin(t * 14f) * 0.08f
                    lean = 0.64f + sin(t * 14f) * 0.06f
                    lookY = 0.62f
                    holdBall = 0f
                    snowHands = 0.95f
                } else if (throwing) {
                    val p = throwProg
                    if (p < 0.36f) {
                        val s = sin((p / 0.36f) * PI.toFloat())
                        crouch = 0.9f * s + 0.35f * (p / 0.36f)
                        lean = 0.92f * s + 0.25f * (p / 0.36f)
                        lookY = 0.92f
                        holdBall = if (p > 0.24f) ((p - 0.24f) / 0.12f) * 0.45f else 0f
                        snowHands = if (p > 0.12f) 0.95f else 0f
                    } else if (p < 0.68f) {
                        val u = (p - 0.36f) / 0.32f
                        crouch = 0.52f * (1f - u * 0.72f)
                        lean = 0.48f * (1f - u * 0.65f)
                        lookY = 0.68f * (1f - u * 0.55f)
                        holdBall = 0.45f + 0.55f * u
                        snowHands = 0.9f - 0.25f * u
                    } else if (p < 0.85f) {
                        val u = (p - 0.68f) / 0.17f
                        crouch = 0.14f * (1f - u * 0.5f)
                        lean = 0.15f - 0.28f * u
                        lookY = 0.1f
                        holdBall = 1f
                        snowHands = 0.55f
                    } else {
                        val u = (p - 0.85f) / 0.15f
                        crouch = 0.08f
                        lean = -0.13f + 0.3f * u
                        lookY = 0f
                        holdBall = 0f
                        snowHands = 0.4f * (1f - u)
                    }
                } else if (rolling) {
                    val bp = e.buildProgress
                    if (bp < 0.30f) {
                        crouch = 0.88f + sin(t * 8.5f) * 0.05f
                        lean = 0.88f
                        lookY = 0.86f
                        snowHands = 0.95f
                    } else if (bp < 0.54f) {
                        val u = (bp - 0.30f) / 0.24f
                        crouch = 0.72f - 0.42f * u
                        lean = 0.72f - 0.38f * u
                        lookY = 0.56f - 0.38f * u
                        snowHands = 0.85f
                    } else if (bp < 0.72f) {
                        val u = (bp - 0.54f) / 0.18f
                        crouch = max(0.06f, 0.30f * (1f - u))
                        lean = 0.34f - 0.16f * u
                        lookY = 0.18f * (1f - u)
                        snowHands = 0.65f
                    } else if (bp < 0.88f) {
                        crouch = 0.08f + sin(t * 10f) * 0.03f
                        lean = 0.18f
                        lookY = -0.05f
                        snowHands = 0.35f
                    } else {
                        crouch = 0f
                        lean = -0.08f + sin(t * 12f) * 0.05f
                        lookY = -0.18f
                        snowHands = 0.12f
                    }
                } else if (fishing) {
                    when (fishPhase) {
                        "drill" -> {
                            crouch = 0.25f + 0.08f * sin(t * 18f)
                            lean = 0.34f
                            lookY = 0.82f
                        }
                        "fish" -> {
                            crouch = 0.42f
                            lean = 0.2f + 0.04f * sin(t * 2.2f)
                            lookY = 0.52f
                        }
                        "bite" -> {
                            crouch = 0.35f
                            lean = -0.22f + 0.08f * sin(t * 26f)
                            lookY = 0.35f
                        }
                        "reel" -> {
                            crouch = 0.2f
                            lean = -0.34f
                            lookY = -0.05f
                        }
                        "celebrate" -> {
                            crouch = 0f
                            lean = -0.06f + 0.06f * sin(t * 7f)
                            lookY = -0.15f
                        }
                        else -> {
                            crouch = 0.15f
                            lean = 0.18f
                            lookY = 0.4f
                        }
                    }
                } else if (camping) {
                    when (campPhase) {
                        "stones", "place", "light" -> {
                            crouch = if (campPhase == "light") 0.72f else 0.66f
                            lean = if (campPhase == "light") 0.68f else 0.60f
                            lookY = 0.74f
                        }
                        "fetch" -> {
                            crouch = 0.14f
                            lean = 0.28f
                            lookY = 0.12f
                        }
                        "eat" -> {
                            val ep = (e.campTimer / 1.48f).coerceIn(0f, 1f)
                            val chew = if (ep in 0.4f..0.98f) sin(t * 28f) * 0.08f else 0f
                            crouch = 0.14f
                            lean = 0.08f + chew
                            lookY = -0.06f + chew * 0.5f
                        }
                        else -> {
                            crouch = 0.22f + 0.04f * sin(t * 2.1f + e.campIndex)
                            lean = 0.18f + 0.05f * sin(t * 1.9f + e.campIndex * 1.7f)
                            lookY = 0.25f
                        }
                    }
                } else if (skating) {
                    when (skatePhase) {
                        "lace" -> { crouch = 0.72f; lean = 0.62f; lookY = 0.78f }
                        "spin" -> { crouch = 0.04f; lean = 0.02f; lookY = -0.18f }
                        "brake" -> { crouch = 0.48f; lean = -0.26f; lookY = 0.24f }
                        "fall" -> { crouch = 0.58f; lean = -0.26f; lookY = 0.12f }
                        else -> { crouch = 0.22f + 0.05f * abs(sin(sp)); lean = 0.28f; lookY = 0.06f }
                    }
                } else if (isPullingSled) {
                    lean = 0.56f; lookY = 0.04f
                } else if (isLeapingSled) {
                    lean = 0.34f; lookY = -0.15f
                } else if (isSkiing) {
                    when (skiPose) {
                        "tuck" -> { crouch = 0.62f; lean = 0.75f; lookY = 0.08f }
                        "jump" -> { crouch = 0.26f; lean = 0.22f; lookY = -0.22f }
                        "brake" -> { crouch = 0.44f; lean = -0.24f; lookY = 0.22f }
                        else -> { crouch = 0.20f + 0.06f * abs(sin(polePh)); lean = 0.36f; lookY = 0.05f }
                    }
                }

                // Trou de pêche actif, reflet d'aurore, lanterne de nuit et tabouret en bois
                if (e.mode == 3 && e.phase == 1) {
                    val holeX = e.fishHoleX
                    val hgy = this.h - 4f * d - pileAt(holeX)
                    val openP = e.fishOpenProg
                    val rx = (5f + 12.5f * openP) * d * max(0.7f, e.size)
                    val ry = rx * 0.34f
                    paint.style = Paint.Style.FILL
                    // Sculpted twin snow mounds pushed left & right as auger digs deeper
                    if (openP > 0.05f) {
                        val moundH = (2.0f + 4.4f * openP) * d * max(0.7f, e.size)
                        val moundW = rx * 0.62f
                        val shadeCol = if (nightF > 0.45f) Color.argb(217, 138, 174, 214) else Color.argb(230, 196, 222, 244)
                        val capCol = if (nightF > 0.45f) Color.argb(235, 210, 230, 250) else Color.argb(247, 255, 255, 255)
                        for (side in floatArrayOf(-1f, 1f)) {
                            val mx = holeX + side * rx * 1.12f
                            paint.color = shadeCol
                            rect.set(mx - moundW, hgy + 1.0f * d - moundH * 0.65f, mx + moundW, hgy + 1.0f * d + moundH * 0.65f)
                            c.drawArc(rect, 180f, 180f, true, paint)
                            paint.color = capCol
                            rect.set(mx - moundW * 0.82f, hgy + 0.2f * d - moundH * 0.45f, mx + moundW * 0.82f, hgy + 0.2f * d + moundH * 0.45f)
                            c.drawArc(rect, 180f, 180f, true, paint)
                        }
                    }
                    // Snow rim
                    paint.color = if (nightF > 0.45f) Color.argb(209, 196, 220, 246) else Color.argb(235, 255, 255, 255)
                    rect.set(holeX - rx * 1.28f, hgy + 1.4f * d - ry * 1.38f, holeX + rx * 1.28f, hgy + 1.4f * d + ry * 1.38f)
                    c.drawOval(rect, paint)
                    if (openP < 0.52f) {
                        // Stage 1: compacted snowy pit — NO dark water yet!
                        paint.color = if (nightF > 0.45f) Color.argb(199, 132, 168, 208) else Color.argb(217, 182, 214, 238)
                        rect.set(holeX - rx * 1.04f, hgy + 1.7f * d - ry * 1.06f, holeX + rx * 1.04f, hgy + 1.7f * d + ry * 1.06f)
                        c.drawOval(rect, paint)
                        paint.color = if (nightF > 0.45f) Color.argb(194, 92, 134, 182) else Color.argb(209, 138, 188, 224)
                        rect.set(holeX - rx * 0.68f, hgy + 1.9f * d - ry * 0.68f, holeX + rx * 0.68f, hgy + 1.9f * d + ry * 0.68f)
                        c.drawOval(rect, paint)
                    } else if (openP < 0.88f) {
                        // Stage 2: cracked translucent blue ice layer with radial fractures & tiny dark peekhole
                        val frac = (openP - 0.52f) / 0.36f
                        paint.color = if (nightF > 0.45f) Color.argb(219, 96, 146, 198) else Color.argb(230, 134, 190, 230)
                        rect.set(holeX - rx * 1.06f, hgy + 1.8f * d - ry * 1.08f, holeX + rx * 1.06f, hgy + 1.8f * d + ry * 1.08f)
                        c.drawOval(rect, paint)
                        paint.color = if (nightF > 0.45f) Color.argb(235, 14, 48, 86) else Color.argb(224, 28, 102, 152)
                        val prx = rx * (0.28f + 0.58f * frac)
                        val pry = ry * (0.26f + 0.56f * frac)
                        rect.set(holeX - prx, hgy + 2.0f * d - pry, holeX + prx, hgy + 2.0f * d + pry)
                        c.drawOval(rect, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = max(0.7f, 1.0f * d)
                        paint.color = Color.argb(230, 235, 250, 255)
                        for (ci in 0 until 5) {
                            val ang = (ci / 5f) * 6.283185f + 0.35f
                            c.drawLine(
                                holeX + cos(ang) * rx * 0.25f,
                                hgy + 1.9f * d + sin(ang) * ry * 0.25f,
                                holeX + cos(ang) * rx * 0.96f,
                                hgy + 1.9f * d + sin(ang) * ry * 0.96f,
                                paint
                            )
                        }
                        paint.style = Paint.Style.FILL
                    } else {
                        // Stage 3: open arctic water surface
                        paint.color = if (nightF > 0.45f) Color.argb(199, 102, 148, 198) else Color.argb(209, 148, 196, 232)
                        rect.set(holeX - rx * 1.06f, hgy + 1.8f * d - ry * 1.08f, holeX + rx * 1.06f, hgy + 1.8f * d + ry * 1.08f)
                        c.drawOval(rect, paint)
                        paint.color = if (nightF > 0.45f) Color.argb(240, 14, 48, 86) else Color.argb(230, 28, 102, 152)
                        rect.set(holeX - rx * 0.94f, hgy + 2.1f * d - ry * 0.92f, holeX + rx * 0.94f, hgy + 2.1f * d + ry * 0.92f)
                        c.drawOval(rect, paint)
                        if (auroraOn && nightF > 0.25f) {
                            val sa = ((0.22f + 0.14f * sin(t * 2.1f)) * 255f).toInt().coerceIn(0, 255)
                            paint.color = withAlpha(auroraCrestRgb(auroraColor), sa)
                            rect.set(holeX - rx * 0.66f, hgy + 1.9f * d - ry * 0.44f, holeX + rx * 0.30f, hgy + 1.9f * d + ry * 0.44f)
                            c.drawOval(rect, paint)
                        } else {
                            paint.color = Color.argb(72, 215, 240, 255)
                            rect.set(holeX - rx * 0.62f, hgy + 1.8f * d - ry * 0.34f, holeX + rx * 0.22f, hgy + 1.8f * d + ry * 0.34f)
                            c.drawOval(rect, paint)
                        }
                        val rp = if (e.fishRipple > 0f) e.fishRipple else ((t * 0.55f) % 1f)
                        val rpA = if (e.fishRipple > 0f) (1f - rp) * 0.85f else (1f - rp) * 0.38f
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = max(0.7f, 1.0f * d)
                        paint.color = Color.argb((rpA * 255f).toInt().coerceIn(0, 255), 235, 250, 255)
                        val rs = 0.2f + rp * 0.72f
                        rect.set(holeX - rx * rs, hgy + 2.1f * d - ry * rs, holeX + rx * rs, hgy + 2.1f * d + ry * rs)
                        c.drawOval(rect, paint)
                        paint.style = Paint.Style.FILL
                    }

                    // Cozy brass lantern beside the fishing hole at night (cached sprite, zero RadialGradient)
                    if (nightF > 0.35f && fishPhase != "drill") {
                        val lx = e.x - e.dir * 16f * d * e.size
                        val ly = this.h - 4f * d - pileAt(lx)
                        ensurePerfSprites()
                        val goldBmp = softGoldGlowBmp
                        if (goldBmp != null) {
                            val lr = 24f * d * max(0.8f, e.size)
                            val flicker = 0.9f + 0.1f * sin(t * 8.5f)
                            glowBmpPaint.xfermode = null
                            glowBmpPaint.colorFilter = null
                            glowBmpPaint.alpha = (min(1f, 0.5f * (nightF - 0.2f) * flicker) * 255f).toInt().coerceIn(0, 255)
                            rect.set(lx - lr, ly - 5f * d - lr, lx + lr, ly - 5f * d + lr)
                            c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                            glowBmpPaint.alpha = 255
                        }
                        paint.color = Color.rgb(156, 98, 20)
                        c.drawRect(lx - 3f * d, ly - 9f * d, lx + 3f * d, ly - 7.4f * d, paint)
                        paint.color = Color.rgb(255, 214, 102)
                        c.drawRect(lx - 2.4f * d, ly - 7.4f * d, lx + 2.4f * d, ly - 1.4f * d, paint)
                        paint.color = Color.rgb(122, 75, 16)
                        c.drawRect(lx - 3.2f * d, ly - 1.5f * d, lx + 3.2f * d, ly + 0.3f * d, paint)
                    }

                    // Wooden stool behind the elf while fishing
                    if (fishPhase == "fish" || fishPhase == "bite" || fishPhase == "reel" || fishPhase == "celebrate") {
                        val stoolX = e.x - e.dir * 2f * d * e.size
                        val stS = e.size * d
                        paint.color = Color.rgb(107, 66, 38)
                        c.drawRect(stoolX - 6f * stS, hgy - 8f * stS, stoolX - 3.8f * stS, hgy + 1f * stS, paint)
                        c.drawRect(stoolX + 3.8f * stS, hgy - 8f * stS, stoolX + 6f * stS, hgy + 1f * stS, paint)
                        paint.color = Color.rgb(154, 99, 56)
                        c.drawRect(stoolX - 8f * stS, hgy - 10.5f * stS, stoolX + 8f * stS, hgy - 7.5f * stS, paint)
                        paint.color = Color.argb(153, 255, 255, 255)
                        c.drawRect(stoolX - 7f * stS, hgy - 10.5f * stS, stoolX + 7f * stS, hgy - 9.6f * stS, paint)
                    }
                }

                val skateStroke = if (isSkateGlide) sin(sp) else 0f
                val skatePushWave = if (isSkateGlide) max(0f, -cos(sp)) else 0f
                val bobY = when {
                    isSledSeated -> 0f
                    isSkiTuck -> 0.8f
                    isSkiStride -> abs(sin(polePh)) * 1.1f
                    isSkateGlide -> abs(skateStroke) * 1.1f + skatePushWave * 0.9f
                    isSkateSpin -> 1.5f
                    running -> abs(sin(sp)) * 2.4f
                    pushing -> abs(sin(sp)) * 1.4f
                    else -> 0f
                }
                val pomBounce = when {
                    isSkiTuck || isSledSeated -> sin(t * 14f + sp) * 2.4f
                    isSkateGlide || running -> sin(sp * 2f - 0.8f) * 2.8f
                    isSkateSpin -> 3.6f
                    else -> sin(t * 2.5f) * 0.6f
                } + lean * 1.8f
                val scarfFlutter = when {
                    isSkiTuck || isSledSeated -> 2.15f
                    isSkateSpin -> 1.85f
                    isSkateGlide || isSkiStride || isPullingSled -> 1.55f
                    running -> 1f
                    pushing -> 0.5f
                    else -> 0.25f
                }
                val hipDrop = if (isSledSeated) 10.6f else crouch * 9.5f
                val kneeForward = if (isSledSeated) 8.2f else crouch * 6.8f
                val torsoPivotY = -13f + hipDrop
                val bodyPitch = when {
                    isSledSeated -> (if (sledCheer) -0.18f else if (e.sledRole == "puller") 0.14f else -0.06f) + sin(t * 9f + sp) * 0.03f
                    isLeapingSled -> 0.28f
                    isSkiTuck -> 0.72f
                    isSkiBrake -> -0.22f
                    isSkiJump -> 0.16f
                    isSkiStride -> 0.34f + sin(polePh) * 0.09f
                    isSkateBrake -> -0.32f
                    isSkateFall -> -0.66f
                    isSkateGlide -> lean * 0.56f + skateStroke * 0.055f
                    pushing -> 0.16f + sin(pushPh) * 0.03f
                    else -> lean * 0.48f
                }

                if (!isSledSeated) {
                    val shadowScale = max(0.35f, 1f - liftY / (140f * d))
                    c.save()
                    c.translate(e.x, groundY)
                    c.scale(e.size * d, e.size * d)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((56f * shadowScale).toInt().coerceIn(0, 255), 0, 0, 0)
                    rect.set(-13f * shadowScale, -1f * shadowScale, 13f * shadowScale, 3f * shadowScale)
                    c.drawOval(rect, paint)
                    c.restore()
                }

                c.save()
                val freezeShiver = if (iceReact == "freeze") sin(t * 42f + e.x) * 1.35f * e.size * d else 0f
                if (isSledSeated) {
                    val pax = if (e.sledRole == "passenger") e else (elves.firstOrNull { it.mode == 7 && it.sledRole == "passenger" } ?: e)
                    val pGroundY = this.h - 4f * d - pileAt(pax.x)
                    c.translate(pax.x, pGroundY - pax.sledJumpY)
                    c.rotate(pax.sledPitch * 57.29578f)
                    c.scale(e.size * d * pax.dir, e.size * d)
                    c.translate(if (e.sledRole == "passenger") 4.5f else -10.5f, -6.5f)
                } else {
                    c.translate(e.x + freezeShiver, gy)
                    if (isSkiing) c.rotate(e.skiPitch * 57.29578f)
                    val spinSX = if (isSkateSpin) {
                        val cv = cos(e.skateSpinPhase)
                        if (abs(cv) < 0.22f) (if (cv < 0f) -0.22f else 0.22f) else cv
                    } else 1f
                    c.scale(e.size * d * e.dir * spinSX, e.size * d)
                    if (isSkiing && e.skiJumpSq > 0.05f) {
                        val sq = e.skiJumpSq * 0.16f
                        c.scale(1f + sq, 1f - sq)
                    }
                }
                if (e.dragging) {
                    c.rotate(sin(t * 14f) * 8f, 0f, -32f)
                } else if (e.flipTimer > 0f) {
                    val fp = 1f - e.flipTimer / 0.52f
                    c.rotate(fp * 360f, 0f, -24f)
                } else if (iceReact == "dizzy") {
                    val rt = e.iceReactTimer
                    val squash = if (rt < 0.35f) 1f - sin((rt / 0.35f) * PI.toFloat()) * 0.12f else 1f
                    c.scale(2f - squash, squash)
                    val swayAmp = max(0.25f, 1f - rt / max(0.5f, e.iceReactDur))
                    c.rotate(sin(rt * 11f) * 8.6f * swayAmp)
                } else if (isBattling && e.battleHitTimer > 0f) {
                    c.rotate(-15f * min(1f, e.battleHitTimer / 0.25f))
                } else if (isSkateFall) {
                    val ft = (e.skateTimer / 1.55f).coerceIn(0f, 1f)
                    val tilt = if (ft < 0.22f) ft / 0.22f else if (ft < 0.72f) 1f else max(0f, (1f - ft) / 0.28f)
                    c.translate(0f, tilt * 8f)
                    c.rotate(-tilt * 30f)
                } else if (isSkateGlide) {
                    val vxRatio = (e.skateVx / max(1f, 120f * d)).coerceIn(-1f, 1f)
                    c.rotate(abs(vxRatio) * 4.6f)
                }

                c.save()
                c.translate(0f, -bobY)

                if (isSledSeated) {
                    // Jambes repliees vers l'avant posees sur le bois de la luge
                    paint.style = Paint.Style.STROKE
                    paint.strokeCap = Paint.Cap.ROUND
                    paint.strokeJoin = Paint.Join.ROUND
                    paint.strokeWidth = 4.2f
                    paint.color = Color.rgb(27, 36, 48)
                    path.reset()
                    path.moveTo(-1.5f, -15f + hipDrop)
                    path.lineTo(7.5f, -11.8f + hipDrop * 0.72f)
                    path.lineTo(12.2f, -5.0f)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    paint.color = cBoot
                    rect.set(10.2f, -7.8f, 17.0f, -2.6f); c.drawRoundRect(rect, 2.2f, 2.2f, paint)
                    paint.color = Color.rgb(244, 248, 255); c.drawCircle(10.6f, -5.4f, 1.8f, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 4.2f
                    paint.color = Color.rgb(37, 51, 66)
                    path.reset()
                    path.moveTo(1.5f, -15f + hipDrop)
                    path.lineTo(9.8f, -11.2f + hipDrop * 0.72f)
                    path.lineTo(14.8f, -4.6f)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    paint.color = cBoot
                    rect.set(12.6f, -7.4f, 19.8f, -2.0f); c.drawRoundRect(rect, 2.2f, 2.2f, paint)
                    paint.color = Color.rgb(255, 209, 102); c.drawCircle(19.6f, -6.2f, 1.4f, paint)
                } else if (isSkiing) {
                    val skiSlideBack = if (isSkiStride) sin(polePh + PI.toFloat()) * 5.2f - 1.5f else if (isSkiBrake) 3.8f else -2.6f
                    val skiSlideFront = if (isSkiStride) sin(polePh) * 5.2f + 2.2f else if (isSkiBrake) -0.6f else 2.6f
                    val skiLiftBack = if (isSkiJump) 3.0f else 0f
                    val skiLiftFront = if (isSkiJump) 4.2f else 0f
                    val skiTiltDeg = if (isSkiJump) -13.8f else if (isSkiBrake) 5.7f else 0f
                    // Ski arriere + botte
                    c.save()
                    c.translate(-2.0f + skiSlideBack, -skiLiftBack)
                    c.rotate(skiTiltDeg)
                    paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeJoin = Paint.Join.ROUND
                    paint.strokeWidth = 2.6f; paint.color = Color.rgb(124, 45, 18)
                    path.reset(); path.moveTo(-14.5f, 1.0f); path.lineTo(10.5f, 1.0f); path.quadTo(16.0f, 0.8f, 19.2f, -4.4f); c.drawPath(path, paint)
                    paint.strokeWidth = 0.85f; paint.color = Color.rgb(253, 230, 138)
                    path.reset(); path.moveTo(-12.5f, 0.35f); path.lineTo(10.0f, 0.35f); path.quadTo(14.8f, 0.2f, 17.5f, -3.5f); c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL; paint.color = Color.rgb(100, 116, 139)
                    c.drawRect(-3.8f, -1.6f, 4.4f, 0.6f, paint)
                    c.restore()
                    drawElfBoot(c, -2.5f, skiSlideBack, skiLiftBack, cBoot, true, hipDrop, kneeForward, false)
                    // Ski avant + botte
                    c.save()
                    c.translate(2.2f + skiSlideFront, -skiLiftFront - 0.5f)
                    c.rotate(if (isSkiBrake) -3.4f else skiTiltDeg)
                    paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeJoin = Paint.Join.ROUND
                    paint.strokeWidth = 2.6f; paint.color = Color.rgb(185, 28, 28)
                    path.reset(); path.moveTo(-14.5f, 1.0f); path.lineTo(10.5f, 1.0f); path.quadTo(16.0f, 0.8f, 19.2f, -4.4f); c.drawPath(path, paint)
                    paint.strokeWidth = 0.85f; paint.color = Color.rgb(254, 243, 199)
                    path.reset(); path.moveTo(-12.5f, 0.35f); path.lineTo(10.0f, 0.35f); path.quadTo(14.8f, 0.2f, 17.5f, -3.5f); c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL; paint.color = Color.rgb(203, 213, 225)
                    c.drawRect(-3.8f, -1.6f, 4.4f, 0.6f, paint)
                    c.restore()
                    drawElfBoot(c, 2.5f, skiSlideFront, skiLiftFront, cBoot, false, hipDrop, kneeForward, false)
                } else {
                    val strideBack = when {
                        isSkateGlide -> sin(sp + PI.toFloat()) * 9.8f - 3.1f
                        isSkateSpin -> -1.8f
                        isSkateBrake -> 5.6f
                        isSkateFall -> 8.0f
                        running -> sin(sp + PI.toFloat()) * 7.2f
                        pushing -> sin(sp + PI.toFloat()) * 4.8f - 3.0f
                        crouch > 0.05f -> -3.2f - crouch * 2.0f
                        else -> -3f
                    }
                    val liftBack = when {
                        isSkateGlide -> max(0f, cos(sp + PI.toFloat())) * 6.0f
                        isSkateSpin -> 5.4f
                        isSkateFall -> 3.8f
                        running -> max(0f, cos(sp + PI.toFloat())) * 4.5f
                        pushing -> max(0f, cos(sp + PI.toFloat())) * 2.2f
                        else -> 0f
                    }
                    drawElfBoot(c, -2.5f, strideBack, liftBack, cBoot, true, hipDrop, kneeForward, e.skateHasSkates)

                    val strideFront = when {
                        isSkateGlide -> skateStroke * 8.6f + 2.4f
                        isSkateSpin -> 0.8f
                        isSkateBrake -> 1.4f
                        isSkateFall -> 4.6f
                        running -> sin(sp) * 7.2f
                        pushing -> sin(sp) * 4.8f + 1.5f
                        crouch > 0.05f -> 3.0f + crouch * 1.5f
                        else -> 3.2f
                    }
                    val liftFront = when {
                        isSkateGlide -> max(0f, cos(sp)) * 1.9f
                        isSkateFall -> 1.8f
                        running -> max(0f, cos(sp)) * 4.5f
                        pushing -> max(0f, cos(sp)) * 2.2f
                        else -> 0f
                    }
                    drawElfBoot(c, 2.5f, strideFront, liftFront, cBoot, false, hipDrop, kneeForward, e.skateHasSkates)
                }

                // Buste/tete/bras pivotant autour des hanches
                c.save()
                c.translate(0f, torsoPivotY)
                c.rotate(bodyPitch * 57.29578f)
                c.translate(0f, 13f)

                if (acc == 5) {
                    val wave = sin(t * 5.2f + sp) * (if (running) 4.2f else 1.4f)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.rgb(15, 31, 77)
                    path.reset()
                    path.moveTo(-4f, -34f)
                    path.quadTo(-18f - abs(wave) * 0.5f, -22f, -19f + wave * 0.6f, -8f)
                    path.quadTo(-10f, -10f, -3f, -12f)
                    path.close()
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.8f
                    paint.color = Color.rgb(255, 209, 102)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.rgb(255, 228, 132)
                    val stPts = floatArrayOf(-12f, -23f, 0f, -15f, -14f, 1.5f, -8f, -17f, 3.1f)
                    var si = 0
                    while (si + 2 < stPts.size) {
                        val tw = 0.65f + 0.35f * sin(t * 7f + stPts[si + 2])
                        c.drawCircle(stPts[si] + wave * 0.25f, stPts[si + 1], 1.15f * tw, paint)
                        si += 3
                    }
                }

                val scW = sin(t * (if (running) 11f else 3.2f) + sp) * (if (running) 4.5f else 1.2f)
                paint.style = Paint.Style.FILL
                paint.color = cScarf
                path.reset()
                path.moveTo(-3f, -34.5f)
                path.quadTo(-12f - scarfFlutter * 6f, -34f + scW * 0.4f, -18f - scarfFlutter * 7f, -28f + scW)
                path.lineTo(-16f - scarfFlutter * 6f, -24f + scW)
                path.quadTo(-10f - scarfFlutter * 4f, -29f + scW * 0.35f, -3f, -31f)
                path.close()
                c.drawPath(path, paint)
                paint.color = cTrim
                c.drawCircle(-14f - scarfFlutter * 5f, -27.5f + scW * 0.78f, 1.35f, paint)

                val isDrilling = fishing && fishPhase == "drill"
                val drillInIce = e.fishOpenProg >= 0.52f && e.fishOpenProg < 0.88f
                val drillPh = t * (if (drillInIce) 22f else 16f)
                val drillReach = if (isDrilling) {
                    (abs(e.fishHoleX - e.x) / max(0.25f, e.size * d) - 4.5f).coerceIn(11.5f, 24f)
                } else 15f

                // Bras arriere
                var backArmAng = -0.15f
                var backArmLenX = 5f
                var backArmLenY = 8.5f
                if (isSledSeated) {
                    if (sledCheer) {
                        backArmAng = -2.55f + sin(t * 16f) * 0.16f
                        backArmLenX = 5.8f; backArmLenY = 7.4f
                    } else if (e.sledRole == "puller") {
                        backArmAng = -0.82f; backArmLenX = 8.4f; backArmLenY = 3.8f
                    } else {
                        backArmAng = -0.45f; backArmLenX = 7.6f; backArmLenY = 6.2f
                    }
                } else if (isPullingSled) {
                    backArmAng = 1.05f + sin(sp) * 0.12f
                    backArmLenX = 5.6f; backArmLenY = 7.8f
                } else if (isLeapingSled) {
                    backArmAng = -2.05f; backArmLenX = 7.0f; backArmLenY = 6.8f
                } else if (isSkiing) {
                    when {
                        isSkiTuck -> { backArmAng = 0.78f; backArmLenX = 5.5f; backArmLenY = 6.8f }
                        isSkiJump -> { backArmAng = -1.68f + sin(t * 12f) * 0.1f; backArmLenX = 8.2f; backArmLenY = 3.2f }
                        isSkiBrake -> { backArmAng = -1.05f; backArmLenX = 8.6f; backArmLenY = 3.0f }
                        else -> { backArmAng = 0.25f + sin(polePh + PI.toFloat()) * 0.78f; backArmLenX = 6.8f; backArmLenY = 7.0f }
                    }
                } else if (isSkateSpin) {
                    backArmAng = -2.65f + sin(t * 16f) * 0.08f
                    backArmLenX = 5.2f; backArmLenY = 6.2f
                } else if (isSkateBrake) {
                    backArmAng = -1.15f
                    backArmLenX = 9.0f; backArmLenY = 2.4f
                } else if (isSkateFall) {
                    backArmAng = -1.75f + sin(t * 22f) * 0.58f
                    backArmLenX = 8.0f; backArmLenY = 4.6f
                } else if (isSkateGlide) {
                    backArmAng = -0.35f + sin(sp) * 0.68f
                    backArmLenX = 7.4f; backArmLenY = 5.8f
                } else if (running) {
                    backArmAng = sin(sp) * 0.55f
                } else if (isDrilling) {
                    val crankX = cos(drillPh) * 2.6f
                    val crankY = sin(drillPh) * 1.1f
                    backArmAng = 0.04f + sin(drillPh) * 0.06f
                    backArmLenX = drillReach - crankX
                    backArmLenY = 4.2f + crankY
                } else if (pushing) {
                    backArmAng = -1.05f + sin(pushPh) * 0.14f
                } else if (rolling) {
                    val bp = e.buildProgress
                    when {
                        bp < 0.30f -> {
                            backArmAng = -0.58f + sin(rollPh) * 0.24f
                            backArmLenX = 8.4f; backArmLenY = 6.0f
                        }
                        bp < 0.54f -> {
                            val pat = if (bp > 0.44f) sin(rollPh * 2.4f) * 0.32f else 0f
                            backArmAng = -1.05f + pat + sin(rollPh) * 0.14f
                            backArmLenX = 7.8f; backArmLenY = 4.6f
                        }
                        bp < 0.72f -> {
                            backArmAng = -1.62f + sin(rollPh * 0.9f) * 0.12f
                            backArmLenX = 6.8f; backArmLenY = 4.0f
                        }
                        bp < 0.88f -> {
                            backArmAng = -1.32f + sin(rollPh * 2.0f) * 0.22f
                            backArmLenX = 7.8f; backArmLenY = 3.6f
                        }
                        else -> {
                            backArmAng = -2.62f + sin(t * 16f) * 0.18f
                            backArmLenX = 5.4f; backArmLenY = 6.6f
                        }
                    }
                } else if (throwing) {
                    if (throwProg < 0.36f) {
                        val dig = sin((throwProg / 0.36f) * PI.toFloat())
                        backArmAng = -0.15f + dig * 0.25f
                        backArmLenX = 6.8f; backArmLenY = 8.2f
                    } else if (throwProg < 0.68f) {
                        val pat = sin((throwProg - 0.36f) * 28f) * 0.12f
                        backArmAng = -0.88f + pat
                        backArmLenX = 8.2f; backArmLenY = 4.2f
                    } else {
                        backArmAng = -0.22f
                    }
                }
                c.save()
                c.translate(5f, -30f)
                c.rotate(backArmAng * 57.29578f)
                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeWidth = 4.2f
                paint.color = cTunicDark
                c.drawLine(0f, 0f, backArmLenX, backArmLenY, paint)
                paint.style = Paint.Style.FILL
                paint.color = cTrim
                c.drawCircle(backArmLenX * 0.8f, backArmLenY * 0.8f, 2.1f, paint)
                paint.color = cBelt
                c.drawCircle(backArmLenX * 1.06f, backArmLenY * 1.06f, 2.4f, paint)
                if (snowHands > 0.05f) {
                    paint.color = Color.argb((255f * 0.75f * snowHands).toInt().coerceIn(0, 255), 244, 248, 255)
                    c.drawCircle(backArmLenX * 1.12f, backArmLenY * 1.08f, 1.4f, paint)
                }
                if (isSkiing) {
                    val poleAng = when {
                        isSkiTuck -> 1.18f
                        isSkiJump -> 0.55f
                        isSkiBrake -> 0.85f
                        else -> 0.42f + sin(polePh + PI.toFloat()) * 0.25f
                    }
                    c.save()
                    c.translate(backArmLenX * 1.06f, backArmLenY * 1.06f)
                    c.rotate((-backArmAng - bodyPitch + poleAng) * 57.29578f)
                    paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeWidth = 1.25f
                    paint.color = Color.rgb(51, 65, 85)
                    c.drawLine(0f, -1.5f, -19f, 14f, paint)
                    c.save()
                    c.translate(-16.2f, 11.9f); c.rotate(-35.5f)
                    paint.style = Paint.Style.FILL; paint.color = Color.rgb(15, 23, 42)
                    rect.set(-2.4f, -1.0f, 2.4f, 1.0f); c.drawOval(rect, paint)
                    c.restore()
                    c.restore()
                }
                if (nightF > 0.45f && !throwing && !rolling && !pushing && !isDrilling && !skating && !isSkiing && !isSled) {
                    c.translate(6.2f, 10.5f)
                    c.rotate((-backArmAng - bodyPitch) * 57.29578f)
                    paint.color = Color.argb(82, 255, 206, 95)
                    c.drawCircle(0f, 3.2f, 8.5f, paint)
                    paint.color = Color.rgb(255, 228, 132)
                    rect.set(-2.4f, 0.5f, 2.4f, 5.7f)
                    c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = 0.8f
                    paint.color = Color.rgb(156, 98, 20)
                    c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.rgb(255, 249, 214)
                    c.drawCircle(0f, 3.1f, 1.2f, paint)
                }
                c.restore()

                // Tunique
                paint.style = Paint.Style.FILL
                paint.shader = LinearGradient(-10f, -35f, 10f, -11f, cTunic, cTunicDark, Shader.TileMode.CLAMP)
                rect.set(-10f, -34f, 10f, -11f)
                c.drawRoundRect(rect, 5.5f, 5.5f, paint)
                paint.shader = null

                if (acc == 3) {
                    c.save()
                    path.reset()
                    path.addRoundRect(rect, 5.5f, 5.5f, Path.Direction.CW)
                    c.clipPath(path)
                    paint.color = Color.argb(230, 255, 255, 255)
                    c.drawRect(-10f, -29f, 10f, -25.9f, paint)
                    c.drawRect(-10f, -22.5f, 10f, -19.4f, paint)
                    c.restore()
                } else if (acc == 5) {
                    paint.color = Color.rgb(255, 209, 102)
                    c.drawCircle(-5f, -28f, 1.1f, paint); c.drawCircle(4f, -24f, 1.1f, paint)
                    c.drawCircle(-3f, -15f, 1.1f, paint); c.drawCircle(6f, -30f, 1.1f, paint)
                }

                paint.color = cTrim
                for (fx in -8..8 step 4) c.drawCircle(fx.toFloat(), -11.5f, 2.7f, paint)

                if (acc == 6) {
                    paint.color = Color.rgb(146, 64, 14)
                    rect.set(-8f, -28f, 8f, -13f)
                    c.drawRoundRect(rect, 3f, 3f, paint)
                    paint.color = Color.rgb(120, 53, 15)
                    c.drawRect(-6.5f, -22f, 6.5f, -15.5f, paint)
                    paint.style = Paint.Style.STROKE; paint.strokeWidth = 1.6f; paint.color = Color.rgb(217, 119, 6)
                    c.drawLine(-3.5f, -20.5f, -4.8f, -26f, paint)
                    paint.style = Paint.Style.FILL; paint.color = Color.rgb(203, 213, 225)
                    c.drawRect(-7.0f, -27.2f, -2.4f, -25.0f, paint)
                    paint.style = Paint.Style.STROKE; paint.strokeWidth = 1.5f; paint.color = Color.rgb(226, 232, 240)
                    c.drawLine(3.2f, -20.5f, 4.5f, -26.2f, paint)
                    rect.set(3.0f, -28.4f, 6.2f, -25.2f)
                    c.drawArc(rect, 22f, 270f, false, paint)
                    paint.style = Paint.Style.FILL
                } else if (acc == 7) {
                    paint.color = Color.rgb(255, 253, 249)
                    rect.set(-7.5f, -27f, 7.5f, -13f)
                    c.drawRoundRect(rect, 3f, 3f, paint)
                    paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeWidth = 2.1f; paint.color = Color.WHITE
                    path.reset(); path.moveTo(4.2f, -21f); path.lineTo(4.2f, -27.5f)
                    rect.set(4.2f, -29.3f, 7.8f, -25.7f); path.arcTo(rect, 180f, 180f)
                    c.drawPath(path, paint)
                    paint.strokeWidth = 1.1f; paint.color = Color.rgb(225, 29, 72)
                    c.drawLine(4.2f, -23f, 4.2f, -24.5f, paint); c.drawLine(4.2f, -26f, 4.5f, -27.5f, paint)
                    paint.style = Paint.Style.FILL
                } else if (acc == 3) {
                    paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeWidth = 2.4f; paint.color = Color.WHITE
                    path.reset(); path.moveTo(-4.8f, -15f); path.lineTo(-4.8f, -28.5f)
                    rect.set(-4.8f, -30.6f, -0.6f, -26.4f); path.arcTo(rect, 180f, 180f)
                    c.drawPath(path, paint)
                    paint.strokeWidth = 1.3f; paint.color = Color.rgb(214, 40, 57)
                    c.drawLine(-4.8f, -18f, -4.8f, -20f, paint); c.drawLine(-4.8f, -23.5f, -4.8f, -25.5f, paint)
                    paint.style = Paint.Style.FILL
                }

                paint.color = cBelt; c.drawRect(-10f, -20f, 10f, -16.2f, paint)
                paint.color = cBuckle; rect.set(-2.6f, -20.6f, 2.6f, -15.6f); c.drawRoundRect(rect, 1f, 1f, paint)
                paint.color = Color.rgb(255, 209, 102)
                c.drawCircle(0f, -29.5f, 1.35f, paint); c.drawCircle(0f, -24.5f, 1.35f, paint)

                paint.color = cScarf; rect.set(-8.2f, -35.8f, 8.2f, -32f); c.drawRoundRect(rect, 1.8f, 1.8f, paint)
                paint.color = cTrim
                for (fx in -7..7 step 3) c.drawCircle(fx.toFloat(), -33.2f, 2.1f, paint)

                // Tete + oreilles pointues + cheveux + joues
                paint.color = cSkin
                path.reset(); path.moveTo(-8f, -43f); path.lineTo(-12.5f, -45.5f); path.lineTo(-7.5f, -39.5f); path.close(); c.drawPath(path, paint)
                path.reset(); path.moveTo(8f, -43f); path.lineTo(12.5f, -45.5f); path.lineTo(7.5f, -39.5f); path.close(); c.drawPath(path, paint)
                c.drawCircle(0f, -42.2f, 8.2f, paint)

                paint.color = cHair
                path.reset()
                path.moveTo(-7.5f, -46.5f)
                path.quadTo(-5.8f, -43.2f, -3.8f, -46.2f)
                path.quadTo(-1.8f, -44.2f, 0f, -46.5f)
                path.quadTo(2.4f, -44.0f, 4.5f, -46.2f)
                path.quadTo(6.5f, -43.5f, 7.6f, -46.5f)
                path.close()
                c.drawPath(path, paint)

                paint.color = Color.argb(115, 244, 114, 134)
                c.drawCircle(-4.6f, -40.2f, 1.65f, paint); c.drawCircle(4.6f, -40.2f, 1.65f, paint)

                // Yeux avec regard vers le bas (lookY) + clignement
                for (ex in floatArrayOf(-2.4f, 2.8f)) {
                    if (blink > 0.5f) {
                        paint.style = Paint.Style.STROKE; paint.strokeWidth = 1.1f; paint.color = Color.rgb(37, 42, 49)
                        rect.set(ex - 1.4f, -44.2f, ex + 1.4f, -41.4f)
                        c.drawArc(rect, 18f, 144f, false, paint)
                        paint.style = Paint.Style.FILL
                    } else {
                        paint.color = Color.WHITE; c.drawCircle(ex, -43.1f, 1.55f, paint)
                        paint.color = Color.rgb(30, 36, 46); c.drawCircle(ex + 0.2f + lookY * 0.2f, -43.1f + lookY * 0.55f, 1.05f, paint)
                        paint.color = Color.WHITE; c.drawCircle(ex + 0.55f, -43.5f + lookY * 0.35f, 0.45f, paint)
                    }
                }

                paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeWidth = 1.05f; paint.color = cHair
                path.reset(); path.moveTo(-4.0f, -45.2f); path.quadTo(-2.4f, -46.0f, -1.1f, -45.1f)
                path.moveTo(1.3f, -45.1f); path.quadTo(2.8f, -46.1f, 4.3f, -45.0f)
                c.drawPath(path, paint)

                paint.style = Paint.Style.FILL; paint.color = Color.rgb(240, 113, 126); c.drawCircle(0.4f, -41.1f, 1.15f, paint)
                paint.style = Paint.Style.STROKE; paint.strokeWidth = 0.95f; paint.color = Color.rgb(122, 62, 44)
                rect.set(-2.1f, -41.7f, 2.5f, -37.1f); c.drawArc(rect, 27f, 126f, false, paint)

                if (breathA > 0.02f) {
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((breathA * 115f).toInt().coerceIn(0, 255), 225, 242, 255)
                    c.drawCircle(7.5f + (1f - breathA) * 6f, -39.2f - (1f - breathA) * 3.5f, 2.2f + (1f - breathA) * 2.8f, paint)
                    c.drawCircle(10.5f + (1f - breathA) * 7.5f, -40.8f - (1f - breathA) * 4.5f, 1.6f + (1f - breathA) * 2.1f, paint)
                }

                // Bras avant anime (ramasser, tasser, armer, lancer, pousser, sculpter)
                var frontArmX = -4f
                var frontArmY = -30f
                var frontArmAng = 0.25f
                var mx = 4.5f
                var my = 9.2f
                if (throwing) {
                    frontArmX = 5f; frontArmY = -29f
                    if (throwProg < 0.36f) {
                        val dig = sin((throwProg / 0.36f) * PI.toFloat())
                        frontArmAng = -0.1f + dig * 0.28f
                        mx = 7.2f; my = 8.4f
                    } else if (throwProg < 0.68f) {
                        val pat = sin((throwProg - 0.36f) * 28f) * 0.14f
                        frontArmAng = -0.95f - pat
                        mx = 8.8f; my = 3.2f
                    } else if (throwProg < 0.85f) {
                        val p = (throwProg - 0.68f) / 0.17f
                        frontArmAng = -0.95f - p * 1.45f
                        mx = 7.2f; my = 4.5f
                    } else {
                        val p = (throwProg - 0.85f) / 0.15f
                        frontArmAng = -2.4f + p * 2.15f
                        mx = 8.5f; my = 2.0f
                    }
                } else if (isDrilling) {
                    val crankX = cos(drillPh) * 2.6f
                    val crankY = sin(drillPh) * 1.1f
                    frontArmX = 4.5f; frontArmY = -29f
                    frontArmAng = 0.06f - sin(drillPh) * 0.06f
                    mx = drillReach + crankX; my = 4.4f - crankY
                } else if (pushing) {
                    frontArmAng = -0.18f + sin(pushPh + 0.6f) * 0.14f
                    frontArmX = 5f; frontArmY = -28f; mx = 9.5f; my = 1.5f
                } else if (rolling) {
                    val bp = e.buildProgress
                    when {
                        bp < 0.30f -> {
                            frontArmAng = -0.45f + sin(rollPh + 1.0f) * 0.22f
                            frontArmX = 5.6f; frontArmY = -28f; mx = 9.8f; my = 3.0f
                        }
                        bp < 0.54f -> {
                            val pat = if (bp > 0.44f) -sin(rollPh * 2.4f) * 0.32f else 0f
                            frontArmAng = -0.92f + pat + sin(rollPh + 1.1f) * 0.14f
                            frontArmX = 5.2f; frontArmY = -28f; mx = 9.2f; my = 1.6f
                        }
                        bp < 0.72f -> {
                            frontArmAng = -1.52f + sin(rollPh * 0.9f + 0.6f) * 0.12f
                            frontArmX = 4.6f; frontArmY = -29f; mx = 7.8f; my = 0.8f
                        }
                        bp < 0.88f -> {
                            frontArmAng = -1.24f + cos(rollPh * 2.0f) * 0.22f
                            frontArmX = 4.8f; frontArmY = -29f; mx = 8.6f; my = 1.0f
                        }
                        else -> {
                            frontArmAng = 2.62f - sin(t * 16f) * 0.18f
                            frontArmX = -4.2f; frontArmY = -30f; mx = -5.4f; my = 6.6f
                        }
                    }
                } else if (isSledSeated) {
                    if (sledCheer) {
                        frontArmX = -4.2f; frontArmY = -30f; frontArmAng = 2.55f - sin(t * 16f) * 0.16f; mx = -5.8f; my = 7.4f
                    } else if (e.sledRole == "puller") {
                        frontArmX = 3.5f; frontArmY = -28f; frontArmAng = -0.78f; mx = 8.4f; my = 3.6f
                    } else {
                        frontArmX = -3.8f; frontArmY = -29f; frontArmAng = -0.52f; mx = 6.2f; my = 6.6f
                    }
                } else if (isPullingSled) {
                    frontArmX = -4.5f; frontArmY = -29f; frontArmAng = 0.56f - sin(sp) * 0.1f; mx = -6.8f; my = 8.4f
                } else if (isLeapingSled) {
                    frontArmX = -4.2f; frontArmY = -30f; frontArmAng = -1.95f; mx = 6.8f; my = -4.6f
                } else if (isSkiing) {
                    when {
                        isSkiTuck -> { frontArmX = -4.2f; frontArmY = -29f; frontArmAng = 0.85f; mx = -6.6f; my = 6.2f }
                        isSkiJump -> { frontArmX = -4.2f; frontArmY = -29f; frontArmAng = 1.62f - sin(t * 12f) * 0.1f; mx = -8.4f; my = 3.4f }
                        isSkiBrake -> { frontArmX = -4.2f; frontArmY = -29f; frontArmAng = 1.05f; mx = -8.8f; my = 2.8f }
                        else -> { frontArmX = -4.0f; frontArmY = -29f; frontArmAng = -0.15f + sin(polePh) * 0.78f; mx = 6.8f; my = 6.8f }
                    }
                } else if (isSkateSpin) {
                    frontArmX = -4.2f; frontArmY = -30f
                    frontArmAng = 2.65f - sin(t * 16f) * 0.08f
                    mx = -5.0f; my = 6.2f
                } else if (isSkateBrake) {
                    frontArmX = -4.2f; frontArmY = -29f
                    frontArmAng = 1.05f
                    mx = -8.8f; my = 2.8f
                } else if (isSkateFall) {
                    frontArmX = -4f; frontArmY = -29f
                    frontArmAng = 1.75f - sin(t * 22f) * 0.58f
                    mx = -7.8f; my = 4.4f
                } else if (isSkateGlide) {
                    frontArmX = -4f; frontArmY = -30f
                    frontArmAng = 0.35f - sin(sp) * 0.68f
                    mx = -7.2f; my = 5.8f
                } else if (running) {
                    frontArmAng = -sin(sp) * 0.65f
                }

                c.save()
                c.translate(frontArmX, frontArmY)
                c.rotate(frontArmAng * 57.29578f)
                paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeWidth = 4.3f; paint.color = cTunic
                c.drawLine(0f, 0f, mx, my, paint)
                paint.style = Paint.Style.FILL
                paint.color = cTrim; c.drawCircle(mx * 0.78f, my * 0.78f, 2.2f, paint)
                paint.color = cBelt; c.drawCircle(mx, my, 2.5f, paint)
                if (snowHands > 0.05f) {
                    paint.color = Color.argb((255f * 0.82f * snowHands).toInt().coerceIn(0, 255), 244, 248, 255)
                    c.drawCircle(mx * 1.06f, my * 1.05f, 1.5f, paint)
                }
                if (isSkiing) {
                    val poleAng = when {
                        isSkiTuck -> 1.12f
                        isSkiJump -> 0.48f
                        isSkiBrake -> 0.76f
                        else -> 0.42f + sin(polePh) * 0.26f
                    }
                    c.save()
                    c.translate(mx, my)
                    c.rotate((-frontArmAng - bodyPitch + poleAng) * 57.29578f)
                    paint.style = Paint.Style.STROKE; paint.strokeCap = Paint.Cap.ROUND; paint.strokeWidth = 1.35f
                    paint.color = Color.rgb(71, 85, 105)
                    c.drawLine(0f, -1.6f, -19.5f, 14.5f, paint)
                    paint.strokeWidth = 0.8f; paint.color = Color.rgb(226, 232, 240)
                    c.drawLine(-0.5f, -1.2f, -3.2f, 0.8f, paint)
                    c.save()
                    c.translate(-16.6f, 12.4f); c.rotate(-35.5f)
                    paint.style = Paint.Style.FILL; paint.color = Color.rgb(15, 23, 42)
                    rect.set(-2.5f, -1.05f, 2.5f, 1.05f); c.drawOval(rect, paint)
                    c.restore()
                    c.restore()
                }
                if (holdBall > 0.05f) {
                    val ballR = 2.4f + holdBall * 2.1f
                    paint.color = Color.rgb(230, 240, 250); c.drawCircle(mx + 2.2f, my + 0.4f, ballR, paint)
                    paint.color = Color.WHITE; c.drawCircle(mx + 1.6f, my - 0.3f, ballR * 0.55f, paint)
                }
                c.restore()

                // Bonnet pointu + pompon
                paint.style = Paint.Style.FILL
                paint.shader = LinearGradient(-8f, -62f, 8f, -47f, cHatE, cHatDark, Shader.TileMode.CLAMP)
                path.reset()
                path.moveTo(-8.5f, -47f); path.lineTo(8.5f, -47f)
                path.quadTo(4.5f, -55f, 1.5f - pomBounce * 0.5f, -61f + pomBounce * 0.6f)
                path.quadTo(-4.8f, -58f, -8.5f, -47f); path.close()
                c.drawPath(path, paint)
                paint.shader = null

                paint.color = cTrim
                for (fx in floatArrayOf(-7.2f, -3.6f, 0f, 3.6f, 7.2f)) c.drawCircle(fx, -47.2f, 2.35f, paint)
                val pomX = 1.5f - pomBounce * 0.5f
                val pomY = -61.5f + pomBounce * 0.6f
                if (nightF > 0.45f) {
                    paint.color = Color.argb(92, 255, 224, 130)
                    c.drawCircle(pomX, pomY, 5.8f, paint)
                }
                paint.color = if (nightF > 0.45f) Color.rgb(255, 229, 144) else cTrim
                c.drawCircle(pomX, pomY, 2.6f, paint)

                if (acc == 4) {
                    paint.color = Color.rgb(34, 197, 94)
                    c.save(); c.translate(-4.5f, -49.5f); c.rotate(-23f)
                    rect.set(-3f, -1.4f, 3f, 1.4f); c.drawOval(rect, paint)
                    c.restore()
                    paint.color = Color.rgb(239, 68, 68); c.drawCircle(-3.5f, -48.5f, 1.3f, paint)
                } else if (acc == 2) {
                    paint.style = Paint.Style.STROKE; paint.strokeWidth = 1.6f; paint.color = Color.rgb(255, 209, 102)
                    path.reset(); path.moveTo(-5.5f, -49f); path.quadTo(-11f, -55f, -8f, -59f); c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                } else if (acc == 6) {
                    for (gx in floatArrayOf(-3.2f, 3.2f)) {
                        paint.style = Paint.Style.FILL; paint.color = Color.argb(185, 125, 211, 252); c.drawCircle(gx, -47.2f, 2.3f, paint)
                        paint.style = Paint.Style.STROKE; paint.strokeWidth = 1.3f; paint.color = Color.rgb(251, 191, 36); c.drawCircle(gx, -47.2f, 2.3f, paint)
                    }
                    paint.style = Paint.Style.FILL
                }

                c.restore() // close upper torso pivot
                c.restore() // close -bobY

                // Boule portée par l'assistant duo (échelle plein format!)
                val isBuildingNow = e.mode == 1 && e.phase == 1
                val isCreatorNow =
                    isBuildingNow && (e.sharedSnowman || elves.none { it !== e && it.sharedSnowman && it.mode == 1 })
                if (isBuildingNow && !isCreatorNow && e.buildProgress < 0.54f) {
                    val grow = min(1f, 0.45f + (e.buildProgress / 0.54f) * 0.55f)
                    drawVolumetricSnowball(c, 12.5f, -24f + sin(t * 6f) * 0.9f, 8.2f * grow, 1f, 1f, 0f)
                }

                c.restore() // close elf transform

                // Effets visuels des stalactites tombées sur un lutin (glaçon, étoiles, bulle '!')
                if (iceReact == "freeze") {
                    val es = e.size * d
                    val rt = e.iceReactTimer
                    val bw = 30f * es
                    val bh = 54f * es
                    val cx = e.x + freezeShiver
                    val top = gy - bh + 2f * es
                    rect.set(cx - bw * 0.5f, top, cx + bw * 0.5f, top + bh)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb(108, 130, 224, 255)
                    c.drawRoundRect(rect, 5f * es, 5f * es, paint)
                    path.reset()
                    path.moveTo(cx - bw * 0.34f, top + 4f * es)
                    path.lineTo(cx - bw * 0.08f, top + 4f * es)
                    path.lineTo(cx - bw * 0.36f, top + bh * 0.62f)
                    path.close()
                    paint.color = Color.argb(92, 255, 255, 255)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.STROKE
                    paint.color = Color.argb(224, 220, 248, 255)
                    paint.strokeWidth = max(1.2f, 1.8f * es)
                    c.drawRoundRect(rect, 5f * es, 5f * es, paint)
                    if (rt >= 1.65f) {
                        paint.color = Color.argb(235, 255, 255, 255)
                        paint.strokeWidth = max(0.9f, 1.2f * es)
                        c.drawLine(cx - bw * 0.12f, top + bh * 0.25f, cx + bw * 0.08f, top + bh * 0.44f, paint)
                        c.drawLine(cx + bw * 0.08f, top + bh * 0.44f, cx - bw * 0.16f, top + bh * 0.64f, paint)
                        c.drawLine(cx + bw * 0.08f, top + bh * 0.44f, cx + bw * 0.30f, top + bh * 0.58f, paint)
                    }
                    paint.style = Paint.Style.FILL
                } else if (iceReact == "dizzy") {
                    val es = e.size * d
                    val headY = gy - 50f * es
                    paint.style = Paint.Style.FILL
                    for (si in 0 until 3) {
                        val ang = t * 6.5f + si * 2.094395f
                        val sx = e.x + cos(ang) * 14f * es
                        val sy = headY + sin(ang) * 4.5f * es
                        paint.color = if (si == 1) Color.rgb(255, 230, 109) else Color.rgb(255, 209, 102)
                        path.reset()
                        for (p in 0 until 10) {
                            val pa = p * 0.6283185f - 1.5707963f
                            val pr = (if (p % 2 == 0) 4.4f else 2.0f) * es
                            val px = sx + cos(pa) * pr
                            val py = sy + sin(pa) * pr
                            if (p == 0) path.moveTo(px, py) else path.lineTo(px, py)
                        }
                        path.close()
                        c.drawPath(path, paint)
                    }
                }
                val showBang = (iceReact == "flee" && e.iceReactTimer < 0.9f) ||
                    (iceReact == "revenge" && e.iceReactTimer < 0.72f) ||
                    (iceReact == "startle" && e.iceReactTimer < 0.85f) ||
                    (isBattling && !isBattleCheer && e.battleHitTimer > 0.16f)
                if (showBang) {
                    val es = e.size * d
                    val bx = e.x
                    val by = gy - 58f * es
                    paint.style = Paint.Style.FILL
                    paint.color = Color.WHITE
                    c.drawCircle(bx, by, 7.2f * es, paint)
                    paint.style = Paint.Style.STROKE
                    paint.color = Color.rgb(230, 57, 70)
                    paint.strokeWidth = max(1.0f, 1.3f * es)
                    c.drawCircle(bx, by, 7.2f * es, paint)
                    paint.style = Paint.Style.FILL
                    val prevAlign = paint.textAlign
                    val prevSize = paint.textSize
                    val prevBold = paint.isFakeBoldText
                    paint.textAlign = Paint.Align.CENTER
                    paint.textSize = max(8f, 10.5f * es)
                    paint.isFakeBoldText = true
                    c.drawText("!", bx, by + 3.6f * es, paint)
                    paint.textAlign = prevAlign
                    paint.textSize = prevSize
                    paint.isFakeBoldText = prevBold
                }

                // Bonhomme plein format en cours de construction (dessiné en coordonnées monde, sans saut de taille!)
                if (isBuildingNow && isCreatorNow) {
                    val isDuo = elves.any { it !== e && it.mode == 1 && it.phase == 1 && abs(it.snowmanSpotX - e.snowmanSpotX) < 12f * d }
                    val spotX = e.snowmanSpotX
                    val spotGy = this.h - 4f * d - pileAt(spotX)
                    drawElfSnowmanBuild(c, spotX, spotGy, e.buildProgress, e.buildStyle, isDuo, e.workDir)
                }

                // Accessoires de pêche sur glace (tarière, canne flexible, bouchon, 5 prises surprise)
                if (fishing) {
                    val holeX = e.fishHoleX
                    val hgy = this.h - 4f * d - pileAt(holeX)
                    val es = e.size * d
                    val fTimer = e.fishTimer
                    if (fishPhase == "drill") {
                        val openP = e.fishOpenProg
                        val inIce = openP >= 0.52f && openP < 0.88f
                        val spin = t * (if (inIce) 22f else 16f)
                        val jitterX = if (inIce) sin(t * 48f) * 0.75f * es else 0f
                        val ax = holeX + jitterX
                        val sink = (2f + 12f * openP) * es
                        val topY = hgy - (34f * es - sink) + sin(t * 15f) * (if (inIce) 1.6f else 0.9f) * es
                        // Contact shadow
                        paint.style = Paint.Style.FILL
                        paint.color = Color.argb(72, 20, 46, 78)
                        rect.set(holeX - 5.2f * es, hgy + 1.8f * d - 1.8f * es, holeX + 5.2f * es, hgy + 1.8f * d + 1.8f * es)
                        c.drawOval(rect, paint)
                        // Steel shaft with bright sheen stripe
                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.color = Color.rgb(24, 90, 133)
                        paint.strokeWidth = max(2.0f, 3.2f * es)
                        c.drawLine(ax, hgy + 2f * d, ax, topY, paint)
                        paint.color = Color.argb(166, 220, 245, 255)
                        paint.strokeWidth = max(0.7f, 1.0f * es)
                        c.drawLine(ax - 0.6f * es, hgy + 1.2f * d, ax - 0.6f * es, topY + 2f * es, paint)
                        // Helical blades lifting upward with riding snow slush crumbs
                        val bladeSpan = max(10f * es, hgy - topY - 4f * es)
                        for (b in 0 until 5) {
                            val frac = ((b / 5f) + ((t * 2.2f) % 1f)) % 1f
                            val by = hgy - frac * bladeSpan
                            val bw = (3.6f + 0.9f * sin(spin + b * 1.4f)) * es
                            paint.style = Paint.Style.STROKE
                            paint.color = Color.rgb(140, 202, 230)
                            paint.strokeWidth = max(1.4f, 2.1f * es)
                            c.drawLine(ax - bw, by + 1.4f * es, ax + bw, by - 1.4f * es, paint)
                            paint.color = Color.rgb(242, 250, 255)
                            paint.strokeWidth = max(0.8f, 1.0f * es)
                            c.drawLine(ax - bw * 0.85f, by + 0.8f * es, ax + bw * 0.85f, by - 1.6f * es, paint)
                            paint.style = Paint.Style.FILL
                            paint.color = Color.WHITE
                            c.drawCircle(ax + bw * (if (b % 2 == 0) 0.82f else -0.82f), by - 0.5f * es, 1.15f * es, paint)
                        }
                        // Rotating ergonomic red T-crank handle with rounded grips
                        val hdx = cos(spin) * 7.8f * es
                        paint.style = Paint.Style.STROKE
                        paint.color = Color.rgb(201, 42, 55)
                        paint.strokeWidth = max(2.0f, 2.8f * es)
                        c.drawLine(ax - hdx, topY, ax + hdx, topY, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.rgb(30, 41, 59)
                        c.drawCircle(ax - hdx, topY, 1.6f * es, paint)
                        c.drawCircle(ax + hdx, topY, 1.6f * es, paint)
                    } else if (fishPhase == "fish" || fishPhase == "bite" || fishPhase == "reel" || fishPhase == "celebrate") {
                        val handX = e.x + e.dir * 8f * es
                        val handY = gy - 22f * es
                        val rodBend = when (fishPhase) {
                            "bite" -> 14f * es + sin(t * 28f) * 3.5f * es
                            "reel" -> 10f * es
                            "celebrate" -> 2f * es
                            else -> 1.5f * es * sin(t * 2.4f)
                        }
                        val tipX = if (fishPhase == "celebrate") e.x + e.dir * 16f * es else holeX + e.dir * (if (fishPhase == "reel") -6f * es else 2f * es)
                        val tipY = (when (fishPhase) {
                            "reel" -> hgy - 48f * es
                            "celebrate" -> hgy - 42f * es
                            else -> hgy - 34f * es
                        }) + rodBend
                        val ctrlX = (handX + tipX) * 0.5f
                        val ctrlY = min(handY, tipY) - 8f * es

                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.color = Color.rgb(124, 74, 33)
                        paint.strokeWidth = max(1.5f, 2.2f * es)
                        path.reset()
                        path.moveTo(handX, handY)
                        path.quadTo(ctrlX, ctrlY, tipX, tipY)
                        c.drawPath(path, paint)

                        val bobberY = if (fishPhase == "bite") {
                            hgy + 2.2f * d + abs(sin(t * 22f)) * 3.2f * d
                        } else {
                            hgy + 1.4f * d + sin(t * 3.2f) * 1.1f * d
                        }
                        if (fishPhase == "fish" || fishPhase == "bite") {
                            paint.color = Color.argb(199, 255, 255, 255)
                            paint.strokeWidth = max(0.7f, 0.9f * d)
                            c.drawLine(tipX, tipY, holeX, bobberY, paint)
                            paint.style = Paint.Style.FILL
                            val br = max(2.2f, 3.0f * es)
                            paint.color = Color.WHITE
                            c.drawCircle(holeX, bobberY, br, paint)
                            paint.color = Color.rgb(230, 57, 70)
                            rect.set(holeX - br, bobberY - br, holeX + br, bobberY + br)
                            c.drawArc(rect, 180f, 180f, true, paint)
                        }

                        if (fishPhase == "reel" || fishPhase == "celebrate") {
                            val p = if (fishPhase == "reel") min(1f, fTimer / 1.0f) else 1f
                            val inv = 1f - p
                            val ease = 1f - inv * inv
                            val showX = e.x + e.dir * 12f * es
                            val showY = hgy - 36f * es + (if (fishPhase == "celebrate") sin(t * 6f) * 2f * es else 0f)
                            val cx = holeX + (showX - holeX) * ease
                            val cy = hgy + (showY - hgy) * ease - sin(p * PI.toFloat()) * 18f * es
                            val ck = e.fishCatchKind

                            paint.style = Paint.Style.STROKE
                            paint.color = Color.argb(204, 255, 255, 255)
                            paint.strokeWidth = max(0.7f, 0.9f * d)
                            c.drawLine(tipX, tipY, cx, cy - 3f * es, paint)
                            paint.style = Paint.Style.FILL

                            c.save()
                            c.translate(cx, cy)
                            if (fishPhase == "celebrate" && ck != 3) {
                                c.rotate(sin(t * 10f) * 14f)
                            }
                            when (ck) {
                                2 -> {
                                    // Old snowy boot
                                    paint.color = Color.rgb(92, 58, 33)
                                    rect.set(-4f * es, -5f * es, 2f * es, 3f * es)
                                    c.drawRoundRect(rect, 1.5f * es, 1.5f * es, paint)
                                    rect.set(-4f * es, 1f * es, 6f * es, 5.5f * es)
                                    c.drawRoundRect(rect, 2f * es, 2f * es, paint)
                                    paint.color = Color.argb(217, 255, 255, 255)
                                    c.drawRect(-4.5f * es, -5.5f * es, 2.5f * es, -3.5f * es, paint)
                                }
                                3 -> {
                                    // Mini glowing festive gift box
                                    val gs = 9.5f * es
                                    paint.color = Color.rgb(230, 57, 70)
                                    rect.set(-gs * 0.5f, -gs * 0.5f, gs * 0.5f, gs * 0.5f)
                                    c.drawRoundRect(rect, 1.6f * es, 1.6f * es, paint)
                                    paint.color = Color.rgb(255, 209, 102)
                                    c.drawRect(-gs * 0.14f, -gs * 0.5f, gs * 0.14f, gs * 0.5f, paint)
                                    c.drawRect(-gs * 0.5f, -gs * 0.14f, gs * 0.5f, gs * 0.14f, paint)
                                }
                                else -> {
                                    // Fish: 0=silver, 1=gold, 4=giant blue
                                    val fScale = when (ck) {
                                        4 -> 1.55f
                                        1 -> 1.15f
                                        else -> 1.0f
                                    }
                                    val fCol = when (ck) {
                                        1 -> Color.rgb(255, 183, 3)
                                        4 -> Color.rgb(58, 134, 255)
                                        else -> Color.rgb(144, 224, 239)
                                    }
                                    val fFin = when (ck) {
                                        1 -> Color.rgb(251, 133, 0)
                                        4 -> Color.rgb(2, 62, 138)
                                        else -> Color.rgb(72, 202, 228)
                                    }
                                    c.scale(fScale * e.dir, fScale)
                                    paint.color = fFin
                                    path.reset()
                                    path.moveTo(-6f * es, 0f)
                                    path.lineTo(-10.5f * es, -4f * es)
                                    path.lineTo(-10.5f * es, 4f * es)
                                    path.close()
                                    c.drawPath(path, paint)
                                    paint.color = fCol
                                    rect.set(-7f * es, -3.8f * es, 7f * es, 3.8f * es)
                                    c.drawOval(rect, paint)
                                    paint.color = Color.argb(166, 255, 255, 255)
                                    rect.set(-2.5f * es, -2.4f * es, 4.5f * es, 0f)
                                    c.drawOval(rect, paint)
                                    paint.color = Color.rgb(15, 23, 42)
                                    c.drawCircle(4f * es, -0.8f * es, 0.85f * es, paint)
                                }
                            }
                            c.restore()
                        }
                        paint.style = Paint.Style.FILL
                    }
                }

                // Accessoires feu de camp : pierres d'abord, puis fagot de bûches, puis guimauve grillée !
                if (e.mode == 4 && !e.dragging && (e.phase == 0 || (e.phase == 1 && campPhase == "stones"))) {
                    val es = e.size * d
                    val bob = if (e.phase == 0) abs(sin(e.stridePhase)) * 2.2f * es else sin(t * 8f + e.campIndex) * 1.4f * es
                    val sx = e.x + e.dir * 8.2f * es
                    val sy = gy - (if (e.phase == 0) 16.5f else 13.5f) * es - bob
                    paint.style = Paint.Style.FILL
                    paint.color = Color.rgb(82, 91, 102)
                    rect.set(sx - 3.6f * es, sy - 2.4f * es, sx + 3.6f * es, sy + 2.4f * es)
                    c.drawOval(rect, paint)
                    paint.color = Color.rgb(108, 119, 133)
                    rect.set(sx - 4.8f * es, sy - 3.6f * es, sx + 0.4f * es, sy)
                    c.drawOval(rect, paint)
                    paint.color = Color.argb(72, 255, 255, 255)
                    rect.set(sx - 2.3f * es, sy - 1.6f * es, sx + 0.7f * es, sy - 0.2f * es)
                    c.drawOval(rect, paint)
                } else if (
                    e.mode == 4 && !e.dragging && e.phase == 1 &&
                    ((campPhase == "fetch" && !e.campFetchOut) || (campPhase == "place" && !e.campLogDropped))
                ) {
                    val es = e.size * d
                    val bob = if (campPhase == "fetch") abs(sin(e.stridePhase)) * 2.4f * es else 3.2f * es
                    val lx = e.x + e.dir * 8.5f * es
                    val ly = gy - 17f * es - bob
                    c.save()
                    c.translate(lx, ly)
                    c.rotate(e.dir * 9.2f)
                    val bys = floatArrayOf(-3.2f, 0.4f, -1.4f)
                    val blens = floatArrayOf(15f, 16f, 14f)
                    val bcols = intArrayOf(Color.rgb(107, 66, 38), Color.rgb(88, 53, 30), Color.rgb(122, 76, 43))
                    val ecols = intArrayOf(Color.rgb(212, 163, 115), Color.rgb(198, 146, 98), Color.rgb(223, 178, 133))
                    paint.style = Paint.Style.FILL
                    for (bi in 0 until 3) {
                        val hl = blens[bi] * 0.5f * es
                        paint.color = bcols[bi]
                        rect.set(-hl, (bys[bi] - 1.7f) * es, hl, (bys[bi] + 1.7f) * es)
                        c.drawRoundRect(rect, 1.4f * es, 1.4f * es, paint)
                        paint.color = ecols[bi]
                        c.drawCircle(hl, bys[bi] * es, 1.45f * es, paint)
                    }
                    paint.style = Paint.Style.STROKE
                    paint.color = Color.rgb(201, 162, 91)
                    paint.strokeWidth = max(0.9f, 1.1f * es)
                    c.drawLine(0f, -5.2f * es, 0f, 2.4f * es, paint)
                    paint.style = Paint.Style.FILL
                    c.restore()
                } else if (camping && (campPhase == "warm" || campPhase == "eat") && e.campRoast) {
                    val es = e.size * d
                    val handX = e.x + e.dir * 8f * es
                    val handY = gy - 19f * es
                    val sway = sin(t * 2.2f + e.campIndex) * 2.2f * es
                    var tipX = e.x + e.dir * 23f * es
                    var tipY = gy - 15f * es + sway
                    var mallowScale = 1f
                    if (campPhase == "eat") {
                        val ep = (e.campTimer / 1.48f).coerceIn(0f, 1f)
                        val mouthX = e.x + e.dir * 3.5f * es
                        val mouthY = gy - 33f * es
                        if (ep < 0.42f) {
                            val u = ep / 0.42f
                            val ease = u * u * (3f - 2f * u)
                            tipX += (mouthX - tipX) * ease
                            tipY += (mouthY - tipY) * ease
                        } else if (ep < 0.98f) {
                            val u = (ep - 0.42f) / 0.56f
                            tipX = mouthX + sin(u * PI.toFloat() * 5f) * 0.9f * es
                            tipY = mouthY + abs(sin(u * PI.toFloat() * 5f)) * 1.1f * es
                            mallowScale = max(0f, 1f - u * 1.35f)
                        } else {
                            val u = (ep - 0.98f) / 0.5f
                            val ease = u * u * (3f - 2f * u)
                            tipX = mouthX + (e.x + e.dir * 16f * es - mouthX) * ease
                            tipY = mouthY + (gy - 18f * es - mouthY) * ease
                            mallowScale = 0f
                        }
                    }
                    paint.style = Paint.Style.STROKE
                    paint.strokeCap = Paint.Cap.ROUND
                    paint.color = Color.rgb(107, 66, 38)
                    paint.strokeWidth = max(1.0f, 1.4f * es)
                    c.drawLine(handX, handY, tipX, tipY, paint)
                    paint.style = Paint.Style.FILL
                    if (mallowScale > 0.06f) {
                        paint.color = Color.rgb(255, 248, 238)
                        rect.set(
                            tipX - 2.4f * es * mallowScale,
                            tipY - 1.9f * es * mallowScale,
                            tipX + 2.4f * es * mallowScale,
                            tipY + 1.9f * es * mallowScale
                        )
                        c.drawOval(rect, paint)
                        paint.color = Color.argb(140, 205, 130, 62)
                        c.drawCircle(tipX + e.dir * 0.7f * es * mallowScale, tipY + 0.3f * es, 1.2f * es * mallowScale, paint)
                    }
                }
            }

            // Braises flottantes et volutes de fumée douce du feu de camp
            if (campEmbers.isNotEmpty()) {
                val smokeSp = smokeSoftBmp
                paint.style = Paint.Style.FILL
                for (em in campEmbers) {
                    val p = (em.life / max(0.05f, em.maxLife)).coerceIn(0f, 1f)
                    val a = if (em.isSmoke) (1f - p) * 0.24f else (1f - p) * (0.75f + 0.25f * sin(t * 18f + em.life * 10f))
                    if (a <= 0.01f) continue
                    if (em.isSmoke && smokeSp != null) {
                        glowBmpPaint.xfermode = null
                        glowBmpPaint.colorFilter = null
                        glowBmpPaint.alpha = (a * 255f).toInt().coerceIn(0, 255)
                        rect.set(em.x - em.r, em.y - em.r, em.x + em.r, em.y + em.r)
                        c.drawBitmap(smokeSp, null, rect, glowBmpPaint)
                        glowBmpPaint.alpha = 255
                    } else {
                        paint.color = withAlpha(em.color, (a * 255f).toInt().coerceIn(0, 255))
                        c.drawCircle(em.x, em.y, em.r * (1f - p * 0.4f), paint)
                    }
                }
            }

            // Boules de neige en vol (textures 3D + halo aerodynamique)
            val brightBall = cBall
            val midBall = cSnow
            val shadeBall = cOutline
            for (b in elfBalls) {
                val prog = (b.life / max(0.01f, b.impactTime)).coerceIn(0f, 1f)
                val perspScale = 0.68f + 2.25f * prog.pow(1.35f)
                val curR = max(1.5f, b.r * perspScale * max(0.75f, snowSplatSize * 0.85f))

                val airR = max(2f, curR * 1.65f)
                paint.style = Paint.Style.FILL
                paint.shader = RadialGradient(
                    b.x, b.y, airR,
                    withAlpha(brightBall, 87), withAlpha(brightBall, 0),
                    Shader.TileMode.CLAMP
                )
                c.drawCircle(b.x, b.y, airR, paint)
                paint.shader = null

                c.save()
                c.translate(b.x, b.y)
                c.rotate(b.rot * 57.29578f)
                path.reset()
                for (k in 0 until 12) {
                    val ang = (k / 12f) * 6.283185f
                    val bump = 1f + 0.085f * sin(k * 2.7f + b.seed) + 0.05f * cos(k * 4.1f - b.seed)
                    val px = cos(ang) * curR * bump
                    val py = sin(ang) * curR * bump
                    if (k == 0) path.moveTo(px, py) else path.lineTo(px, py)
                }
                path.close()

                c.rotate(-b.rot * 57.29578f)
                val gRad = max(2f, curR * 1.08f)
                paint.shader = RadialGradient(
                    -curR * 0.32f, -curR * 0.34f, gRad,
                    intArrayOf(brightBall, midBall, shadeBall),
                    floatArrayOf(0.11f, 0.55f, 1f), Shader.TileMode.CLAMP
                )
                c.drawPath(path, paint)
                paint.shader = null
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 0.8f * d
                paint.color = withAlpha(shadeBall, 140)
                c.drawPath(path, paint)

                c.rotate(b.rot * 57.29578f)
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(brightBall, 184)
                for (gIdx in 0..2) {
                    val ga = b.seed + gIdx * 2.1f
                    c.drawCircle(cos(ga) * curR * 0.36f, sin(ga) * curR * 0.36f, curR * 0.14f, paint)
                }
                c.restore()
            }
            // Murets de neige sculptés pour les abris des deux équipes
            for (bw in battleWalls) {
                if (bw.fade <= 0.01f) continue
                val wgy = this.h - 4f * d - pileAt(bw.x)
                val hpClamped = bw.hp.coerceIn(0.08f, 1f)
                val hw = bw.width * 0.5f
                val wH = max(4f * d, bw.height * hpClamped)
                val flash = if (bw.hitFlash > 0f) min(1f, bw.hitFlash / 0.25f) else 0f
                val fa = (bw.fade * 255f).toInt().coerceIn(0, 255)
                val shadeCol = if (nightF > 0.45f) Color.rgb(142, 174, 212) else Color.rgb(186, 212, 236)
                val midCol = if (nightF > 0.45f) Color.rgb(186, 212, 238) else Color.rgb(228, 240, 252)
                val capCol = if (nightF > 0.45f) Color.rgb(222, 236, 252) else Color.rgb(252, 254, 255)
                // Ombre de contact au sol
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((fa * 0.24f).toInt().coerceIn(0, 255), 18, 38, 66)
                rect.set(bw.x - hw * 1.15f, wgy + 1.5f * d - 2.8f * d, bw.x + hw * 1.15f, wgy + 1.5f * d + 2.8f * d)
                c.drawOval(rect, paint)
                // Corps sculpté du muret
                path.reset()
                path.moveTo(bw.x - hw * 1.1f, wgy + 1.5f * d)
                path.quadTo(bw.x - hw * 1.05f, wgy - wH * 0.78f, bw.x - hw * 0.72f, wgy - wH * 0.94f)
                path.quadTo(bw.x, wgy - wH * 1.12f, bw.x + hw * 0.72f, wgy - wH * 0.94f)
                path.quadTo(bw.x + hw * 1.05f, wgy - wH * 0.78f, bw.x + hw * 1.1f, wgy + 1.5f * d)
                path.close()
                paint.color = withAlpha(midCol, fa)
                c.drawPath(path, paint)
                // Ombre inférieure et joints de blocs de neige
                path.reset()
                path.moveTo(bw.x - hw * 1.08f, wgy + 1.5f * d)
                path.quadTo(bw.x - hw * 0.9f, wgy - wH * 0.38f, bw.x, wgy - wH * 0.34f)
                path.quadTo(bw.x + hw * 0.9f, wgy - wH * 0.38f, bw.x + hw * 1.08f, wgy + 1.5f * d)
                path.close()
                paint.color = withAlpha(shadeCol, (fa * 0.45f).toInt().coerceIn(0, 255))
                c.drawPath(path, paint)
                if (hpClamped > 0.35f) {
                    paint.style = Paint.Style.STROKE
                    paint.strokeWidth = max(0.8f, 1.0f * d)
                    paint.color = withAlpha(shadeCol, (fa * 0.55f).toInt().coerceIn(0, 255))
                    path.reset()
                    path.moveTo(bw.x - hw * 0.78f, wgy - wH * 0.46f)
                    path.quadTo(bw.x, wgy - wH * 0.54f, bw.x + hw * 0.78f, wgy - wH * 0.46f)
                    path.moveTo(bw.x - hw * 0.1f, wgy - wH * 0.48f)
                    path.lineTo(bw.x - hw * 0.08f, wgy + 0.5f * d)
                    path.moveTo(bw.x + hw * 0.34f, wgy - wH * 0.85f)
                    path.lineTo(bw.x + hw * 0.32f, wgy - wH * 0.48f)
                    c.drawPath(path, paint)
                    paint.style = Paint.Style.FILL
                }
                // Crête lumineuse sur le dessus du muret
                path.reset()
                path.moveTo(bw.x - hw * 0.86f, wgy - wH * 0.76f)
                path.quadTo(bw.x, wgy - wH * 1.15f, bw.x + hw * 0.86f, wgy - wH * 0.76f)
                path.quadTo(bw.x, wgy - wH * 0.82f, bw.x - hw * 0.86f, wgy - wH * 0.76f)
                path.close()
                paint.color = withAlpha(capCol, fa)
                c.drawPath(path, paint)
                // Petites boules de réserve posées derrière le muret
                if (hpClamped > 0.25f) {
                    val teamDir = if (bw.team == 0) 1f else -1f
                    val rBall = 2.8f * d * elfScale.coerceIn(0.75f, 1.2f)
                    for (sb in 0..1) {
                        val bx = bw.x - teamDir * (hw * 0.72f - sb * rBall * 1.65f)
                        val by = wgy - rBall * 0.8f
                        paint.color = withAlpha(shadeCol, fa)
                        c.drawCircle(bx, by + 0.5f * d, rBall, paint)
                        paint.color = withAlpha(capCol, fa)
                        c.drawCircle(bx - 0.3f * rBall, by - 0.2f * rBall, rBall * 0.82f, paint)
                    }
                }
                if (flash > 0.02f) {
                    paint.color = Color.argb((fa * flash * 0.55f).toInt().coerceIn(0, 255), 255, 255, 255)
                    rect.set(bw.x - hw * 0.96f, wgy - wH * 1.04f, bw.x + hw * 0.96f, wgy)
                    c.drawOval(rect, paint)
                }
            }
            // Boules de neige en cloche échangées entre les deux équipes (zero RadialGradient)
            for (tb in teamBalls) {
                val br = max(2.5f, tb.r)
                paint.style = Paint.Style.FILL
                paint.color = withAlpha(shadeBall, 115)
                c.drawCircle(tb.x + 0.6f * d, tb.y + 0.9f * d, br, paint)
                paint.color = brightBall
                c.drawCircle(tb.x, tb.y, br, paint)
                paint.color = if (tb.team == 0) Color.argb(76, 230, 57, 70) else Color.argb(76, 37, 99, 235)
                c.drawCircle(tb.x, tb.y, br * 0.95f, paint)
                paint.color = Color.argb(224, 255, 255, 255)
                c.drawCircle(tb.x - br * 0.28f, tb.y - br * 0.28f, br * 0.34f, paint)
            }
            paint.shader = null
            paint.strokeCap = Paint.Cap.BUTT
            paint.style = Paint.Style.FILL
        }


        private fun drawBell(c: Canvas) {
            if (!bellOn) return
            val ba = bellAnchor()
            val ax = ba[0]
            val ay = ba[1]
            val cordLen = ba[2]
            val s = 1.05f * d
            val st = bellStyle
            val isCool = st == 2 || st == 5 || st == 10 || st == 12 || st == 13
            val topY = if (ay <= 1f * d) -2f else ay
            val pivotY = ay + cordLen - (1f - cos(bellAngle)) * 2.2f * d
            val tipX = ax - sin(bellAngle * 0.35f) * min(14f * d, cordLen * 0.14f)
            paint.colorFilter = null
            paint.shader = null
            paint.alpha = 255

            c.save()

            if (bellRingTimer > 0f) {
                val k = min(1f, bellRingTimer / 1.65f)
                val bx = tipX - sin(bellAngle) * 18f * s
                val by = pivotY + cos(bellAngle) * 18f * s
                val ar = if (isCool) 160 else 255
                val ag = if (isCool) 225 else 224
                val ab = if (isCool) 255 else 110
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((75f * k).toInt().coerceIn(0, 255), ar, ag, ab)
                c.drawCircle(bx, by, 28f * s, paint)
                paint.color = Color.argb((38f * k).toInt().coerceIn(0, 255), ar, ag, ab)
                c.drawCircle(bx, by, 38f * s, paint)

                paint.style = Paint.Style.STROKE
                paint.strokeCap = Paint.Cap.ROUND
                for (wave in 0..1) {
                    val prog = ((1.65f - bellRingTimer) * 1.4f + wave * 0.45f) % 1f
                    val rad = (18f + prog * 18f) * s
                    val a = ((1f - prog) * k * 215f).toInt().coerceIn(0, 255)
                    paint.color = Color.argb(a, ar, ag, ab)
                    paint.strokeWidth = (2.1f - prog * 0.9f) * d
                    rect.set(bx - rad, by - rad, bx + rad, by + rad)
                    c.drawArc(rect, -26f, 52f, false, paint)
                    c.drawArc(rect, 154f, 52f, false, paint)
                }
            }

            // Fil tresse souple avec courbe de Bezier réaliste
            val whipLag = (bellAngVel * 0.42f * d).coerceIn(-8f * d, 8f * d)
            val ctrl1X = ax + sin(bellAngle) * cordLen * 0.05f + whipLag * 0.6f
            val ctrl1Y = ay + cordLen * 0.35f
            val ctrl2X = tipX - sin(bellAngle) * (2.5f * d + cordLen * 0.08f) - whipLag * 0.35f
            val ctrl2Y = ay + cordLen * 0.72f

            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.color = Color.parseColor(if (isCool) "#4A6278" else if (st == 6) "#5D3A1A" else "#7C5318")
            paint.strokeWidth = 3.2f * d
            path.reset()
            path.moveTo(ax, topY)
            path.cubicTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, pivotY)
            c.drawPath(path, paint)
            paint.color = Color.parseColor(
                when {
                    isCool -> "#D5E9FA"
                    st == 1 || st == 3 || st == 7 || st == 11 || st == 14 -> "#E63946"
                    else -> "#F7CA5E"
                }
            )
            paint.strokeWidth = 1.6f * d
            c.drawPath(path, paint)

            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor(if (isCool) "#E4F1FD" else "#FFD978")
            c.drawCircle(ax, if (ay <= 1f * d) 2.2f * d else ay, 2.8f * d, paint)

            c.translate(tipX, pivotY)
            c.rotate(bellAngle * 57.29578f)
            c.scale(s, s)

            // Anneau superieur
            paint.style = Paint.Style.STROKE
            paint.color = Color.parseColor(if (isCool) "#8FA9C0" else "#9C6214")
            paint.strokeWidth = 2.6f
            c.drawCircle(0f, 1.5f, 3.6f, paint)
            paint.color = Color.parseColor(if (isCool) "#F0F7FF" else "#FFE58A")
            paint.strokeWidth = 1.3f
            c.drawCircle(0f, 1.5f, 3.6f, paint)

            // Modeles 10..14 : 5 Boules de Noel distinctes (shaders pre-alloues)
            if (st in 10..14) {
                val cy = 18.5f
                val rGlobe = 15.2f

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor(if (st == 12 || st == 13) "#C8D8E8" else "#E6A024")
                rect.set(-5.2f, 2.6f, 5.2f, 6.0f)
                c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.0f
                paint.color = Color.parseColor(if (st == 12 || st == 13) "#5A738C" else "#7A4C0E")
                c.drawRoundRect(rect, 1.2f, 1.2f, paint)

                paint.style = Paint.Style.FILL
                paint.shader = when (st) {
                    10 -> bellGlobeShader
                    11 -> bellBauble11Shader
                    12 -> bellBauble12Shader
                    13 -> bellBauble13Shader
                    else -> bellBauble14Shader
                }
                c.drawCircle(0f, cy, rGlobe, paint)
                paint.shader = null

                c.save()
                path.reset()
                path.addCircle(0f, cy, rGlobe - 0.6f, Path.Direction.CW)
                c.clipPath(path)

                when (st) {
                    10 -> {
                        paint.color = Color.argb(185, 235, 246, 255)
                        rect.set(-13.5f, cy + 6.7f, 13.5f, cy + 17.7f)
                        c.drawOval(rect, paint)
                        paint.color = Color.argb(215, 24, 96, 58)
                        path.reset(); path.moveTo(0f, cy - 1.5f); path.lineTo(-5.4f, cy + 7.5f); path.lineTo(5.4f, cy + 7.5f); path.close(); c.drawPath(path, paint)
                        path.reset(); path.moveTo(0f, cy - 5.2f); path.lineTo(-4.0f, cy + 2.5f); path.lineTo(4.0f, cy + 2.5f); path.close(); c.drawPath(path, paint)
                        paint.color = Color.parseColor("#FFD166")
                        c.drawCircle(0f, cy - 6.0f, 1.35f, paint)
                        paint.color = Color.argb(235, 255, 255, 255)
                        for (bs in bellSnow) c.drawCircle(bs.x, cy + bs.y, bs.r, paint)
                    }
                    11 -> {
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 2.6f
                        paint.color = Color.parseColor("#FFD166")
                        path.reset(); path.moveTo(-rGlobe, cy - 0.8f); path.quadTo(0f, cy + 3.2f, rGlobe, cy - 0.8f); c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#FFE484")
                        path.reset()
                        for (si in 0 until 10) {
                            val rad = if (si % 2 == 0) 6.2f else 2.5f
                            val ang = -1.570796f + si * 0.6283185f
                            val px = cos(ang) * rad
                            val py = cy + 0.5f + sin(ang) * rad
                            if (si == 0) path.moveTo(px, py) else path.lineTo(px, py)
                        }
                        path.close()
                        c.drawPath(path, paint)
                    }
                    12 -> {
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = 3.8f
                        paint.color = Color.argb(200, 110, 231, 183)
                        path.reset(); path.moveTo(-rGlobe, cy + 3f); path.cubicTo(-5f, cy - 7f, 5f, cy + 8f, rGlobe, cy - 4f); c.drawPath(path, paint)
                        paint.strokeWidth = 2.4f
                        paint.color = Color.argb(148, 192, 132, 252)
                        path.reset(); path.moveTo(-rGlobe, cy - 3f); path.cubicTo(-4f, cy + 5f, 6f, cy - 8f, rGlobe, cy + 2f); c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.WHITE
                        c.drawCircle(-6f, cy - 7f, 0.9f, paint)
                        c.drawCircle(5f, cy - 8f, 0.9f, paint)
                        c.drawCircle(-7f, cy + 7f, 0.9f, paint)
                        c.drawCircle(6f, cy + 6f, 0.9f, paint)
                    }
                    13 -> {
                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.strokeWidth = 1.25f
                        paint.color = Color.argb(225, 255, 255, 255)
                        for (k in 0..2) {
                            val a = k * 1.0471976f
                            c.drawLine(-cos(a) * 5.2f, cy - sin(a) * 5.2f, cos(a) * 5.2f, cy + sin(a) * 5.2f, paint)
                        }
                        paint.strokeWidth = 0.95f
                        for (k in 0..2) {
                            val a = k * 1.0471976f
                            c.drawLine(-8f - cos(a) * 2.8f, cy - 5f - sin(a) * 2.8f, -8f + cos(a) * 2.8f, cy - 5f + sin(a) * 2.8f, paint)
                            c.drawLine(8f - cos(a) * 2.8f, cy + 5f - sin(a) * 2.8f, 8f + cos(a) * 2.8f, cy + 5f + sin(a) * 2.8f, paint)
                        }
                        paint.style = Paint.Style.FILL
                        paint.color = Color.argb(220, 255, 255, 255)
                        for (bs in bellSnow) c.drawCircle(bs.x, cy + bs.y, bs.r * 0.72f, paint)
                    }
                    else -> {
                        paint.style = Paint.Style.FILL
                        paint.color = Color.parseColor("#D62839")
                        var xOff = -24f
                        while (xOff <= 24f) {
                            path.reset()
                            path.moveTo(xOff, cy - rGlobe - 2f)
                            path.lineTo(xOff + 4.2f, cy - rGlobe - 2f)
                            path.lineTo(xOff - 10f, cy + rGlobe + 2f)
                            path.lineTo(xOff - 14.2f, cy + rGlobe + 2f)
                            path.close()
                            c.drawPath(path, paint)
                            xOff += 9f
                        }
                        paint.color = Color.parseColor("#FFD166")
                        var gOff = -19.5f
                        while (gOff <= 24f) {
                            path.reset()
                            path.moveTo(gOff, cy - rGlobe - 2f)
                            path.lineTo(gOff + 1.4f, cy - rGlobe - 2f)
                            path.lineTo(gOff - 12.8f, cy + rGlobe + 2f)
                            path.lineTo(gOff - 14.2f, cy + rGlobe + 2f)
                            path.close()
                            c.drawPath(path, paint)
                            gOff += 9f
                        }
                    }
                }
                c.restore()

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = when (st) { 10 -> 1.45f; 13 -> 1.15f; else -> 1.1f }
                paint.color = when (st) {
                    10 -> Color.argb(218, 220, 244, 255)
                    11 -> Color.parseColor("#FFD166")
                    12 -> Color.parseColor("#99F6E4")
                    13 -> Color.parseColor("#BAE6FD")
                    else -> Color.parseColor("#E6A024")
                }
                c.drawCircle(0f, cy, rGlobe, paint)

                if (st == 14) {
                    paint.style = Paint.Style.FILL
                    paint.color = Color.parseColor("#D62839")
                    for (side in intArrayOf(-1, 1)) {
                        path.reset()
                        path.moveTo(0f, 4.2f)
                        path.cubicTo(side * 4.5f, 0.5f, side * 7.2f, 3.0f, side * 5.2f, 5.8f)
                        path.close()
                        c.drawPath(path, paint)
                    }
                }

                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 2.0f
                paint.strokeCap = Paint.Cap.ROUND
                paint.color = Color.argb(200, 255, 255, 255)
                val rr = rGlobe - 3.0f
                val gleamShift = (bellAngle * 2f).coerceIn(-1.2f, 1.2f)
                rect.set(-rr + gleamShift, cy - rr, rr + gleamShift, cy + rr)
                c.drawArc(rect, 202f, 58f, false, paint)
                paint.style = Paint.Style.FILL
                paint.color = Color.argb(216, 255, 255, 255)
                c.drawCircle(-8.2f + gleamShift, cy - 7.4f, 1.4f, paint)

                c.restore()
                paint.strokeCap = Paint.Cap.BUTT
                paint.style = Paint.Style.FILL
                paint.shader = null
                paint.alpha = 255
                return
            }

            // Style 1 : Grelot rouge & or
            if (st == 1) {
                val cy = 16.5f
                val rJ = 13.5f
                paint.style = Paint.Style.FILL
                paint.shader = bellJingleShader
                c.drawCircle(0f, cy, rJ, paint)
                paint.shader = null
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.3f
                paint.color = Color.parseColor("#FFD166")
                c.drawCircle(0f, cy, rJ, paint)

                paint.strokeWidth = 2.0f
                path.reset()
                path.moveTo(-rJ + 1f, cy - 1f)
                path.quadTo(0f, cy + 2f, rJ - 1f, cy - 1f)
                c.drawPath(path, paint)

                paint.color = Color.parseColor("#3B080D")
                paint.strokeWidth = 2.2f
                c.drawLine(-7.5f, cy + 4.2f, 7.5f, cy + 4.2f, paint)
                c.drawLine(0f, cy + 0.5f, 0f, cy + 9.5f, paint)
                paint.style = Paint.Style.FILL
                c.drawCircle(-7.5f, cy + 4.2f, 2.2f, paint)
                c.drawCircle(7.5f, cy + 4.2f, 2.2f, paint)

                c.save()
                c.translate(-5.2f, cy - 6.2f)
                c.rotate(-28.6f)
                paint.color = Color.argb(155, 255, 255, 255)
                rect.set(-2.8f, -1.5f, 2.8f, 1.5f)
                c.drawOval(rect, paint)
                c.restore()

                c.restore()
                paint.strokeCap = Paint.Cap.BUTT
                paint.style = Paint.Style.FILL
                paint.shader = null
                paint.alpha = 255
                return
            }

            // Style 9 : Double clochettes de traineau sur arche
            if (st == 9) {
                paint.style = Paint.Style.STROKE
                paint.color = Color.parseColor("#9C6214")
                paint.strokeWidth = 3.2f
                path.reset()
                path.moveTo(-11.5f, 8.5f)
                path.quadTo(0f, 2.0f, 11.5f, 8.5f)
                c.drawPath(path, paint)
                paint.color = Color.parseColor("#FFE082")
                paint.strokeWidth = 1.5f
                c.drawPath(path, paint)

                for (side in intArrayOf(-1, 1)) {
                    c.save()
                    c.translate(side * 10.5f, 9.2f)
                    c.rotate((bellAngle * 0.4f + bellClapperAngle * 0.25f + side * 0.12f) * 57.29578f)
                    paint.style = Paint.Style.FILL
                    paint.color = Color.parseColor("#4B2A06")
                    rect.set(-7.6f, 12.4f, 7.6f, 16.0f)
                    c.drawOval(rect, paint)
                    paint.color = Color.parseColor("#FFD166")
                    c.drawCircle(sin(bellClapperAngle) * 2.5f, 14.8f, 2.1f, paint)

                    path.reset()
                    path.moveTo(0f, 0f)
                    path.cubicTo(4.2f, 0f, 5.2f, 4.5f, 8.2f, 13.5f)
                    path.quadTo(0f, 15.2f, -8.2f, 13.5f)
                    path.cubicTo(-5.2f, 4.5f, -4.2f, 0f, 0f, 0f)
                    path.close()
                    paint.shader = bellTwinShader
                    c.drawPath(path, paint)
                    paint.shader = null
                    paint.style = Paint.Style.STROKE
                    paint.color = Color.parseColor("#6E4108")
                    paint.strokeWidth = 1.0f
                    c.drawPath(path, paint)
                    c.restore()
                }

                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#D62839")
                for (side in intArrayOf(-1, 1)) {
                    path.reset()
                    path.moveTo(0f, 3.6f)
                    path.cubicTo(side * 4.5f, -0.2f, side * 6.8f, 2.4f, side * 5.0f, 5.2f)
                    path.close()
                    c.drawPath(path, paint)
                }
                c.restore()
                paint.strokeCap = Paint.Cap.BUTT
                paint.style = Paint.Style.FILL
                paint.shader = null
                paint.alpha = 255
                return
            }

            // 8 autres styles de cloche sculptee (0, 2, 3, 4, 5, 6, 7, 8)
            val strokeCol = when (st) {
                2 -> "#4A5764"; 3, 4, 7, 8 -> "#FFD166"; 5 -> "#BFE8FF"; 6 -> "#421C09"; else -> "#6E4108"
            }
            val rimCol = when (st) {
                2 -> "#F2F8FF"; 3, 4, 8 -> "#FFE599"; 5 -> "#FFFFFF"; 6 -> "#FFD3AC"; 7 -> "#FFD166"; else -> "#FFEFA8"
            }
            val cavityCol = when (st) {
                2 -> "#2E3A47"; 3 -> "#360409"; 4 -> "#072617"; 5 -> "#0E3352"; 6 -> "#2D1306"; 7 -> "#521111"; 8 -> "#050812"; else -> "#4B2A06"
            }
            val etchDark = when (st) {
                2 -> "#4D6073"; 3, 4, 8 -> "#FFD166"; 5 -> "#FFFFFF"; 6 -> "#572710"; 7 -> "#D62839"; else -> "#884E0B"
            }
            val etchLight = when (st) {
                2, 7 -> "#FFFFFF"; 3, 4 -> "#FFF4C2"; 5 -> "#D8F2FF"; 6 -> "#FFE0C2"; 8 -> "#FFF8D6"; else -> "#FFF7CA"
            }

            val clapperDeg = bellClapperAngle * 57.29578f
            c.save()
            c.translate(0f, 15.5f)
            c.rotate(clapperDeg)
            paint.style = Paint.Style.STROKE
            paint.color = Color.parseColor(if (isCool) "#647C94" else "#7A4C0E")
            paint.strokeWidth = 2.2f
            c.drawLine(0f, 0f, 0f, 12.2f, paint)
            paint.style = Paint.Style.FILL
            if (st == 5) {
                paint.color = Color.parseColor("#BFE8FF")
            } else if (st == 2) {
                paint.color = Color.parseColor("#E8F2FC")
            } else {
                paint.shader = bellClapShader
            }
            c.drawCircle(0f, 12.6f, 3.4f, paint)
            paint.shader = null
            c.restore()

            paint.style = Paint.Style.FILL
            paint.color = Color.parseColor(cavityCol)
            rect.set(-15.2f, 21.5f, 15.2f, 28.1f)
            c.drawOval(rect, paint)

            path.reset()
            path.moveTo(0f, 3.2f)
            path.cubicTo(6.5f, 3.2f, 9.8f, 6.2f, 10.4f, 11.8f)
            path.cubicTo(11.1f, 17.5f, 13.8f, 21.5f, 16.8f, 24.4f)
            path.quadTo(17.4f, 25.8f, 15.5f, 26.2f)
            path.quadTo(0f, 27.8f, -15.5f, 26.2f)
            path.quadTo(-17.4f, 25.8f, -16.8f, 24.4f)
            path.cubicTo(-13.8f, 21.5f, -11.1f, 17.5f, -10.4f, 11.8f)
            path.cubicTo(-9.8f, 6.2f, -6.5f, 3.2f, 0f, 3.2f)
            path.close()

            paint.style = Paint.Style.FILL
            paint.shader = bellBodyShaders[st] ?: bellGoldShader
            c.drawPath(path, paint)
            paint.shader = null
            paint.style = Paint.Style.STROKE
            paint.color = Color.parseColor(strokeCol)
            paint.strokeWidth = 1.25f
            c.drawPath(path, paint)

            c.save()
            c.clipPath(path)

            if (st == 7) {
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#D62839")
                var xOff = -26f
                while (xOff <= 26f) {
                    path.reset()
                    path.moveTo(xOff, 2f)
                    path.lineTo(xOff + 4.4f, 2f)
                    path.lineTo(xOff - 8.6f, 28f)
                    path.lineTo(xOff - 13f, 28f)
                    path.close()
                    c.drawPath(path, paint)
                    xOff += 9f
                }
            } else if (st == 8) {
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor("#FFD166")
                val stCoords = floatArrayOf(-6f, 11f, 1.0f, 5f, 9f, 0.9f, -2f, 16.5f, 1.6f, 7f, 19f, 1.1f, -9f, 21f, 0.9f, 1f, 22f, 0.85f)
                var si = 0
                while (si + 2 < stCoords.size) {
                    c.drawCircle(stCoords[si], stCoords[si + 1], stCoords[si + 2], paint)
                    si += 3
                }
            } else {
                paint.style = Paint.Style.STROKE
                paint.color = Color.parseColor(etchDark)
                paint.strokeWidth = 1.1f
                path.reset()
                path.moveTo(-11f, 9.6f)
                path.quadTo(0f, 11.4f, 11f, 9.6f)
                c.drawPath(path, paint)
                paint.color = Color.parseColor(etchLight)
                paint.strokeWidth = 0.75f
                path.reset()
                path.moveTo(-11f, 10.3f)
                path.quadTo(0f, 12.1f, 11f, 10.3f)
                c.drawPath(path, paint)

                val starCy = 16.4f
                paint.strokeCap = Paint.Cap.ROUND
                paint.color = Color.parseColor(etchDark)
                paint.strokeWidth = 1.3f
                c.drawLine(0f, starCy - 4.2f, 0f, starCy + 4.2f, paint)
                c.drawLine(-4.2f, starCy, 4.2f, starCy, paint)
                c.drawLine(-2.6f, starCy - 2.6f, 2.6f, starCy + 2.6f, paint)
                c.drawLine(2.6f, starCy - 2.6f, -2.6f, starCy + 2.6f, paint)
            }

            paint.style = Paint.Style.STROKE
            paint.color = Color.argb(175, 255, 252, 240)
            paint.strokeWidth = 2.0f
            val gShift = (bellAngle * 1.4f).coerceIn(-0.9f, 0.9f)
            path.reset()
            path.moveTo(-4.8f + gShift, 5.4f)
            path.cubicTo(-6.4f + gShift, 9.2f, -7.2f + gShift * 0.8f, 16.5f, -10.6f + gShift * 0.5f, 22.8f)
            c.drawPath(path, paint)

            paint.color = Color.parseColor(rimCol)
            paint.strokeWidth = 1.1f
            path.reset()
            path.moveTo(-14.6f, 25.4f)
            path.quadTo(0f, 26.9f, 14.6f, 25.4f)
            c.drawPath(path, paint)
            c.restore()

            val leafFill = if (st == 2 || st == 5) "#38BDF8" else "#217A42"
            val leafStroke = if (st == 2 || st == 5) "#1D4E89" else "#134D29"
            for (side in intArrayOf(-1, 1)) {
                c.save()
                c.translate(side * 3.8f, 3.6f)
                c.rotate(side * 27.5f)
                path.reset()
                path.moveTo(0f, 0f)
                path.quadTo(side * 4.5f, -3.5f, side * 8.2f, -0.4f)
                path.quadTo(side * 4.2f, 3.2f, 0f, 0f)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor(leafFill)
                c.drawPath(path, paint)
                paint.style = Paint.Style.STROKE
                paint.color = Color.parseColor(leafStroke)
                paint.strokeWidth = 0.75f
                c.drawPath(path, paint)
                c.restore()
            }

            val bowFill = if (st == 3) "#FFD166" else if (st == 2 || st == 5) "#E0F2FE" else "#D62839"
            val bowStroke = if (st == 3) "#9C6214" else if (st == 2 || st == 5) "#0284C7" else "#7E101C"
            for (side in intArrayOf(-1, 1)) {
                path.reset()
                path.moveTo(0f, 3.2f)
                path.cubicTo(side * 4.2f, -0.5f, side * 6.8f, 2.2f, side * 5.2f, 5.1f)
                path.quadTo(side * 2.2f, 5.4f, 0f, 3.8f)
                path.close()
                paint.style = Paint.Style.FILL
                paint.color = Color.parseColor(bowFill)
                c.drawPath(path, paint)
                paint.style = Paint.Style.STROKE
                paint.color = Color.parseColor(bowStroke)
                paint.strokeWidth = 0.75f
                c.drawPath(path, paint)
            }

            c.restore()
            paint.strokeCap = Paint.Cap.BUTT
            paint.style = Paint.Style.FILL
            paint.shader = null
            paint.alpha = 255
        }

        private fun drawFlakes(c: Canvas) {
            val tiltDrift = if (tiltSnowOn) tilt else 0f
            paint.shader = null
            if (!snowRealistic) {
                for (f in flakes) {
                    if (f.kind == 0) {
                        paint.style = Paint.Style.FILL
                        paint.color = f.color
                        c.drawCircle(f.x, f.y, f.r, paint)
                    } else if (f.kind == 1) {
                        val flutterWave = sin(f.ph + t * 1.45f * f.flutter)
                        val tiltScale = max(0.38f, f.flat * (0.68f + 0.32f * cos(t * 1.55f * f.flutter + f.ph)))
                        val bank = sin(t * 1.75f * f.flutter + f.ph) * 0.38f +
                            flutterWave * 0.24f + tiltDrift * 0.32f +
                            (f.pvx / (240f * d)).coerceIn(-0.45f, 0.45f)
                        val rx = f.r * 1.42f
                        val ry = max(0.75f * d, f.r * tiltScale)

                        c.save()
                        c.translate(f.x, f.y)
                        c.rotate(bank * 57.29578f)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.argb((f.alpha * 0.22f).toInt().coerceIn(0, 255), 244, 250, 255)
                        rect.set(-rx * 1.2f, -ry * 1.4f, rx * 1.2f, ry * 1.4f)
                        c.drawOval(rect, paint)
                        paint.color = Color.argb(f.alpha.coerceIn(0, 255), 250, 253, 255)
                        rect.set(-rx, -ry, rx, ry)
                        c.drawOval(rect, paint)
                        c.restore()
                    } else {
                        val arm = f.r * 1.38f
                        c.save()
                        c.translate(f.x, f.y)
                        c.rotate(f.rot * 57.29578f)
                        paint.style = Paint.Style.FILL
                        paint.color = Color.argb((f.alpha * 0.20f).toInt().coerceIn(0, 255), 225, 244, 255)
                        c.drawCircle(0f, 0f, arm * 0.92f, paint)

                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.strokeWidth = max(0.75f * d, f.r * 0.30f)
                        paint.color = Color.argb(f.alpha.coerceIn(0, 255), 248, 252, 255)
                        val detailed = f.r >= 2.0f * d
                        for (k in 0..2) {
                            val ang = k * 1.0471976f
                            val ca = cos(ang); val sa = sin(ang)
                            c.drawLine(-ca * arm, -sa * arm, ca * arm, sa * arm, paint)
                            if (detailed) {
                                val bLen = arm * 0.34f
                                for (dir in intArrayOf(-1, 1)) {
                                    val bx = dir * ca * arm * 0.58f
                                    val by = dir * sa * arm * 0.58f
                                    c.drawLine(bx, by, bx + dir * cos(ang + 0.58f) * bLen, by + dir * sin(ang + 0.58f) * bLen, paint)
                                    c.drawLine(bx, by, bx + dir * cos(ang - 0.58f) * bLen, by + dir * sin(ang - 0.58f) * bLen, paint)
                                }
                            }
                        }
                        paint.style = Paint.Style.FILL
                        paint.color = Color.argb(f.alpha.coerceIn(0, 255), 255, 255, 255)
                        c.drawCircle(0f, 0f, max(0.6f * d, f.r * 0.32f), paint)
                        c.restore()
                    }
                }
                paint.style = Paint.Style.FILL
                paint.strokeCap = Paint.Cap.BUTT
                paint.alpha = 255
                return
            }

            // Ultra-realiste: 3 couches de profondeur, bokeh d'avant-plan, touffes organiques,
            // facettes 3D en rotation, lueur chaude de la lanterne, fondu doux sur le tas de neige
            val savedFilter = paint.colorFilter
            paint.colorFilter = null
            val baseSnow = lerpColor(Color.WHITE, mulSky, 0.36f)
            val coolMist = lerpColor(Color.rgb(215, 232, 252), mulSky, 0.42f)
            val warmLantern = Color.rgb(255, 222, 148)
            val hasLanternGlow = snowmanOn && !collapsed && nightF > 0.35f && snowmanScale >= 0.85f
            val lanX = snowmanX + 24f * d * snowmanSize
            val lanY = snowmanY - snowmanJumpY - 38f * d * snowmanSize
            val lanR = 95f * d
            val lanR2 = lanR * lanR

            ensurePerfSprites()
            val glowWhite = softWhiteGlowBmp
            val glowGold = softGoldGlowBmp
            glowBmpPaint.xfermode = null
            glowBmpPaint.colorFilter = null

            // Single-pass partition into reusable layer buckets (0 allocations)
            flakeLayer0.clear()
            flakeLayer1.clear()
            flakeLayer2.clear()
            for (i in 0 until flakes.size) {
                val f = flakes[i]
                when {
                    f.depth < 0.34f -> flakeLayer0.add(f)
                    f.depth < 0.78f -> flakeLayer1.add(f)
                    else -> flakeLayer2.add(f)
                }
            }

            val landDist = 10f * d
            for (layer in 0..2) {
                val bucket = when (layer) {
                    0 -> flakeLayer0
                    1 -> flakeLayer1
                    else -> flakeLayer2
                }
                for (i in 0 until bucket.size) {
                    val f = bucket[i]
                    val pileY = this.h - 4f * d - pileAt(f.x)
                    val distSnow = pileY - f.y
                    val landFade = when {
                        distSnow <= 0f -> 0f
                        distSnow < landDist -> distSnow / landDist
                        else -> 1f
                    }
                    if (landFade <= 0.02f) continue

                    val fAlphaF = f.alpha / 255f
                    val depthAlpha = when (layer) {
                        0 -> fAlphaF * (0.42f + 0.35f * (f.depth / 0.34f))
                        1 -> fAlphaF * 0.92f
                        else -> fAlphaF * (0.58f - (f.depth - 0.78f) * 1.15f)
                    }
                    val alpha = (depthAlpha * landFade).coerceIn(0.06f, 0.95f)

                    var col = if (layer == 0) coolMist else baseSnow
                    var warmProx = 0f
                    if (hasLanternGlow) {
                        val dx = f.x - lanX
                        val dy = f.y - lanY
                        val d2 = dx * dx + dy * dy
                        if (d2 < lanR2) {
                            warmProx = 1f - sqrt(d2) / lanR
                            col = lerpColor(col, warmLantern, warmProx * 0.56f * nightF)
                        }
                    }

                    val sizeScale = when (layer) {
                        0 -> 0.50f + f.depth * 0.55f
                        1 -> 0.78f + f.depth * 0.48f
                        else -> 1.25f + (f.depth - 0.78f) * 2.15f
                    }
                    val r = f.r * sizeScale

                    if (layer == 2) {
                        val sp = if (warmProx > 0.25f && glowGold != null) glowGold else glowWhite
                        if (sp != null) {
                            val br = r * 1.9f
                            glowBmpPaint.alpha = (255f * alpha * 0.85f).toInt().coerceIn(0, 255)
                            rect.set(f.x - br, f.y - br, f.x + br, f.y + br)
                            c.drawBitmap(sp, null, rect, glowBmpPaint)
                        } else {
                            paint.style = Paint.Style.FILL
                            paint.color = withAlpha(col, (255f * alpha * 0.42f).toInt().coerceIn(0, 255))
                            c.drawCircle(f.x, f.y, r * 1.22f, paint)
                        }
                        continue
                    }

                    if (f.kind == 0) {
                        val sp = if (warmProx > 0.28f && glowGold != null) glowGold else glowWhite
                        if (sp != null) {
                            val hr = r * 1.55f
                            glowBmpPaint.alpha = (255f * alpha * 0.55f).toInt().coerceIn(0, 255)
                            rect.set(f.x - hr, f.y - hr, f.x + hr, f.y + hr)
                            c.drawBitmap(sp, null, rect, glowBmpPaint)
                        }
                        paint.style = Paint.Style.FILL
                        paint.color = withAlpha(col, (255f * alpha * 0.78f).toInt().coerceIn(0, 255))
                        c.drawCircle(f.x, f.y, max(0.75f * d, r * 0.82f), paint)
                        paint.color = Color.argb((255f * alpha * 0.88f).toInt().coerceIn(0, 255), 255, 255, 255)
                        c.drawCircle(f.x, f.y, max(0.5f * d, r * 0.44f), paint)
                    } else if (f.kind == 1) {
                        val tumbleCos = cos(f.tumble)
                        val tiltScale = max(0.28f, f.flat * (0.52f + 0.48f * abs(tumbleCos)))
                        val glint = max(0f, tumbleCos).pow(4f)
                        val bank = sin(t * 1.55f * f.flutter + f.ph) * 0.42f +
                            tiltDrift * 0.35f + ((f.pvx + snowGust) / (210f * d)).coerceIn(-0.45f, 0.45f)
                        val rx = r * 1.48f
                        val ry = max(0.65f * d, r * tiltScale)

                        val sp = if (warmProx > 0.28f && glowGold != null) glowGold else glowWhite
                        if (sp != null) {
                            val hr = rx * 1.15f
                            glowBmpPaint.alpha = (255f * alpha * 0.32f).toInt().coerceIn(0, 255)
                            rect.set(f.x - hr, f.y - hr, f.x + hr, f.y + hr)
                            c.drawBitmap(sp, null, rect, glowBmpPaint)
                        }

                        c.save()
                        c.translate(f.x, f.y)
                        c.rotate(bank * 57.29578f)
                        paint.style = Paint.Style.FILL
                        paint.color = withAlpha(col, (255f * alpha * (0.78f + 0.22f * glint)).toInt().coerceIn(0, 255))
                        rect.set(-rx, -ry, rx, ry)
                        c.drawOval(rect, paint)
                        if (glint > 0.38f) {
                            paint.color = Color.argb((255f * alpha * glint * 0.65f).toInt().coerceIn(0, 255), 255, 255, 255)
                            rect.set(-rx * 0.58f, -ry * 0.55f, rx * 0.26f, ry * 0.55f)
                            c.drawOval(rect, paint)
                        }
                        c.restore()
                    } else {
                        val tumbleCos = cos(f.tumble)
                        val yForeshorten = 0.54f + 0.46f * abs(tumbleCos)
                        val glint = max(0f, tumbleCos).pow(4f)
                        val arm = r * 1.44f

                        val sp = if (warmProx > 0.28f && glowGold != null) glowGold else glowWhite
                        if (sp != null) {
                            val hr = arm * 1.08f
                            glowBmpPaint.alpha = (255f * alpha * 0.30f).toInt().coerceIn(0, 255)
                            rect.set(f.x - hr, f.y - hr, f.x + hr, f.y + hr)
                            c.drawBitmap(sp, null, rect, glowBmpPaint)
                        }

                        c.save()
                        c.translate(f.x, f.y)
                        c.rotate(f.rot * 57.29578f)
                        c.scale(1f, yForeshorten)
                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.strokeWidth = max(0.65f * d, r * 0.24f)
                        paint.color = withAlpha(col, (255f * alpha * (0.82f + 0.16f * glint)).toInt().coerceIn(0, 255))
                        val detailed = r >= 1.85f * d
                        for (k in 0..2) {
                            val ang = k * 1.0471976f
                            val ca = cos(ang); val sa = sin(ang)
                            c.drawLine(-ca * arm, -sa * arm, ca * arm, sa * arm, paint)
                            if (detailed) {
                                val bLen = arm * 0.36f
                                val c1 = cos(ang + 0.6f) * bLen; val s1 = sin(ang + 0.6f) * bLen
                                val c2 = cos(ang - 0.6f) * bLen; val s2 = sin(ang - 0.6f) * bLen
                                val bx = ca * arm * 0.56f; val by = sa * arm * 0.56f
                                c.drawLine(bx, by, bx + c1, by + s1, paint)
                                c.drawLine(bx, by, bx + c2, by + s2, paint)
                                c.drawLine(-bx, -by, -bx - c1, -by - s1, paint)
                                c.drawLine(-bx, -by, -bx - c2, -by - s2, paint)
                            }
                        }
                        paint.style = Paint.Style.FILL
                        paint.color = Color.argb((255f * alpha * (0.78f + 0.22f * glint)).toInt().coerceIn(0, 255), 255, 255, 255)
                        c.drawCircle(0f, 0f, max(0.55f * d, r * (0.26f + 0.14f * glint)), paint)
                        c.restore()
                    }
                }
            }
            glowBmpPaint.alpha = 255
            paint.colorFilter = savedFilter
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT
            paint.alpha = 255
        }

        private fun chairliftAnchorY(): Float {
            return max(46f * d, min(h * 0.20f, h * 0.145f))
        }

        private fun chairliftCableY(x: Float): Float {
            val anchor = chairliftAnchorY()
            val sag = min(26f * d, h * 0.032f)
            val leftX = 18f * d
            val rightX = max(leftX + 10f, w.toFloat() - 18f * d)
            val u = ((x - leftX) / (rightX - leftX)).coerceIn(0f, 1f)
            val arc = 4f * u * (1f - u)
            val bounce = chairliftCableBounce * sin(t * 20f + u * PI.toFloat()) * 2.2f * d * arc
            var extra = 0f
            if (chairCableDragging) {
                val px = chairCableDragX
                val pull = chairCableDragPull
                val shape = if (x <= px) {
                    ((x - leftX) / max(1f, px - leftX)).coerceIn(0f, 1f)
                } else {
                    ((rightX - x) / max(1f, rightX - px)).coerceIn(0f, 1f)
                }
                val taut = shape.pow(0.9f)
                val slingRatio = max(0f, (abs(pull) - 38f * d) / (46f * d))
                val tremor = if (slingRatio > 0f) {
                    sin(t * 48f + u * 18f) * 1.1f * d * slingRatio * taut
                } else {
                    0f
                }
                extra = pull * taut + tremor
            } else if (chairCableWaveActive) {
                val dist = abs(x - chairCableWaveX)
                val cWave = 540f * d
                val front = ((chairCableWaveAge * cWave - dist) / (72f * d)).coerceIn(0f, 1f)
                val decay = exp(-chairCableWaveAge * 2.15f)
                extra = chairCableWaveAmp * decay * cos(chairCableWaveAge * 30f - dist / (58f * d)) * front * max(0.2f, arc)
            }
            return anchor + sag * arc + bounce + extra
        }

        private fun chairliftNextGap(): Float {
            val minG: Float
            val maxG: Float
            val minSep: Float
            when (chairliftFreq) {
                0 -> { minG = 11.0f; maxG = 26.0f; minSep = 3.2f }
                1 -> { minG = 6.5f; maxG = 16.5f; minSep = 2.4f }
                3 -> { minG = 2.4f; maxG = 7.2f; minSep = 1.15f }
                4 -> { minG = 1.9f; maxG = 5.2f; minSep = 0.85f }
                else -> { minG = 3.4f; maxG = 11.2f; minSep = 1.65f }
            }
            var best = minG + Random.nextFloat() * (maxG - minG)
            var bestScore = -1f
            for (tries in 0 until 16) {
                val cand = minG + Random.nextFloat() * (maxG - minG)
                var minDist = Float.MAX_VALUE
                for (prev in chairliftRecentGaps) {
                    val dist = abs(cand - prev)
                    if (dist < minDist) minDist = dist
                }
                if (minDist >= minSep) {
                    best = cand
                    break
                }
                if (minDist > bestScore) {
                    bestScore = minDist
                    best = cand
                }
            }
            chairliftRecentGaps.add(best)
            if (chairliftRecentGaps.size > 3) chairliftRecentGaps.removeAt(0)
            return best
        }

        private fun refillChairliftMixQueue(lenOverride: Int? = null): Int {
            val len = lenOverride ?: (4 + Random.nextInt(4))
            val maxEmpty = max(1, (len * 0.65f).toInt())
            val emptyCount = Random.nextInt(maxEmpty + 1)
            val duoProb = 0.2f + Random.nextFloat() * 0.65f
            chairliftMixQueue.clear()
            for (i in 0 until len) {
                if (i < emptyCount) {
                    chairliftMixQueue.add(0)
                } else {
                    chairliftMixQueue.add(if (Random.nextFloat() < duoProb) 2 else 1)
                }
            }
            for (i in chairliftMixQueue.size - 1 downTo 1) {
                val j = Random.nextInt(i + 1)
                val tmp = chairliftMixQueue[i]
                chairliftMixQueue[i] = chairliftMixQueue[j]
                chairliftMixQueue[j] = tmp
            }
            return len
        }

        private fun spawnChairliftChair() {
            val dir = chairliftActiveDir
            val startX = if (dir > 0) -52f * d else w.toFloat() + 52f * d
            val baseSpd = (34f + Random.nextFloat() * 4f) * d
            if (chairliftMixQueue.isEmpty()) refillChairliftMixQueue()
            var slotCount = if (chairliftMixQueue.isNotEmpty()) chairliftMixQueue.removeAt(0) else 1
            if (slotCount == 0 && chairliftEmptyStreak >= 3) {
                slotCount = if (Random.nextFloat() < 0.5f) 2 else 1
            }
            val frosted = slotCount == 0
            chairliftEmptyStreak = if (frosted) chairliftEmptyStreak + 1 else 0
            val riders = ArrayList<ChairRider>()
            if (!frosted) {
                val count = slotCount
                val gogglePalette = intArrayOf(
                    0xFF38BDF8.toInt(),
                    0xFFFBBF24.toInt(),
                    0xFFFB7185.toInt(),
                    0xFF34D399.toInt(),
                    0xFFA78BFA.toInt()
                )
                val skiPalette = intArrayOf(
                    0xFFDC2626.toInt(),
                    0xFF2563EB.toInt(),
                    0xFF059669.toInt(),
                    0xFFD97706.toInt(),
                    0xFF7C3AED.toInt()
                )
                val attitudes = if (count == 2) {
                    arrayOf("laugh", "wave", "kick", "cocoa", "barUp")
                } else {
                    arrayOf("wave", "kick", "cocoa", "barUp")
                }
                val chairAtt = attitudes[Random.nextInt(attitudes.size)]
                val usedStyles = HashSet<Int>()
                for (k in 0 until count) {
                    var st = Random.nextInt(10)
                    while (usedStyles.contains(st) && usedStyles.size < 10) {
                        st = (st + 1) % 10
                    }
                    usedStyles.add(st)
                    val att = when {
                        k == 1 && chairAtt == "cocoa" -> "wave"
                        k == 1 && chairAtt == "wave" -> "kick"
                        else -> chairAtt
                    }
                    riders.add(
                        ChairRider(
                            style = st,
                            gogglesUp = Random.nextFloat() < 0.45f,
                            goggleColor = gogglePalette[Random.nextInt(gogglePalette.size)],
                            skiColor = skiPalette[Random.nextInt(skiPalette.size)],
                            phase = Random.nextFloat() * PI.toFloat() * 2f,
                            attitude = att,
                            breathTimer = Random.nextFloat() * 3.2f,
                            blinkTimer = Random.nextFloat() * 3.6f
                        )
                    )
                }
            }
            chairliftChairs.add(
                ChairliftChair(
                    x = startX,
                    dir = dir,
                    speed = baseSpd,
                    swingAng = (Random.nextFloat() - 0.5f) * 0.08f,
                    swingVel = 0f,
                    skiSwing = 0f,
                    skiVel = 0f,
                    barOpen = 0f,
                    riders = riders,
                    frosted = frosted,
                    leftWheelHit = false,
                    rightWheelHit = false,
                    laughTimer = 0f,
                    seed = Random.nextFloat() * 100f,
                    snowCap = if (frosted) 1f else 0.45f
                )
            )
        }

        private fun chairRiderWorldAnchor(ch: ChairliftChair, riderIdx: Int, chScale: Float): FloatArray {
            val cableY = chairliftCableY(ch.x)
            val isDuo = ch.riders.size == 2
            val slotX = if (isDuo) (if (riderIdx == 0) -9.5f else 9.5f) else 0f
            val cosA = cos(ch.swingAng)
            val sinA = sin(ch.swingAng)
            val lx = slotX * chScale
            val ly = 30.2f * chScale
            val barLy = (24.5f - ch.barOpen * 12.5f) * chScale
            return floatArrayOf(
                ch.x + lx * cosA - ly * sinA,
                cableY + lx * sinA + ly * cosA,
                ch.x + lx * cosA - barLy * sinA,
                cableY + lx * sinA + barLy * cosA
            )
        }

        private fun releaseChairRiderToParachute(dr: ChairDragState) {
            if (draggingChairRider === dr) draggingChairRider = null
            val ch = dr.chair
            val idx = ch.riders.indexOf(dr.rider)
            if (idx != -1) {
                ch.riders.removeAt(idx)
                val pushS = if (dr.x - ch.x != 0f) (if (dr.x > ch.x) 1f else -1f) else ch.dir.toFloat()
                ch.swingVel += -pushS * 1.9f
                ch.laughTimer = 1.6f
                chairliftCableBounce = max(chairliftCableBounce, 1.0f)
                emitSnowBurstAt(ch.x, chairliftCableY(ch.x) + 28f * d, 8, 68f * d)
            }
            val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
            if (parachuteElves.size >= 10) {
                val dropIdx = parachuteElves.indexOfFirst { it.state == "landed" || it.state == "walk" }
                parachuteElves.removeAt(if (dropIdx >= 0) dropIdx else 0)
            }
            parachuteElves.add(
                ParachuteElf(
                    rider = dr.rider,
                    dir = ch.dir,
                    x = dr.x,
                    y = dr.y,
                    vx = (dr.vx * 0.3f + ch.dir * 18f * d).coerceIn(-75f * d, 75f * d),
                    vy = (dr.vy * 0.25f + 22f * d).coerceIn(12f * d, 120f * d),
                    scale = chScale,
                    state = "fall",
                    swayVel = (Random.nextFloat() - 0.5f) * 1.6f,
                    walkDir = if (dr.x < w * 0.5f) -1 else 1
                )
            )
            soundPlayer.playElfGiggle()
            vibratePattern(longArrayOf(0L, 24L, 22L, 16L))
        }

        private fun updateChairlift(dt: Float) {
            if (!chairliftOn || w == 0) return
            chairliftCableBounce = max(0f, chairliftCableBounce - dt * 2.4f)
            if (chairCableDragCreakCd > 0f) {
                chairCableDragCreakCd = max(0f, chairCableDragCreakCd - dt)
            }
            if (chairCableWaveActive) {
                chairCableWaveAge += dt
                if (chairCableWaveAge > 2.4f || abs(chairCableWaveAmp * exp(-chairCableWaveAge * 2.15f)) < 0.35f * d) {
                    chairCableWaveActive = false
                    chairCableWaveAmp = 0f
                }
            }

            if (chairliftDir == 2 && chairliftBatchLeft <= 0 && chairliftChairs.isEmpty()) {
                chairliftActiveDir = -chairliftActiveDir
                chairliftBatchLeft = refillChairliftMixQueue(3 + Random.nextInt(4))
                chairliftSpawnTimer = min(chairliftSpawnTimer, 1.5f)
            } else if (chairliftDir == 0) {
                chairliftActiveDir = 1
            } else if (chairliftDir == 1) {
                chairliftActiveDir = -1
            }

            val canSpawn = chairliftDir != 2 || chairliftBatchLeft > 0
            chairliftSpawnTimer -= dt
            if (chairliftSpawnTimer <= 0f && canSpawn && chairliftChairs.size < 7) {
                spawnChairliftChair()
                if (chairliftDir == 2) chairliftBatchLeft--
                chairliftSpawnTimer = chairliftNextGap()
            }

            val wheelSpeed = chairliftActiveDir * 2.4f
            chairliftWheelPhase += dt * wheelSpeed

            val leftWheelX = 22f * d
            val rightWheelX = w.toFloat() - 22f * d
            val windTorque = sin(t * 1.15f) * 0.14f + snowGust * 0.008f

            for (i in chairliftChairs.size - 1 downTo 0) {
                val ch = chairliftChairs[i]
                ch.x += ch.dir * ch.speed * dt
                ch.laughTimer = max(0f, ch.laughTimer - dt)

                if (!ch.leftWheelHit && abs(ch.x - leftWheelX) < 10f * d) {
                    ch.leftWheelHit = true
                    ch.swingVel += ch.dir * 0.72f
                    ch.skiVel += ch.dir * 0.55f
                    chairliftCableBounce = max(chairliftCableBounce, 0.45f)
                }
                if (!ch.rightWheelHit && abs(ch.x - rightWheelX) < 10f * d) {
                    ch.rightWheelHit = true
                    ch.swingVel -= ch.dir * 0.72f
                    ch.skiVel -= ch.dir * 0.55f
                    chairliftCableBounce = max(chairliftCableBounce, 0.45f)
                }

                val gust = windTorque + sin(t * 1.85f + ch.seed) * 0.08f
                ch.swingVel += (-13.5f * ch.swingAng - 2.35f * ch.swingVel + gust) * dt
                ch.swingAng = (ch.swingAng + ch.swingVel * dt).coerceIn(-0.55f, 0.55f)

                ch.skiVel += (-18.0f * (ch.skiSwing - ch.swingAng * 0.65f) - 2.8f * ch.skiVel) * dt
                ch.skiSwing = (ch.skiSwing + ch.skiVel * dt).coerceIn(-0.62f, 0.62f)

                // Elastic traveling cable wave shakes each chair & sheds snow as the crest arrives!
                if (chairCableWaveActive && !ch.waveHit) {
                    val dist = abs(ch.x - chairCableWaveX)
                    val waveFront = chairCableWaveAge * 540f * d
                    if (dist <= waveFront) {
                        ch.waveHit = true
                        val power = min(1.4f, (abs(chairCableWaveAmp) / (28f * d)) * exp(-chairCableWaveAge * 1.1f))
                        val pushDir = if (ch.x >= chairCableWaveX) 1f else -1f
                        ch.swingVel += pushDir * (2.2f + power * 2.4f)
                        ch.skiVel += pushDir * (2.5f + power * 2.6f)
                        ch.laughTimer = max(ch.laughTimer, 1.45f)
                        if (ch.snowCap > 0.1f || ch.frosted) {
                            val seatY = chairliftCableY(ch.x) + 32f * (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
                            emitSnowBurstAt(ch.x, seatY - 4f * d, if (ch.frosted) 10 else 6, (54f + power * 36f) * d)
                            ch.snowCap = max(0f, ch.snowCap - 0.35f)
                            if (chairSnowDrops.size < 58 && (ch.frosted || power > 0.65f)) {
                                val drops = if (ch.frosted) 2 else 1
                                for (k in 0 until drops) {
                                    if (chairSnowDrops.size >= 60) break
                                    chairSnowDrops.add(
                                        ChairSnowDrop(
                                            x = ch.x + (Random.nextFloat() - 0.5f) * 22f * d,
                                            y = seatY,
                                            vx = (Random.nextFloat() - 0.5f) * 32f * d,
                                            vy = (16f + Random.nextFloat() * 28f) * d,
                                            r = (2.0f + Random.nextFloat() * 1.8f) * d,
                                            maxLife = 4.5f
                                        )
                                    )
                                }
                            }
                        }
                    }
                }

                // Chair upward recoil hop physics (from slingshot release!)
                if (ch.hopY != 0f || ch.hopVy != 0f) {
                    var hy = ch.hopY + ch.hopVy * dt
                    var hvy = ch.hopVy + (-140f * hy - 12f * ch.hopVy) * dt
                    if (abs(hy) < 0.25f && abs(hvy) < 4f) {
                        hy = 0f
                        hvy = 0f
                    }
                    ch.hopY = hy
                    ch.hopVy = hvy
                }

                val wf = max(1f, w.toFloat())
                val prog = if (ch.dir > 0) ch.x / wf else 1f - ch.x / wf
                val wantsBarUp = ch.riders.any { it.attitude == "barUp" } && prog > 0.44f && prog < 0.78f
                ch.barOpen += ((if (wantsBarUp) 1f else 0f) - ch.barOpen) * min(1f, dt * 3.5f)

                for (r in ch.riders) {
                    r.breathTimer = (r.breathTimer + dt) % 3.4f
                    r.blinkTimer = (r.blinkTimer + dt) % 3.7f
                    if (r.reliefTimer > 0f) r.reliefTimer = max(0f, r.reliefTimer - dt)
                }

                if ((ch.dir > 0 && ch.x > w + 72f * d) || (ch.dir < 0 && ch.x < -72f * d)) {
                    val held = draggingChairRider
                    if (held != null && held.chair === ch) {
                        releaseChairRiderToParachute(held)
                    }
                    chairliftChairs.removeAt(i)
                }
            }

            // Detach gracefully if user holds on while chair moves too far away
            val heldNow = draggingChairRider
            if (heldNow != null) {
                val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
                val anchor = chairRiderWorldAnchor(heldNow.chair, heldNow.riderIdx, chScale)
                val dist = hypot(heldNow.x - anchor[0], heldNow.y - 6f * chScale - anchor[1])
                if (heldNow.moved > 12f * d && dist > 120f * chScale) {
                    releaseChairRiderToParachute(heldNow)
                }
            }

            for (i in chairSnowDrops.size - 1 downTo 0) {
                val sd = chairSnowDrops[i]
                sd.life += dt
                sd.vy += 260f * d * dt
                sd.vx += sin(t * 4f + i) * 14f * d * dt
                sd.x += sd.vx * dt
                sd.y += sd.vy * dt
                val gy = h - 4f * d - pileAt(sd.x)
                if (sd.y >= gy || sd.life >= sd.maxLife) {
                    if (sd.y >= gy) emitSnowBurstAt(sd.x, gy - 2f * d, 5, 42f * d)
                    chairSnowDrops.removeAt(i)
                }
            }

            // Update elves parachuting down under their red Christmas umbrella!
            val starColors = chairStarColors
            for (i in parachuteElves.size - 1 downTo 0) {
                val pe = parachuteElves[i]
                pe.stateTimer += dt
                pe.rider.breathTimer = (pe.rider.breathTimer + dt) % 3.4f
                pe.rider.blinkTimer = (pe.rider.blinkTimer + dt) % 3.7f
                val gy = h - 4f * d - pileAt(pe.x) - 6f * pe.scale

                when (pe.state) {
                    "fall" -> {
                        pe.vy += 320f * d * dt
                        pe.vx *= max(0f, 1f - 1.5f * dt)
                        pe.x += pe.vx * dt
                        pe.y += pe.vy * dt
                        pe.swayAng = sin(t * 10f + pe.rider.phase) * 0.25f
                        if ((pe.stateTimer >= 0.42f && pe.vy >= -25f * d) || (pe.vy > 0f && gy - pe.y < 110f * d)) {
                            pe.state = "parachute"
                            pe.stateTimer = 0f
                            pe.vy = min(pe.vy, 68f * d)
                            var k = 0
                            while (k < 10 && parachuteStars.size < 90) {
                                val ang = (k / 10f) * PI.toFloat() * 2f + Random.nextFloat() * 0.4f
                                val spd = (24f + Random.nextFloat() * 44f) * d
                                parachuteStars.add(
                                    ParachuteStar(
                                        pe.x,
                                        pe.y - 26f * pe.scale,
                                        cos(ang) * spd,
                                        sin(ang) * spd - 14f * d,
                                        (2.8f + Random.nextFloat() * 2.2f) * d,
                                        starColors[k % starColors.size],
                                        0.9f + Random.nextFloat() * 0.5f,
                                        Random.nextFloat() * PI.toFloat() * 2f
                                    )
                                )
                                k++
                            }
                            soundPlayer.playElfGiggle()
                        }
                    }
                    "parachute" -> {
                        pe.chuteOpen += (1f - pe.chuteOpen) * min(1f, dt * 8.5f)
                        val wind = snowGust * 0.35f + sin(t * 1.4f + pe.rider.phase) * 14f * d
                        pe.vx += (wind - pe.vx) * min(1f, dt * 1.8f)
                        val targetVy = (52f + sin(t * 2.6f + pe.rider.phase) * 7f) * d
                        pe.vy += (targetVy - pe.vy) * min(1f, dt * 3.8f)
                        pe.x = (pe.x + pe.vx * dt).coerceIn(22f * d, max(23f * d, w.toFloat() - 22f * d))
                        pe.y += pe.vy * dt
                        pe.swayVel += (-9.5f * pe.swayAng - 2.0f * pe.swayVel + (pe.vx / (42f * d)) * 0.45f + sin(t * 2.2f + pe.rider.phase) * 0.25f) * dt
                        pe.swayAng = (pe.swayAng + pe.swayVel * dt).coerceIn(-0.42f, 0.42f)

                        pe.starTimer -= dt
                        if (pe.starTimer <= 0f && parachuteStars.size < 90) {
                            pe.starTimer = 0.08f + Random.nextFloat() * 0.05f
                            parachuteStars.add(
                                ParachuteStar(
                                    pe.x + (Random.nextFloat() - 0.5f) * 28f * pe.scale,
                                    pe.y - (26f + Random.nextFloat() * 14f) * pe.scale,
                                    -pe.vx * 0.2f + (Random.nextFloat() - 0.5f) * 18f * d,
                                    (-12f - Random.nextFloat() * 18f) * d,
                                    (2.2f + Random.nextFloat() * 2.3f) * d,
                                    starColors[Random.nextInt(starColors.size)],
                                    0.95f + Random.nextFloat() * 0.55f,
                                    Random.nextFloat() * PI.toFloat() * 2f
                                )
                            )
                        }
                    }
                    "landed" -> {
                        pe.y = gy
                        pe.chuteOpen = max(0f, pe.chuteOpen - dt * 2.2f)
                        pe.swayAng *= max(0f, 1f - dt * 8f)
                        if (pe.stateTimer >= 0.95f) {
                            pe.state = "walk"
                            pe.stateTimer = 0f
                            pe.dir = pe.walkDir
                        }
                    }
                    else -> {
                        pe.chuteOpen = max(0f, pe.chuteOpen - dt * 4f)
                        pe.x += pe.walkDir * 58f * d * dt
                        pe.y = h - 4f * d - pileAt(pe.x) - 6f * pe.scale
                        if (pe.x < -55f * d || pe.x > w + 55f * d) {
                            parachuteElves.removeAt(i)
                        }
                        continue
                    }
                }

                if ((pe.state == "fall" || pe.state == "parachute") && pe.y >= gy) {
                    pe.y = gy
                    pe.vy = 0f
                    pe.state = "landed"
                    pe.stateTimer = 0f
                    emitSnowBurstAt(pe.x, gy + 2f * d, 10, 58f * d)
                    emitFunPopups(pe.x, gy - 26f * pe.scale, 4, true)
                    vibratePattern(longArrayOf(0L, 16L))
                }
            }

            for (i in parachuteStars.size - 1 downTo 0) {
                val st = parachuteStars[i]
                st.life += dt
                st.x += st.vx * dt
                st.y += st.vy * dt
                st.vy += 12f * d * dt
                st.rot += 2.2f * dt
                if (st.life >= st.maxLife) parachuteStars.removeAt(i)
            }
        }

        private fun drawChairlift(c: Canvas) {
            if (!chairliftOn || w == 0) return
            val anchorY = chairliftAnchorY()
            val chScale = (elfScale * 0.92f).coerceIn(0.76f, 1.18f) * d
            val wf = w.toFloat()
            ensurePerfSprites()
            val goldBmp = softGoldGlowBmp

            val eTunics = chairTunics
            val eBelts = chairBelts
            val eBuckles = chairBuckles
            val eHats = chairHats
            val eTrims = chairTrims
            val eBoots = chairBoots
            val eSkins = chairSkins
            val eScarves = chairScarves
            val eScarfStripes = chairScarfStripes

            val savedFilter = paint.colorFilter
            paint.colorFilter = null

            // 1. Curved steel haul cable crossing the upper sky (exact quadratic fast path at rest)
            val sag = min(26f * d, h * 0.032f)
            val leftX = 18f * d
            val rightX = max(leftX + 10f, wf - 18f * d)
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeJoin = Paint.Join.ROUND
            for (pass in 0..1) {
                val yOff = if (pass == 0) 0f else -0.7f * d
                if (pass == 0) {
                    val slingHot = chairCableDragging && chairCableDragPull >= 46f * d
                    paint.color = if (slingHot) {
                        Color.argb(235, 251, 191, 36)
                    } else if (nightF > 0.45f) {
                        Color.argb(224, 51, 65, 85)
                    } else {
                        Color.argb(184, 30, 41, 59)
                    }
                    paint.strokeWidth = max(1.3f, (if (slingHot) 2.15f else 1.85f) * d)
                } else {
                    paint.color = if (nightF > 0.45f) Color.argb(87, 186, 214, 245) else Color.argb(115, 255, 255, 255)
                    paint.strokeWidth = max(0.6f, 0.8f * d)
                }
                path.reset()
                if (!chairCableDragging && !chairCableWaveActive && chairliftCableBounce < 0.008f) {
                    path.moveTo(0f, anchorY + yOff)
                    path.lineTo(leftX, anchorY + yOff)
                    path.quadTo((leftX + rightX) * 0.5f, anchorY + sag * 2f + yOff, rightX, anchorY + yOff)
                    path.lineTo(wf, anchorY + yOff)
                } else {
                    val steps = if (chairCableDragging || chairCableWaveActive) 28 else 18
                    path.moveTo(0f, anchorY + yOff)
                    for (s in 0..steps) {
                        val px = leftX + (s / steps.toFloat()) * (rightX - leftX)
                        path.lineTo(px, chairliftCableY(px) + yOff)
                    }
                    path.lineTo(wf, anchorY + yOff)
                }
                c.drawPath(path, paint)
            }

            // 2. Discreet side alpine steel mounting brackets + spinning pulley wheels + night lamps
            for (side in chairSides) {
                val isLeft = side < 0
                val edgeX = if (isLeft) 0f else wf
                val wheelX = if (isLeft) 22f * d else wf - 22f * d
                val braceY = anchorY + 18f * d

                paint.style = Paint.Style.STROKE
                paint.color = if (nightF > 0.45f) 0xFF334155.toInt() else 0xFF475569.toInt()
                paint.strokeWidth = max(2.2f, 3.0f * d)
                c.drawLine(edgeX, anchorY - 5f * d, wheelX + side * 6f * d, anchorY - 5f * d, paint)
                c.drawLine(edgeX, braceY, wheelX - side * 2f * d, anchorY - 4f * d, paint)

                paint.color = 0xFF64748B.toInt()
                paint.strokeWidth = max(1.2f, 1.6f * d)
                c.drawLine(wheelX - 9f * d, anchorY - 2.5f * d, wheelX + 9f * d, anchorY - 2.5f * d, paint)

                for (ws in chairWheelSigns) {
                    val wx = wheelX + ws * d
                    val wy = chairliftCableY(wx) - 2.6f * d
                    paint.style = Paint.Style.FILL
                    paint.color = 0xFF1E293B.toInt()
                    c.drawCircle(wx, wy, 2.8f * d, paint)
                    paint.style = Paint.Style.STROKE
                    paint.color = 0xFF94A3B8.toInt()
                    paint.strokeWidth = 0.8f * d
                    c.drawCircle(wx, wy, 2.8f * d, paint)
                    val ca = cos(chairliftWheelPhase) * 2.1f * d
                    val sa = sin(chairliftWheelPhase) * 2.1f * d
                    c.drawLine(wx + ca, wy + sa, wx - ca, wy - sa, paint)
                }

                // Warm amber night lamp atop each alpine pylon bracket
                val lampX = wheelX + side * 4f * d
                val lampY = anchorY - 8.5f * d
                if (nightF > 0.35f && goldBmp != null) {
                    val gr = 18f * d
                    glowBmpPaint.xfermode = null
                    glowBmpPaint.colorFilter = null
                    val alphaF = min(0.85f, nightF * 0.72f * (0.9f + 0.1f * sin(t * 4.2f + side)))
                    glowBmpPaint.alpha = (alphaF * 255f).toInt().coerceIn(0, 255)
                    rect.set(lampX - gr, lampY - gr, lampX + gr, lampY + gr)
                    c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                    glowBmpPaint.alpha = 255
                }
                paint.style = Paint.Style.FILL
                paint.color = if (nightF > 0.35f) 0xFFFFE590.toInt() else 0xFF94A3B8.toInt()
                c.drawCircle(lampX, lampY, 2.3f * d, paint)
            }

            // 3. Hanging chairlift seats with riders, dangling skis, goggles, cocoa & safety bar
            for (ch in chairliftChairs) {
                val cableY = chairliftCableY(ch.x) + ch.hopY
                val isDuo = ch.riders.size == 2
                val benchW = if (isDuo) 44f else 28f
                val dir = ch.dir.toFloat()
                val swing = ch.swingAng

                c.save()
                c.translate(ch.x, cableY)
                c.rotate(swing * 57.29578f)
                c.scale(chScale, chScale)

                // Steel grip clamp riding haul cable
                paint.style = Paint.Style.FILL
                paint.color = 0xFF334155.toInt()
                rect.set(-4.5f, -3.2f, 4.5f, 2.0f)
                c.drawRoundRect(rect, 1.8f, 1.8f, paint)
                paint.color = 0xFF94A3B8.toInt()
                c.drawCircle(0f, -0.8f, 1.4f, paint)

                // Tiny warm night LED accent on hanger clamp
                if (nightF > 0.4f) {
                    if (goldBmp != null) {
                        glowBmpPaint.xfermode = null
                        glowBmpPaint.colorFilter = null
                        glowBmpPaint.alpha = (nightF * 0.52f * 255f).toInt().coerceIn(0, 255)
                        rect.set(-10f, -2f, 10f, 18f)
                        c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                        glowBmpPaint.alpha = 255
                    }
                    paint.style = Paint.Style.FILL
                    paint.color = 0xFFFFE590.toInt()
                    c.drawCircle(0f, 7.5f, 1.5f, paint)
                }

                // Curved J-bar suspension hanger arm down to bench
                paint.style = Paint.Style.STROKE
                paint.color = 0xFF334155.toInt()
                paint.strokeWidth = 2.4f
                paint.strokeCap = Paint.Cap.ROUND
                paint.strokeJoin = Paint.Join.ROUND
                path.reset()
                path.moveTo(0f, 1.5f)
                path.lineTo(0f, 14f)
                path.quadTo(-dir * 11f, 18f, -dir * 8f, 30f)
                path.lineTo(0f, 32f)
                c.drawPath(path, paint)

                // Slatted wooden chair backrest
                paint.style = Paint.Style.FILL
                paint.color = 0xFF1E293B.toInt()
                c.drawRect(-benchW * 0.5f, 17f, benchW * 0.5f, 30f, paint)
                paint.color = 0xFFB45309.toInt()
                rect.set(-benchW * 0.48f, 17.8f, benchW * 0.48f, 22.0f)
                c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                rect.set(-benchW * 0.48f, 23.2f, benchW * 0.48f, 27.4f)
                c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                paint.style = Paint.Style.STROKE
                paint.color = 0xFFFDE68A.toInt()
                paint.strokeWidth = 0.55f
                c.drawLine(-benchW * 0.46f, 18.2f, benchW * 0.46f, 18.2f, paint)

                // Subtle snow dusting along top of backrest
                if (ch.snowCap > 0.08f) {
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb((224f * min(1f, ch.snowCap)).toInt().coerceIn(0, 255), 244, 249, 255)
                    val capH = if (ch.frosted) 3.8f else 2.3f
                    rect.set(-benchW * 0.48f, 15.6f, benchW * 0.48f, 15.6f + capH)
                    c.drawRoundRect(rect, 1.6f, 1.6f, paint)
                }

                // Dangling skis behind bench edge
                if (!ch.frosted) {
                    for (idx in ch.riders.indices) {
                        val rider = ch.riders[idx]
                        if (draggingChairRider?.rider === rider) continue
                        val rx = if (isDuo) (if (idx == 0) -9.5f else 9.5f) else 0f
                        val kickOff = if (rider.attitude == "kick" || ch.laughTimer > 0f) {
                            sin(t * (if (ch.laughTimer > 0f) 11f else 4.2f) + rider.phase + idx * 1.4f) * 0.24f
                        } else 0f
                        val skiAng = ch.skiSwing - swing * 0.5f + kickOff
                        c.save()
                        c.translate(rx, 35.5f)
                        c.rotate(skiAng * 57.29578f)
                        for (ox in chairPair24) {
                            c.save()
                            c.translate(ox, 0f)
                            c.rotate(dir * 0.08f * 57.29578f)
                            paint.style = Paint.Style.STROKE
                            paint.strokeCap = Paint.Cap.ROUND
                            paint.color = rider.skiColor
                            paint.strokeWidth = 2.0f
                            path.reset()
                            path.moveTo(-1f, -1f)
                            path.lineTo(dir * 8f, 13f)
                            path.quadTo(dir * 10.5f, 16.5f, dir * 13.5f, 14.5f)
                            c.drawPath(path, paint)
                            paint.color = Color.argb(166, 255, 255, 255)
                            paint.strokeWidth = 0.65f
                            c.drawLine(0f, 1f, dir * 7f, 11.5f, paint)
                            c.restore()
                        }
                        c.restore()
                    }
                }

                // Wooden bench seat slat
                paint.style = Paint.Style.FILL
                paint.color = 0xFF92400E.toInt()
                rect.set(-benchW * 0.5f, 30.2f, benchW * 0.5f, 34.6f)
                c.drawRoundRect(rect, 1.6f, 1.6f, paint)
                paint.color = 0xFFD97706.toInt()
                rect.set(-benchW * 0.48f, 30.4f, benchW * 0.48f, 32.2f)
                c.drawRoundRect(rect, 0.8f, 0.8f, paint)

                if (ch.frosted) {
                    // Empty frosted chair: thick snow blanket + mini crystal icicles
                    paint.style = Paint.Style.FILL
                    paint.color = Color.argb(240, 235, 245, 255)
                    rect.set(-benchW * 0.46f, 27.2f, benchW * 0.46f, 31.2f)
                    c.drawRoundRect(rect, 2.0f, 2.0f, paint)
                    paint.color = Color.argb(217, 186, 230, 253)
                    path.reset()
                    path.moveTo(-6f, 34.4f); path.lineTo(-3.5f, 34.4f); path.lineTo(-4.8f, 41.2f); path.close()
                    path.moveTo(7f, 34.4f); path.lineTo(9.2f, 34.4f); path.lineTo(8.1f, 39.2f); path.close()
                    c.drawPath(path, paint)
                } else {
                    // Seated elf riders with goggles, scarves, breath vapor, cocoa & attitudes
                    for (idx in ch.riders.indices) {
                        val rider = ch.riders[idx]
                        if (draggingChairRider?.rider === rider) continue
                        val si = rider.style.coerceIn(0, 9)
                        val rx = if (isDuo) (if (idx == 0) -9.5f else 9.5f) else 0f
                        val laughing = ch.laughTimer > 0f || rider.attitude == "laugh" || rider.reliefTimer > 0f
                        val giggleBob = if (laughing) abs(sin(t * 14f + idx)) * 1.4f else 0f
                        val kickOff = if (rider.attitude == "kick" || ch.laughTimer > 0f) {
                            sin(t * (if (ch.laughTimer > 0f) 11f else 4.2f) + rider.phase + idx * 1.4f) * 2.4f
                        } else 0f

                        c.save()
                        c.translate(rx, 30.2f - giggleBob)

                        // Dangling boots under bench front edge
                        paint.style = Paint.Style.FILL
                        paint.color = eBoots[si]
                        rect.set(-4.6f + kickOff * 0.4f, 2.8f, -0.4f + kickOff * 0.4f, 7.4f)
                        c.drawRoundRect(rect, 1.6f, 1.6f, paint)
                        rect.set(0.6f - kickOff * 0.4f, 2.8f, 4.8f - kickOff * 0.4f, 7.4f)
                        c.drawRoundRect(rect, 1.6f, 1.6f, paint)
                        paint.color = Color.WHITE
                        c.drawRect(-4.5f + kickOff * 0.4f, 2.4f, -0.5f + kickOff * 0.4f, 3.7f, paint)
                        c.drawRect(0.7f - kickOff * 0.4f, 2.4f, 4.7f - kickOff * 0.4f, 3.7f, paint)

                        // Ski poles tucked diagonally beside the rider
                        paint.style = Paint.Style.STROKE
                        paint.color = 0xFF475569.toInt()
                        paint.strokeWidth = 1.0f
                        c.drawLine(dir * 5.8f, -10.5f, dir * 8.2f, 12f, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = 0xFF0F172A.toInt()
                        c.drawCircle(dir * 7.8f, 9.8f, 1.4f, paint)

                        // Seated tunic torso & belt
                        paint.color = eTunics[si]
                        rect.set(-6.0f, -10.5f, 6.0f, 0.9f)
                        c.drawRoundRect(rect, 3.6f, 3.6f, paint)
                        paint.color = eBelts[si]
                        c.drawRect(-6.0f, -3.5f, 6.0f, -1.3f, paint)
                        paint.color = eBuckles[si]
                        c.drawRect(-1.5f, -3.7f, 1.5f, -1.1f, paint)

                        // Fluttering striped winter scarf whipping in the breeze
                        val sWave = sin(t * 8.5f + rider.phase) * 2.4f
                        paint.style = Paint.Style.STROKE
                        paint.strokeCap = Paint.Cap.ROUND
                        paint.color = eScarves[si]
                        paint.strokeWidth = 2.8f
                        path.reset()
                        path.moveTo(0f, -10.4f)
                        path.quadTo(-dir * 6.5f, -10.2f + sWave * 0.5f, -dir * 12.5f, -7.2f + sWave)
                        c.drawPath(path, paint)
                        paint.style = Paint.Style.FILL
                        paint.color = eScarfStripes[si]
                        c.drawCircle(-dir * 6.8f, -9.8f + sWave * 0.4f, 1.1f, paint)

                        // Head & rosy cheeks
                        paint.color = eSkins[si]
                        c.drawCircle(0f, -15.4f, 5.4f, paint)
                        paint.color = Color.argb(122, 244, 114, 134)
                        c.drawCircle(-2.6f, -14.2f, 1.1f, paint)
                        c.drawCircle(2.6f, -14.2f, 1.1f, paint)

                        // Eyes (curved happy arcs when laughing or blinking)
                        val happyEyes = laughing || rider.blinkTimer < 0.14f
                        if (rider.gogglesUp) {
                            for (ex in chairPair18) {
                                if (happyEyes) {
                                    paint.style = Paint.Style.STROKE
                                    paint.color = 0xFF1E293B.toInt()
                                    paint.strokeWidth = 0.9f
                                    rect.set(ex - 1.0f, -16.8f, ex + 1.0f, -14.8f)
                                    c.drawArc(rect, 180f, 180f, false, paint)
                                } else {
                                    paint.style = Paint.Style.FILL
                                    paint.color = 0xFF1E293B.toInt()
                                    c.drawCircle(ex, -15.9f, 0.95f, paint)
                                }
                            }
                        }

                        // Smile
                        paint.style = Paint.Style.STROKE
                        paint.color = 0xFF7C2D12.toInt()
                        paint.strokeWidth = 0.85f
                        val sr = if (laughing) 1.8f else 1.3f
                        rect.set(-sr, -13.8f - sr, sr, -13.8f + sr)
                        c.drawArc(rect, 22f, 136f, false, paint)

                        // Pointed winter hat + fluffy fur brim + bouncing pom-pom
                        val pomSw = sin(t * 6.5f + rider.phase) * 1.4f
                        paint.style = Paint.Style.FILL
                        paint.color = eHats[si]
                        path.reset()
                        path.moveTo(-5.8f, -18.4f)
                        path.lineTo(5.8f, -18.4f)
                        path.quadTo(2.0f, -24.5f, -dir * (3.2f + pomSw), -27.2f)
                        path.quadTo(-3.6f, -24.2f, -5.8f, -18.4f)
                        path.close()
                        c.drawPath(path, paint)
                        paint.color = eTrims[si]
                        rect.set(-6.2f, -19.8f, 6.2f, -17.4f)
                        c.drawRoundRect(rect, 1.2f, 1.2f, paint)
                        c.drawCircle(-dir * (3.2f + pomSw), -27.4f, 1.75f, paint)

                        // Colorful alpine ski goggles (over eyes or pushed up on hat brim)
                        val gY = if (rider.gogglesUp) -20.2f else -15.8f
                        rect.set(-4.6f, gY - 2.0f, 4.6f, gY + 1.8f)
                        paint.style = Paint.Style.FILL
                        paint.color = rider.goggleColor
                        c.drawRoundRect(rect, 1.6f, 1.6f, paint)
                        paint.style = Paint.Style.STROKE
                        paint.color = 0xFF0F172A.toInt()
                        paint.strokeWidth = 1.1f
                        c.drawRoundRect(rect, 1.6f, 1.6f, paint)
                        // Lens reflection (golden glint at night!)
                        paint.color = if (nightF > 0.45f) Color.argb(235, 255, 229, 144) else Color.argb(217, 255, 255, 255)
                        paint.strokeWidth = 0.95f
                        c.drawLine(-3.1f, gY + 0.9f, -1.0f, gY - 1.2f, paint)
                        c.drawLine(1.1f, gY + 0.9f, 2.8f, gY - 1.0f, paint)

                        // Attitude props: waving arm OR steaming mug of hot chocolate
                        if (rider.attitude == "wave" || ch.laughTimer > 0f) {
                            val wAng = sin(t * 14f + idx) * 0.42f
                            c.save()
                            c.translate(dir * 5.2f, -8.5f)
                            c.rotate((-dir * 2.25f + wAng) * 57.29578f)
                            paint.style = Paint.Style.STROKE
                            paint.strokeCap = Paint.Cap.ROUND
                            paint.color = eTunics[si]
                            paint.strokeWidth = 2.8f
                            c.drawLine(0f, 0f, 0f, 7.2f, paint)
                            paint.style = Paint.Style.FILL
                            paint.color = eBelts[si]
                            c.drawCircle(0f, 7.6f, 1.8f, paint)
                            c.restore()
                        } else if (rider.attitude == "cocoa") {
                            paint.style = Paint.Style.FILL
                            paint.color = 0xFFDC2626.toInt()
                            val mx = dir * 2.2f - 2.1f
                            rect.set(mx, -9.2f, mx + 4.4f, -4.6f)
                            c.drawRoundRect(rect, 0.9f, 0.9f, paint)
                            paint.color = Color.WHITE
                            rect.set(dir * 2.2f - 1.9f, -9.9f, dir * 2.2f + 2.1f, -8.5f)
                            c.drawOval(rect, paint)
                            paint.style = Paint.Style.STROKE
                            paint.color = Color.argb(158, 255, 255, 255)
                            paint.strokeWidth = 0.7f
                            for (s in 0 until 2) {
                                val st = (t * 1.6f + s * 0.5f + rider.phase) % 1f
                                val sx = dir * 2.2f + (s - 0.5f) * 1.4f
                                c.drawLine(sx, -10.2f - st * 4.5f, sx + sin(st * 6f) * 1.2f, -13.0f - st * 5.2f, paint)
                            }
                        }

                        // Cold winter breath vapor puff
                        if (rider.breathTimer < 0.9f) {
                            val bp = rider.breathTimer / 0.9f
                            paint.style = Paint.Style.FILL
                            paint.color = Color.argb((sin(bp * PI.toFloat()) * 0.42f * 255f).toInt().coerceIn(0, 255), 225, 244, 255)
                            c.drawCircle(dir * (5.2f + bp * 4.5f), -14.2f - bp * 3.0f, 1.4f + bp * 1.6f, paint)
                        }
                        c.restore()
                    }
                }

                // Protective front steel safety bar (smoothly rises mid-ride for 'barUp' riders)
                val barY = 24.5f - ch.barOpen * 12.5f
                paint.style = Paint.Style.STROKE
                paint.color = if (nightF > 0.45f) 0xFFCBD5E1.toInt() else 0xFF334155.toInt()
                paint.strokeWidth = 1.65f
                path.reset()
                path.moveTo(-benchW * 0.5f, 19f)
                path.lineTo(-benchW * 0.5f, barY)
                path.lineTo(benchW * 0.5f, barY)
                path.lineTo(benchW * 0.5f, 19f)
                c.drawPath(path, paint)
                if (nightF > 0.45f) {
                    paint.color = Color.argb(133, 255, 229, 144)
                    paint.strokeWidth = 0.7f
                    c.drawLine(-benchW * 0.45f, barY - 0.6f, benchW * 0.45f, barY - 0.6f, paint)
                }

                c.restore()
            }

            // 4. Falling snow clumps dropped when tapping a chairlift seat
            if (chairSnowDrops.isNotEmpty()) {
                paint.style = Paint.Style.FILL
                paint.color = Color.argb(240, 244, 249, 255)
                for (sd in chairSnowDrops) {
                    c.drawCircle(sd.x, sd.y, sd.r, paint)
                }
            }

            // 5. Elf clinging desperately with one hand to the safety bar while pulled!
            val heldDr = draggingChairRider
            if (heldDr != null) {
                val ch = heldDr.chair
                val anchor = chairRiderWorldAnchor(ch, heldDr.riderIdx, chScale)
                val si = heldDr.rider.style.coerceIn(0, 9)
                paint.style = Paint.Style.STROKE
                paint.color = eTunics[si]
                paint.strokeWidth = 3.2f * chScale
                paint.strokeCap = Paint.Cap.ROUND
                c.drawLine(heldDr.x, heldDr.y - 9f * chScale, anchor[2], anchor[3], paint)
                paint.style = Paint.Style.FILL
                paint.color = eBelts[si]
                c.drawCircle(anchor[2], anchor[3], 2.3f * chScale, paint)

                val hangAng = ((heldDr.x - anchor[2]) / max(18f * chScale, abs(heldDr.y - anchor[3]) + 18f * chScale)).coerceIn(-0.55f, 0.55f)
                drawDetachedChairElf(
                    c, heldDr.rider, heldDr.x, heldDr.y, ch.dir, chScale, hangAng * 0.65f, true, 0f, false,
                    eTunics, eBelts, eBuckles, eHats, eTrims, eBoots, eSkins, eScarves, goldBmp
                )
            }

            // 6. Sparkle star trail behind Christmas umbrella parachutes
            if (parachuteStars.isNotEmpty()) {
                paint.style = Paint.Style.FILL
                for (st in parachuteStars) {
                    val a = max(0f, 1f - st.life / st.maxLife)
                    c.save()
                    c.translate(st.x, st.y)
                    c.rotate(st.rot * 57.29578f)
                    val r = st.size * (0.65f + 0.35f * sin(t * 14f + st.rot))
                    path.reset()
                    for (p in 0 until 8) {
                        val rad = if (p % 2 == 0) r else r * 0.38f
                        val ang = (p / 8f) * PI.toFloat() * 2f
                        val px = cos(ang) * rad
                        val py = sin(ang) * rad
                        if (p == 0) path.moveTo(px, py) else path.lineTo(px, py)
                    }
                    path.close()
                    paint.color = Color.argb((a * 0.95f * 255f).toInt().coerceIn(0, 255), Color.red(st.color), Color.green(st.color), Color.blue(st.color))
                    c.drawPath(path, paint)
                    c.restore()
                }
            }

            // 7. Elves falling & gently parachuting down under their festive red Christmas umbrella!
            for (pe in parachuteElves) {
                drawDetachedChairElf(
                    c, pe.rider, pe.x, pe.y, pe.dir, pe.scale, pe.swayAng,
                    pe.state == "fall", pe.chuteOpen, pe.state == "landed" || pe.state == "walk",
                    eTunics, eBelts, eBuckles, eHats, eTrims, eBoots, eSkins, eScarves, goldBmp
                )
            }

            paint.colorFilter = savedFilter
            paint.style = Paint.Style.FILL
            paint.strokeCap = Paint.Cap.BUTT
            paint.alpha = 255
        }

        private fun drawDetachedChairElf(
            c: Canvas,
            rider: ChairRider,
            x: Float,
            y: Float,
            dir: Int,
            sc: Float,
            tiltAng: Float,
            panicking: Boolean,
            chuteOpen: Float,
            onGround: Boolean,
            eTunics: IntArray,
            eBelts: IntArray,
            eBuckles: IntArray,
            eHats: IntArray,
            eTrims: IntArray,
            eBoots: IntArray,
            eSkins: IntArray,
            eScarves: IntArray,
            goldBmp: Bitmap?
        ) {
            val si = rider.style.coerceIn(0, 9)
            val dSign = if (dir >= 0) 1f else -1f

            c.save()
            c.translate(x, y)
            c.rotate(tiltAng * 57.29578f)
            c.scale(sc, sc)

            // 1. Mini red Christmas umbrella / parachute
            if (chuteOpen > 0.04f) {
                val open = min(1.08f, chuteOpen)
                val canopyY = -36f
                val canopyR = 20f * open
                val canopyH = 13f * open

                paint.style = Paint.Style.STROKE
                paint.color = 0xFF78350F.toInt()
                paint.strokeWidth = 1.6f
                paint.strokeCap = Paint.Cap.ROUND
                c.drawLine(0f, -10f, 0f, canopyY - canopyH - 2f, paint)

                if (nightF > 0.35f && goldBmp != null) {
                    glowBmpPaint.xfermode = null
                    glowBmpPaint.colorFilter = null
                    glowBmpPaint.alpha = (nightF * 0.42f * open * 255f).toInt().coerceIn(0, 255)
                    rect.set(-26f, canopyY - canopyH - 20f, 26f, canopyY - canopyH + 32f)
                    c.drawBitmap(goldBmp, null, rect, glowBmpPaint)
                    glowBmpPaint.alpha = 255
                }

                // Red scalloped dome
                paint.style = Paint.Style.FILL
                paint.color = 0xFFDC2626.toInt()
                path.reset()
                path.moveTo(-canopyR, canopyY)
                path.quadTo(-canopyR * 0.85f, canopyY - canopyH * 1.15f, 0f, canopyY - canopyH)
                path.quadTo(canopyR * 0.85f, canopyY - canopyH * 1.15f, canopyR, canopyY)
                for (s in 3 downTo 0) {
                    val x1 = -canopyR + (s + 0.5f) * (canopyR * 0.5f)
                    val x0 = -canopyR + s * (canopyR * 0.5f)
                    path.quadTo(x1, canopyY - 3.6f * open, x0, canopyY)
                }
                path.close()
                c.drawPath(path, paint)

                // Alternating crisp white festive panel
                paint.color = 0xFFF8FAFC.toInt()
                path.reset()
                path.moveTo(-canopyR * 0.48f, canopyY - 1.2f * open)
                path.quadTo(-canopyR * 0.36f, canopyY - canopyH * 0.9f, 0f, canopyY - canopyH)
                path.quadTo(canopyR * 0.36f, canopyY - canopyH * 0.9f, canopyR * 0.48f, canopyY - 1.2f * open)
                path.quadTo(0f, canopyY - 4.2f * open, -canopyR * 0.48f, canopyY - 1.2f * open)
                path.close()
                c.drawPath(path, paint)

                // Gold trim & finial spire
                paint.style = Paint.Style.STROKE
                paint.color = 0xFFFBBF24.toInt()
                paint.strokeWidth = 1.0f
                c.drawLine(-canopyR, canopyY, canopyR, canopyY, paint)
                paint.style = Paint.Style.FILL
                paint.color = 0xFFFDE68A.toInt()
                c.drawCircle(0f, canopyY - canopyH - 2.4f, 2.0f, paint)

                // Fluttering golden ribbons
                paint.style = Paint.Style.STROKE
                paint.color = 0xFFFBBF24.toInt()
                paint.strokeWidth = 0.85f
                for (side in chairSides) {
                    val rw = sin(t * 9f + side + rider.phase) * 2.5f
                    path.reset()
                    path.moveTo(side * canopyR * 0.82f, canopyY)
                    path.quadTo(side * canopyR * 0.82f + rw, canopyY + 6f, side * canopyR * 0.72f - rw, canopyY + 12f)
                    c.drawPath(path, paint)
                }
            }

            // 2. Kicking skis (or flat skis when landed/gliding)
            val kickRate = if (panicking) 17f else if (onGround) 5f else 4f
            val kickAmp = if (panicking) 0.42f else if (onGround) 0.04f else 0.14f
            val kickAng = sin(t * kickRate + rider.phase) * kickAmp
            for (ox in chairPair26) {
                c.save()
                c.translate(ox, 5.5f)
                c.rotate((if (onGround) 0f else (if (ox < 0f) kickAng else -kickAng)) * 57.29578f)
                paint.style = Paint.Style.STROKE
                paint.color = rider.skiColor
                paint.strokeWidth = 2.0f
                paint.strokeCap = Paint.Cap.ROUND
                path.reset()
                if (onGround) {
                    path.moveTo(-dSign * 9f, 0.5f)
                    path.lineTo(dSign * 8f, 0.5f)
                    path.quadTo(dSign * 11f, 0.2f, dSign * 12.5f, -2.5f)
                } else {
                    path.moveTo(-dSign * 4f, -2f)
                    path.lineTo(dSign * 6f, 8f)
                    path.quadTo(dSign * 8.5f, 10.5f, dSign * 11f, 9f)
                }
                c.drawPath(path, paint)
                c.restore()
            }

            // 3. Boots
            val legShift = if (panicking) sin(t * 17f + rider.phase) * 2.6f else 0f
            paint.style = Paint.Style.FILL
            paint.color = eBoots[si]
            rect.set(-4.6f + legShift * 0.5f, 1.0f, -0.4f + legShift * 0.5f, 5.8f)
            c.drawRoundRect(rect, 1.6f, 1.6f, paint)
            rect.set(0.6f - legShift * 0.5f, 1.0f, 4.8f - legShift * 0.5f, 5.8f)
            c.drawRoundRect(rect, 1.6f, 1.6f, paint)

            // 4. Tunic torso & belt
            paint.color = eTunics[si]
            rect.set(-6.0f, -10.5f, 6.0f, 0.9f)
            c.drawRoundRect(rect, 3.6f, 3.6f, paint)
            paint.color = eBelts[si]
            c.drawRect(-6.0f, -3.5f, 6.0f, -1.3f, paint)
            paint.color = eBuckles[si]
            c.drawRect(-1.5f, -3.7f, 1.5f, -1.1f, paint)

            // 5. Fluttering scarf streaming upward in fall or behind on ground
            val sWave = sin(t * 12f + rider.phase) * 3.0f
            paint.style = Paint.Style.STROKE
            paint.color = eScarves[si]
            paint.strokeWidth = 2.8f
            paint.strokeCap = Paint.Cap.ROUND
            path.reset()
            path.moveTo(0f, -10.2f)
            if (!onGround) {
                path.quadTo(-dSign * 6f, -15f + sWave * 0.4f, -dSign * 10f, -21f + sWave)
            } else {
                path.quadTo(-dSign * 6.5f, -10f + sWave * 0.4f, -dSign * 12.5f, -7.5f + sWave)
            }
            c.drawPath(path, paint)

            // 6. Raised arm holding umbrella OR waving frantically while hanging/falling
            if (chuteOpen > 0.06f) {
                paint.style = Paint.Style.STROKE
                paint.color = eTunics[si]
                paint.strokeWidth = 2.8f
                c.drawLine(2.5f, -9.2f, 0f, -13.5f, paint)
                paint.style = Paint.Style.FILL
                paint.color = eBelts[si]
                c.drawCircle(0f, -13.5f, 1.7f, paint)
            } else if (panicking) {
                val wAng = sin(t * 19f + rider.phase) * 0.55f
                c.save()
                c.translate(-dSign * 5.2f, -8.5f)
                c.rotate((dSign * 2.25f + wAng) * 57.29578f)
                paint.style = Paint.Style.STROKE
                paint.color = eTunics[si]
                paint.strokeWidth = 2.8f
                c.drawLine(0f, 0f, 0f, 7.6f, paint)
                paint.style = Paint.Style.FILL
                paint.color = eBelts[si]
                c.drawCircle(0f, 7.8f, 1.8f, paint)
                c.restore()
            }

            // 7. Head, cheeks, eyes & expression
            paint.style = Paint.Style.FILL
            paint.color = eSkins[si]
            c.drawCircle(0f, -15.4f, 5.4f, paint)
            paint.color = Color.argb(122, 244, 114, 134)
            c.drawCircle(-2.6f, -14.2f, 1.1f, paint)
            c.drawCircle(2.6f, -14.2f, 1.1f, paint)
            if (rider.gogglesUp) {
                paint.color = 0xFF1E293B.toInt()
                val er = if (panicking) 1.15f else 0.9f
                c.drawCircle(-1.8f, -15.8f, er, paint)
                c.drawCircle(1.8f, -15.8f, er, paint)
            }
            if (panicking) {
                paint.style = Paint.Style.FILL
                paint.color = 0xFF7C2D12.toInt()
                c.drawCircle(0f, -13.1f, 1.35f, paint)
            } else {
                paint.style = Paint.Style.STROKE
                paint.color = 0xFF7C2D12.toInt()
                paint.strokeWidth = 0.85f
                rect.set(-1.6f, -15.4f, 1.6f, -12.2f)
                c.drawArc(rect, 22f, 136f, false, paint)
            }

            // 8. Pointed winter hat + goggles
            val pomSw = sin(t * 8f + rider.phase) * 1.6f
            paint.style = Paint.Style.FILL
            paint.color = eHats[si]
            path.reset()
            path.moveTo(-5.8f, -18.4f)
            path.lineTo(5.8f, -18.4f)
            path.quadTo(2.0f, -24.5f, -dSign * (3.2f + pomSw), -27.2f)
            path.quadTo(-3.6f, -24.2f, -5.8f, -18.4f)
            path.close()
            c.drawPath(path, paint)
            paint.color = eTrims[si]
            rect.set(-6.2f, -19.8f, 6.2f, -17.4f)
            c.drawRoundRect(rect, 1.2f, 1.2f, paint)
            c.drawCircle(-dSign * (3.2f + pomSw), -27.4f, 1.75f, paint)

            val gY = if (rider.gogglesUp) -20.2f else -15.8f
            rect.set(-4.6f, gY - 2.0f, 4.6f, gY + 1.8f)
            paint.style = Paint.Style.FILL
            paint.color = rider.goggleColor
            c.drawRoundRect(rect, 1.6f, 1.6f, paint)
            paint.style = Paint.Style.STROKE
            paint.color = 0xFF0F172A.toInt()
            paint.strokeWidth = 1.1f
            c.drawRoundRect(rect, 1.6f, 1.6f, paint)
            paint.color = if (nightF > 0.45f) Color.argb(235, 255, 229, 144) else Color.argb(217, 255, 255, 255)
            paint.strokeWidth = 0.95f
            c.drawLine(-3.1f, gY + 0.9f, -1.0f, gY - 1.2f, paint)
            c.drawLine(1.1f, gY + 0.9f, 2.8f, gY - 1.0f, paint)

            c.restore()
        }

        private fun initWeatherAtmosphere() {
            weatherClouds.clear()
            for (i in 0 until 9) {
                val layer = i % 2
                weatherClouds.add(
                    WeatherCloud(
                        x = Random.nextFloat() * 1.3f - 0.15f,
                        y = if (layer == 0) 0.04f + Random.nextFloat() * 0.14f else 0.14f + Random.nextFloat() * 0.15f,
                        w = if (layer == 0) 0.24f + Random.nextFloat() * 0.18f else 0.18f + Random.nextFloat() * 0.15f,
                        h = if (layer == 0) 0.065f + Random.nextFloat() * 0.035f else 0.045f + Random.nextFloat() * 0.03f,
                        spd = (if (layer == 0) 0.008f else 0.015f) + Random.nextFloat() * 0.008f,
                        seed = Random.nextFloat() * 100f,
                        layer = layer
                    )
                )
            }
            weatherRainDrops.clear()
        }

        private fun refreshWeatherBackground() {
            if (weatherFetching || !weatherOn || weatherCity.isEmpty()) return
            weatherFetching = true
            val lat = weatherLat
            val lon = weatherLon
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
                    val tempC = cur.optDouble("temperature_2m", weatherTempC.toDouble()).toFloat()
                    val appC = cur.optDouble("apparent_temperature", tempC.toDouble()).toFloat()
                    val code = cur.optInt("weather_code", 3)
                    val cloud = cur.optDouble("cloud_cover", 50.0).toFloat()
                    val wind = cur.optDouble("wind_speed_10m", 0.0).toFloat()
                    val isDay = cur.optInt("is_day", 1) == 1
                    val cond: String
                    val inten: Float
                    when (code) {
                        0 -> { cond = "clear"; inten = 0f }
                        1 -> { cond = "partly_cloudy"; inten = 0.25f }
                        2 -> { cond = "partly_cloudy"; inten = 0.55f }
                        3 -> { cond = "cloudy"; inten = 0.85f }
                        45, 48 -> { cond = "fog"; inten = 0.8f }
                        51, 56 -> { cond = "rain"; inten = 0.28f }
                        53, 61, 80 -> { cond = "rain"; inten = 0.48f }
                        55, 57, 63, 66, 81 -> { cond = "rain"; inten = 0.72f }
                        65, 67, 82 -> { cond = "rain"; inten = 1.0f }
                        71, 77, 85 -> { cond = "snow"; inten = 0.45f }
                        73 -> { cond = "snow"; inten = 0.72f }
                        75, 86 -> { cond = "snow"; inten = 1.0f }
                        95 -> { cond = "storm"; inten = 0.78f }
                        96, 99 -> { cond = "storm"; inten = 1.0f }
                        else -> { cond = "cloudy"; inten = 0.5f }
                    }
                    val nowMs = System.currentTimeMillis()
                    getSharedPreferences("cozy", MODE_PRIVATE).edit()
                        .putFloat("weather_temp_c", tempC)
                        .putFloat("weather_apparent_c", appC)
                        .putInt("weather_code", code)
                        .putString("weather_condition", cond)
                        .putFloat("weather_intensity", inten)
                        .putFloat("weather_cloud", cloud)
                        .putFloat("weather_wind", wind)
                        .putBoolean("weather_is_day", isDay)
                        .putString("weather_source", usedSource)
                        .putString("weather_forecast_json", dailyJson)
                        .putLong("weather_fetched_ms", nowMs)
                        .putLong("weather_stamp", nowMs)
                        .apply()
                    weatherTempC = tempC
                    weatherApparentC = appC
                    weatherCode = code
                    weatherCondition = cond
                    weatherIntensity = inten
                    weatherCloudCover = cloud
                    weatherWindKmh = wind
                    weatherIsDay = isDay
                    weatherSource = usedSource
                    weatherFetchedMs = nowMs
                    weatherLastStamp = nowMs
                    weatherForecastJson = dailyJson
                    weatherForecastDays = parseWeatherForecast(dailyJson)
                    weatherRefreshFlash = 1f
                    if (weatherApplyScene) {
                        weatherActive = true
                        weatherSuppressSnow = cond != "snow"
                        if (cond == "snow") {
                            snowOn = true
                            densityF = max(0.35f, 0.55f + inten * 1.15f)
                        }
                    }
                } catch (_: Throwable) {
                    // Keep last cached weather silently
                } finally {
                    weatherFetching = false
                }
            }.start()
        }

        private fun dismissWeatherOverlay() {
            mainUiHandler.post {
                val view = weatherOverlayView
                val wm = weatherOverlayWm
                if (view != null && wm != null) {
                    try {
                        wm.removeView(view)
                    } catch (_: Throwable) {
                        // already removed
                    }
                }
                weatherOverlayView = null
                weatherOverlayWm = null
            }
        }

        private fun showWeatherPopupOverIcons() {
            // 1. Best experience on ALL Android versions (8–15): true overlay right above home screen app icons
            if (Settings.canDrawOverlays(this@SnowWallpaperService)) {
                mainUiHandler.post {
                    dismissWeatherOverlay()
                    try {
                        val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
                        val lp = WindowManager.LayoutParams(
                            WindowManager.LayoutParams.MATCH_PARENT,
                            WindowManager.LayoutParams.MATCH_PARENT,
                            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                            PixelFormat.TRANSLUCENT
                        )
                        val popup = WeatherPopupHelper.buildPopupView(
                            context = this@SnowWallpaperService,
                            onClose = { dismissWeatherOverlay() },
                            onWeatherUpdated = {
                                loadSettings()
                                weatherRefreshFlash = 1f
                            }
                        )
                        wm.addView(popup, lp)
                        weatherOverlayView = popup
                        weatherOverlayWm = wm
                    } catch (_: Throwable) {
                        // Fallback to translucent Activity below
                        try {
                            val intent = Intent(this@SnowWallpaperService, WeatherPopupActivity::class.java)
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
                            startActivity(intent)
                        } catch (_: Throwable) {
                            weatherPopupOpen = true
                        }
                    }
                }
                return
            }
            // 2. Translucent Activity (renders over home screen icons without overlay permission)
            try {
                val intent = Intent(this@SnowWallpaperService, WeatherPopupActivity::class.java)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
                startActivity(intent)
            } catch (_: Throwable) {
                // 3. Last-resort canvas popup fallback
                weatherPopupOpen = true
                if (weatherForecastDays.isEmpty()) {
                    refreshWeatherBackground()
                }
            }
        }

        private fun updateWeather(dt: Float) {
            val targetPopup = if (weatherPopupOpen) 1f else 0f
            weatherPopupAnim += (targetPopup - weatherPopupAnim) * min(1f, dt * 11f)
            if (!weatherPopupOpen && weatherPopupAnim < 0.01f) weatherPopupAnim = 0f

            if (weatherRefreshFlash > 0f) {
                weatherRefreshFlash = max(0f, weatherRefreshFlash - dt * 0.72f)
            }

            // Real-time sync: immediately pick up updates made from MainActivity or WeatherPopupActivity
            weatherStampTimer += dt
            if (weatherStampTimer > 0.4f) {
                weatherStampTimer = 0f
                val sp = getSharedPreferences("cozy", MODE_PRIVATE)
                val stp = sp.getLong("weather_stamp", 0L)
                if (stp != 0L && stp != weatherLastStamp) {
                    loadSettings()
                    weatherRefreshFlash = 1f
                }
            }

            weatherCheckTimer += dt
            if (weatherOn && weatherCity.isNotEmpty() && weatherRefreshMin > 0 && weatherCheckTimer > 15f) {
                weatherCheckTimer = 0f
                val intervalMs = weatherRefreshMin * 60_000L
                if (weatherFetchedMs <= 0L || System.currentTimeMillis() - weatherFetchedMs >= intervalMs) {
                    refreshWeatherBackground()
                }
            }

            var targetCloud = 0f
            var targetFog = 0f
            var targetRain = 0f
            var targetStorm = 0f
            if (weatherActive) {
                val cov = weatherCloudCover / 100f
                when (weatherCondition) {
                    "clear" -> targetCloud = max(0f, cov * 0.25f)
                    "partly_cloudy" -> targetCloud = max(0.38f, cov * 0.72f)
                    "cloudy" -> targetCloud = max(0.82f, cov)
                    "fog" -> {
                        targetCloud = max(0.68f, cov)
                        targetFog = 0.92f
                    }
                    "rain" -> {
                        targetCloud = max(0.85f, cov)
                        targetRain = max(0.32f, weatherIntensity)
                        targetFog = 0.22f * weatherIntensity
                    }
                    "snow" -> {
                        targetCloud = max(0.55f, cov * 0.85f)
                        targetFog = 0.16f * weatherIntensity
                    }
                    "storm" -> {
                        targetCloud = 1.0f
                        targetRain = max(0.82f, weatherIntensity)
                        targetStorm = 1.0f
                        targetFog = 0.28f
                    }
                }
            }
            val lr = min(1f, dt * 1.4f)
            weatherCloudMix += (targetCloud - weatherCloudMix) * lr
            weatherFogMix += (targetFog - weatherFogMix) * lr
            weatherRainMix += (targetRain - weatherRainMix) * lr
            weatherStormMix += (targetStorm - weatherStormMix) * lr

            if (weatherCloudMix < 0.01f && weatherFogMix < 0.01f && weatherRainMix < 0.01f && weatherStormMix < 0.01f && weatherFlashAlpha < 0.01f) {
                return
            }

            if (weatherClouds.isEmpty()) initWeatherAtmosphere()
            val windBoost = 1f + min(2.4f, weatherWindKmh / 24f)
            for (cl in weatherClouds) {
                cl.x += cl.spd * windBoost * dt
                if (cl.x - cl.w * 0.6f > 1.15f) {
                    cl.x = -cl.w * 0.65f - 0.05f
                }
            }

            val desiredDrops = if (weatherRainMix > 0.04f) (28f + weatherRainMix * 112f).toInt() else 0
            val wf = w.toFloat()
            val hf = h.toFloat()
            while (weatherRainDrops.size < desiredDrops) {
                weatherRainDrops.add(
                    WeatherRainDrop(
                        x = Random.nextFloat() * (wf + 80f * d) - 40f * d,
                        y = Random.nextFloat() * hf,
                        len = (11f + Random.nextFloat() * 14f) * d * (0.75f + weatherRainMix * 0.45f),
                        spd = (380f + Random.nextFloat() * 210f) * d * (0.82f + weatherRainMix * 0.35f),
                        a = 0.25f + Random.nextFloat() * 0.38f
                    )
                )
            }
            if (weatherRainDrops.size > desiredDrops) {
                while (weatherRainDrops.size > desiredDrops) {
                    weatherRainDrops.removeAt(weatherRainDrops.size - 1)
                }
            }

            val windDx = (18f + weatherWindKmh * 2.2f) * d + tilt * 110f * d
            for (r in weatherRainDrops) {
                r.x += windDx * dt
                r.y += r.spd * dt
                val gy = hf - 4f * d - pileAt(r.x.coerceIn(0f, wf))
                if (r.y >= gy) {
                    if (weatherSplashes.size < 48 && Random.nextFloat() < 0.42f) {
                        weatherSplashes.add(
                            WeatherSplash(
                                x = r.x,
                                y = gy + 1f * d,
                                maxLife = 0.24f + Random.nextFloat() * 0.14f,
                                r = (3.2f + Random.nextFloat() * 3.8f) * d
                            )
                        )
                    }
                    r.x = Random.nextFloat() * (wf + 120f * d) - 60f * d
                    r.y = -20f * d - Random.nextFloat() * 60f * d
                } else if (r.x > wf + 60f * d) {
                    r.x = -40f * d
                } else if (r.x < -60f * d) {
                    r.x = wf + 40f * d
                }
            }

            for (i in weatherSplashes.size - 1 downTo 0) {
                val sp = weatherSplashes[i]
                sp.life += dt
                if (sp.life >= sp.maxLife) weatherSplashes.removeAt(i)
            }

            if (weatherStormMix > 0.35f) {
                weatherFlashTimer -= dt
                if (weatherFlashTimer <= 0f) {
                    weatherFlashAlpha = 0.45f + Random.nextFloat() * 0.35f
                    weatherFlashForkX = 0.18f + Random.nextFloat() * 0.64f
                    weatherFlashTimer = 4.2f + Random.nextFloat() * 6.5f
                }
            }
            if (weatherFlashAlpha > 0f) {
                weatherFlashAlpha = max(0f, weatherFlashAlpha - dt * 2.4f)
            }
        }

        private fun drawWeatherSky(c: Canvas) {
            if (weatherCloudMix < 0.01f && weatherFogMix < 0.01f && weatherFlashAlpha < 0.01f) return
            val wf = w.toFloat()
            val hf = h.toFloat()
            val savedFilter = paint.colorFilter
            paint.colorFilter = null

            if (weatherCloudMix > 0.02f) {
                val washA = (weatherCloudMix * (0.14f + weatherStormMix * 0.28f + nightF * 0.08f) * 255f).toInt().coerceIn(0, 220)
                paint.style = Paint.Style.FILL
                paint.color = when {
                    weatherStormMix > 0.25f -> Color.argb(washA, 18, 26, 44)
                    nightF > 0.45f -> Color.argb(washA, 30, 42, 68)
                    else -> Color.argb(washA, 148, 168, 192)
                }
                c.drawRect(0f, 0f, wf, hf * 0.65f, paint)
            }

            if (weatherFlashAlpha > 0.02f) {
                paint.style = Paint.Style.FILL
                paint.color = Color.argb((weatherFlashAlpha * 0.42f * 255f).toInt().coerceIn(0, 200), 218, 236, 255)
                c.drawRect(0f, 0f, wf, hf, paint)
                val fx = weatherFlashForkX * wf
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(1.4f, 2.2f * d)
                paint.color = Color.argb((min(1f, weatherFlashAlpha * 1.35f) * 255f).toInt().coerceIn(0, 255), 240, 249, 255)
                path.reset()
                path.moveTo(fx, hf * 0.02f)
                path.lineTo(fx - 14f * d, hf * 0.14f)
                path.lineTo(fx + 10f * d, hf * 0.22f)
                path.lineTo(fx - 8f * d, hf * 0.36f)
                c.drawPath(path, paint)
            }

            if (weatherCloudMix > 0.02f && weatherClouds.isNotEmpty()) {
                val baseR = (235f - nightF * 170f - weatherStormMix * 75f).toInt().coerceIn(24, 255)
                val baseG = (240f - nightF * 162f - weatherStormMix * 72f).toInt().coerceIn(30, 255)
                val baseB = (248f - nightF * 138f - weatherStormMix * 62f).toInt().coerceIn(46, 255)
                paint.style = Paint.Style.FILL
                for (cl in weatherClouds) {
                    val cx = cl.x * wf
                    val cy = cl.y * hf + sin(t * 0.35f + cl.seed) * 3f * d
                    val cw = cl.w * wf
                    val ch = cl.h * hf
                    val alpha = min(0.86f, weatherCloudMix * (if (cl.layer == 0) 0.56f else 0.44f) + weatherStormMix * 0.16f)
                    paint.color = Color.argb((alpha * 255f).toInt().coerceIn(0, 255), baseR, baseG, baseB)
                    rect.set(cx - cw * 0.42f, cy - ch * 0.65f, cx + cw * 0.42f, cy + ch * 0.65f)
                    c.drawOval(rect, paint)
                    rect.set(cx - cw * 0.54f, cy - ch * 0.38f, cx + cw * 0.06f, cy + ch * 0.62f)
                    c.drawOval(rect, paint)
                    rect.set(cx - cw * 0.06f, cy - ch * 0.34f, cx + cw * 0.56f, cy + ch * 0.62f)
                    c.drawOval(rect, paint)
                    rect.set(cx - cw * 0.32f, cy - ch * 0.74f, cx + cw * 0.20f, cy + ch * 0.26f)
                    c.drawOval(rect, paint)
                }
            }

            if (weatherFogMix > 0.02f) {
                val fogR = (220f - nightF * 120f).toInt().coerceIn(40, 255)
                val fogG = (230f - nightF * 114f).toInt().coerceIn(46, 255)
                val fogB = (242f - nightF * 98f).toInt().coerceIn(60, 255)
                paint.style = Paint.Style.FILL
                for (b in 0 until 3) {
                    val by = hf * (0.48f + b * 0.16f) + sin(t * 0.22f + b * 1.9f) * 14f * d
                    val bx = (((t * (0.015f + b * 0.008f) + b * 0.37f) % 1.4f) - 0.2f) * wf
                    val rad = wf * 0.55f
                    val a = (weatherFogMix * (0.24f + b * 0.05f) * 255f).toInt().coerceIn(0, 180)
                    paint.shader = RadialGradient(
                        bx, by, max(1f, rad),
                        Color.argb(a, fogR, fogG, fogB),
                        Color.argb(0, fogR, fogG, fogB),
                        Shader.TileMode.CLAMP
                    )
                    c.drawRect(0f, by - hf * 0.24f, wf, by + hf * 0.24f, paint)
                }
                paint.shader = null
            }

            paint.colorFilter = savedFilter
        }

        private fun drawWeatherRain(c: Canvas) {
            if (weatherRainMix < 0.02f && weatherSplashes.isEmpty()) return
            val savedFilter = paint.colorFilter
            paint.colorFilter = null
            paint.style = Paint.Style.STROKE
            paint.strokeCap = Paint.Cap.ROUND
            val windDx = (18f + weatherWindKmh * 2.2f) * d + tilt * 110f * d
            val slant = windDx * 0.036f * 0.9f
            if (weatherRainDrops.isNotEmpty()) {
                val rCol = if (nightF > 0.45f) 186 else 216
                val gCol = if (nightF > 0.45f) 218 else 234
                val bCol = if (nightF > 0.45f) 250 else 252
                paint.strokeWidth = max(0.85f, 1.15f * d)
                for (r in weatherRainDrops) {
                    val a = (r.a * weatherRainMix * 255f).toInt().coerceIn(0, 220)
                    paint.color = Color.argb(a, rCol, gCol, bCol)
                    c.drawLine(r.x, r.y, r.x + slant, r.y + r.len, paint)
                }
            }
            if (weatherSplashes.isNotEmpty()) {
                paint.strokeWidth = max(0.8f, 1.0f * d)
                for (sp in weatherSplashes) {
                    val p = sp.life / sp.maxLife
                    val a = ((1f - p) * 0.5f * weatherRainMix * 255f).toInt().coerceIn(0, 180)
                    val rx = sp.r * (0.4f + p * 1.1f)
                    val ry = rx * 0.34f
                    paint.color = Color.argb(a, 215, 236, 255)
                    rect.set(sp.x - rx, sp.y - ry, sp.x + rx, sp.y + ry)
                    c.drawOval(rect, paint)
                }
            }
            paint.colorFilter = savedFilter
        }

        private fun drawWeatherThermometer(c: Canvas) {
            val savedFilter = paint.colorFilter
            paint.colorFilter = null

            val tempTxt = if (weatherUnit == 1) {
                "${((weatherTempC * 9f / 5f + 32f) + 0.5f).toInt()}°F"
            } else {
                val rounded = if (weatherTempC >= 0f) (weatherTempC + 0.5f).toInt() else (weatherTempC - 0.5f).toInt()
                "${rounded}°C"
            }
            val cityLabel = if (weatherCity.length > 14) weatherCity.substring(0, 13) + "…" else weatherCity
            val sc = weatherThermoScale.coerceIn(0.5f, 1.8f)
            val sd = d * sc
            val pillH = 38f * sd
            val iconSize = 20f * sd
            val liveSuffix = if (weatherFetching) " ↻" else ""
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 13f * sd
            val tempW = paint.measureText(tempTxt)
            val suffixW = if (weatherFetching) paint.measureText(liveSuffix) else 0f
            val topRowW = tempW + 4f * sd + iconSize + suffixW
            paint.typeface = Typeface.DEFAULT
            paint.textSize = 9.5f * sd
            val cityW = paint.measureText(cityLabel)
            val pillW = 30f * sd + max(topRowW, cityW) + 12f * sd

            val padX = 12f * d
            val padTop = 36f * d
            val padBot = 12f * d
            val usableW = max(0f, w.toFloat() - padX * 2f - pillW)
            val usableH = max(0f, h.toFloat() - padTop - padBot - pillH)
            val px = padX + usableW * (weatherThermoX / 100f)
            val py = padTop + usableH * (weatherThermoY / 92f)
            thermoHitRect.set(px, py, px + pillW, py + pillH)

            val masterAlpha = ((1f - weatherThermoOpacity / 100f) * 255f).toInt().coerceIn(38, 255)
            val layerSave = c.saveLayerAlpha(px - 4f * sd, py - 4f * sd, px + pillW + 4f * sd, py + pillH + 4f * sd, masterAlpha)

            // 10 distinct thermometer themes matching Web identically
            val st = weatherThermoStyle.coerceIn(0, 9)
            val bgStart: Int
            val bgEnd: Int
            val borderCol: Int
            val borderW: Float
            val cornerR: Float
            val tempCol: Int
            val cityCol: Int
            val tubeFillCol: Int
            val tubeStrokeCol: Int
            val tickCol: Int
            val bulbStrokeCol: Int
            val fixedMerc: Int?
            var dashed = false
            when (st) {
                1 -> { // Cristal Givré
                    bgStart = Color.argb(120, 186, 230, 253); bgEnd = Color.argb(165, 30, 64, 110)
                    borderCol = Color.argb(190, 224, 242, 254); borderW = 1.4f; cornerR = 16f * sd
                    tempCol = Color.rgb(240, 249, 255); cityCol = Color.rgb(186, 230, 253)
                    tubeFillCol = Color.argb(56, 240, 249, 255); tubeStrokeCol = Color.argb(230, 224, 242, 254)
                    tickCol = Color.argb(180, 186, 230, 253); bulbStrokeCol = Color.argb(242, 240, 249, 255)
                    fixedMerc = Color.rgb(125, 211, 252)
                }
                2 -> { // Chalet en Bois
                    bgStart = Color.rgb(92, 58, 33); bgEnd = Color.rgb(59, 35, 20)
                    borderCol = Color.rgb(200, 155, 84); borderW = 1.9f; cornerR = 10f * sd
                    tempCol = Color.rgb(252, 232, 184); cityCol = Color.rgb(229, 198, 154)
                    tubeFillCol = Color.argb(42, 255, 241, 214); tubeStrokeCol = Color.rgb(230, 194, 122)
                    tickCol = Color.argb(168, 230, 194, 122); bulbStrokeCol = Color.rgb(242, 208, 138)
                    fixedMerc = Color.rgb(220, 38, 38)
                }
                3 -> { // Noël Rubis
                    bgStart = Color.argb(235, 153, 27, 27); bgEnd = Color.argb(240, 92, 16, 26)
                    borderCol = Color.argb(180, 253, 224, 71); borderW = 1.5f; cornerR = pillH * 0.5f
                    tempCol = Color.rgb(254, 243, 199); cityCol = Color.rgb(254, 202, 202)
                    tubeFillCol = Color.argb(48, 255, 245, 235); tubeStrokeCol = Color.argb(220, 253, 230, 138)
                    tickCol = Color.argb(150, 253, 230, 138); bulbStrokeCol = Color.argb(235, 254, 240, 138)
                    fixedMerc = Color.rgb(253, 224, 71)
                }
                4 -> { // Nuit Polaire
                    bgStart = Color.argb(235, 15, 23, 52); bgEnd = Color.argb(235, 28, 18, 56)
                    borderCol = Color.argb(175, 56, 189, 248); borderW = 1.4f; cornerR = 14f * sd
                    tempCol = Color.rgb(125, 211, 252); cityCol = Color.rgb(196, 181, 253)
                    tubeFillCol = Color.argb(46, 148, 163, 224); tubeStrokeCol = Color.argb(215, 125, 211, 252)
                    tickCol = Color.argb(150, 167, 139, 250); bulbStrokeCol = Color.argb(235, 186, 230, 253)
                    fixedMerc = Color.rgb(56, 189, 248)
                }
                5 -> { // Cuivre Alpin
                    bgStart = Color.argb(235, 94, 48, 30); bgEnd = Color.argb(240, 56, 26, 18)
                    borderCol = Color.argb(190, 244, 162, 97); borderW = 1.5f; cornerR = 12f * sd
                    tempCol = Color.rgb(254, 215, 170); cityCol = Color.rgb(232, 184, 150)
                    tubeFillCol = Color.argb(38, 255, 237, 213); tubeStrokeCol = Color.argb(218, 251, 191, 136)
                    tickCol = Color.argb(145, 251, 191, 136); bulbStrokeCol = Color.argb(235, 253, 215, 170)
                    fixedMerc = Color.rgb(251, 146, 60)
                }
                6 -> { // Minimaliste Neige
                    bgStart = Color.argb(230, 255, 255, 255); bgEnd = Color.argb(224, 226, 238, 248)
                    borderCol = Color.argb(125, 148, 163, 184); borderW = 1.3f; cornerR = pillH * 0.5f
                    tempCol = Color.rgb(15, 23, 42); cityCol = Color.rgb(71, 85, 105)
                    tubeFillCol = Color.argb(28, 15, 23, 42); tubeStrokeCol = Color.argb(170, 51, 65, 85)
                    tickCol = Color.argb(130, 71, 85, 105); bulbStrokeCol = Color.argb(190, 30, 41, 59)
                    fixedMerc = null
                }
                7 -> { // Sucre d'Orge
                    bgStart = Color.argb(240, 255, 248, 246); bgEnd = Color.argb(235, 254, 226, 226)
                    borderCol = Color.rgb(220, 38, 38); borderW = 2.0f; cornerR = pillH * 0.5f
                    tempCol = Color.rgb(153, 27, 27); cityCol = Color.rgb(127, 29, 29)
                    tubeFillCol = Color.argb(32, 220, 38, 38); tubeStrokeCol = Color.rgb(185, 28, 28)
                    tickCol = Color.argb(145, 185, 28, 28); bulbStrokeCol = Color.rgb(153, 27, 27)
                    fixedMerc = Color.rgb(239, 68, 68)
                    dashed = true
                }
                8 -> { // Laiton Rétro
                    bgStart = Color.rgb(245, 236, 215); bgEnd = Color.rgb(227, 210, 174)
                    borderCol = Color.rgb(154, 123, 62); borderW = 1.9f; cornerR = 9f * sd
                    tempCol = Color.rgb(59, 40, 16); cityCol = Color.rgb(107, 79, 43)
                    tubeFillCol = Color.argb(32, 92, 64, 30); tubeStrokeCol = Color.rgb(120, 90, 38)
                    tickCol = Color.argb(150, 107, 79, 43); bulbStrokeCol = Color.rgb(92, 67, 27)
                    fixedMerc = Color.rgb(180, 83, 9)
                }
                9 -> { // Aurore Boréale
                    bgStart = Color.argb(226, 14, 58, 56); bgEnd = Color.argb(226, 76, 29, 94)
                    borderCol = Color.argb(185, 52, 245, 184); borderW = 1.5f; cornerR = 17f * sd
                    tempCol = Color.rgb(110, 231, 183); cityCol = Color.rgb(245, 208, 254)
                    tubeFillCol = Color.argb(42, 167, 243, 208); tubeStrokeCol = Color.argb(225, 94, 234, 212)
                    tickCol = Color.argb(155, 196, 181, 253); bulbStrokeCol = Color.argb(242, 110, 231, 183)
                    fixedMerc = Color.rgb(52, 245, 184)
                }
                else -> { // 0: Sapin & Or
                    bgStart = Color.argb(220, 16, 46, 38); bgEnd = Color.argb(230, 10, 28, 28)
                    borderCol = Color.argb(122, 255, 217, 125); borderW = 1.3f; cornerR = pillH * 0.5f
                    tempCol = Color.rgb(255, 227, 154); cityCol = Color.rgb(203, 224, 216)
                    tubeFillCol = Color.argb(42, 226, 232, 240); tubeStrokeCol = Color.argb(198, 255, 244, 214)
                    tickCol = Color.argb(122, 255, 244, 214); bulbStrokeCol = Color.argb(214, 255, 244, 214)
                    fixedMerc = null
                }
            }

            paint.style = Paint.Style.FILL
            paint.shader = LinearGradient(px, py, px + pillW, py + pillH, bgStart, bgEnd, Shader.TileMode.CLAMP)
            rect.set(px, py, px + pillW, py + pillH)
            c.drawRoundRect(rect, cornerR, cornerR, paint)
            paint.shader = null

            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(1f, borderW * sd)
            paint.color = borderCol
            if (dashed) {
                paint.pathEffect = DashPathEffect(floatArrayOf(5f * sd, 4f * sd), 0f)
            }
            c.drawRoundRect(rect, cornerR, cornerR, paint)
            if (dashed) {
                paint.pathEffect = null
            }

            // Miniature glass thermometer with dynamic mercury level
            val tx = px + 14f * sd
            val tubeTop = py + 7f * sd
            val tubeBot = py + 23f * sd
            val fillPct = ((weatherTempC + 15f) / 50f * 0.74f + 0.18f).coerceIn(0.18f, 0.92f)
            val mercury = fixedMerc ?: when {
                weatherTempC <= -2f -> Color.rgb(96, 165, 250)
                weatherTempC <= 6f -> Color.rgb(56, 189, 248)
                weatherTempC <= 14f -> Color.rgb(52, 211, 153)
                weatherTempC <= 22f -> Color.rgb(251, 191, 36)
                else -> Color.rgb(251, 113, 133)
            }
            paint.style = Paint.Style.FILL
            paint.color = tubeFillCol
            rect.set(tx - 2.6f * sd, tubeTop, tx + 2.6f * sd, tubeBot + 2f * sd)
            c.drawRoundRect(rect, 2.6f * sd, 2.6f * sd, paint)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(0.8f, 1.0f * sd)
            paint.color = tubeStrokeCol
            c.drawRoundRect(rect, 2.6f * sd, 2.6f * sd, paint)

            // Graduation ticks
            paint.color = tickCol
            paint.strokeWidth = max(0.7f, 0.85f * sd)
            c.drawLine(tx + 3.6f * sd, tubeTop + 3.5f * sd, tx + 5.2f * sd, tubeTop + 3.5f * sd, paint)
            c.drawLine(tx + 3.6f * sd, tubeTop + 7.5f * sd, tx + 4.9f * sd, tubeTop + 7.5f * sd, paint)
            c.drawLine(tx + 3.6f * sd, tubeTop + 11.5f * sd, tx + 5.2f * sd, tubeTop + 11.5f * sd, paint)

            val fy = tubeBot - fillPct * (tubeBot - tubeTop)
            paint.style = Paint.Style.FILL
            paint.color = mercury
            rect.set(tx - 1.4f * sd, fy, tx + 1.4f * sd, tubeBot + 2f * sd)
            c.drawRoundRect(rect, 1.4f * sd, 1.4f * sd, paint)
            c.drawCircle(tx, tubeBot + 3.2f * sd, 4.1f * sd, paint)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(0.8f, 1.0f * sd)
            paint.color = bulbStrokeCol
            c.drawCircle(tx, tubeBot + 3.2f * sd, 4.1f * sd, paint)

            // Temperature + animated weather icon + live refresh indicator + city text
            val textX = px + 26f * sd
            paint.textAlign = Paint.Align.LEFT
            paint.style = Paint.Style.FILL
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 13f * sd
            paint.color = tempCol
            c.drawText(tempTxt, textX, py + 17.5f * sd, paint)
            val iconCx = textX + tempW + 4f * sd + iconSize * 0.5f
            val iconCy = py + 13.5f * sd
            WeatherPopupHelper.drawAnimatedIcon(
                c = c,
                cx = iconCx,
                cy = iconCy,
                sizePx = iconSize,
                cond = weatherCondition,
                isDay = weatherIsDay,
                windKmh = weatherWindKmh,
                timeSec = t,
                paint = paint,
                path = path,
                rect = rect
            )
            if (weatherFetching) {
                paint.style = Paint.Style.FILL
                paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                paint.textSize = 13f * sd
                paint.color = tempCol
                c.drawText(liveSuffix, textX + tempW + 4f * sd + iconSize, py + 17.5f * sd, paint)
            }

            paint.typeface = Typeface.DEFAULT
            paint.textSize = 9.5f * sd
            paint.color = cityCol
            c.drawText(cityLabel, textX, py + 29.5f * sd, paint)

            // Brief golden halo pulse confirming real-time refresh took effect
            if (weatherRefreshFlash > 0.02f) {
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = max(1.5f, 2.6f * sd)
                paint.color = Color.argb((weatherRefreshFlash * 220f).toInt().coerceIn(0, 220), 255, 217, 125)
                rect.set(px - 1f * sd, py - 1f * sd, px + pillW + 1f * sd, py + pillH + 1f * sd)
                c.drawRoundRect(rect, cornerR, cornerR, paint)
            }

            c.restoreToCount(layerSave)
            paint.colorFilter = savedFilter
        }

        private fun weatherConditionFor(code: Int): String = when (code) {
            0 -> "clear"
            1, 2 -> "partly_cloudy"
            3 -> "cloudy"
            45, 48 -> "fog"
            51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82 -> "rain"
            71, 73, 75, 77, 85, 86 -> "snow"
            95, 96, 99 -> "storm"
            else -> "cloudy"
        }

        private fun weatherLabelFor(code: Int): String = when (code) {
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

        private fun weatherEmojiFor(cond: String, isDay: Boolean): String = when (cond) {
            "clear" -> if (isDay) "☀️" else "🌙"
            "partly_cloudy" -> if (isDay) "⛅" else "☁️"
            "cloudy" -> "☁️"
            "fog" -> "🌫️"
            "rain" -> "🌧️"
            "snow" -> "❄️"
            "storm" -> "⛈️"
            else -> "☁️"
        }

        private fun formatWeatherTemp(tempC: Float): String {
            return if (weatherUnit == 1) {
                val f = tempC * 9f / 5f + 32f
                val r = if (f >= 0f) (f + 0.5f).toInt() else (f - 0.5f).toInt()
                "${r}°F"
            } else {
                val r = if (tempC >= 0f) (tempC + 0.5f).toInt() else (tempC - 0.5f).toInt()
                "${r}°C"
            }
        }

        private fun formatForecastDayLabel(dateIso: String, idx: Int): String {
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

        private fun parseWeatherForecast(jsonStr: String): List<WeatherForecastDay> {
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
                val out = ArrayList<WeatherForecastDay>(count)
                for (i in 0 until count) {
                    val dt = times.optString(i, "")
                    val cCode = codes?.optInt(i, weatherCode) ?: weatherCode
                    val tMin = mins?.optDouble(i, weatherTempC.toDouble())?.toFloat() ?: weatherTempC
                    val tMax = maxs?.optDouble(i, weatherTempC.toDouble())?.toFloat() ?: weatherTempC
                    val prob = (probs?.optInt(i, 0) ?: 0).coerceIn(0, 100)
                    val sumMm = if (sums != null && !sums.isNull(i)) sums.optDouble(i, -1.0).toFloat() else -1f
                    val wMax = if (winds != null && !winds.isNull(i)) winds.optDouble(i, 0.0).toFloat() else 0f
                    out.add(WeatherForecastDay(dt, cCode, weatherConditionFor(cCode), tMin, tMax, prob, sumMm, wMax))
                }
                out
            } catch (_: Throwable) {
                emptyList()
            }
        }

        private fun drawWeatherForecastPopup(c: Canvas) {
            val anim = weatherPopupAnim.coerceIn(0f, 1f)
            if (anim <= 0.01f) return
            val savedFilter = paint.colorFilter
            paint.colorFilter = null

            val wf = w.toFloat()
            val hf = h.toFloat()

            // Subtle dark backdrop scrim (tapping anywhere here closes the popup)
            paint.style = Paint.Style.FILL
            paint.shader = null
            paint.color = Color.argb((anim * 98f).toInt().coerceIn(0, 120), 0, 0, 0)
            c.drawRect(0f, 0f, wf, hf, paint)

            val st = weatherThermoStyle.coerceIn(0, 9)
            val isLight = st == 6 || st == 7 || st == 8
            val bgStart: Int
            val bgEnd: Int
            val borderCol: Int
            val borderW: Float
            val tempCol: Int
            val cityCol: Int
            var dashed = false
            when (st) {
                1 -> { bgStart = Color.argb(232, 140, 200, 240); bgEnd = Color.argb(242, 26, 58, 104); borderCol = Color.rgb(224, 242, 254); borderW = 1.5f; tempCol = Color.rgb(240, 249, 255); cityCol = Color.rgb(186, 230, 253) }
                2 -> { bgStart = Color.rgb(92, 58, 33); bgEnd = Color.rgb(59, 35, 20); borderCol = Color.rgb(200, 155, 84); borderW = 2.0f; tempCol = Color.rgb(252, 232, 184); cityCol = Color.rgb(229, 198, 154) }
                3 -> { bgStart = Color.argb(246, 153, 27, 27); bgEnd = Color.argb(248, 92, 16, 26); borderCol = Color.rgb(253, 224, 71); borderW = 1.6f; tempCol = Color.rgb(254, 243, 199); cityCol = Color.rgb(254, 202, 202) }
                4 -> { bgStart = Color.argb(246, 15, 23, 52); bgEnd = Color.argb(246, 28, 18, 56); borderCol = Color.rgb(56, 189, 248); borderW = 1.5f; tempCol = Color.rgb(125, 211, 252); cityCol = Color.rgb(196, 181, 253) }
                5 -> { bgStart = Color.argb(246, 94, 48, 30); bgEnd = Color.argb(248, 56, 26, 18); borderCol = Color.rgb(244, 162, 97); borderW = 1.6f; tempCol = Color.rgb(254, 215, 170); cityCol = Color.rgb(232, 184, 150) }
                6 -> { bgStart = Color.argb(246, 255, 255, 255); bgEnd = Color.argb(244, 226, 238, 248); borderCol = Color.rgb(148, 163, 184); borderW = 1.4f; tempCol = Color.rgb(15, 23, 42); cityCol = Color.rgb(71, 85, 105) }
                7 -> { bgStart = Color.argb(248, 255, 248, 246); bgEnd = Color.argb(246, 254, 226, 226); borderCol = Color.rgb(220, 38, 38); borderW = 2.2f; tempCol = Color.rgb(153, 27, 27); cityCol = Color.rgb(127, 29, 29); dashed = true }
                8 -> { bgStart = Color.rgb(245, 236, 215); bgEnd = Color.rgb(227, 210, 174); borderCol = Color.rgb(154, 123, 62); borderW = 2.0f; tempCol = Color.rgb(59, 40, 16); cityCol = Color.rgb(107, 79, 43) }
                9 -> { bgStart = Color.argb(244, 14, 58, 56); bgEnd = Color.argb(244, 76, 29, 94); borderCol = Color.rgb(52, 245, 184); borderW = 1.6f; tempCol = Color.rgb(110, 231, 183); cityCol = Color.rgb(245, 208, 254) }
                else -> { bgStart = Color.argb(244, 16, 46, 38); bgEnd = Color.argb(246, 10, 28, 28); borderCol = Color.argb(165, 255, 217, 125); borderW = 1.5f; tempCol = Color.rgb(255, 227, 154); cityCol = Color.rgb(203, 224, 216) }
            }

            val days = weatherForecastDays
            val cardW = min(wf - 28f * d, 336f * d)
            val headerH = 60f * d
            val snapH = 40f * d
            val rowH = 44f * d
            val listTopPad = 24f * d
            val listBotPad = 14f * d
            val bodyH = if (days.isEmpty()) 58f * d else days.size * rowH
            val cardH = headerH + snapH + listTopPad + bodyH + listBotPad
            val left = (wf - cardW) * 0.5f
            val top = (hf - cardH) * 0.5f
            weatherPopupRect.set(left, top, left + cardW, top + cardH)

            val popSave = c.saveLayerAlpha(left - 12f * d, top - 12f * d, left + cardW + 12f * d, top + cardH + 12f * d, (anim * 255f).toInt().coerceIn(0, 255))
            val sc = 0.92f + 0.08f * anim
            c.translate(left + cardW * 0.5f, top + cardH * 0.5f)
            c.scale(sc, sc)
            c.translate(-(left + cardW * 0.5f), -(top + cardH * 0.5f))

            val subtleCol = if (isLight) Color.argb(18, 15, 23, 42) else Color.argb(24, 255, 255, 255)
            val dividerCol = if (isLight) Color.argb(32, 15, 23, 42) else Color.argb(34, 255, 255, 255)
            val trackCol = if (isLight) Color.argb(36, 15, 23, 42) else Color.argb(44, 255, 255, 255)
            val badgeBg = if (isLight) Color.argb(38, 2, 132, 199) else Color.argb(50, 56, 189, 248)
            val badgeTxt = if (isLight) Color.rgb(3, 105, 161) else Color.rgb(125, 211, 252)

            // Card background
            rect.set(left, top, left + cardW, top + cardH)
            paint.style = Paint.Style.FILL
            paint.shader = LinearGradient(left, top, left + cardW, top + cardH, bgStart, bgEnd, Shader.TileMode.CLAMP)
            c.drawRoundRect(rect, 22f * d, 22f * d, paint)
            paint.shader = null

            // Card border
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(1.2f, borderW * d)
            paint.color = borderCol
            if (dashed) {
                paint.pathEffect = DashPathEffect(floatArrayOf(6f * d, 4.5f * d), 0f)
            }
            c.drawRoundRect(rect, 22f * d, 22f * d, paint)
            if (dashed) paint.pathEffect = null

            // Header: animated weather icon + city + condition + refresh button
            WeatherPopupHelper.drawAnimatedIcon(
                c = c,
                cx = left + 34f * d,
                cy = top + 30f * d,
                sizePx = 36f * d,
                cond = weatherCondition,
                isDay = weatherIsDay,
                windKmh = weatherWindKmh,
                timeSec = t,
                paint = paint,
                path = path,
                rect = rect
            )
            val cityDisp = if (weatherCity.length > 17) weatherCity.substring(0, 16) + "…" else weatherCity
            paint.textAlign = Paint.Align.LEFT
            paint.style = Paint.Style.FILL
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 16.5f * d
            paint.color = tempCol
            c.drawText(cityDisp, left + 58f * d, top + 28f * d, paint)

            val cal = Calendar.getInstance()
            cal.timeInMillis = weatherFetchedMs
            val hh = cal.get(Calendar.HOUR_OF_DAY).toString().padStart(2, '0')
            val mm = cal.get(Calendar.MINUTE).toString().padStart(2, '0')
            paint.typeface = Typeface.DEFAULT
            paint.textSize = 11.2f * d
            paint.color = cityCol
            c.drawText("${weatherLabelFor(weatherCode)} · $hh:$mm · $weatherSource", left + 58f * d, top + 46f * d, paint)

            // Refresh circle button
            val rbR = 15f * d
            val rbCx = left + cardW - 30f * d
            val rbCy = top + 30f * d
            weatherPopupRefreshRect.set(rbCx - rbR, rbCy - rbR, rbCx + rbR, rbCy + rbR)
            paint.style = Paint.Style.FILL
            paint.color = subtleCol
            c.drawCircle(rbCx, rbCy, rbR, paint)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = max(1f, 1.1f * d)
            paint.color = dividerCol
            c.drawCircle(rbCx, rbCy, rbR, paint)
            paint.style = Paint.Style.FILL
            paint.textAlign = Paint.Align.CENTER
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 15f * d
            paint.color = tempCol
            c.drawText(if (weatherFetching) "…" else "↻", rbCx, rbCy + 5.5f * d, paint)

            // Snapshot bar (current temp, feels-like, wind)
            val snapTop = top + headerH
            paint.style = Paint.Style.FILL
            paint.color = subtleCol
            c.drawRect(left + 1.5f * d, snapTop, left + cardW - 1.5f * d, snapTop + snapH, paint)
            paint.color = dividerCol
            paint.strokeWidth = max(0.8f, 1f * d)
            c.drawLine(left + 1.5f * d, snapTop, left + cardW - 1.5f * d, snapTop, paint)

            paint.textAlign = Paint.Align.LEFT
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 18.5f * d
            paint.color = tempCol
            c.drawText(formatWeatherTemp(weatherTempC), left + 18f * d, snapTop + 26.5f * d, paint)

            val windInt = (weatherWindKmh + 0.5f).toInt()
            paint.textAlign = Paint.Align.RIGHT
            paint.typeface = Typeface.DEFAULT
            paint.textSize = 11.2f * d
            paint.color = cityCol
            c.drawText("Ressenti ${formatWeatherTemp(weatherApparentC)}  ·  💨 ${windInt} km/h", left + cardW - 18f * d, snapTop + 24f * d, paint)

            // Section label
            val secY = snapTop + snapH + 17f * d
            paint.textAlign = Paint.Align.LEFT
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            paint.textSize = 9.5f * d
            paint.color = cityCol
            c.drawText("PRÉVISIONS SUR 4 JOURS", left + 18f * d, secY, paint)

            val listY = snapTop + snapH + listTopPad
            if (days.isEmpty()) {
                paint.textAlign = Paint.Align.CENTER
                paint.typeface = Typeface.DEFAULT
                paint.textSize = 11.8f * d
                paint.color = cityCol
                val msg = if (weatherFetching) "Chargement des prévisions..." else "Appuie sur ↻ pour charger les 4 jours."
                c.drawText(msg, left + cardW * 0.5f, listY + 34f * d, paint)
            } else {
                var allMin = days[0].tempMin
                var allMax = days[0].tempMax
                for (day in days) {
                    if (day.tempMin < allMin) allMin = day.tempMin
                    if (day.tempMax > allMax) allMax = day.tempMax
                }
                val span = max(1f, allMax - allMin)
                val padIn = 14f * d
                for (i in days.indices) {
                    val day = days[i]
                    val ry = listY + i * rowH
                    if (i == 0) {
                        rect.set(left + padIn, ry + 2f * d, left + cardW - padIn, ry + rowH - 2f * d)
                        paint.style = Paint.Style.FILL
                        paint.color = subtleCol
                        c.drawRoundRect(rect, 11f * d, 11f * d, paint)
                        paint.style = Paint.Style.STROKE
                        paint.strokeWidth = max(0.8f, 1f * d)
                        paint.color = dividerCol
                        c.drawRoundRect(rect, 11f * d, 11f * d, paint)
                    }

                    // Day name & short label
                    val textLeft = left + padIn + 10f * d
                    paint.style = Paint.Style.FILL
                    paint.textAlign = Paint.Align.LEFT
                    paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                    paint.textSize = 12f * d
                    paint.color = tempCol
                    c.drawText(formatForecastDayLabel(day.date, i), textLeft, ry + 19f * d, paint)

                    paint.typeface = Typeface.DEFAULT
                    paint.textSize = 9.5f * d
                    paint.color = cityCol
                    c.drawText(weatherLabelFor(day.code), textLeft, ry + 32f * d, paint)

                    // Animated weather icon
                    val emojiX = left + padIn + 96f * d
                    WeatherPopupHelper.drawAnimatedIcon(
                        c = c,
                        cx = emojiX,
                        cy = ry + rowH * 0.5f,
                        sizePx = 24f * d,
                        cond = day.cond,
                        isDay = true,
                        windKmh = day.windMax,
                        timeSec = t,
                        paint = paint,
                        path = path,
                        rect = rect
                    )

                    // Rain/snow badge (Météo-France mm accumulation or fallback %)
                    paint.style = Paint.Style.FILL
                    paint.textAlign = Paint.Align.CENTER
                    if (day.precipSumMm >= 0.1f) {
                        val bx = left + padIn + 128f * d
                        val tenths = (day.precipSumMm * 10f + 0.5f).toInt()
                        val mmTxt = "${tenths / 10},${tenths % 10}mm"
                        rect.set(bx - 19f * d, ry + 14.5f * d, bx + 19f * d, ry + 29.5f * d)
                        paint.color = badgeBg
                        c.drawRoundRect(rect, 8f * d, 8f * d, paint)
                        paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                        paint.textSize = 8.4f * d
                        paint.color = badgeTxt
                        c.drawText(mmTxt, bx, ry + 25f * d, paint)
                    } else if (day.precipProb >= 10) {
                        val bx = left + padIn + 128f * d
                        rect.set(bx - 16f * d, ry + 14.5f * d, bx + 16f * d, ry + 29.5f * d)
                        paint.color = badgeBg
                        c.drawRoundRect(rect, 8f * d, 8f * d, paint)
                        paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                        paint.textSize = 9.2f * d
                        paint.color = badgeTxt
                        c.drawText("${day.precipProb}%", bx, ry + 25f * d, paint)
                    }

                    // Min temp, range bar, max temp
                    val barRight = left + cardW - padIn - 38f * d
                    val barLeft = left + cardW - padIn - 102f * d
                    val barW = max(36f * d, barRight - barLeft)
                    val barY = ry + rowH * 0.5f - 3f * d
                    val barH = 6f * d

                    paint.textAlign = Paint.Align.RIGHT
                    paint.typeface = Typeface.DEFAULT
                    paint.textSize = 11f * d
                    paint.color = cityCol
                    c.drawText(formatWeatherTemp(day.tempMin), barLeft - 6f * d, ry + 26f * d, paint)

                    rect.set(barLeft, barY, barLeft + barW, barY + barH)
                    paint.color = trackCol
                    c.drawRoundRect(rect, barH * 0.5f, barH * 0.5f, paint)

                    val fStart = ((day.tempMin - allMin) / span).coerceIn(0f, 0.88f)
                    val fWidth = max(0.14f, ((day.tempMax - day.tempMin) / span).coerceAtMost(1f - fStart))
                    val fx0 = barLeft + barW * fStart
                    val fx1 = barLeft + barW * (fStart + fWidth)
                    val avg = (day.tempMin + day.tempMax) * 0.5f
                    val colA: Int
                    val colB: Int
                    when {
                        avg <= 0f -> { colA = Color.rgb(96, 165, 250); colB = Color.rgb(56, 189, 248) }
                        avg <= 10f -> { colA = Color.rgb(56, 189, 248); colB = Color.rgb(52, 211, 153) }
                        avg <= 20f -> { colA = Color.rgb(52, 211, 153); colB = Color.rgb(251, 191, 36) }
                        else -> { colA = Color.rgb(251, 191, 36); colB = Color.rgb(251, 113, 133) }
                    }
                    rect.set(fx0, barY, fx1, barY + barH)
                    paint.shader = LinearGradient(fx0, barY, fx1, barY, colA, colB, Shader.TileMode.CLAMP)
                    c.drawRoundRect(rect, barH * 0.5f, barH * 0.5f, paint)
                    paint.shader = null

                    paint.textAlign = Paint.Align.LEFT
                    paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                    paint.textSize = 11f * d
                    paint.color = tempCol
                    c.drawText(formatWeatherTemp(day.tempMax), barRight + 6f * d, ry + 26f * d, paint)
                }
            }

            c.restoreToCount(popSave)
            paint.colorFilter = savedFilter
        }
    }
}

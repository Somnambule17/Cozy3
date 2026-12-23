/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { SettingsPanel } from './components/SettingsPanel';
import { WeatherForecastPopup } from './components/WeatherForecastPopup';
import { WeatherThermometer } from './components/WeatherThermometer';
import { SnowEngine } from './engine/SnowEngine';
import {
  fetchCurrentWeather,
  formatTemperature,
  getWeatherLabel,
} from './engine/WeatherService';
import { CozySettings, CozyTriggers, DEFAULT_SETTINGS } from './types/cozy';

const STORAGE_KEY = 'cozy_neige_settings_v2';

function loadInitialSettings(): CozySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<CozySettings>;
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    merged.stalactite_style = Math.max(0, Math.min(5, Math.floor(Number(merged.stalactite_style) || 0)));
    merged.bell_style = Math.max(0, Math.min(14, Math.floor(Number(merged.bell_style) || 0)));
    merged.bell_x = Math.max(0, Math.min(100, Number(merged.bell_x ?? DEFAULT_SETTINGS.bell_x) || 0));
    merged.bell_y = Math.max(0, Math.min(90, Number(merged.bell_y ?? DEFAULT_SETTINGS.bell_y) || 0));
    merged.bell_cord = Math.max(0, Math.min(100, Number(merged.bell_cord ?? DEFAULT_SETTINGS.bell_cord) || 0));
    merged.aurora_on = Boolean(merged.aurora_on ?? DEFAULT_SETTINGS.aurora_on);
    merged.aurora_color = Math.max(0, Math.min(9, Math.floor(Number(merged.aurora_color ?? DEFAULT_SETTINGS.aurora_color) || 0)));
    merged.snow_realistic = Boolean(merged.snow_realistic ?? DEFAULT_SETTINGS.snow_realistic);
    merged.snowman_front = Boolean(merged.snowman_front);
    merged.snowman_style = Math.max(0, Math.min(9, Math.floor(Number(merged.snowman_style) || 0)));
    merged.snowman_respawn = Math.max(0, Math.min(10, Math.floor(Number(merged.snowman_respawn ?? DEFAULT_SETTINGS.snowman_respawn) || 0)));
    merged.elf_style = Math.max(0, Math.min(9, Math.floor(Number(merged.elf_style) || 0)));
    merged.elf_random_style = Boolean(merged.elf_random_style ?? DEFAULT_SETTINGS.elf_random_style);
    merged.elf_mode = Math.max(0, Math.min(7, Math.floor(Number(merged.elf_mode ?? DEFAULT_SETTINGS.elf_mode) || 0)));
    merged.elf_count = Math.max(0, Math.min(6, Math.floor(Number(merged.elf_count ?? DEFAULT_SETTINGS.elf_count) || 0)));
    merged.elf_respawn = Math.max(0, Math.min(11, Math.floor(Number(merged.elf_respawn ?? DEFAULT_SETTINGS.elf_respawn) || 0)));
    merged.bell_sound_on = Boolean(merged.bell_sound_on ?? DEFAULT_SETTINGS.bell_sound_on);
    merged.bell_sound = Math.max(0, Math.min(17, Math.floor(Number(merged.bell_sound) || 0)));
    merged.vib_bell_on = Boolean(merged.vib_bell_on ?? DEFAULT_SETTINGS.vib_bell_on);
    merged.vib_firework_on = Boolean(merged.vib_firework_on ?? DEFAULT_SETTINGS.vib_firework_on);
    merged.vib_duration = Math.max(0, Math.min(100, Math.floor(Number(merged.vib_duration ?? DEFAULT_SETTINGS.vib_duration) || 0)));
    merged.weather_on = Boolean(merged.weather_on ?? DEFAULT_SETTINGS.weather_on);
    merged.weather_apply_scene = Boolean(merged.weather_apply_scene ?? DEFAULT_SETTINGS.weather_apply_scene);
    merged.weather_thermo_on = Boolean(merged.weather_thermo_on ?? DEFAULT_SETTINGS.weather_thermo_on);
    merged.weather_thermo_style = Math.max(0, Math.min(9, Math.floor(Number(merged.weather_thermo_style ?? DEFAULT_SETTINGS.weather_thermo_style) || 0)));
    merged.weather_thermo_x = Math.max(0, Math.min(100, Number(merged.weather_thermo_x ?? DEFAULT_SETTINGS.weather_thermo_x) || 0));
    merged.weather_thermo_y = Math.max(0, Math.min(92, Number(merged.weather_thermo_y ?? DEFAULT_SETTINGS.weather_thermo_y) || 0));
    merged.weather_thermo_scale = Math.max(50, Math.min(180, Number(merged.weather_thermo_scale ?? DEFAULT_SETTINGS.weather_thermo_scale) || 100));
    merged.weather_thermo_opacity = Math.max(0, Math.min(85, Number(merged.weather_thermo_opacity ?? DEFAULT_SETTINGS.weather_thermo_opacity) || 0));
    merged.weather_unit = merged.weather_unit === 1 ? 1 : 0;
    const allowedRefresh = [0, 15, 30, 60, 120, 360];
    merged.weather_refresh_min = allowedRefresh.includes(Number(merged.weather_refresh_min))
      ? Number(merged.weather_refresh_min)
      : DEFAULT_SETTINGS.weather_refresh_min;
    merged.weather_country_code = typeof merged.weather_country_code === 'string' ? merged.weather_country_code : DEFAULT_SETTINGS.weather_country_code;
    merged.weather_dept = typeof merged.weather_dept === 'string' ? merged.weather_dept : '';
    merged.weather_city = typeof merged.weather_city === 'string' ? merged.weather_city : '';
    merged.weather_region = typeof merged.weather_region === 'string' ? merged.weather_region : '';
    merged.weather_country = typeof merged.weather_country === 'string' ? merged.weather_country : '';
    merged.weather_lat = typeof merged.weather_lat === 'number' && Number.isFinite(merged.weather_lat) ? merged.weather_lat : null;
    merged.weather_lon = typeof merged.weather_lon === 'number' && Number.isFinite(merged.weather_lon) ? merged.weather_lon : null;
    merged.chairlift_vehicle = Math.max(0, Math.min(2, Math.floor(Number(merged.chairlift_vehicle ?? DEFAULT_SETTINGS.chairlift_vehicle) || 0)));
    merged.chairlift_height = Math.max(10, Math.min(65, Math.round(Number(merged.chairlift_height ?? DEFAULT_SETTINGS.chairlift_height) || 15)));
    merged.chairlift_size = Math.max(60, Math.min(160, Math.round(Number(merged.chairlift_size ?? DEFAULT_SETTINGS.chairlift_size) || 100)));
    merged.chairlift_snowboard_pct = Math.max(0, Math.min(100, Math.round(Number(merged.chairlift_snowboard_pct ?? DEFAULT_SETTINGS.chairlift_snowboard_pct) || 42)));
    merged.event_mode = Math.max(0, Math.min(4, Math.floor(Number(merged.event_mode ?? DEFAULT_SETTINGS.event_mode) || 0)));
    merged.event_auto_nye = Boolean(merged.event_auto_nye ?? DEFAULT_SETTINGS.event_auto_nye);
    merged.battery_saver_mode = Math.max(0, Math.min(2, Math.floor(Number(merged.battery_saver_mode ?? DEFAULT_SETTINGS.battery_saver_mode) || 0)));
    merged.battery_saver_threshold = Math.max(10, Math.min(50, Math.round(Number(merged.battery_saver_threshold ?? DEFAULT_SETTINGS.battery_saver_threshold) || 20)));
    if (!Array.isArray(merged.stars_colors) || merged.stars_colors.length === 0) {
      merged.stars_colors = [...DEFAULT_SETTINGS.stars_colors];
    }
    if (!Array.isArray(merged.ledge_disabled)) {
      merged.ledge_disabled = [];
    }
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export default function App() {
  const [settings, setSettings] = useState<CozySettings>(loadInitialSettings);
  const [triggers, setTriggers] = useState<CozyTriggers>({
    call_plow: 0,
    call_santa: 0,
    call_elves: 0,
    call_shake: 0,
    call_nye_show: 0,
  });
  const [batteryStatus, setBatteryStatus] = useState<{
    supported: boolean;
    levelPct: number | null;
    charging: boolean;
  }>({ supported: false, levelPct: null, charging: false });
  const batterySaverRef = useRef(false);
  const effectiveBatterySaver =
    settings.battery_saver_mode === 1 ||
    (settings.battery_saver_mode === 0 &&
      batteryStatus.supported &&
      !batteryStatus.charging &&
      batteryStatus.levelPct !== null &&
      batteryStatus.levelPct <= settings.battery_saver_threshold);
  batterySaverRef.current = effectiveBatterySaver;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [thermoPreviewActive, setThermoPreviewActive] = useState(false);
  const [forecastOpen, setForecastOpen] = useState(false);
  const [weatherRefreshing, setWeatherRefreshing] = useState(false);
  const [weatherJustRefreshed, setWeatherJustRefreshed] = useState(false);
  const weatherPulseTimerRef = useRef<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      if (sessionStorage.getItem('cozy_neige_splash_v1')) return false;
      sessionStorage.setItem('cozy_neige_splash_v1', '1');
      return true;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 2400);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRectRef = useRef<{ left: number; top: number }>({ left: 0, top: 0 });
  const engineRef = useRef<SnowEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastShakeRef = useRef<number>(0);
  const shakeThrRef = useRef<number>(11);

  shakeThrRef.current = 20 - (15 * settings.shake) / 100;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }, []);

  const persistSettings = useCallback((next: CozySettings) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors if user uploads a large photo
      try {
        const withoutPhoto = { ...next, bgDataUrl: null, hasbg: false };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutPhoto));
      } catch {
        // ignore
      }
    }
  }, []);

  const updateSetting = useCallback(
    <K extends keyof CozySettings>(key: K, value: CozySettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        persistSettings(next);
        return next;
      });
    },
    [persistSettings]
  );

  const updateManySettings = useCallback(
    (patch: Partial<CozySettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        persistSettings(next);
        return next;
      });
    },
    [persistSettings]
  );

  const fireTrigger = useCallback((key: keyof CozyTriggers) => {
    setTriggers((prev) => ({ ...prev, [key]: Date.now() + Math.random() }));
  }, []);

  const refreshWeather = useCallback(
    async (silent = false) => {
      if (settings.weather_lat === null || settings.weather_lon === null) return;
      setWeatherRefreshing(true);
      try {
        const data = await fetchCurrentWeather(settings.weather_lat, settings.weather_lon);
        updateSetting('weather_cached', data);
        setWeatherJustRefreshed(true);
        if (weatherPulseTimerRef.current !== null) {
          window.clearTimeout(weatherPulseTimerRef.current);
        }
        weatherPulseTimerRef.current = window.setTimeout(() => {
          setWeatherJustRefreshed(false);
        }, 1600);
        if (!silent) {
          showToast(
            `${settings.weather_city || 'Météo'} : ${formatTemperature(data.temperature, settings.weather_unit)} · ${getWeatherLabel(data.weatherCode)}`
          );
        }
      } catch {
        if (!silent) showToast('Actualisation météo impossible (hors ligne ?)');
      } finally {
        setWeatherRefreshing(false);
      }
    },
    [settings.weather_lat, settings.weather_lon, settings.weather_city, settings.weather_unit, updateSetting, showToast]
  );

  // Auto-refresh live weather using user-configured interval (0 = manual only)
  useEffect(() => {
    if (!settings.weather_on || settings.weather_lat === null || settings.weather_lon === null) {
      return;
    }
    const intervalMin = settings.weather_refresh_min;
    if (intervalMin <= 0) {
      return;
    }
    const intervalMs = intervalMin * 60 * 1000;
    const stale =
      !settings.weather_cached || Date.now() - settings.weather_cached.fetchedAt > intervalMs;
    if (stale) {
      void refreshWeather(true);
    }
    const id = window.setInterval(() => {
      void refreshWeather(true);
    }, intervalMs);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.weather_on, settings.weather_lat, settings.weather_lon, settings.weather_refresh_min]);

  // Initialize SnowEngine & animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const engine = new SnowEngine();
    engineRef.current = engine;

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const maxDpr = isMobile ? 1.5 : 2;
    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rect = canvas.getBoundingClientRect();
      canvasRectRef.current = { left: rect.left, top: rect.top };
      engine.resize(w, h);
    };

    handleResize();
    engine.applySettings(settings);
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTime = performance.now();
    let lastRender = 0;
    let smoothDt = 1 / 60;
    const onVisChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
        lastRender = 0;
        smoothDt = 1 / 60;
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (batterySaverRef.current && lastRender > 0 && now - lastRender < 32) {
        return;
      }
      lastRender = now;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      if (rawDt > 0 && rawDt < 0.25) {
        const clamped = Math.min(0.05, Math.max(0.001, rawDt));
        smoothDt = smoothDt * 0.72 + clamped * 0.28;
      } else if (rawDt >= 0.25) {
        smoothDt = 1 / 60;
      }
      engine.step(smoothDt);
      engine.render(ctx);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('resize', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Detect browser Battery Status API when supported
  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (type: string, cb: () => void) => void;
        removeEventListener: (type: string, cb: () => void) => void;
      }>;
    };
    if (typeof nav.getBattery !== 'function') return;
    let mounted = true;
    let batteryObj: Awaited<ReturnType<NonNullable<typeof nav.getBattery>>> | null = null;
    const sync = () => {
      if (!mounted || !batteryObj) return;
      setBatteryStatus({
        supported: true,
        levelPct: Math.round(batteryObj.level * 100),
        charging: Boolean(batteryObj.charging),
      });
    };
    nav
      .getBattery()
      .then((b) => {
        if (!mounted) return;
        batteryObj = b;
        sync();
        b.addEventListener('levelchange', sync);
        b.addEventListener('chargingchange', sync);
      })
      .catch(() => {
        // Ignore unsupported/blocked battery API
      });
    return () => {
      mounted = false;
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', sync);
        batteryObj.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  // Sync effective battery saver state into SnowEngine
  useEffect(() => {
    engineRef.current?.setBatterySaverActive(effectiveBatterySaver);
  }, [effectiveBatterySaver]);

  // Sync settings to engine
  useEffect(() => {
    engineRef.current?.applySettings(settings);
  }, [settings]);

  // Sync manual triggers to engine
  useEffect(() => {
    engineRef.current?.applyTriggers(triggers);
  }, [triggers]);

  // Optional mobile orientation & shake sensors
  useEffect(() => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number') {
        engineRef.current?.setDeviceTilt(Math.max(-1, Math.min(1, e.gamma / 45)));
      }
    };
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.acceleration;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      const now = performance.now();
      if (mag > shakeThrRef.current && now - lastShakeRef.current > 1500) {
        lastShakeRef.current = now;
        engineRef.current?.triggerShake();
      }
    };

    window.addEventListener('deviceorientation', onOrientation);
    window.addEventListener('devicemotion', onMotion);
    const onUnlockAudio = () => engineRef.current?.unlockAudio();
    window.addEventListener('touchstart', onUnlockAudio, { capture: true, passive: true });
    window.addEventListener('touchend', onUnlockAudio, { capture: true, passive: true });
    window.addEventListener('pointerdown', onUnlockAudio, { capture: true, passive: true });
    window.addEventListener('click', onUnlockAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('devicemotion', onMotion);
      window.removeEventListener('touchstart', onUnlockAudio, { capture: true });
      window.removeEventListener('touchend', onUnlockAudio, { capture: true });
      window.removeEventListener('pointerdown', onUnlockAudio, { capture: true });
      window.removeEventListener('click', onUnlockAudio, { capture: true });
    };
  }, []);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = canvasRectRef.current;
    return {
      x: e.clientX - r.left,
      y: e.clientY - r.top,
    };
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070D18]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          const rect = e.currentTarget.getBoundingClientRect();
          canvasRectRef.current = { left: rect.left, top: rect.top };
          engineRef.current?.pointerDown(e.clientX - rect.left, e.clientY - rect.top);
        }}
        onPointerMove={(e) => {
          const { x, y } = getCoords(e);
          engineRef.current?.pointerMove(x, y);
        }}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
          engineRef.current?.pointerUp();
        }}
        onPointerCancel={() => engineRef.current?.pointerUp()}
      />

      {((!settingsOpen &&
        settings.weather_on &&
        settings.weather_thermo_on &&
        settings.weather_cached) ||
        thermoPreviewActive) && (
          <WeatherThermometer
            weather={
              settings.weather_cached ?? {
                temperature: 3,
                apparentTemperature: 1,
                weatherCode: 71,
                condition: 'snow',
                intensity: 0.45,
                cloudCover: 60,
                windSpeed: 8,
                isDay: true,
                fetchedAt: Date.now(),
              }
            }
            city={settings.weather_city || 'Aperçu'}
            unit={settings.weather_unit}
            styleIndex={settings.weather_thermo_style}
            posX={settings.weather_thermo_x}
            posY={settings.weather_thermo_y}
            scalePct={settings.weather_thermo_scale}
            transparencyPct={settings.weather_thermo_opacity}
            previewHighlight={thermoPreviewActive}
            refreshing={weatherRefreshing}
            justRefreshed={weatherJustRefreshed}
            onRefresh={() => {
              setForecastOpen((prev) => {
                const next = !prev;
                if (next) {
                  const hasDaily =
                    Array.isArray(settings.weather_cached?.daily) &&
                    settings.weather_cached.daily.length > 0;
                  const maxAgeMs =
                    settings.weather_refresh_min > 0
                      ? settings.weather_refresh_min * 60 * 1000
                      : Number.POSITIVE_INFINITY;
                  const stale =
                    !settings.weather_cached ||
                    settings.weather_cached.source !== 'Météo-France' ||
                    Date.now() - settings.weather_cached.fetchedAt > maxAgeMs;
                  if (!hasDaily || stale) {
                    void refreshWeather(true);
                  }
                }
                return next;
              });
            }}
          />
        )}

      {!settingsOpen &&
        forecastOpen &&
        settings.weather_on &&
        settings.weather_thermo_on &&
        settings.weather_cached && (
          <WeatherForecastPopup
            weather={settings.weather_cached}
            city={settings.weather_city}
            unit={settings.weather_unit}
            styleIndex={settings.weather_thermo_style}
            refreshing={weatherRefreshing}
            onRefresh={() => void refreshWeather(false)}
            onClose={() => setForecastOpen(false)}
          />
        )}

      {!settingsOpen && (
        <button
          type="button"
          onClick={() => {
            setForecastOpen(false);
            setSettingsOpen(true);
          }}
          aria-label="Ouvrir les réglages de Cozy Neige"
          className="cozy-settings-btn cozy-action-btn fixed top-4 right-4 z-20 flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-[#FFE39A] shadow-xl backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70"
          style={{
            background:
              'linear-gradient(135deg, rgba(16, 46, 38, 0.86) 0%, rgba(10, 28, 28, 0.9) 100%)',
            border: '1px solid rgba(255, 217, 125, 0.45)',
            boxShadow:
              '0 8px 24px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
          }}
        >
          <Settings className="cozy-settings-gear h-4 w-4 text-[#FFD97D]" />
          <span>Réglages</span>
        </button>
      )}

      {!settingsOpen && toast && (
        <div
          key={toast}
          className="cozy-toast-pop pointer-events-none fixed bottom-6 left-1/2 z-20 rounded-full px-4 py-2 text-sm font-semibold text-[#FFE39A] shadow-xl backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(10, 28, 26, 0.92)',
            border: '1px solid rgba(255, 217, 125, 0.4)',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.4)',
          }}
        >
          {toast}
        </div>
      )}

      {settingsOpen && (
        <SettingsPanel
          settings={settings}
          onUpdate={updateSetting}
          onUpdateMany={updateManySettings}
          onTrigger={fireTrigger}
          onTestVibration={() => engineRef.current?.previewVibration()}
          onPreviewBellSound={(idx) => engineRef.current?.previewBellSound(idx)}
          isSnowmanStanding={() => engineRef.current?.isSnowmanStanding() ?? false}
          onSantaPreviewChange={(active) => engineRef.current?.setSantaPreview(active)}
          onThermoPreviewChange={setThermoPreviewActive}
          onClose={() => {
            engineRef.current?.setSantaPreview(false);
            setThermoPreviewActive(false);
            setSettingsOpen(false);
          }}
          batteryStatus={{
            ...batteryStatus,
            active: effectiveBatterySaver,
          }}
          toast={toast}
          showToast={showToast}
        />
      )}

      {showSplash && (
        <div
          onClick={() => setShowSplash(false)}
          role="button"
          tabIndex={0}
          aria-label="Passer l'animation de lancement"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setShowSplash(false);
          }}
          className="cozy-splash-overlay fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, rgba(186, 230, 253, 0.24) 0%, rgba(129, 140, 248, 0.12) 28%, transparent 56%), radial-gradient(ellipse at 26% 24%, rgba(56, 189, 248, 0.20) 0%, transparent 48%), radial-gradient(ellipse at 78% 28%, rgba(167, 139, 250, 0.18) 0%, transparent 50%), linear-gradient(180deg, #09112A 0%, #15254D 52%, #1E1B3E 100%)',
          }}
        >
          {/* Twinkling stars */}
          <div className="pointer-events-none absolute inset-0">
            {[
              { x: 14, y: 14, s: 3, d: 1.8 },
              { x: 28, y: 22, s: 2, d: 2.3 },
              { x: 74, y: 16, s: 3, d: 2.1 },
              { x: 86, y: 28, s: 2.5, d: 1.7 },
              { x: 18, y: 38, s: 2, d: 2.5 },
              { x: 82, y: 44, s: 2, d: 2.0 },
              { x: 46, y: 10, s: 3.5, d: 1.9 },
              { x: 64, y: 30, s: 2, d: 2.4 },
            ].map((st, idx) => (
              <span
                key={idx}
                className="cozy-splash-star absolute rounded-full bg-[#FFF4D2]"
                style={{
                  left: `${st.x}%`,
                  top: `${st.y}%`,
                  width: `${st.s}px`,
                  height: `${st.s}px`,
                  animationDuration: `${st.d}s`,
                  animationDelay: `${idx * 0.18}s`,
                  boxShadow: '0 0 8px rgba(255, 232, 160, 0.85)',
                }}
              />
            ))}
          </div>

          {/* Falling snowflakes */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 22 }).map((_, idx) => (
              <span
                key={idx}
                className="cozy-splash-flake absolute top-0 rounded-full bg-white/85"
                style={{
                  left: `${(idx * 17 + 5) % 98}%`,
                  width: `${3 + (idx % 4) * 1.4}px`,
                  height: `${3 + (idx % 4) * 1.4}px`,
                  opacity: 0.55 + (idx % 3) * 0.18,
                  animationDuration: `${2.8 + (idx % 5) * 0.7}s`,
                  animationDelay: `${-(idx * 0.28)}s`,
                }}
              />
            ))}
          </div>

          {/* Glowing logo centerpiece */}
          <div className="cozy-splash-logo relative flex flex-col items-center">
            <div
              className="mb-5 rounded-[36px] p-2 backdrop-blur-sm"
              style={{
                background:
                  'linear-gradient(145deg, rgba(224, 242, 254, 0.24) 0%, rgba(167, 139, 250, 0.14) 55%, rgba(255, 217, 125, 0.18) 100%)',
                boxShadow:
                  '0 0 56px rgba(125, 211, 252, 0.32), 0 0 28px rgba(255, 217, 125, 0.25), 0 0 0 1.5px rgba(224, 242, 254, 0.52)',
              }}
            >
              <img
                src="/assets/cozy_neige_logo.png"
                alt="Cozy Neige"
                referrerPolicy="no-referrer"
                className="h-36 w-36 rounded-[30px] shadow-2xl sm:h-40 sm:w-40"
              />
            </div>
            <h1 className="text-3xl font-bold tracking-[-0.01em] text-[#FFE39A] drop-shadow-lg sm:text-4xl">
              Cozy Neige
            </h1>
            <p className="mt-1.5 text-sm font-medium text-[#C3DCD4]">
              Magie d&apos;hiver &amp; de Noël
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

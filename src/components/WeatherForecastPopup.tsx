import React, { useEffect } from 'react';
import { RefreshCw, Wind, Thermometer, ExternalLink } from 'lucide-react';
import {
  formatForecastDayLabel,
  formatTemperature,
  getWeatherLabel,
  LiveWeatherData,
  THERMOMETER_THEMES,
} from '../engine/WeatherService';
import { ThermometerGlyph } from './WeatherThermometer';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';

interface WeatherForecastPopupProps {
  weather: LiveWeatherData;
  city: string;
  unit: number;
  styleIndex?: number;
  refreshing?: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

export const WeatherForecastPopup: React.FC<WeatherForecastPopupProps> = ({
  weather,
  city,
  unit,
  styleIndex = 0,
  refreshing = false,
  onRefresh,
  onClose,
}) => {
  const safeStyle = Math.max(0, Math.min(THERMOMETER_THEMES.length - 1, styleIndex));
  const theme = THERMOMETER_THEMES[safeStyle] ?? THERMOMETER_THEMES[0];
  const isLight = safeStyle === 6 || safeStyle === 7 || safeStyle === 8;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const daily = Array.isArray(weather.daily) ? weather.daily.slice(0, 4) : [];
  const allMin = daily.length > 0 ? Math.min(...daily.map((d) => d.tempMin)) : 0;
  const allMax = daily.length > 0 ? Math.max(...daily.map((d) => d.tempMax)) : 1;
  const span = Math.max(1, allMax - allMin);

  const subtleSurface = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.08)';
  const dividerColor = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.12)';
  const barTrack = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.16)';
  const badgeBg = isLight ? 'rgba(2, 132, 199, 0.14)' : 'rgba(56, 189, 248, 0.18)';
  const badgeText = isLight ? '#0369A1' : '#7DD3FC';

  const updatedTime = new Date(weather.fetchedAt).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const barGradient = (tMin: number, tMax: number) => {
    const avg = (tMin + tMax) * 0.5;
    if (avg <= 0) return 'linear-gradient(90deg, #60A5FA 0%, #38BDF8 100%)';
    if (avg <= 10) return 'linear-gradient(90deg, #38BDF8 0%, #34D399 100%)';
    if (avg <= 20) return 'linear-gradient(90deg, #34D399 0%, #FBBF24 100%)';
    return 'linear-gradient(90deg, #FBBF24 0%, #FB7185 100%)';
  };

  return (
    <div
      className="cozy-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Prévisions météo sur 4 jours pour ${city || 'ma ville'}`}
    >
      <div
        className="w-full max-w-[360px] overflow-hidden backdrop-blur-xl transition-transform duration-200"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: theme.bgCss,
          border: theme.borderCss,
          borderRadius: '24px',
          boxShadow: `${theme.shadowCss}, 0 22px 60px rgba(0, 0, 0, 0.45)`,
        }}
      >
        {/* Header: current city conditions */}
        <div
          className="flex items-start justify-between gap-3 px-5 pt-4 pb-3.5"
          style={{ borderBottom: `1px solid ${dividerColor}` }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ThermometerGlyph tempC={weather.temperature} styleIndex={theme.id} size="sm" />
            <AnimatedWeatherIcon
              condition={weather.condition}
              isDay={weather.isDay}
              windSpeed={weather.windSpeed}
              size={38}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  className="truncate text-base font-bold leading-tight"
                  style={{ color: theme.tempColor }}
                >
                  {city || 'Ma ville'}
                </h2>
              </div>
              <p
                className="mt-0.5 text-xs font-medium opacity-90"
                style={{ color: theme.cityColor }}
              >
                {getWeatherLabel(weather.weatherCode)} · {updatedTime}
              </p>
              <p
                className="mt-0.5 text-[10px] font-semibold opacity-75"
                style={{ color: theme.cityColor }}
              >
                Source : {weather.source ?? 'Météo-France'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            title="Actualiser la météo"
            aria-label="Actualiser la météo"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-90 disabled:opacity-50"
            style={{
              backgroundColor: subtleSurface,
              color: theme.tempColor,
              border: `1px solid ${dividerColor}`,
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Current snapshot chips */}
        <div
          className="flex items-center justify-between gap-2 px-5 py-2.5 text-xs font-semibold"
          style={{ backgroundColor: subtleSurface, color: theme.tempColor }}
        >
          <span className="text-lg font-extrabold tracking-tight">
            {formatTemperature(weather.temperature, unit)}
          </span>
          <div className="flex items-center gap-3 opacity-90" style={{ color: theme.cityColor }}>
            <span className="flex items-center gap-1">
              <Thermometer className="h-3.5 w-3.5" />
              Ressenti {formatTemperature(weather.apparentTemperature, unit)}
            </span>
            <span className="flex items-center gap-1">
              <Wind className="h-3.5 w-3.5" />
              {Math.round(weather.windSpeed)} km/h
            </span>
          </div>
        </div>

        {/* 4-day forecast list */}
        <div className="space-y-1.5 px-4 py-3.5">
          <p
            className="px-1 pb-1 text-[10px] font-bold tracking-wider uppercase opacity-80"
            style={{ color: theme.cityColor }}
          >
            Prévisions sur 4 jours
          </p>

          {daily.length === 0 ? (
            <div
              className="rounded-xl px-3 py-5 text-center text-xs font-medium"
              style={{ backgroundColor: subtleSurface, color: theme.cityColor }}
            >
              {refreshing
                ? 'Chargement des prévisions sur 4 jours...'
                : 'Prévisions indisponibles. Touchez ↻ pour actualiser.'}
            </div>
          ) : (
            daily.map((day, idx) => {
              const leftPct = ((day.tempMin - allMin) / span) * 100;
              const widthPct = Math.max(12, ((day.tempMax - day.tempMin) / span) * 100);
              return (
                <a
                  key={day.date}
                  href="https://meteofrance.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Ouvrir la météo détaillée (${formatForecastDayLabel(day.date, idx)})`}
                  className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 transition hover:brightness-110 active:scale-[0.99]"
                  style={{
                    backgroundColor: idx === 0 ? subtleSurface : 'transparent',
                    border: idx === 0 ? `1px solid ${dividerColor}` : '1px solid transparent',
                  }}
                >
                  <div className="w-[78px] shrink-0">
                    <div
                      className="text-xs font-bold leading-tight"
                      style={{ color: theme.tempColor }}
                    >
                      {formatForecastDayLabel(day.date, idx)}
                    </div>
                    <div
                      className="truncate text-[10px] opacity-80"
                      style={{ color: theme.cityColor }}
                    >
                      {getWeatherLabel(day.weatherCode)}
                    </div>
                  </div>

                  <div className="flex w-7 shrink-0 items-center justify-center">
                    <AnimatedWeatherIcon
                      condition={day.condition}
                      isDay={true}
                      windSpeed={day.windSpeedMax ?? 0}
                      size={26}
                    />
                  </div>

                  <div className="w-11 shrink-0 text-center">
                    {typeof day.precipSumMm === 'number' && day.precipSumMm >= 0.1 ? (
                      <span
                        className="inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none whitespace-nowrap"
                        style={{ backgroundColor: badgeBg, color: badgeText }}
                      >
                        {day.precipSumMm.toFixed(1).replace('.', ',')} mm
                      </span>
                    ) : day.precipProbMax >= 10 ? (
                      <span
                        className="inline-block rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none"
                        style={{ backgroundColor: badgeBg, color: badgeText }}
                      >
                        {day.precipProbMax}%
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 items-center gap-1.5">
                    <span
                      className="w-7 text-right text-[11px] font-semibold opacity-80"
                      style={{ color: theme.cityColor }}
                    >
                      {formatTemperature(day.tempMin, unit)}
                    </span>
                    <div
                      className="relative h-1.5 flex-1 overflow-hidden rounded-full"
                      style={{ backgroundColor: barTrack }}
                    >
                      <div
                        className="absolute top-0 bottom-0 rounded-full"
                        style={{
                          left: `${Math.max(0, Math.min(88, leftPct))}%`,
                          width: `${Math.min(100 - Math.max(0, Math.min(88, leftPct)), widthPct)}%`,
                          background: barGradient(day.tempMin, day.tempMax),
                        }}
                      />
                    </div>
                    <span
                      className="w-7 text-left text-[11px] font-bold"
                      style={{ color: theme.tempColor }}
                    >
                      {formatTemperature(day.tempMax, unit)}
                    </span>
                  </div>

                  <ExternalLink
                    className="h-3 w-3 shrink-0 opacity-45"
                    style={{ color: theme.cityColor }}
                    aria-hidden="true"
                  />
                </a>
              );
            })
          )}
          <p
            className="px-1 pt-1 text-center text-[10px] opacity-65"
            style={{ color: theme.cityColor }}
          >
            Toucher un jour pour ouvrir la météo détaillée
          </p>
        </div>
      </div>
    </div>
  );
};

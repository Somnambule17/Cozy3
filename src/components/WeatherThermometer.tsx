import React from 'react';
import { RefreshCw } from 'lucide-react';
import {
  formatTemperature,
  getWeatherLabel,
  LiveWeatherData,
  THERMOMETER_THEMES,
} from '../engine/WeatherService';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';

interface WeatherThermometerProps {
  weather: LiveWeatherData;
  city: string;
  unit: number;
  styleIndex?: number;
  posX?: number; // 0..100
  posY?: number; // 0..92
  scalePct?: number; // 50..180
  transparencyPct?: number; // 0..85
  previewHighlight?: boolean;
  refreshing?: boolean;
  justRefreshed?: boolean;
  onRefresh: () => void;
}

function getDynamicMercuryColor(tempC: number): string {
  if (tempC <= -2) return '#60A5FA'; // Icy blue
  if (tempC <= 6) return '#38BDF8'; // Crisp frost cyan
  if (tempC <= 14) return '#34D399'; // Mild emerald
  if (tempC <= 22) return '#FBBF24'; // Cozy amber
  return '#FB7185'; // Warm coral
}

export const ThermometerGlyph: React.FC<{
  tempC: number;
  styleIndex: number;
  className?: string;
  size?: 'sm' | 'md';
}> = ({ tempC, styleIndex, className = '', size = 'md' }) => {
  const theme = THERMOMETER_THEMES[Math.max(0, Math.min(THERMOMETER_THEMES.length - 1, styleIndex))] ?? THERMOMETER_THEMES[0];
  const fillPct = Math.max(18, Math.min(92, ((tempC + 15) / 50) * 74 + 18));
  const mercuryColor = theme.fixedMercuryColor ?? getDynamicMercuryColor(tempC);
  const tubeTopY = 5;
  const tubeBottomY = 20;
  const tubeH = tubeBottomY - tubeTopY;
  const fillH = (fillPct / 100) * tubeH;
  const fillY = tubeBottomY - fillH;
  const w = size === 'sm' ? 13 : 16;
  const h = size === 'sm' ? 23 : 28;

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 16 28"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect
        x="5.2"
        y="2.5"
        width="5.6"
        height="17.5"
        rx="2.8"
        fill={theme.tubeFill}
        stroke={theme.tubeStroke}
        strokeWidth="1.2"
      />
      <line x1="12" y1="6" x2="13.8" y2="6" stroke={theme.tickColor} strokeWidth="0.95" strokeLinecap="round" />
      <line x1="12" y1="10" x2="13.4" y2="10" stroke={theme.tickColor} strokeWidth="0.95" strokeLinecap="round" />
      <line x1="12" y1="14" x2="13.8" y2="14" stroke={theme.tickColor} strokeWidth="0.95" strokeLinecap="round" />
      <rect
        x="6.6"
        y={fillY}
        width="2.8"
        height={fillH + 2.5}
        rx="1.4"
        fill={mercuryColor}
      />
      <circle cx="8" cy="21.5" r="4.3" fill={mercuryColor} stroke={theme.bulbStroke} strokeWidth="1.1" />
      <circle cx="6.8" cy="20.4" r="1.1" fill="rgba(255, 255, 255, 0.55)" />
    </svg>
  );
};

export const WeatherThermometer: React.FC<WeatherThermometerProps> = ({
  weather,
  city,
  unit,
  styleIndex = 0,
  posX = 4,
  posY = 2,
  scalePct = 100,
  transparencyPct = 0,
  previewHighlight = false,
  refreshing = false,
  justRefreshed = false,
  onRefresh,
}) => {
  const theme = THERMOMETER_THEMES[Math.max(0, Math.min(THERMOMETER_THEMES.length - 1, styleIndex))] ?? THERMOMETER_THEMES[0];
  const tempText = formatTemperature(weather.temperature, unit);
  const label = getWeatherLabel(weather.weatherCode);

  const clampedX = Math.max(0, Math.min(100, posX));
  const clampedY = Math.max(0, Math.min(92, posY));
  const scale = Math.max(0.5, Math.min(1.8, scalePct / 100));
  const alpha = Math.max(0.15, Math.min(1, 1 - transparencyPct / 100));

  // Keep badge always cleanly inside viewport edges from 0%..100%
  const leftStyle = `calc(12px + (100% - 24px) * ${(clampedX / 100).toFixed(4)})`;
  const topStyle = `calc(12px + (100% - 24px) * ${(clampedY / 100).toFixed(4)})`;
  const translateX = -clampedX;
  const translateY = -clampedY;
  const originX = clampedX <= 33 ? 'left' : clampedX >= 67 ? 'right' : 'center';
  const originY = clampedY <= 33 ? 'top' : clampedY >= 67 ? 'bottom' : 'center';

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={`${city ? `${city} · ` : ''}${label} (${tempText}) — Toucher pour voir les prévisions sur 4 jours`}
      aria-label={`Météo à ${city || 'ma ville'} : ${tempText}, ${label}. Toucher pour voir les prévisions sur 4 jours.`}
      className={`fixed cursor-pointer items-center gap-2 px-3 py-1.5 backdrop-blur-md transition-[box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70 ${
        previewHighlight ? 'pointer-events-none z-40 flex ring-2 ring-[#FFD97D]/85' : 'z-20 flex hover:brightness-105 active:scale-[0.98]'
      }`}
      style={{
        left: leftStyle,
        top: topStyle,
        transform: `translate(${translateX}%, ${translateY}%) scale(${scale.toFixed(3)})`,
        transformOrigin: `${originX} ${originY}`,
        opacity: alpha,
        background: theme.bgCss,
        border: theme.borderCss,
        borderRadius: theme.radiusCss,
        boxShadow: previewHighlight
          ? `${theme.shadowCss}, 0 0 0 3px rgba(255, 217, 125, 0.35)`
          : justRefreshed
            ? `${theme.shadowCss}, 0 0 0 3px rgba(255, 217, 125, 0.65), 0 0 18px rgba(255, 217, 125, 0.45)`
            : theme.shadowCss,
        transition: 'box-shadow 350ms ease, opacity 150ms ease',
      }}
    >
      <ThermometerGlyph
        tempC={weather.temperature}
        styleIndex={theme.id}
        className={`transition-opacity ${refreshing ? 'opacity-60' : 'opacity-100'}`}
      />

      <div className="flex flex-col items-start leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className="text-[14px] font-bold tracking-tight"
            style={{ color: theme.tempColor }}
          >
            {tempText}
          </span>
          <AnimatedWeatherIcon
            condition={weather.condition}
            isDay={weather.isDay}
            windSpeed={weather.windSpeed}
            size={21}
          />
          {refreshing && (
            <RefreshCw
              className="h-3 w-3 animate-spin opacity-80"
              style={{ color: theme.tempColor }}
              aria-hidden="true"
            />
          )}
        </div>
        {city && (
          <span
            className="mt-0.5 max-w-[110px] truncate text-[10px] font-medium"
            style={{ color: theme.cityColor }}
          >
            {city}
          </span>
        )}
      </div>
    </button>
  );
};

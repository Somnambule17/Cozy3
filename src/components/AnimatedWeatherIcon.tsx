import React, { useId } from 'react';
import { WeatherCondition } from '../engine/WeatherService';

interface AnimatedWeatherIconProps {
  condition: WeatherCondition;
  isDay?: boolean;
  windSpeed?: number; // km/h (>= 22 triggers windy cloud animation)
  size?: number;
  className?: string;
}

export const AnimatedWeatherIcon: React.FC<AnimatedWeatherIconProps> = ({
  condition,
  isDay = true,
  windSpeed = 0,
  size = 24,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isWindy = windSpeed >= 22;

  const sunGradId = `wi-sun-${uid}`;
  const cloudGradId = `wi-cld-${uid}`;
  const cloudBackId = `wi-cldb-${uid}`;
  const stormGradId = `wi-stm-${uid}`;
  const moonGradId = `wi-moon-${uid}`;

  const renderSun = (cx: number, cy: number, r: number, rayLen: number, rayStart: number) => (
    <g>
      <circle cx={cx} cy={cy} r={r * 1.48} fill="#FDE047" opacity="0.22" className="wi-ray-pulse" />
      <g
        className="wi-spin-slow"
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      >
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = cx + Math.cos(rad) * rayStart;
          const y1 = cy + Math.sin(rad) * rayStart;
          const x2 = cx + Math.cos(rad) * (rayStart + rayLen);
          const y2 = cy + Math.sin(rad) * (rayStart + rayLen);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#FBBF24"
              strokeWidth={size <= 22 ? 2.4 : 2.1}
              strokeLinecap="round"
            />
          );
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${sunGradId})`} />
    </g>
  );

  const renderMoon = (tx: number, ty: number, scale: number) => (
    <g transform={`translate(${tx}, ${ty}) scale(${scale})`}>
      <g className="wi-moon-sway" style={{ transformOrigin: '16px 16px' }}>
        <circle cx="16" cy="16" r="10.5" fill="#CBD5E1" opacity="0.16" />
        <path
          d="M21.5 21.8A8.5 8.5 0 0 1 11.4 8.7a8.8 8.8 0 1 0 10.1 13.1Z"
          fill={`url(#${moonGradId})`}
        />
      </g>
      <circle cx="25" cy="9.5" r="1.4" fill="#FEF08A" className="wi-twinkle" />
      <circle cx="27.5" cy="15.5" r="1" fill="#E0F2FE" className="wi-twinkle wi-delay-1" />
      <circle cx="21.5" cy="6.2" r="0.9" fill="#FEF9C3" className="wi-twinkle wi-delay-2" />
    </g>
  );

  const renderWindGusts = (baseY: number) => (
    <g fill="none" stroke="#BAE6FD" strokeWidth="1.9" strokeLinecap="round" opacity="0.92">
      <path
        d={`M3 ${baseY} H17 C20 ${baseY} 20.5 ${baseY - 3.6} 17.8 ${baseY - 4}`}
        className="wi-wind-sweep"
      />
      <path
        d={`M6 ${baseY + 4.4} H23 C25.6 ${baseY + 4.4} 26 ${baseY + 7.4} 23.6 ${baseY + 7.8}`}
        className="wi-wind-sweep wi-delay-1"
      />
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={sunGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={moonGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={cloudGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={cloudBackId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={stormGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      {condition === 'clear' && isDay && renderSun(18, 18, 7.2, 4.6, 10.1)}
      {condition === 'clear' && !isDay && renderMoon(0, 1, 1.08)}

      {condition === 'partly_cloudy' && (
        <g>
          {isDay ? renderSun(23.5, 12.2, 5.4, 3.3, 7.4) : renderMoon(10, -2, 0.72)}
          <g className={isWindy ? 'wi-cloud-drift-fast' : 'wi-cloud-drift'}>
            <path
              d="M9.5 26.5h15.2a5.2 5.2 0 0 0 .8-10.3 6.8 6.8 0 0 0-12.7-1.6 4.7 4.7 0 0 0-3.3 8.1Z"
              fill={`url(#${cloudGradId})`}
              stroke="rgba(148,163,184,0.35)"
              strokeWidth="0.6"
            />
          </g>
          {isWindy && renderWindGusts(26.5)}
        </g>
      )}

      {condition === 'cloudy' && (
        <g>
          <g className={isWindy ? 'wi-cloud-drift-fast' : 'wi-cloud-drift-slow'}>
            <path
              d="M14 19.5h13a4.2 4.2 0 0 0 .5-8.4 5.4 5.4 0 0 0-10-1.3 3.9 3.9 0 0 0-3.5 9.7Z"
              fill={`url(#${cloudBackId})`}
              opacity="0.92"
            />
          </g>
          <g className={isWindy ? 'wi-cloud-drift-fast' : 'wi-cloud-drift'}>
            <path
              d="M8.5 25.5h16.2a5.1 5.1 0 0 0 .7-10.1 6.7 6.7 0 0 0-12.6-1.7 4.8 4.8 0 0 0-4.3 11.8Z"
              fill={`url(#${cloudGradId})`}
              stroke="rgba(148,163,184,0.35)"
              strokeWidth="0.6"
            />
          </g>
          {isWindy && renderWindGusts(27)}
        </g>
      )}

      {condition === 'fog' && (
        <g>
          <g className="wi-cloud-drift-slow">
            <path
              d="M8.5 19.5h18.5a4.6 4.6 0 0 0 .5-9.2 6.3 6.3 0 0 0-12-1.4 4.3 4.3 0 0 0-7 10.6Z"
              fill={`url(#${cloudBackId})`}
              opacity="0.88"
            />
          </g>
          <line x1="5" y1="22.5" x2="27" y2="22.5" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" className="wi-fog-drift" />
          <line x1="9" y1="26.8" x2="31" y2="26.8" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" className="wi-fog-drift wi-fog-rev" />
          <line x1="6.5" y1="30.8" x2="24" y2="30.8" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" className="wi-fog-drift wi-delay-1" />
        </g>
      )}

      {condition === 'rain' && (
        <g>
          <g stroke="#38BDF8" strokeWidth="2.1" strokeLinecap="round">
            <line x1="12.5" y1="22" x2="10.8" y2="27.2" className="wi-rain-fall" />
            <line x1="18.2" y1="22" x2="16.5" y2="27.2" className="wi-rain-fall wi-delay-1" />
            <line x1="23.8" y1="22" x2="22.1" y2="27.2" className="wi-rain-fall wi-delay-2" />
            <line x1="15.4" y1="22.6" x2="13.8" y2="27.6" className="wi-rain-fall wi-delay-3" opacity="0.85" />
          </g>
          <g className={isWindy ? 'wi-cloud-drift-fast' : 'wi-cloud-drift-slow'}>
            <path
              d="M8.5 22.2h16.5a5 5 0 0 0 .6-10 6.7 6.7 0 0 0-12.7-1.6 4.7 4.7 0 0 0-4.4 11.6Z"
              fill={`url(#${cloudBackId})`}
              stroke="rgba(100,116,139,0.4)"
              strokeWidth="0.6"
            />
          </g>
        </g>
      )}

      {condition === 'snow' && (
        <g>
          <g fill="#E0F2FE" stroke="#BAE6FD" strokeWidth="0.4">
            <circle cx="11.8" cy="22.8" r="1.7" className="wi-snow-fall" />
            <circle cx="17.8" cy="22.4" r="1.9" className="wi-snow-fall wi-delay-1" />
            <circle cx="23.8" cy="22.8" r="1.6" className="wi-snow-fall wi-delay-2" />
            <circle cx="15" cy="23.2" r="1.35" className="wi-snow-fall wi-delay-3" />
          </g>
          <g className={isWindy ? 'wi-cloud-drift-fast' : 'wi-cloud-drift-slow'}>
            <path
              d="M8.5 22h16.5a5 5 0 0 0 .6-9.9 6.6 6.6 0 0 0-12.6-1.6 4.6 4.6 0 0 0-4.5 11.5Z"
              fill={`url(#${cloudGradId})`}
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="0.6"
            />
          </g>
        </g>
      )}

      {condition === 'storm' && (
        <g>
          <g stroke="#60A5FA" strokeWidth="1.9" strokeLinecap="round" opacity="0.9">
            <line x1="11.6" y1="22.5" x2="10.2" y2="27" className="wi-rain-fall" />
            <line x1="24.2" y1="22.5" x2="22.8" y2="27" className="wi-rain-fall wi-delay-2" />
          </g>
          <g className="wi-storm-glow">
            <path
              d="M8.5 22.2h16.8a5 5 0 0 0 .5-10 6.7 6.7 0 0 0-12.7-1.6 4.7 4.7 0 0 0-4.6 11.6Z"
              fill={`url(#${stormGradId})`}
              stroke="rgba(15,23,42,0.4)"
              strokeWidth="0.6"
            />
          </g>
          <polygon
            points="18.6,18.2 14.3,25.2 17.6,25.2 16.2,32.2 22.2,23.6 18.7,23.6"
            fill="#FDE047"
            stroke="#FEF9C3"
            strokeWidth="0.55"
            strokeLinejoin="round"
            className="wi-lightning"
          />
        </g>
      )}
    </svg>
  );
};

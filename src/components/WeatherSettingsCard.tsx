import React, { useState } from 'react';
import { Check, Loader2, MapPin, RefreshCw, Search } from 'lucide-react';
import { CozySettings } from '../types/cozy';
import {
  COUNTRY_OPTIONS,
  fetchCurrentWeather,
  formatTemperature,
  getWeatherEmoji,
  getWeatherLabel,
  searchWeatherLocations,
  THERMOMETER_THEMES,
  WeatherLocation,
} from '../engine/WeatherService';
import { ThermometerGlyph } from './WeatherThermometer';

export type ThermoPreviewSlider = 'thermo_x' | 'thermo_y' | 'thermo_scale' | 'thermo_opacity';

interface WeatherSettingsCardProps {
  settings: CozySettings;
  onUpdate: <K extends keyof CozySettings>(key: K, value: CozySettings[K]) => void;
  onUpdateMany: (patch: Partial<CozySettings>) => void;
  activePreviewSlider?: ThermoPreviewSlider | null;
  previewActive?: boolean;
  onPreviewSliderChange?: (slider: ThermoPreviewSlider | null) => void;
  showToast: (msg: string) => void;
}

export const WeatherSettingsCard: React.FC<WeatherSettingsCardProps> = ({
  settings,
  onUpdate,
  onUpdateMany,
  activePreviewSlider = null,
  previewActive = false,
  onPreviewSliderChange,
  showToast,
}) => {
  const [cityQuery, setCityQuery] = useState(settings.weather_city);
  const [deptQuery, setDeptQuery] = useState(settings.weather_dept);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [results, setResults] = useState<WeatherLocation[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = cityQuery.trim();
    if (q.length < 2) {
      setSearchError('Tape au moins 2 lettres pour ta ville ou ton village.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);
    onUpdate('weather_dept', deptQuery.trim());
    try {
      const list = await searchWeatherLocations(q, settings.weather_country_code, deptQuery);
      setResults(list);
      if (list.length === 0) {
        setSearchError('Aucun lieu trouvé. Essaie « Tous les pays » ou vérifie l’orthographe.');
      }
    } catch {
      setSearchError('Impossible de joindre le service météo (vérifie ta connexion).');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectLocation = async (loc: WeatherLocation) => {
    setRefreshing(true);
    setSearchError(null);
    setCityQuery(loc.name);
    if (loc.admin2) setDeptQuery(loc.admin2);
    setResults([]);
    setHasSearched(false);
    const regionLabel = [loc.admin2, loc.admin1].filter(Boolean).join(', ');
    try {
      const data = await fetchCurrentWeather(loc.latitude, loc.longitude);
      onUpdateMany({
        weather_on: true,
        weather_city: loc.name,
        weather_dept: loc.admin2 || deptQuery.trim(),
        weather_region: regionLabel,
        weather_country: loc.country,
        weather_country_code: loc.countryCode || settings.weather_country_code,
        weather_lat: loc.latitude,
        weather_lon: loc.longitude,
        weather_cached: data,
      });
      showToast(
        `${loc.name}${loc.admin2 ? ` (${loc.admin2})` : ''} : ${formatTemperature(data.temperature, settings.weather_unit)} · ${getWeatherLabel(data.weatherCode)}`
      );
    } catch {
      onUpdateMany({
        weather_on: true,
        weather_city: loc.name,
        weather_dept: loc.admin2 || deptQuery.trim(),
        weather_region: regionLabel,
        weather_country: loc.country,
        weather_country_code: loc.countryCode || settings.weather_country_code,
        weather_lat: loc.latitude,
        weather_lon: loc.longitude,
      });
      setSearchError('Lieu enregistré, mais la météo n’a pas pu être récupérée.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    if (settings.weather_lat === null || settings.weather_lon === null) {
      showToast('Choisis d’abord ta ville ou ton village.');
      return;
    }
    setRefreshing(true);
    setSearchError(null);
    try {
      const data = await fetchCurrentWeather(settings.weather_lat, settings.weather_lon);
      onUpdate('weather_cached', data);
      showToast(
        `Météo actualisée : ${formatTemperature(data.temperature, settings.weather_unit)}`
      );
    } catch {
      setSearchError('Actualisation impossible (hors ligne ?).');
    } finally {
      setRefreshing(false);
    }
  };

  const cached = settings.weather_cached;
  const previewTempC = cached ? cached.temperature : 3;
  const previewTempText = formatTemperature(previewTempC, settings.weather_unit);
  const updatedTime = cached
    ? new Date(cached.fetchedAt).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const dimStyle = {
    opacity: previewActive ? 0.06 : 1,
    transition: 'opacity 140ms ease',
    pointerEvents: previewActive ? ('none' as const) : ('auto' as const),
  };

  const renderThermoSlider = (
    id: ThermoPreviewSlider,
    label: string,
    value: number,
    min: number,
    max: number,
    display: string,
    onVal: (v: number) => void
  ) => {
    const isActive = activePreviewSlider === id;
    const isDimmed = previewActive && !isActive;
    return (
      <div
        className="rounded-[12px] px-2.5 py-2 transition-all duration-150"
        style={{
          opacity: isDimmed ? 0.08 : 1,
          backgroundColor: isActive ? 'rgba(8, 25, 23, 0.88)' : 'transparent',
          border: isActive ? '1px solid rgba(255, 217, 125, 0.55)' : '1px solid transparent',
          boxShadow: isActive ? '0 8px 24px rgba(0, 0, 0, 0.45)' : 'none',
        }}
      >
        <div className="mb-1 flex items-center justify-between text-[12px]">
          <span className="text-[#E1EFEA]">{label}</span>
          <span className="font-bold text-[#FFE39A]">{display}</span>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onVal(Number(e.target.value))}
          onPointerDown={() => onPreviewSliderChange?.(id)}
          onPointerUp={() => onPreviewSliderChange?.(null)}
          onPointerCancel={() => onPreviewSliderChange?.(null)}
          onTouchStart={() => onPreviewSliderChange?.(id)}
          onTouchEnd={() => onPreviewSliderChange?.(null)}
          onBlur={() => onPreviewSliderChange?.(null)}
          className="h-2 w-full cursor-pointer accent-[#FFD97D]"
        />
      </div>
    );
  };

  return (
    <div className="space-y-3 text-[13px] text-[#DCECE6]">
      <div className="space-y-3" style={dimStyle}>
      <p className="text-[12px] leading-relaxed text-[#A8C6BC]">
        Synchronise la météo réelle de ta ville ou de ton village avec les données officielles
        Météo-France (AROME / ARPEGE via Open-Meteo, gratuit, sans compte ni clé) : nuages,
        brouillard, pluie, orage ou neige s’adaptent automatiquement au décor.
      </p>

      {/* Main toggles */}
      <div className="space-y-2">
        <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
          <span className="font-medium text-[#EEF7F3]">Activer la météo en direct</span>
          <input
            type="checkbox"
            checked={settings.weather_on}
            onChange={(e) => onUpdate('weather_on', e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-[#FFD97D]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
          <span className="text-[#D4E7E0]">Adapter l&apos;ambiance du décor</span>
          <input
            type="checkbox"
            checked={settings.weather_apply_scene}
            onChange={(e) => onUpdate('weather_apply_scene', e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-[#FFD97D]"
          />
        </label>
      </div>

      {/* Temperature unit */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-[#B8D2C8]">Unité de température</span>
        <div className="flex overflow-hidden rounded-[10px] border border-[#FFD97D]/25 bg-[#0A1F1A]/80">
          {[
            { label: '°C', val: 0 },
            { label: '°F', val: 1 },
          ].map((u) => {
            const active = settings.weather_unit === u.val;
            return (
              <button
                key={u.val}
                type="button"
                onClick={() => onUpdate('weather_unit', u.val)}
                className={`cursor-pointer px-3 py-1 text-[12px] font-bold transition ${
                  active
                    ? 'bg-[#FFD97D] text-[#0B211A]'
                    : 'text-[#C6DED6] hover:bg-white/5'
                }`}
              >
                {u.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Auto-refresh frequency */}
      <div className="space-y-1.5">
        <span className="block text-[12px] font-medium text-[#B8D2C8]">
          Fréquence d&apos;actualisation
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: '15 min', val: 15 },
            { label: '30 min', val: 30 },
            { label: '1 heure', val: 60 },
            { label: '2 heures', val: 120 },
            { label: '6 heures', val: 360 },
            { label: 'Manuelle', val: 0 },
          ].map((opt) => {
            const active = settings.weather_refresh_min === opt.val;
            return (
              <button
                key={opt.val}
                type="button"
                onClick={() => onUpdate('weather_refresh_min', opt.val)}
                className={`cursor-pointer rounded-[10px] border px-2 py-1.5 text-[11.5px] font-semibold transition ${
                  active
                    ? 'border-[#FFD97D]/80 bg-[#FFD97D] text-[#0B211A] shadow'
                    : 'border-[#FFD97D]/20 bg-[#0A1F1A]/80 text-[#C6DED6] hover:border-[#FFD97D]/45 hover:bg-white/5'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Country selector */}
      <div className="space-y-1">
        <label htmlFor="cozy-weather-country" className="block text-[12px] font-medium text-[#B8D2C8]">
          Pays
        </label>
        <select
          id="cozy-weather-country"
          value={settings.weather_country_code}
          onChange={(e) => onUpdate('weather_country_code', e.target.value)}
          className="w-full cursor-pointer rounded-[12px] border border-[#FFD97D]/25 bg-[#0A1F1A]/90 px-3 py-2 text-[13px] text-[#F1F8F5] outline-none focus:border-[#FFD97D]/70"
        >
          {COUNTRY_OPTIONS.map((c) => (
            <option key={c.code || 'ALL'} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Département / Région (optional disambiguation) */}
      <div className="space-y-1">
        <label htmlFor="cozy-weather-dept" className="block text-[12px] font-medium text-[#B8D2C8]">
          Département / région <span className="font-normal text-[#7FA196]">(optionnel)</span>
        </label>
        <input
          id="cozy-weather-dept"
          type="text"
          value={deptQuery}
          onChange={(e) => setDeptQuery(e.target.value)}
          placeholder="Ex. Haute-Savoie, Ain, Gironde, Bretagne..."
          className="w-full rounded-[12px] border border-[#FFD97D]/25 bg-[#0A1F1A]/90 px-3 py-2 text-[13px] text-[#F1F8F5] placeholder-[#7FA196] outline-none focus:border-[#FFD97D]/70"
        />
      </div>

      {/* City / village search */}
      <form onSubmit={handleSearch} className="space-y-1.5">
        <label htmlFor="cozy-weather-city" className="block text-[12px] font-medium text-[#B8D2C8]">
          Ville ou village
        </label>
        <div className="flex gap-2">
          <input
            id="cozy-weather-city"
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="Ex. Annecy, Saint-Denis, Beaune..."
            className="min-w-0 flex-1 rounded-[12px] border border-[#FFD97D]/25 bg-[#0A1F1A]/90 px-3 py-2 text-[13px] text-[#F1F8F5] placeholder-[#7FA196] outline-none focus:border-[#FFD97D]/70"
          />
          <button
            type="submit"
            disabled={searching}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#2E7D32] px-3 py-2 text-[12px] font-bold text-white shadow transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            <span>Chercher</span>
          </button>
        </div>
      </form>

      {searchError && (
        <p className="rounded-[10px] border border-amber-400/30 bg-amber-950/40 px-3 py-2 text-[12px] text-amber-200">
          {searchError}
        </p>
      )}

      {/* Search results list */}
      {results.length > 0 && (
        <div className="max-h-52 space-y-1 overflow-y-auto rounded-[12px] border border-[#FFD97D]/20 bg-[#081A15]/90 p-1.5">
          {results.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => handleSelectLocation(loc)}
              className="flex w-full cursor-pointer items-start gap-2 rounded-[9px] px-2.5 py-2 text-left transition hover:bg-[#1C4A3B]/80"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFD97D]" />
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-[#F4F8FA]">
                  {loc.name}
                  {loc.admin2 && (
                    <span className="ml-1.5 text-[11px] font-normal text-[#FFD97D]/90">
                      ({loc.admin2})
                    </span>
                  )}
                </div>
                <div className="truncate text-[11px] text-[#9CC0B4]">
                  {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {!searching && hasSearched && results.length === 0 && !searchError && (
        <p className="text-[12px] text-[#9CC0B4]">Aucun résultat trouvé.</p>
      )}

      {/* Active city weather summary */}
      {settings.weather_city && (
        <div
          className="rounded-[14px] border border-[#FFD97D]/30 p-3"
          style={{
            background:
              'linear-gradient(135deg, rgba(19, 54, 45, 0.72) 0%, rgba(9, 26, 24, 0.8) 100%)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFD97D]" />
                <span className="truncate font-bold text-[#FFE39A]">
                  {settings.weather_city}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#A8C6BC]">
                {[settings.weather_region, settings.weather_country].filter(Boolean).join(', ')}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-[9px] border border-[#FFD97D]/30 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#FFE39A] transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
          </div>

          {cached ? (
            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
              <div className="flex items-center gap-2">
                <span className="text-[20px] leading-none">
                  {getWeatherEmoji(cached.condition, cached.isDay)}
                </span>
                <div>
                  <div className="text-[14px] font-bold text-white">
                    {formatTemperature(cached.temperature, settings.weather_unit)}{' '}
                    <span className="text-[11px] font-normal text-[#B8D2C8]">
                      (ressenti {formatTemperature(cached.apparentTemperature, settings.weather_unit)})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#C5DDD4]">
                    {getWeatherLabel(cached.weatherCode)}
                    {updatedTime ? ` · à ${updatedTime}` : ''}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-[#A8C6BC]">
              Clique sur « Actualiser » pour charger la météo en direct.
            </p>
          )}
        </div>
      )}

      </div>

      {/* Standalone Thermometer controls + translucent live preview sliders */}
      <div
        className="space-y-2 border-t border-white/10 pt-3"
        style={{
          borderTopColor: previewActive ? 'transparent' : undefined,
        }}
      >
        <div className="space-y-2" style={dimStyle}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#FFE39A]">
              Thermomètre
            </span>
            <button
              type="button"
              onClick={() => onUpdate('weather_thermo_on', !settings.weather_thermo_on)}
              className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition ${
                settings.weather_thermo_on
                  ? 'bg-[#FFD97D] text-[#0B211A]'
                  : 'border border-white/20 bg-white/5 text-[#A8C6BC]'
              }`}
            >
              {settings.weather_thermo_on ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-[11px] text-[#9CC0B4]">
            Glisse les curseurs ci-dessous : le menu devient transparent pour placer le thermomètre
            exactement où tu veux.
          </p>
        </div>

        <div className="space-y-1">
          {renderThermoSlider(
            'thermo_x',
            'Position horizontale (gauche ↔ droite)',
            settings.weather_thermo_x,
            0,
            100,
            `${Math.round(settings.weather_thermo_x)} %`,
            (v) => onUpdate('weather_thermo_x', v)
          )}
          {renderThermoSlider(
            'thermo_y',
            'Position verticale (haut ↔ bas)',
            settings.weather_thermo_y,
            0,
            92,
            `${Math.round(settings.weather_thermo_y)} %`,
            (v) => onUpdate('weather_thermo_y', v)
          )}
          {renderThermoSlider(
            'thermo_scale',
            'Taille du thermomètre',
            settings.weather_thermo_scale,
            50,
            180,
            `${Math.round(settings.weather_thermo_scale)} %`,
            (v) => onUpdate('weather_thermo_scale', v)
          )}
          {renderThermoSlider(
            'thermo_opacity',
            'Transparence du thermomètre',
            settings.weather_thermo_opacity,
            0,
            85,
            `${Math.round(settings.weather_thermo_opacity)} %`,
            (v) => onUpdate('weather_thermo_opacity', v)
          )}
        </div>

        <div style={dimStyle} className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onUpdateMany({
                weather_thermo_x: 4,
                weather_thermo_y: 2,
                weather_thermo_scale: 100,
                weather_thermo_opacity: 0,
              });
              showToast('Thermomètre replacé en haut à gauche');
            }}
            className="w-full cursor-pointer rounded-[10px] border border-[#FFD97D]/25 bg-white/5 px-3 py-1.5 text-[11.5px] font-semibold text-[#DCECE6] transition hover:bg-white/10"
          >
            Replacer en haut à gauche (taille normale)
          </button>

          <div className="text-[12px] font-semibold text-[#FFE39A]">
            Style du thermomètre (10 thèmes)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {THERMOMETER_THEMES.map((theme) => {
              const active = settings.weather_thermo_style === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    onUpdate('weather_thermo_style', theme.id);
                    showToast(`Thermomètre : ${theme.label}`);
                  }}
                  className={`relative flex cursor-pointer items-center gap-2 px-2.5 py-2 text-left transition hover:scale-[1.02] active:scale-[0.98] ${
                    active ? 'ring-2 ring-[#FFD97D]' : 'opacity-90 hover:opacity-100'
                  }`}
                  style={{
                    background: theme.bgCss,
                    border: theme.borderCss,
                    borderRadius: theme.radiusCss === '9999px' ? '18px' : theme.radiusCss,
                    boxShadow: theme.shadowCss,
                  }}
                >
                  <ThermometerGlyph tempC={previewTempC} styleIndex={theme.id} size="sm" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div
                      className="truncate text-[11px] font-bold"
                      style={{ color: theme.tempColor }}
                    >
                      {previewTempText}
                    </div>
                    <div
                      className="truncate text-[9.5px] font-medium"
                      style={{ color: theme.cityColor }}
                    >
                      {theme.label}
                    </div>
                  </div>
                  {active && (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FFD97D] text-[#0B211A]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

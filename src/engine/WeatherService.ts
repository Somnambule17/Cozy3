export type WeatherCondition =
  | 'clear'
  | 'partly_cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm';

export interface WeatherLocation {
  id: number;
  name: string;
  admin1: string; // région
  admin2: string; // département
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  population?: number;
}

export interface ThermometerTheme {
  id: number;
  label: string;
  bgCss: string;
  borderCss: string;
  shadowCss: string;
  tempColor: string;
  cityColor: string;
  tubeFill: string;
  tubeStroke: string;
  tickColor: string;
  bulbStroke: string;
  radiusCss: string;
  fixedMercuryColor?: string;
}

export const THERMOMETER_THEMES: ThermometerTheme[] = [
  {
    id: 0,
    label: 'Sapin & Or',
    bgCss: 'linear-gradient(135deg, rgba(16, 46, 38, 0.86) 0%, rgba(10, 28, 28, 0.90) 100%)',
    borderCss: '1.5px solid rgba(255, 217, 125, 0.48)',
    shadowCss: '0 8px 24px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
    tempColor: '#FFE39A',
    cityColor: '#CBE0D8',
    tubeFill: 'rgba(226, 232, 240, 0.16)',
    tubeStroke: 'rgba(255, 244, 214, 0.78)',
    tickColor: 'rgba(255, 244, 214, 0.48)',
    bulbStroke: 'rgba(255, 244, 214, 0.84)',
    radiusCss: '9999px',
  },
  {
    id: 1,
    label: 'Cristal Givré',
    bgCss: 'linear-gradient(135deg, rgba(186, 230, 253, 0.28) 0%, rgba(30, 64, 110, 0.56) 100%)',
    borderCss: '1.5px solid rgba(224, 242, 254, 0.72)',
    shadowCss: '0 8px 28px rgba(14, 116, 144, 0.32), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
    tempColor: '#F0F9FF',
    cityColor: '#BAE6FD',
    tubeFill: 'rgba(240, 249, 255, 0.22)',
    tubeStroke: 'rgba(224, 242, 254, 0.9)',
    tickColor: 'rgba(186, 230, 253, 0.7)',
    bulbStroke: 'rgba(240, 249, 255, 0.95)',
    radiusCss: '18px',
    fixedMercuryColor: '#7DD3FC',
  },
  {
    id: 2,
    label: 'Chalet en Bois',
    bgCss: 'linear-gradient(135deg, #5C3A21 0%, #3B2314 100%)',
    borderCss: '2px solid #C89B54',
    shadowCss: '0 10px 24px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 224, 178, 0.25)',
    tempColor: '#FCE8B8',
    cityColor: '#E5C69A',
    tubeFill: 'rgba(255, 241, 214, 0.16)',
    tubeStroke: '#E6C27A',
    tickColor: 'rgba(230, 194, 122, 0.65)',
    bulbStroke: '#F2D08A',
    radiusCss: '12px',
    fixedMercuryColor: '#DC2626',
  },
  {
    id: 3,
    label: 'Noël Rubis',
    bgCss: 'linear-gradient(135deg, rgba(153, 27, 27, 0.92) 0%, rgba(92, 16, 26, 0.94) 100%)',
    borderCss: '1.5px solid rgba(253, 224, 71, 0.68)',
    shadowCss: '0 8px 24px rgba(127, 29, 29, 0.45), inset 0 1px 0 rgba(255, 235, 190, 0.22)',
    tempColor: '#FEF3C7',
    cityColor: '#FECACA',
    tubeFill: 'rgba(255, 245, 235, 0.18)',
    tubeStroke: 'rgba(253, 230, 138, 0.85)',
    tickColor: 'rgba(253, 230, 138, 0.58)',
    bulbStroke: 'rgba(254, 240, 138, 0.92)',
    radiusCss: '9999px',
    fixedMercuryColor: '#FDE047',
  },
  {
    id: 4,
    label: 'Nuit Polaire',
    bgCss: 'linear-gradient(135deg, rgba(15, 23, 52, 0.92) 0%, rgba(28, 18, 56, 0.92) 100%)',
    borderCss: '1.5px solid rgba(56, 189, 248, 0.65)',
    shadowCss: '0 8px 28px rgba(14, 165, 233, 0.28), inset 0 1px 0 rgba(125, 211, 252, 0.22)',
    tempColor: '#7DD3FC',
    cityColor: '#C4B5FD',
    tubeFill: 'rgba(148, 163, 224, 0.18)',
    tubeStroke: 'rgba(125, 211, 252, 0.82)',
    tickColor: 'rgba(167, 139, 250, 0.58)',
    bulbStroke: 'rgba(186, 230, 253, 0.92)',
    radiusCss: '16px',
    fixedMercuryColor: '#38BDF8',
  },
  {
    id: 5,
    label: 'Cuivre Alpin',
    bgCss: 'linear-gradient(135deg, rgba(94, 48, 30, 0.92) 0%, rgba(56, 26, 18, 0.94) 100%)',
    borderCss: '1.5px solid rgba(244, 162, 97, 0.72)',
    shadowCss: '0 8px 24px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 204, 153, 0.26)',
    tempColor: '#FED7AA',
    cityColor: '#E8B896',
    tubeFill: 'rgba(255, 237, 213, 0.14)',
    tubeStroke: 'rgba(251, 191, 136, 0.85)',
    tickColor: 'rgba(251, 191, 136, 0.55)',
    bulbStroke: 'rgba(253, 215, 170, 0.92)',
    radiusCss: '14px',
    fixedMercuryColor: '#FB923C',
  },
  {
    id: 6,
    label: 'Minimaliste Neige',
    bgCss: 'linear-gradient(135deg, rgba(255, 255, 255, 0.90) 0%, rgba(226, 238, 248, 0.88) 100%)',
    borderCss: '1.5px solid rgba(148, 163, 184, 0.45)',
    shadowCss: '0 8px 24px rgba(15, 23, 42, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
    tempColor: '#0F172A',
    cityColor: '#475569',
    tubeFill: 'rgba(15, 23, 42, 0.10)',
    tubeStroke: 'rgba(51, 65, 85, 0.65)',
    tickColor: 'rgba(71, 85, 105, 0.50)',
    bulbStroke: 'rgba(30, 41, 59, 0.72)',
    radiusCss: '9999px',
  },
  {
    id: 7,
    label: 'Sucre d’Orge',
    bgCss: 'linear-gradient(135deg, rgba(255, 248, 246, 0.94) 0%, rgba(254, 226, 226, 0.92) 100%)',
    borderCss: '2.5px dashed #DC2626',
    shadowCss: '0 8px 24px rgba(185, 28, 28, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
    tempColor: '#991B1B',
    cityColor: '#7F1D1D',
    tubeFill: 'rgba(220, 38, 38, 0.12)',
    tubeStroke: '#B91C1C',
    tickColor: 'rgba(185, 28, 28, 0.55)',
    bulbStroke: '#991B1B',
    radiusCss: '9999px',
    fixedMercuryColor: '#EF4444',
  },
  {
    id: 8,
    label: 'Laiton Rétro',
    bgCss: 'linear-gradient(135deg, #F5ECD7 0%, #E3D2AE 100%)',
    borderCss: '2px solid #9A7B3E',
    shadowCss: '0 8px 22px rgba(45, 30, 12, 0.34), inset 0 1px 0 rgba(255, 252, 240, 0.7)',
    tempColor: '#3B2810',
    cityColor: '#6B4F2B',
    tubeFill: 'rgba(92, 64, 30, 0.12)',
    tubeStroke: '#785A26',
    tickColor: 'rgba(107, 79, 43, 0.58)',
    bulbStroke: '#5C431B',
    radiusCss: '10px',
    fixedMercuryColor: '#B45309',
  },
  {
    id: 9,
    label: 'Aurore Boréale',
    bgCss: 'linear-gradient(135deg, rgba(14, 58, 56, 0.88) 0%, rgba(30, 36, 78, 0.88) 55%, rgba(76, 29, 94, 0.88) 100%)',
    borderCss: '1.5px solid rgba(52, 245, 184, 0.72)',
    shadowCss: '0 8px 28px rgba(52, 245, 184, 0.28), inset 0 1px 0 rgba(167, 243, 208, 0.28)',
    tempColor: '#6EE7B7',
    cityColor: '#F5D0FE',
    tubeFill: 'rgba(167, 243, 208, 0.16)',
    tubeStroke: 'rgba(94, 234, 212, 0.88)',
    tickColor: 'rgba(196, 181, 253, 0.6)',
    bulbStroke: 'rgba(110, 231, 183, 0.95)',
    radiusCss: '20px',
    fixedMercuryColor: '#34F5B8',
  },
];

function normalizeText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-_']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface DailyForecastItem {
  date: string; // YYYY-MM-DD
  weatherCode: number;
  condition: WeatherCondition;
  tempMin: number;
  tempMax: number;
  precipProbMax: number; // 0..100 (legacy / fallback)
  precipSumMm?: number; // Météo-France daily accumulation in mm
  windSpeedMax?: number; // km/h max daily wind for windy cloud animations
}

export interface LiveWeatherData {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  condition: WeatherCondition;
  intensity: number; // 0..1 precipitation/cloud intensity
  cloudCover: number; // 0..100
  windSpeed: number; // km/h
  isDay: boolean;
  fetchedAt: number; // epoch ms
  source?: 'Météo-France' | 'Open-Meteo';
  daily?: DailyForecastItem[];
}

const FRENCH_WEEKDAYS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];

export function formatForecastDayLabel(dateIso: string, index: number): string {
  if (index === 0) return "Aujourd'hui";
  if (index === 1) return 'Demain';
  const parts = dateIso.split('-').map((n) => Number(n));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return `${FRENCH_WEEKDAYS[dt.getDay()]} ${parts[2]}`;
  }
  return dateIso;
}

export interface CountryOption {
  code: string;
  label: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: '', label: 'Tous les pays' },
  { code: 'FR', label: 'France' },
  { code: 'BE', label: 'Belgique' },
  { code: 'CH', label: 'Suisse' },
  { code: 'CA', label: 'Canada' },
  { code: 'LU', label: 'Luxembourg' },
  { code: 'MC', label: 'Monaco' },
  { code: 'DE', label: 'Allemagne' },
  { code: 'IT', label: 'Italie' },
  { code: 'ES', label: 'Espagne' },
  { code: 'GB', label: 'Royaume-Uni' },
  { code: 'NL', label: 'Pays-Bas' },
  { code: 'PT', label: 'Portugal' },
  { code: 'AT', label: 'Autriche' },
  { code: 'US', label: 'États-Unis' },
  { code: 'JP', label: 'Japon' },
  { code: 'NO', label: 'Norvège' },
  { code: 'SE', label: 'Suède' },
  { code: 'FI', label: 'Finlande' },
  { code: 'IS', label: 'Islande' },
  { code: 'MA', label: 'Maroc' },
  { code: 'RE', label: 'La Réunion' },
  { code: 'GP', label: 'Guadeloupe' },
  { code: 'MQ', label: 'Martinique' },
];

export function mapWmoToCondition(code: number): { condition: WeatherCondition; intensity: number } {
  if (code === 0) return { condition: 'clear', intensity: 0 };
  if (code === 1) return { condition: 'partly_cloudy', intensity: 0.25 };
  if (code === 2) return { condition: 'partly_cloudy', intensity: 0.55 };
  if (code === 3) return { condition: 'cloudy', intensity: 0.85 };
  if (code === 45 || code === 48) return { condition: 'fog', intensity: 0.8 };
  if (code === 51 || code === 56) return { condition: 'rain', intensity: 0.28 };
  if (code === 53 || code === 61 || code === 80) return { condition: 'rain', intensity: 0.48 };
  if (code === 55 || code === 57 || code === 63 || code === 66 || code === 81) return { condition: 'rain', intensity: 0.72 };
  if (code === 65 || code === 67 || code === 82) return { condition: 'rain', intensity: 1.0 };
  if (code === 71 || code === 77 || code === 85) return { condition: 'snow', intensity: 0.45 };
  if (code === 73) return { condition: 'snow', intensity: 0.72 };
  if (code === 75 || code === 86) return { condition: 'snow', intensity: 1.0 };
  if (code === 95) return { condition: 'storm', intensity: 0.78 };
  if (code === 96 || code === 99) return { condition: 'storm', intensity: 1.0 };
  return { condition: 'cloudy', intensity: 0.5 };
}

export function getWeatherLabel(code: number): string {
  switch (code) {
    case 0: return 'Ciel dégagé';
    case 1: return 'Plutôt dégagé';
    case 2: return 'Partiellement nuageux';
    case 3: return 'Couvert';
    case 45: return 'Brouillard';
    case 48: return 'Brouillard givrant';
    case 51: return 'Bruine légère';
    case 53: return 'Bruine';
    case 55: return 'Bruine dense';
    case 56:
    case 57: return 'Bruine verglaçante';
    case 61: return 'Pluie faible';
    case 63: return 'Pluie modérée';
    case 65: return 'Forte pluie';
    case 66:
    case 67: return 'Pluie verglaçante';
    case 71: return 'Neige faible';
    case 73: return 'Neige modérée';
    case 75: return 'Forte neige';
    case 77: return 'Grains de neige';
    case 80: return 'Averses faibles';
    case 81: return 'Averses';
    case 82: return 'Fortes averses';
    case 85: return 'Averses de neige';
    case 86: return 'Fortes averses de neige';
    case 95: return 'Orage';
    case 96:
    case 99: return 'Orage avec grêle';
    default: return 'Nuageux';
  }
}

export function getWeatherEmoji(condition: WeatherCondition, isDay = true): string {
  switch (condition) {
    case 'clear': return isDay ? '☀️' : '🌙';
    case 'partly_cloudy': return isDay ? '⛅' : '☁️';
    case 'cloudy': return '☁️';
    case 'fog': return '🌫️';
    case 'rain': return '🌧️';
    case 'snow': return '❄️';
    case 'storm': return '⛈️';
  }
}

export function formatTemperature(tempC: number, unit: number): string {
  if (unit === 1) {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export async function searchWeatherLocations(
  query: string,
  countryCode = '',
  deptFilter = ''
): Promise<WeatherLocation[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const params = new URLSearchParams({
    name: clean,
    count: deptFilter.trim() ? '30' : '15',
    language: 'fr',
    format: 'json',
  });
  if (countryCode.trim().length === 2) {
    params.set('countryCode', countryCode.trim().toUpperCase());
  }
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Impossible de contacter le service de recherche.');
  }
  const data = (await res.json()) as {
    results?: Array<{
      id: number;
      name: string;
      admin1?: string;
      admin2?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
      population?: number;
    }>;
  };
  if (!Array.isArray(data.results)) return [];
  const mapped: WeatherLocation[] = data.results.map((r) => ({
    id: r.id,
    name: r.name,
    admin1: r.admin1 ?? '',
    admin2: r.admin2 ?? '',
    country: r.country ?? '',
    countryCode: r.country_code ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
    population: r.population,
  }));
  const nf = normalizeText(deptFilter);
  if (!nf) return mapped.slice(0, 10);
  const filtered = mapped.filter((loc) => {
    const a2 = normalizeText(loc.admin2);
    const a1 = normalizeText(loc.admin1);
    const c = normalizeText(loc.country);
    return a2.includes(nf) || a1.includes(nf) || c.includes(nf);
  });
  return filtered.length > 0 ? filtered.slice(0, 10) : mapped.slice(0, 10);
}

interface OpenMeteoForecastPayload {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    is_day?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: Array<number | null>;
    precipitation_probability_max?: Array<number | null>;
    wind_speed_10m_max?: Array<number | null>;
  };
}

function parseForecastPayload(
  data: OpenMeteoForecastPayload,
  source: 'Météo-France' | 'Open-Meteo'
): LiveWeatherData | null {
  const cur = data.current;
  if (!cur || typeof cur.temperature_2m !== 'number') {
    return null;
  }
  const code = typeof cur.weather_code === 'number' ? cur.weather_code : 3;
  const mapped = mapWmoToCondition(code);

  const daily: DailyForecastItem[] = [];
  if (data.daily && Array.isArray(data.daily.time)) {
    const count = Math.min(4, data.daily.time.length);
    for (let i = 0; i < count; i++) {
      const dCode =
        typeof data.daily.weather_code?.[i] === 'number' ? data.daily.weather_code[i] : code;
      const dMap = mapWmoToCondition(dCode);
      const tMin =
        typeof data.daily.temperature_2m_min?.[i] === 'number'
          ? data.daily.temperature_2m_min[i]
          : cur.temperature_2m;
      const tMax =
        typeof data.daily.temperature_2m_max?.[i] === 'number'
          ? data.daily.temperature_2m_max[i]
          : cur.temperature_2m;
      const pProb =
        typeof data.daily.precipitation_probability_max?.[i] === 'number'
          ? (data.daily.precipitation_probability_max[i] ?? 0)
          : 0;
      const pSum =
        typeof data.daily.precipitation_sum?.[i] === 'number'
          ? (data.daily.precipitation_sum[i] ?? 0)
          : undefined;
      const wMax =
        typeof data.daily.wind_speed_10m_max?.[i] === 'number'
          ? (data.daily.wind_speed_10m_max[i] ?? 0)
          : undefined;
      daily.push({
        date: data.daily.time[i],
        weatherCode: dCode,
        condition: dMap.condition,
        tempMin: tMin,
        tempMax: tMax,
        precipProbMax: Math.max(0, Math.min(100, Math.round(pProb))),
        precipSumMm: typeof pSum === 'number' ? Math.max(0, Math.round(pSum * 10) / 10) : undefined,
        windSpeedMax: typeof wMax === 'number' ? Math.max(0, Math.round(wMax)) : undefined,
      });
    }
  }

  return {
    temperature: cur.temperature_2m,
    apparentTemperature:
      typeof cur.apparent_temperature === 'number' ? cur.apparent_temperature : cur.temperature_2m,
    weatherCode: code,
    condition: mapped.condition,
    intensity: mapped.intensity,
    cloudCover:
      typeof cur.cloud_cover === 'number'
        ? cur.cloud_cover
        : mapped.condition === 'clear'
          ? 0
          : 75,
    windSpeed: typeof cur.wind_speed_10m === 'number' ? cur.wind_speed_10m : 0,
    isDay: (cur.is_day ?? 1) === 1,
    fetchedAt: Date.now(),
    source,
    daily,
  };
}

export async function fetchCurrentWeather(
  latitude: number,
  longitude: number
): Promise<LiveWeatherData> {
  // Primary: official Météo-France AROME HD / ARPEGE open data via Open-Meteo
  try {
    const mfParams = new URLSearchParams({
      latitude: latitude.toFixed(4),
      longitude: longitude.toFixed(4),
      current: 'temperature_2m,apparent_temperature,weather_code,is_day,cloud_cover,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
      forecast_days: '4',
      timezone: 'auto',
    });
    const mfRes = await fetch(`https://api.open-meteo.com/v1/meteofrance?${mfParams.toString()}`);
    if (mfRes.ok) {
      const mfData = (await mfRes.json()) as OpenMeteoForecastPayload;
      const parsed = parseForecastPayload(mfData, 'Météo-France');
      if (parsed) return parsed;
    }
  } catch {
    // Fall through to generic Open-Meteo forecast if Météo-France endpoint fails
  }

  // Fallback: global Open-Meteo forecast
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: 'temperature_2m,apparent_temperature,weather_code,is_day,cloud_cover,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
    forecast_days: '4',
    timezone: 'auto',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Impossible de récupérer la météo.');
  }
  const data = (await res.json()) as OpenMeteoForecastPayload;
  const parsed = parseForecastPayload(data, 'Open-Meteo');
  if (!parsed) {
    throw new Error('Données météo indisponibles.');
  }
  return parsed;
}

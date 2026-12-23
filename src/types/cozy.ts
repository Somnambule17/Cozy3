import type { LiveWeatherData } from '../engine/WeatherService';

export interface CozySettings {
  // Décor et ciel
  scene: number;
  cycle_on: boolean;
  sim_hour: number;
  hasbg: boolean;
  bgDataUrl: string | null;
  dim: number;

  // Météo réelle
  weather_on: boolean;
  weather_apply_scene: boolean;
  weather_thermo_on: boolean;
  weather_thermo_style: number; // 0..9
  weather_thermo_x: number; // 0..100 (% horizontal)
  weather_thermo_y: number; // 0..92 (% vertical)
  weather_thermo_scale: number; // 50..180 (% taille)
  weather_thermo_opacity: number; // 0..85 (% transparence)
  weather_unit: number; // 0 = °C, 1 = °F
  weather_refresh_min: number; // 0 = manuelle, sinon intervalle en minutes (15, 30, 60, 120, 360)
  weather_country_code: string;
  weather_dept: string;
  weather_city: string;
  weather_region: string;
  weather_country: string;
  weather_lat: number | null;
  weather_lon: number | null;
  weather_cached: LiveWeatherData | null;

  // Aurores boréales
  aurora_on: boolean;
  aurora_color: number;

  // Neige
  snow_on: boolean;
  snow_realistic: boolean;
  flake_size: number;
  flake_style: number;
  density: number;
  speed: number;
  accum: number;
  maxpile: number;

  // Étoiles filantes
  stars_on: boolean;
  stars_night: boolean;
  stars_freq: number;
  stars_speed: number;
  stars_colors: number[];

  // Stalactites
  stalactites_on: boolean;
  stalactite_style: number;
  stalactite_count: number;
  stalactite_size: number;
  stalactite_opacity: number;
  stalactite_regen: number;

  // Neige sur les icônes
  ledge_on: boolean;
  ledge_rate: number;
  grid_show: boolean;
  grid_cols: number;
  grid_rows: number;
  grid_top: number;
  grid_bottom: number;
  grid_x: number;
  grid_y: number;
  icon_size: number;
  icon_fine: number;
  dock_n: number;
  dock_pos: number;
  ledge_disabled: number[];

  // Chasse-neige
  tap_plow_on: boolean;
  plowfreq: number;
  plowspeed: number;
  size_plow: number;
  plow_bounce: number;
  plow_wake: boolean;
  plow_loop: boolean;
  plowcolor: number;

  // Lutins de Noël
  elves_on: boolean;
  elf_style: number;
  elf_random_style: boolean;
  elf_mode: number;
  elf_count: number;
  elf_respawn: number;
  splat_size: number;
  elf_interval: number;
  elf_speed: number;
  elf_size: number;

  // Télésiège alpin & télécabines
  chairlift_on: boolean;
  chairlift_freq: number;
  chairlift_dir: number;
  chairlift_vehicle: number; // 0 = mélange, 1 = télésièges seuls, 2 = télécabines seules
  chairlift_height: number; // 10..65 (% depuis le haut)
  chairlift_size: number; // 60..160 (% taille)
  chairlift_snowboard_pct: number; // 0..100 (% snowboarders)

  // Père Noël
  santa_on: boolean;
  bell_on: boolean;
  bell_style: number;
  bell_x: number;
  bell_y: number;
  bell_cord: number;
  santa_freq: number;
  santa_speed: number;
  santa_height: number;
  santa_gifts: number;

  // Bonhomme de neige
  snowman_on: boolean;
  snowman_front: boolean;
  snowman_style: number;
  size_snowman: number;
  snowman_respawn: number;
  shake: number;

  // Sons de Noël & Vibrations
  sounds_on: boolean;
  bell_sound_on: boolean;
  bell_sound: number;
  vib_bell_on: boolean;
  vib_firework_on: boolean;
  vib_duration: number;

  // Inclinaison
  tilt_snow: boolean;
  tilt_man: boolean;
  tilt_ledge: boolean;
  tilt_sens: number;
  sim_tilt: number;

  // Événements & modes de fête
  event_mode: number; // 0 = auto calendrier, 1 = normal, 2 = Réveillon/Nouvel An, 3 = Fête de Noël, 4 = Nuit de gala
  event_auto_nye: boolean;

  // Mode économie de batterie
  battery_saver_mode: number; // 0 = auto, 1 = toujours actif, 2 = désactivé
  battery_saver_threshold: number; // 10..50 (%)
}

export interface CozyTriggers {
  call_plow: number;
  call_santa: number;
  call_elves: number;
  call_shake: number;
  call_nye_show: number;
}

export interface StarColorOption {
  label: string;
  hex: string;
  rgb: [number, number, number];
}

export const STAR_COLOR_OPTIONS: StarColorOption[] = [
  { label: 'Blanc pur', hex: '#FFFFFF', rgb: [255, 255, 255] },
  { label: 'Or', hex: '#FFD166', rgb: [255, 209, 102] },
  { label: 'Bleu glacier', hex: '#60D5FF', rgb: [96, 213, 255] },
  { label: 'Rose aurore', hex: '#FF7EB6', rgb: [255, 126, 182] },
  { label: 'Vert aurore', hex: '#6EE7B7', rgb: [110, 231, 183] },
  { label: 'Violet', hex: '#C084FC', rgb: [192, 132, 252] },
];

export interface AuroraColorOption {
  label: string;
  hexA: string;
  hexB: string;
  hexC: string;
  crest: [number, number, number];
}

export const AURORA_COLOR_OPTIONS: AuroraColorOption[] = [
  { label: 'Émeraude polaire', hexA: '#34F5B8', hexB: '#26D0CE', hexC: '#9E56F5', crest: [108, 248, 198] },
  { label: 'Cyan boréal', hexA: '#38F2FF', hexB: '#2563EB', hexC: '#7C3AED', crest: [110, 232, 255] },
  { label: 'Violet cosmique', hexA: '#C084FC', hexB: '#7C3AED', hexC: '#F43F5E', crest: [204, 152, 255] },
  { label: 'Rose aurore', hexA: '#FF7EB6', hexB: '#EC4899', hexC: '#8B5CF6', crest: [255, 160, 206] },
  { label: 'Rouge solaire', hexA: '#FF6B6B', hexB: '#DC2626', hexC: '#9333EA', crest: [255, 138, 138] },
  { label: 'Or impérial', hexA: '#FFD166', hexB: '#F59E0B', hexC: '#EF4444', crest: [255, 222, 138] },
  { label: 'Émeraude & rose', hexA: '#4ADE80', hexB: '#14B8A6', hexC: '#F472B6', crest: [134, 242, 188] },
  { label: 'Bleu arctique', hexA: '#7DD3FC', hexB: '#3B82F6', hexC: '#A78BFA', crest: [152, 214, 255] },
  { label: 'Arc-en-ciel polaire', hexA: '#5EEAD4', hexB: '#A78BFA', hexC: '#FB7185', crest: [176, 224, 242] },
  { label: 'Menthe glacée', hexA: '#A7F3D0', hexB: '#34D399', hexC: '#67E8F9', crest: [178, 250, 222] },
];

export const BELL_STYLE_OPTIONS: string[] = [
  'Dorée classique',
  'Grelot rouge',
  'Argent givré',
  'Royale rubis',
  'Émeraude & or',
  'Cristal saphir',
  'Cuivre alpin',
  'Sucre d’orge',
  'Nuit étoilée',
  'Double traîneau',
  'Boule à neige',
  'Boule étoile d’or',
  'Boule aurore',
  'Boule flocons',
  'Boule bonbon',
];

export const BELL_SOUND_OPTIONS: string[] = [
  '🔔 Cloche cristal',
  '🛎️ Cloche d’or',
  '🦌 Grelots traîneau',
  '❄️ Carillon givré',
  '🎵 Boîte à musique',
  '⛪ Cathédrale',
  '✨ Féerique',
  '🏔️ Cloche alpine',
  '🎶 Carillon de Noël',
  '🔮 Boule à neige',
  '⚡ Clochette d’argent',
  '🔔 Double ding-dong',
  '🎄 Bourdon polaire',
  '🎻 Harpe glacée',
  '🕯️ Église de village',
  '🚂 Train polaire',
  '🌟 Étoile céleste',
  '🥁 Cloche de lutin',
];

export const SNOWMAN_STYLE_OPTIONS: string[] = [
  'Classique',
  'Bonnet Noël',
  'Gentleman',
  'Montagnard',
  'Prince givré',
  'Pirate des neiges',
  'Magicien étoilé',
  'Chef pâtissier',
  "Cow-boy d'hiver",
  'Viking nordique',
];

export const ELF_STYLE_OPTIONS: string[] = [
  'Classique vert',
  'Rubis de Noël',
  'Glacier argent',
  'Royal violet',
  'Sucre d’orge',
  'Doré champagne',
  'Des bois',
  'Nuit étoilée',
  'Rose givré',
  'Bricoleur',
];

export const ELF_RESPAWN_SECONDS: number[] = [
  5, 10, 15, 30, 45, 60, 120, 300, 600, 900, 1800, 3600,
];

export const ELF_RESPAWN_LABELS: string[] = [
  '5 s',
  '10 s',
  '15 s',
  '30 s',
  '45 s',
  '1 min',
  '2 min',
  '5 min',
  '10 min',
  '15 min',
  '30 min',
  '60 min',
];

export const SNOWMAN_RESPAWN_SECONDS: number[] = [
  0, 5, 10, 20, 30, 60, 120, 300, 600, 900, 1800,
];

export const SNOWMAN_RESPAWN_LABELS: string[] = [
  'Immédiat',
  '5 s',
  '10 s',
  '20 s',
  '30 s',
  '1 min',
  '2 min',
  '5 min',
  '10 min',
  '15 min',
  '30 min',
];

export const STALACTITE_STYLE_OPTIONS: string[] = [
  '🧊 Variés (mix)',
  '💧 Lisses',
  '🌀 Torsadés',
  '🔱 Grappes',
  '💎 Facettés',
  '🫧 Bosselés',
];

export const DEFAULT_SETTINGS: CozySettings = {
  scene: 6,
  cycle_on: false,
  sim_hour: 0,
  hasbg: false,
  bgDataUrl: null,
  dim: 0,

  weather_on: true,
  weather_apply_scene: false,
  weather_thermo_on: true,
  weather_thermo_style: 4,
  weather_thermo_x: 88,
  weather_thermo_y: 1,
  weather_thermo_scale: 100,
  weather_thermo_opacity: 0,
  weather_unit: 0,
  weather_refresh_min: 15,
  weather_country_code: 'FR',
  weather_dept: '',
  weather_city: '',
  weather_region: '',
  weather_country: '',
  weather_lat: null,
  weather_lon: null,
  weather_cached: null,

  aurora_on: false,
  aurora_color: 0,

  snow_on: true,
  snow_realistic: true,
  flake_size: 0,
  flake_style: 0,
  density: 50,
  speed: 50,
  accum: 50,
  maxpile: 40,

  stars_on: true,
  stars_night: false,
  stars_freq: 1,
  stars_speed: 50,
  stars_colors: [0, 1, 2, 3, 4, 5],

  stalactites_on: true,
  stalactite_style: 0,
  stalactite_count: 1,
  stalactite_size: 50,
  stalactite_opacity: 65,
  stalactite_regen: 25,

  ledge_on: false,
  ledge_rate: 50,
  grid_show: false,
  grid_cols: 1,
  grid_rows: 3,
  grid_top: 8,
  grid_bottom: 18,
  grid_x: 50,
  grid_y: 50,
  icon_size: 16,
  icon_fine: 20,
  dock_n: 4,
  dock_pos: 7,
  ledge_disabled: [],

  tap_plow_on: false,
  plowfreq: 1,
  plowspeed: 30,
  size_plow: 70,
  plow_bounce: 20,
  plow_wake: true,
  plow_loop: false,
  plowcolor: 0,

  elves_on: true,
  elf_style: 0,
  elf_random_style: true,
  elf_mode: 3,
  elf_count: 0,
  elf_respawn: 7,
  splat_size: 50,
  elf_interval: 9,
  elf_speed: 50,
  elf_size: 52,

  chairlift_on: true,
  chairlift_freq: 2,
  chairlift_dir: 2,
  chairlift_vehicle: 0,
  chairlift_height: 15,
  chairlift_size: 100,
  chairlift_snowboard_pct: 42,

  santa_on: true,
  bell_on: true,
  bell_style: 10,
  bell_x: 28,
  bell_y: 0,
  bell_cord: 27,
  santa_freq: 1,
  santa_speed: 40,
  santa_height: 10,
  santa_gifts: 4,

  snowman_on: true,
  snowman_front: false,
  snowman_style: 1,
  size_snowman: 51,
  snowman_respawn: 0,
  shake: 40,

  sounds_on: false,
  bell_sound_on: true,
  bell_sound: 0,
  vib_bell_on: true,
  vib_firework_on: true,
  vib_duration: 10,

  tilt_snow: false,
  tilt_man: true,
  tilt_ledge: false,
  tilt_sens: 30,
  sim_tilt: 0,

  event_mode: 0,
  event_auto_nye: true,

  battery_saver_mode: 0,
  battery_saver_threshold: 20,
};

export const PLOW_PALETTE = [
  '#D62F3A',
  '#F2B134',
  '#2E9E5B',
  '#3C8DDE',
  '#F07F26',
  '#8E5BD6',
];

export const PLOW_PALETTE_DARK = [
  '#A1202A',
  '#C98A1E',
  '#1F7440',
  '#2A66A6',
  '#BC5E14',
  '#6A3CA8',
];

export const PLOW_PALETTE_LIGHT = [
  '#F26A73',
  '#FFD27A',
  '#6AD596',
  '#86BFF5',
  '#FFAE69',
  '#BE9BF0',
];

export interface CozySettings {
  // Décor et ciel
  scene: number;
  cycle_on: boolean;
  sim_hour: number;
  hasbg: boolean;
  bgDataUrl: string | null;
  dim: number;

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

  // Yéti
  yeti_on: boolean;
  yeti_style: number;
  yeti_freq: number;
  yeti_pct: number;
  yeti_speed: number;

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
  shake: number;

  // Sons de Noël & Vibrations
  sounds_on: boolean;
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
}

export interface CozyTriggers {
  call_plow: number;
  call_yeti: number;
  call_santa: number;
  call_elves: number;
  call_shake: number;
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

export const YETI_STYLE_OPTIONS: string[] = [
  'Polaire blanc',
  'Montagnard brun',
  'Cristal glacé',
  'Yéti Père Noël',
  'Forestier',
  'Cosmique',
  'Pirate',
  'Roi couronné',
  'Ninja des neiges',
  'Barbe à papa',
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

export const STALACTITE_STYLE_OPTIONS: string[] = [
  '🧊 Variés (mix)',
  '💧 Lisses',
  '🌀 Torsadés',
  '🔱 Grappes',
  '💎 Facettés',
  '🫧 Bosselés',
];

export const DEFAULT_SETTINGS: CozySettings = {
  scene: 0,
  cycle_on: true,
  sim_hour: 0,
  hasbg: false,
  bgDataUrl: null,
  dim: 30,

  snow_on: true,
  snow_realistic: true,
  flake_size: 1,
  flake_style: 0,
  density: 50,
  speed: 50,
  accum: 50,
  maxpile: 40,

  stars_on: true,
  stars_night: false,
  stars_freq: 1,
  stars_speed: 50,
  stars_colors: [0, 1, 2],

  stalactites_on: true,
  stalactite_style: 0,
  stalactite_count: 5,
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

  tap_plow_on: true,
  plowfreq: 2,
  plowspeed: 50,
  size_plow: 50,
  plow_bounce: 20,
  plow_wake: true,
  plow_loop: false,
  plowcolor: 0,

  yeti_on: true,
  yeti_style: 0,
  yeti_freq: 1,
  yeti_pct: 50,
  yeti_speed: 50,

  elves_on: true,
  elf_style: 0,
  elf_random_style: false,
  elf_mode: 3,
  elf_count: 0,
  elf_respawn: 8,
  splat_size: 50,
  elf_interval: 9,
  elf_speed: 50,
  elf_size: 50,

  santa_on: true,
  bell_on: true,
  bell_style: 0,
  bell_x: 11,
  bell_y: 0,
  bell_cord: 18,
  santa_freq: 1,
  santa_speed: 40,
  santa_height: 10,
  santa_gifts: 4,

  snowman_on: true,
  snowman_front: false,
  snowman_style: 0,
  size_snowman: 50,
  shake: 60,

  sounds_on: false,
  bell_sound: 0,
  vib_bell_on: true,
  vib_firework_on: true,
  vib_duration: 35,

  tilt_snow: true,
  tilt_man: true,
  tilt_ledge: true,
  tilt_sens: 50,
  sim_tilt: 0,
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

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Download, Search, X } from 'lucide-react';
import {
  AURORA_COLOR_OPTIONS,
  BELL_SOUND_OPTIONS,
  BELL_STYLE_OPTIONS,
  CozySettings,
  CozyTriggers,
  ELF_RESPAWN_LABELS,
  ELF_STYLE_OPTIONS,
  SNOWMAN_RESPAWN_LABELS,
  SNOWMAN_STYLE_OPTIONS,
  STALACTITE_STYLE_OPTIONS,
  STAR_COLOR_OPTIONS,
} from '../types/cozy';
import {
  drawBellOrBaubleBody,
  drawSnowmanVariant,
  drawStyledElfVector,
} from '../engine/characterStyles';
import { ThermoPreviewSlider, WeatherSettingsCard } from './WeatherSettingsCard';

interface SettingsPanelProps {
  settings: CozySettings;
  onUpdate: <K extends keyof CozySettings>(key: K, value: CozySettings[K]) => void;
  onUpdateMany: (patch: Partial<CozySettings>) => void;
  onTrigger: (key: keyof CozyTriggers) => void;
  onTestVibration: () => void;
  onPreviewBellSound?: (soundIdx: number) => void;
  isSnowmanStanding: () => boolean;
  onSantaPreviewChange?: (active: boolean) => void;
  onThermoPreviewChange?: (active: boolean) => void;
  onClose: () => void;
  batteryStatus?: {
    supported: boolean;
    levelPct: number | null;
    charging: boolean;
    active: boolean;
  };
  toast: string | null;
  showToast: (msg: string) => void;
}

type SeasonId = 'printemps' | 'ete' | 'automne' | 'hiver';

interface SeasonDef {
  id: SeasonId;
  label: string;
  emoji: string;
  accentFrom: string;
  accentTo: string;
  activeText: string;
  glow: string;
  border: string;
  tagline: string;
  subtabs: Record<'ambiance' | 'personnages' | 'effets', { title: string; items: { emoji: string; name: string; desc: string }[] }>;
}

const SEASONS: SeasonDef[] = [
  {
    id: 'printemps',
    label: 'Printemps',
    emoji: '🌸',
    accentFrom: '#FBCFE8',
    accentTo: '#F472B6',
    activeText: '#3B0D24',
    glow: 'rgba(244, 114, 182, 0.34)',
    border: 'rgba(249, 168, 212, 0.35)',
    tagline: 'Fleurs de cerisier, brise douce et retour des beaux jours.',
    subtabs: {
      ambiance: {
        title: 'Ambiance de printemps',
        items: [
          { emoji: '🌸', name: 'Décor & ciel printanier', desc: 'Prairie fleurie, cerisiers en fleurs et ciel pastel au fil de la journée.' },
          { emoji: '🌤️', name: 'Météo & arc-en-ciel', desc: 'Averses légères, éclaircies dorées et arc-en-ciel après la pluie.' },
          { emoji: '🌬️', name: 'Brise & pollen', desc: 'Doux courants d’air qui font danser l’herbe et les branches fleuries.' },
        ],
      },
      personnages: {
        title: 'Personnages & faune',
        items: [
          { emoji: '🦋', name: 'Papillons colorés', desc: 'Vol léger autour du doigt et sur les fleurs de la scène.' },
          { emoji: '🐦', name: 'Oiseaux chanteurs', desc: 'Petits oiseaux qui traversent le ciel ou se posent sur les branches.' },
          { emoji: '🐝', name: 'Abeilles butineuses', desc: 'Butinage discret avec léger bourdonnement doux.' },
        ],
      },
      effets: {
        title: 'Effets & écran',
        items: [
          { emoji: '🌺', name: 'Pluie de pétales', desc: 'Pétales de cerisier qui tourbillonnent et se posent sur les icônes.' },
          { emoji: '💧', name: 'Gouttes de rosée', desc: 'Perles d’eau matinales et petites ondulations au toucher.' },
          { emoji: '🌿', name: 'Bourgeons & lianes', desc: 'Décor discret en haut de l’écran qui réagit à l’inclinaison.' },
        ],
      },
    },
  },
  {
    id: 'ete',
    label: 'Été',
    emoji: '☀️',
    accentFrom: '#FEF08A',
    accentTo: '#F59E0B',
    activeText: '#2E1A04',
    glow: 'rgba(245, 158, 11, 0.36)',
    border: 'rgba(253, 224, 71, 0.35)',
    tagline: 'Soleil doré, nuits étoilées et douces soirées d’été.',
    subtabs: {
      ambiance: {
        title: 'Ambiance d’été',
        items: [
          { emoji: '🏖️', name: 'Décor & ciel d’été', desc: 'Ciel bleu éclatant, coucher de soleil chaud et horizon lumineux.' },
          { emoji: '✨', name: 'Lucioles nocturnes', desc: 'Petites lueurs dorées qui scintillent dans l’air chaud le soir.' },
          { emoji: '🌠', name: 'Étoiles d’août', desc: 'Pluie de Perséides et nuits claires d’été.' },
        ],
      },
      personnages: {
        title: 'Personnages & faune',
        items: [
          { emoji: '🦜', name: 'Hirondelles & mouettes', desc: 'Vols planés au-dessus de l’horizon et du décor.' },
          { emoji: '🐉', name: 'Libellules', desc: 'Reflets irisés qui filent rapidement d’un bord à l’autre.' },
          { emoji: '🦗', name: 'Ambiance cigales & grillons', desc: 'Sons estivaux apaisants adaptés au moment de la journée.' },
        ],
      },
      effets: {
        title: 'Effets & écran',
        items: [
          { emoji: '🌞', name: 'Rayons de soleil', desc: 'Faisceaux lumineux doux et reflets de lentille réalistes.' },
          { emoji: '🌊', name: 'Reflets & ondulations', desc: 'Vagues scintillantes et éclaboussures interactives au toucher.' },
          { emoji: '🎆', name: 'Feux d’été', desc: 'Fêtes estivales et fusées lumineuses sur commande.' },
        ],
      },
    },
  },
  {
    id: 'automne',
    label: 'Automne',
    emoji: '🍂',
    accentFrom: '#FED7AA',
    accentTo: '#EA580C',
    activeText: '#2F1104',
    glow: 'rgba(234, 88, 12, 0.36)',
    border: 'rgba(253, 186, 116, 0.35)',
    tagline: 'Feuilles mordorées, brume matinale et atmosphère chaleureuse.',
    subtabs: {
      ambiance: {
        title: 'Ambiance d’automne',
        items: [
          { emoji: '🍁', name: 'Forêt & ciel d’automne', desc: 'Érables rouges, lumière ambrée et couchers de soleil cuivrés.' },
          { emoji: '🌫️', name: 'Brume & brouillard doux', desc: 'Nappes de brume légères qui glissent au pied des arbres.' },
          { emoji: '🌧️', name: 'Pluie fine d’automne', desc: 'Averses douces et sons apaisants sur le carreau.' },
        ],
      },
      personnages: {
        title: 'Personnages & faune',
        items: [
          { emoji: '🐿️', name: 'Écureuils', desc: 'Petits visiteurs agiles qui traversent le décor et ramassent des glands.' },
          { emoji: '🦔', name: 'Hérissons', desc: 'Promenades tranquilles dans les feuilles au bas de l’écran.' },
          { emoji: '🪿', name: 'Oiseaux migrateurs', desc: 'Vols en V dans le ciel doré de fin de journée.' },
        ],
      },
      effets: {
        title: 'Effets & écran',
        items: [
          { emoji: '🍂', name: 'Tourbillon de feuilles', desc: 'Feuilles d’érable et de chêne qui virevoltent et réagissent au doigt.' },
          { emoji: '💦', name: 'Gouttes sur la vitre', desc: 'Gouttelettes de pluie réalistes qui coulent doucement sur l’écran.' },
          { emoji: '🎃', name: 'Thème Halloween', desc: 'Lanternes chaudes et ambiance festive d’octobre.' },
        ],
      },
    },
  },
  {
    id: 'hiver',
    label: 'Hiver',
    emoji: '❄️',
    accentFrom: '#FFE39A',
    accentTo: '#F0B43E',
    activeText: '#0B211A',
    glow: 'rgba(240, 180, 62, 0.34)',
    border: 'rgba(255, 217, 125, 0.35)',
    tagline: 'Neige, aurores boréales, lutins et féerie d’hiver.',
    subtabs: {
      ambiance: { title: 'Ambiance', items: [] },
      personnages: { title: 'Persos', items: [] },
      effets: { title: 'Effets & Écran', items: [] },
    },
  },
];

type TabId = 'ambiance' | 'personnages' | 'effets' | 'export';

interface TabDef {
  id: TabId;
  label: string;
  emoji: string;
}

const TABS: TabDef[] = [
  { id: 'ambiance', label: 'Ambiance', emoji: '🌌' },
  { id: 'personnages', label: 'Persos', emoji: '🎅' },
  { id: 'effets', label: 'Effets & Écran', emoji: '❄️' },
  { id: 'export', label: 'App & Export', emoji: '📦' },
];

const SEASON_SUBTABS: { id: 'ambiance' | 'personnages' | 'effets'; label: string; emoji: string }[] = [
  { id: 'ambiance', label: 'Ambiance', emoji: '🌤️' },
  { id: 'personnages', label: 'Persos', emoji: '🦋' },
  { id: 'effets', label: 'Effets & Écran', emoji: '✨' },
];

interface SectionMeta {
  id: string;
  tab: TabId;
  keywords: string;
}

const SECTION_META: SectionMeta[] = [
  {
    id: 'decor',
    tab: 'ambiance',
    keywords: 'decor ciel scene hiver foret chalet village lac gele sapin aurores marche heure photo fond assombrir',
  },
  {
    id: 'weather',
    tab: 'ambiance',
    keywords: 'meteo weather ville village pays temperature thermometre pluie nuage brouillard orage neige soleil reel open-meteo',
  },
  {
    id: 'aurora',
    tab: 'ambiance',
    keywords: 'aurore boreale aurores couleurs emeraude cyan violet rose rouge or bleu arc-en-ciel menthe nuit on off',
  },
  {
    id: 'snow',
    tab: 'ambiance',
    keywords: 'neige flocons taille style cristaux plats densite vitesse accumulation sol hauteur realiste vent',
  },
  {
    id: 'stars',
    tab: 'ambiance',
    keywords: 'etoiles filantes nuit frequence vitesse couleurs blanc or bleu rose vert violet',
  },
  {
    id: 'vibrations',
    tab: 'ambiance',
    keywords: 'vibrations vibreur cloche feux artifice longueur duree tester',
  },
  {
    id: 'santa',
    tab: 'personnages',
    keywords: 'pere noel santa traineau rennes cloche boule interactive ficelle position hauteur cadeaux feux artifice son audio carillon grelots',
  },
  {
    id: 'snowman',
    tab: 'personnages',
    keywords: 'bonhomme neige snowman lanterne lunettes style position taille chocs secouer tomber',
  },
  {
    id: 'elves',
    tab: 'personnages',
    keywords: 'lutins noel elfes boules neige splash bonhomme pousser intervalle vitesse taille',
  },
  {
    id: 'events',
    tab: 'ambiance',
    keywords: 'evenements fete reveillon nouvel an minuit feu artifice compte rebours noel gala lutins chaises',
  },
  {
    id: 'chairlift',
    tab: 'personnages',
    keywords: 'telesiege telecabine cabine ski snowboard lunettes lutins haut cable hauteur taille chocolat chaud frequence sens',
  },
  {
    id: 'stalactites',
    tab: 'effets',
    keywords: 'stalactites glace haut ecran style quantite taille transparence regeneration briser',
  },
  {
    id: 'plow',
    tab: 'effets',
    keywords: 'chasse-neige chasse neige tracteur deneigeuse passage toucher frequence vitesse taille sautillement tour',
  },
  {
    id: 'icons',
    tab: 'effets',
    keywords: 'neige applications icones grille calibrage colonnes lignes marge dock position schema',
  },
  {
    id: 'tilt',
    tab: 'effets',
    keywords: 'inclinaison gyroscope capteur glisse roule poudreuse sensibilite simuler bureau plat',
  },
  {
    id: 'battery',
    tab: 'export',
    keywords: 'batterie economie energie performance fps seuil faible automatique systeme',
  },
  {
    id: 'export',
    tab: 'export',
    keywords: 'app export github actions build yml android apk zip telecharger',
  },
];

function normalizeSearch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const SwitchButton: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  ariaLabel?: string;
  compact?: boolean;
}> = ({ checked, onChange, ariaLabel, compact = false }) => {
  const [pulse, setPulse] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setPulse(false);
    requestAnimationFrame(() => setPulse(true));
    onChange(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={handleClick}
      onAnimationEnd={() => setPulse(false)}
      className={`relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-all duration-200 active:scale-[0.91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70 ${
        compact ? 'h-6 w-11' : 'h-7 w-[52px]'
      } ${pulse ? 'cozy-pulse-once' : ''}`}
      style={{
        background: checked
          ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
          : 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
        border: `1px solid ${
          checked ? 'rgba(110, 231, 183, 0.6)' : 'rgba(252, 165, 165, 0.55)'
        }`,
        boxShadow: checked
          ? '0 0 12px rgba(16, 185, 129, 0.36), inset 0 1px 1px rgba(255, 255, 255, 0.22)'
          : '0 0 11px rgba(220, 38, 38, 0.34), inset 0 1px 1px rgba(255, 255, 255, 0.16)',
      }}
    >
      <span
        className={`cozy-switch-knob inline-block rounded-full ${
          compact ? 'h-4 w-4' : 'h-5 w-5'
        }`}
        style={{
          backgroundColor: checked ? '#F6FFF9' : '#FFF5F5',
          boxShadow: checked
            ? '0 2px 5px rgba(0, 0, 0, 0.3), 0 0 6px rgba(255, 255, 255, 0.5)'
            : '0 2px 5px rgba(0, 0, 0, 0.32), 0 0 5px rgba(254, 202, 202, 0.4)',
          transform: compact
            ? checked
              ? 'translateX(22px)'
              : 'translateX(3px)'
            : checked
              ? 'translateX(26px)'
              : 'translateX(4px)',
        }}
      />
    </button>
  );
};

const Card: React.FC<{
  title: string;
  open: boolean;
  onToggle: () => void;
  switchChecked?: boolean;
  onSwitchChange?: (val: boolean) => void;
  status?: string;
  statusActive?: boolean;
  dimBodyWhenOff?: boolean;
  transparentChrome?: boolean;
  children: React.ReactNode;
}> = ({
  title,
  open,
  onToggle,
  switchChecked,
  onSwitchChange,
  status,
  statusActive,
  dimBodyWhenOff = true,
  transparentChrome = false,
  children,
}) => {
  const isOff = switchChecked === false;
  const bodyDimmed = dimBodyWhenOff && isOff;

  return (
    <div
      className="mb-3 rounded-[20px] transition-[background-color,border-color,box-shadow,opacity] duration-200"
      style={{
        background: transparentChrome
          ? 'transparent'
          : open
            ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.065) 100%)'
            : isOff
              ? 'rgba(255, 255, 255, 0.04)'
              : 'rgba(255, 255, 255, 0.075)',
        border: transparentChrome
          ? '1px solid transparent'
          : `1px solid ${
              open
                ? 'rgba(255, 217, 125, 0.48)'
                : isOff
                  ? 'rgba(248, 113, 113, 0.24)'
                  : 'rgba(255, 217, 125, 0.2)'
            }`,
        boxShadow: transparentChrome
          ? 'none'
          : open
            ? '0 10px 26px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
            : '0 4px 12px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
      }}
    >
      <div
        className="flex w-full items-center justify-between gap-2 px-4 py-3.5 transition-opacity duration-150"
        style={{ opacity: transparentChrome ? 0.08 : 1 }}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus-visible:outline-none"
        >
          {typeof switchChecked === 'boolean' && (
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full transition-all duration-200"
              style={{
                backgroundColor: switchChecked ? '#34D399' : '#EF4444',
                boxShadow: switchChecked
                  ? '0 0 8px rgba(52, 211, 153, 0.85)'
                  : '0 0 8px rgba(239, 68, 68, 0.72)',
              }}
            />
          )}
          <span
            className="truncate text-[15.5px] font-bold tracking-[-0.01em] transition-colors"
            style={{ color: isOff ? '#8FA39B' : '#FFE39A' }}
          >
            {title}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-2">
          {status && !onSwitchChange && (
            <span
              className="text-[11px] font-semibold"
              style={{ color: statusActive === false ? '#F87171' : '#6EE7B7' }}
            >
              {status}
            </span>
          )}
          {onSwitchChange && typeof switchChecked === 'boolean' && (
            <SwitchButton
              checked={switchChecked}
              onChange={onSwitchChange}
              ariaLabel={`Activer ou désactiver ${title}`}
              compact
            />
          )}
          <button
            type="button"
            aria-label={open ? `Replier ${title}` : `Déplier ${title}`}
            onClick={onToggle}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-white/12 active:scale-90"
          >
            <ChevronDown
              className="h-4.5 w-4.5 transition-transform duration-300"
              style={{
                color: isOff ? '#8FA39B' : '#FFD97D',
                transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            />
          </button>
        </div>
      </div>
      <div className="cozy-accordion-grid" data-open={open ? 'true' : 'false'}>
        <div className="cozy-accordion-inner">
          <div
            className="px-4 pt-3 pb-4 transition-[border-color] duration-150"
            style={{
              borderTop: transparentChrome ? '1px solid transparent' : '1px solid rgba(255,255,255,0.1)',
            }}
          >
            {bodyDimmed && (
              <p className="mb-2.5 rounded-[12px] border border-white/10 bg-black/25 px-3 py-2 text-[12px] text-[#BDD1C8]">
                Désactivé — active l&apos;interrupteur sur le titre pour ajuster ces réglages.
              </p>
            )}
            <div
              aria-disabled={bodyDimmed}
              className={`transition-opacity duration-200 ${
                bodyDimmed ? 'pointer-events-none select-none opacity-40' : ''
              }`}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mt-2 mb-0.5 text-[12.5px] leading-relaxed text-[#A8C1B7]">{children}</p>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <div className="my-1 flex items-center justify-between gap-3 rounded-[14px] px-2.5 py-2 transition-colors hover:bg-white/[0.06]">
    <span
      onClick={() => onChange(!checked)}
      className="cursor-pointer text-[14.5px] leading-snug text-[#F1F6F4]"
    >
      {label}
    </span>
    <SwitchButton checked={checked} onChange={onChange} ariaLabel={label} />
  </div>
);

const SliderRow: React.FC<{
  label: string;
  value: number;
  min?: number;
  max: number;
  format?: (v: number) => string;
  onChange: (val: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
  previewDimmed?: boolean;
  previewActive?: boolean;
}> = ({
  label,
  value,
  min = 0,
  max,
  format,
  onChange,
  onDragStateChange,
  previewDimmed = false,
  previewActive = false,
}) => {
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const cbRef = useRef(onDragStateChange);
  cbRef.current = onDragStateChange;

  const setDrag = (next: boolean) => {
    if (draggingRef.current === next) return;
    draggingRef.current = next;
    setDragging(next);
    cbRef.current?.(next);
  };

  useEffect(() => {
    if (!dragging) return;
    const end = () => setDrag(false);
    window.addEventListener('pointerup', end, { capture: true });
    window.addEventListener('pointercancel', end, { capture: true });
    window.addEventListener('mouseup', end, { capture: true });
    window.addEventListener('touchend', end, { capture: true });
    return () => {
      window.removeEventListener('pointerup', end, { capture: true });
      window.removeEventListener('pointercancel', end, { capture: true });
      window.removeEventListener('mouseup', end, { capture: true });
      window.removeEventListener('touchend', end, { capture: true });
    };
  }, [dragging]);

  useEffect(() => {
    return () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        cbRef.current?.(false);
      }
    };
  }, []);

  const display = format ? format(value) : `${value} %`;
  const pct = ((value - min) / Math.max(1, max - min)) * 100;
  return (
    <div
      className="mt-3 mb-1.5 rounded-[14px] px-2 py-1.5 transition-all duration-150 hover:bg-white/[0.03]"
      style={{
        opacity: previewDimmed ? 0.08 : 1,
        backgroundColor: previewActive ? 'rgba(8, 25, 23, 0.84)' : undefined,
        border: previewActive ? '1px solid rgba(255, 217, 125, 0.5)' : '1px solid transparent',
        boxShadow: previewActive ? '0 8px 24px rgba(0, 0, 0, 0.45)' : undefined,
      }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[13.5px] text-[#E9F2EE]">
        <span className="truncate">{label}</span>
        <span
          className="shrink-0 rounded-md px-2 py-0.5 text-[12px] font-bold tabular-nums transition-all duration-150"
          style={{
            backgroundColor: dragging ? 'rgba(255, 217, 125, 0.24)' : 'rgba(255, 255, 255, 0.08)',
            color: dragging ? '#FFF1C2' : '#FFD97D',
            border: `1px solid ${dragging ? 'rgba(255, 217, 125, 0.55)' : 'rgba(255, 217, 125, 0.2)'}`,
            transform: dragging ? 'scale(1.06)' : 'scale(1)',
          }}
        >
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onPointerDown={() => setDrag(true)}
        onPointerUp={() => setDrag(false)}
        onPointerCancel={() => setDrag(false)}
        onMouseUp={() => setDrag(false)}
        onTouchEnd={() => setDrag(false)}
        onBlur={() => setDrag(false)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="cozy-slider w-full cursor-pointer"
        style={{
          background: `linear-gradient(to right, #F4B844 0%, #FFE39A ${pct}%, rgba(255,255,255,0.16) ${pct}%, rgba(255,255,255,0.16) 100%)`,
        }}
      />
    </div>
  );
};

const ChoiceGrid: React.FC<{
  options: string[];
  value: number;
  cols?: number;
  onChange: (idx: number) => void;
}> = ({ options, value, cols = 3, onChange }) => {
  return (
    <div
      className="my-2 grid gap-2"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {options.map((label, idx) => {
        const selected = idx === value;
        return (
          <button
            key={label}
            type="button"
            onClick={() => onChange(idx)}
            className="flex min-h-[40px] cursor-pointer items-center justify-center rounded-[14px] px-2 py-1.5 text-center text-[12px] font-bold transition-all duration-150 hover:brightness-110 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70"
            style={{
              background: selected
                ? 'linear-gradient(135deg, #FFE39A 0%, #F0B43E 100%)'
                : 'rgba(255, 255, 255, 0.08)',
              color: selected ? '#0B211A' : '#EBF4F0',
              border: `1px solid ${selected ? '#FFE9B0' : 'rgba(255, 255, 255, 0.14)'}`,
              boxShadow: selected
                ? '0 4px 14px rgba(240, 180, 62, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.5)'
                : 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

const ActionButton: React.FC<{
  label: string;
  color: string;
  onClick: () => void;
}> = ({ label, color, onClick }) => {
  const [pulse, setPulse] = useState(false);

  const bgGradient =
    color === '#C62828'
      ? 'linear-gradient(135deg, #DC3A4B 0%, #A91E2E 100%)'
      : color === '#2E7D32' || color === '#1B5E20'
        ? 'linear-gradient(135deg, #16A36E 0%, #0F6E4A 100%)'
        : 'linear-gradient(135deg, #435561 0%, #2B3942 100%)';

  const glowColor =
    color === '#C62828'
      ? 'rgba(220, 58, 75, 0.32)'
      : color === '#2E7D32' || color === '#1B5E20'
        ? 'rgba(22, 163, 110, 0.32)'
        : 'rgba(67, 85, 97, 0.25)';

  return (
    <button
      type="button"
      onClick={() => {
        setPulse(false);
        requestAnimationFrame(() => setPulse(true));
        onClick();
      }}
      onAnimationEnd={() => setPulse(false)}
      className={`cozy-action-btn my-2 w-full cursor-pointer rounded-[18px] px-4 py-3 text-[14.5px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70 ${
        pulse ? 'cozy-pulse-once' : ''
      }`}
      style={{
        background: bgGradient,
        border: '1px solid rgba(255, 255, 255, 0.18)',
        boxShadow: `0 6px 18px ${glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.24)`,
      }}
    >
      {label}
    </button>
  );
};

const SettingImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => (
  <div className="mt-1 mb-2 flex justify-center">
    <img src={src} alt={alt} className="h-16 w-auto object-contain" />
  </div>
);

type PreviewKind = 'bell' | 'snowman' | 'elf';

const PREVIEW_SNOW = [
  { x: -6, y: -4, r: 1.0 },
  { x: 5, y: -6, r: 0.9 },
  { x: -2, y: 3, r: 1.1 },
  { x: 7, y: 2, r: 0.85 },
  { x: -8, y: 5, r: 0.8 },
  { x: 2, y: -9, r: 0.75 },
];

const PreviewThumbnail: React.FC<{ kind: PreviewKind; index: number }> = ({ kind, index }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 56;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, size, size);

    c.save();
    if (kind === 'bell') {
      c.strokeStyle = '#FFD978';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(size / 2, 0);
      c.lineTo(size / 2, 10);
      c.stroke();
      c.translate(size / 2, 10);
      c.scale(1.18, 1.18);
      drawBellOrBaubleBody(c, index, 0.08, -0.06, PREVIEW_SNOW);
    } else if (kind === 'snowman') {
      c.translate(size / 2, size - 4);
      c.scale(0.66, 0.66);
      drawSnowmanVariant(c, index);
    } else {
      c.translate(size / 2, size - 3);
      c.scale(0.84, 0.84);
      drawStyledElfVector(c, index);
    }
    c.restore();
  }, [kind, index]);

  return <canvas ref={ref} style={{ width: 56, height: 56 }} className="pointer-events-none" />;
};

const HorizontalPreviewCarousel: React.FC<{
  kind: PreviewKind;
  options: string[];
  value: number;
  onChange: (idx: number) => void;
}> = ({ kind, options, value, onChange }) => (
  <div className="my-2">
    <div className="cozy-scroll-x flex snap-x gap-2.5 overflow-x-auto pb-2 pt-1">
      {options.map((label, idx) => {
        const selected = idx === value;
        return (
          <button
            key={`${kind}-${idx}`}
            type="button"
            onClick={() => onChange(idx)}
            className="relative flex w-[94px] shrink-0 cursor-pointer snap-start flex-col items-center rounded-[16px] px-2 py-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70"
            style={{
              background: selected
                ? 'linear-gradient(160deg, rgba(255, 217, 125, 0.28) 0%, rgba(16, 48, 40, 0.72) 100%)'
                : 'rgba(6, 20, 18, 0.56)',
              border: `1.5px solid ${selected ? '#FFD97D' : 'rgba(255, 255, 255, 0.14)'}`,
              boxShadow: selected
                ? '0 6px 16px rgba(255, 217, 125, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                : 'inset 0 1px 0 rgba(255, 255, 255, 0.05)',
            }}
          >
            {selected && (
              <span
                className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                style={{
                  background: 'linear-gradient(135deg, #FFE39A 0%, #F0B43E 100%)',
                  color: '#0B211A',
                }}
              >
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
            )}
            <PreviewThumbnail kind={kind} index={idx} />
            <span
              className="mt-1 line-clamp-2 text-center text-[11px] font-bold leading-tight"
              style={{ color: selected ? '#FFE39A' : '#E2EFE9' }}
            >
              {label}
            </span>
          </button>
        );
      })}
    </div>
    <p className="text-[11px] text-[#8FAEA2]">↔ Glisse horizontalement pour découvrir tous les modèles</p>
  </div>
);

const PhotoCropModal: React.FC<{
  src: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}> = ({ src, onCancel, onConfirm }) => {
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const screenAspect = Math.max(
    0.42,
    Math.min(2.2, (typeof window !== 'undefined' ? window.innerWidth : 1080) / Math.max(1, typeof window !== 'undefined' ? window.innerHeight : 1920))
  );
  const maxBoxW = 330;
  const maxBoxH = 310;
  let frameW = maxBoxW;
  let frameH = frameW / screenAspect;
  if (frameH > maxBoxH) {
    frameH = maxBoxH;
    frameW = frameH * screenAspect;
  }

  const coverScale = nat ? Math.max(frameW / nat.w, frameH / nat.h) : 1;
  const drawW = nat ? nat.w * coverScale * zoom : frameW;
  const drawH = nat ? nat.h * coverScale * zoom : frameH;
  const maxPanX = Math.max(0, (drawW - frameW) * 0.5);
  const maxPanY = Math.max(0, (drawH - frameH) * 0.5);

  const clampPan = (x: number, y: number, z = zoom) => {
    if (!nat) return { x: 0, y: 0 };
    const dw = nat.w * coverScale * z;
    const dh = nat.h * coverScale * z;
    const mx = Math.max(0, (dw - frameW) * 0.5);
    const my = Math.max(0, (dh - frameH) * 0.5);
    return {
      x: Math.max(-mx, Math.min(mx, x)),
      y: Math.max(-my, Math.min(my, y)),
    };
  };

  useEffect(() => {
    const c = clampPan(panX, panY, zoom);
    if (c.x !== panX) setPanX(c.x);
    if (c.y !== panY) setPanY(c.y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, nat]);

  const nudge = (dxFrac: number, dyFrac: number) => {
    const stepX = Math.max(16, maxPanX * 0.25) * dxFrac;
    const stepY = Math.max(16, maxPanY * 0.25) * dyFrac;
    const c = clampPan(panX + stepX, panY + stepY);
    setPanX(c.x);
    setPanY(c.y);
  };

  const applyCrop = () => {
    const img = imgRef.current;
    if (!img || !nat) return;
    const outMaxSide = 1920;
    const outW = screenAspect >= 1 ? outMaxSide : Math.round(outMaxSide * screenAspect);
    const outH = screenAspect >= 1 ? Math.round(outMaxSide / screenAspect) : outMaxSide;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const scaleToNat = 1 / (coverScale * zoom);
    const srcW = frameW * scaleToNat;
    const srcH = frameH * scaleToNat;
    const srcX = Math.max(0, Math.min(nat.w - srcW, (nat.w - srcW) * 0.5 - panX * scaleToNat));
    const srcY = Math.max(0, Math.min(nat.h - srcH, (nat.h - srcH) * 0.5 - panY * scaleToNat));
    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
    onConfirm(canvas.toDataURL('image/jpeg', 0.9));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
      style={{ backgroundColor: 'rgba(4, 12, 14, 0.82)' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="flex w-full max-w-[390px] flex-col gap-3 rounded-[24px] p-4 shadow-2xl"
        style={{
          background: 'linear-gradient(180deg, rgba(14, 42, 37, 0.97) 0%, rgba(8, 24, 23, 0.98) 100%)',
          border: '1px solid rgba(255, 217, 125, 0.42)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-bold text-[#FFE39A]">✂️ Recadrer le fond d&apos;écran</h2>
            <p className="text-[11.5px] text-[#9FBAB0]">Glisse la photo ou utilise les flèches pour la décaler</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Annuler le recadrage"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-[#FFE39A] hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-center">
          <div
            className="relative touch-none overflow-hidden rounded-[16px] bg-black/60 shadow-inner select-none"
            style={{
              width: frameW,
              height: frameH,
              border: '1.5px solid rgba(255, 217, 125, 0.65)',
              cursor: dragRef.current ? 'grabbing' : 'grab',
            }}
            onPointerDown={(e) => {
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              dragRef.current = { startX: e.clientX, startY: e.clientY, origX: panX, origY: panY };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current) return;
              const nx = dragRef.current.origX + (e.clientX - dragRef.current.startX);
              const ny = dragRef.current.origY + (e.clientY - dragRef.current.startY);
              const c = clampPan(nx, ny);
              setPanX(c.x);
              setPanY(c.y);
            }}
            onPointerUp={(e) => {
              dragRef.current = null;
              try {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // ignore
              }
            }}
            onPointerCancel={() => {
              dragRef.current = null;
            }}
          >
            <img
              ref={imgRef}
              src={src}
              alt="Aperçu du recadrage"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNat({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
              }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: drawW,
                height: drawH,
                maxWidth: 'none',
                maxHeight: 'none',
                transform: `translate(calc(-50% + ${panX}px), calc(-50% + ${panY}px))`,
                pointerEvents: 'none',
              }}
            />
            {/* Subtle rule-of-thirds overlay */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/15" />
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-[14px] bg-black/25 px-3 py-2">
          <div className="mb-1 flex items-center justify-between text-[12px] text-[#DCEAE4]">
            <span>Zoom</span>
            <span className="font-bold text-[#FFE39A] tabular-nums">{Math.round(zoom * 100)} %</span>
          </div>
          <input
            type="range"
            min={100}
            max={300}
            value={Math.round(zoom * 100)}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
            className="cozy-slider w-full cursor-pointer"
            style={{
              background: `linear-gradient(to right, #F4B844 0%, #FFE39A ${((zoom - 1) / 2) * 100}%, rgba(255,255,255,0.16) ${((zoom - 1) / 2) * 100}%, rgba(255,255,255,0.16) 100%)`,
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {[
            { label: '← Gauche', dx: 1, dy: 0 },
            { label: 'Droite →', dx: -1, dy: 0 },
            { label: '↑ Haut', dx: 0, dy: 1 },
            { label: '↓ Bas', dx: 0, dy: -1 },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => nudge(btn.dx, btn.dy)}
              className="cursor-pointer rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#E9F2EE] transition hover:bg-white/20 active:scale-95"
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPanX(0);
              setPanY(0);
            }}
            className="cursor-pointer rounded-full border border-[#FFD97D]/40 bg-[#FFD97D]/15 px-2.5 py-1 text-[11.5px] font-semibold text-[#FFE39A] transition hover:bg-[#FFD97D]/25 active:scale-95"
          >
            Centrer
          </button>
        </div>

        <div className="mt-1 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 cursor-pointer rounded-[14px] border border-white/15 bg-white/10 py-2.5 text-[13px] font-bold text-[#E9F2EE] transition hover:bg-white/15 active:scale-[0.98]"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!nat}
            onClick={applyCrop}
            className="flex-1 cursor-pointer rounded-[14px] py-2.5 text-[13px] font-bold text-[#0B211A] shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #FFE39A 0%, #F0B43E 100%)' }}
          >
            Appliquer le fond
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onUpdate,
  onUpdateMany,
  onTrigger,
  onTestVibration,
  onPreviewBellSound,
  isSnowmanStanding,
  onSantaPreviewChange,
  onThermoPreviewChange,
  onClose,
  batteryStatus,
  toast,
  showToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<SeasonId>(() => {
    try {
      const saved = localStorage.getItem('cozy_selected_season');
      if (saved === 'printemps' || saved === 'ete' || saved === 'automne' || saved === 'hiver') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'hiver';
  });
  const [seasonSubTab, setSeasonSubTab] = useState<'ambiance' | 'personnages' | 'effets'>('ambiance');
  const [activeTab, setActiveTab] = useState<TabId>('ambiance');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingCropUrl, setPendingCropUrl] = useState<string | null>(null);
  const [activePreviewSlider, setActivePreviewSlider] = useState<
    | null
    | 'santa_height'
    | 'bell_x'
    | 'bell_y'
    | 'bell_cord'
    | 'stalactite_size'
    | 'stalactite_opacity'
    | ThermoPreviewSlider
  >(null);
  const previewActive = activePreviewSlider !== null;
  const isThermoPreview =
    activePreviewSlider === 'thermo_x' ||
    activePreviewSlider === 'thermo_y' ||
    activePreviewSlider === 'thermo_scale' ||
    activePreviewSlider === 'thermo_opacity';

  useEffect(() => {
    onSantaPreviewChange?.(activePreviewSlider === 'santa_height');
    onThermoPreviewChange?.(isThermoPreview);
    return () => {
      onSantaPreviewChange?.(false);
      onThermoPreviewChange?.(false);
    };
  }, [activePreviewSlider, isThermoPreview, onSantaPreviewChange, onThermoPreviewChange]);

  const normalizedQuery = normalizeSearch(searchQuery);
  const isSearching = normalizedQuery.length > 0;

  const visibleSectionIds = useMemo(() => {
    if (isSearching) {
      return new Set(
        SECTION_META.filter((m) => normalizeSearch(m.keywords).includes(normalizedQuery)).map(
          (m) => m.id
        )
      );
    }
    return new Set(SECTION_META.filter((m) => m.tab === activeTab).map((m) => m.id));
  }, [activeTab, isSearching, normalizedQuery]);

  const showSection = (id: string) => visibleSectionIds.has(id);
  const isSectionOpen = (id: string) => (isSearching ? true : openSection === id);

  // Smart accordion: opening a card closes any previously open card
  const toggleSection = (id: string) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    if (isSearching) setSearchQuery('');
    setOpenSection(null);
  };

  const handleSeasonChange = (season: SeasonId) => {
    setSelectedSeason(season);
    if (isSearching) setSearchQuery('');
    setOpenSection(null);
    try {
      localStorage.setItem('cozy_selected_season', season);
    } catch {
      // ignore storage errors
    }
  };

  const currentSeasonDef = SEASONS.find((s) => s.id === selectedSeason) ?? SEASONS[3];
  const isWinterView = isSearching || selectedSeason === 'hiver';

  const handleUpdate = <K extends keyof CozySettings>(key: K, value: CozySettings[K]) => {
    onUpdate(key, value);
  };

  const handleUpdateMany = (patch: Partial<CozySettings>) => {
    onUpdateMany(patch);
  };

  const toggleStarColor = (idx: number) => {
    const current = Array.isArray(settings.stars_colors) ? settings.stars_colors : [0];
    if (current.includes(idx)) {
      if (current.length <= 1) {
        showToast('Garde au moins une couleur sélectionnée');
        return;
      }
      handleUpdate(
        'stars_colors',
        current.filter((c) => c !== idx)
      );
    } else {
      handleUpdate('stars_colors', [...current, idx]);
    }
  };

  const disabledSet = new Set(Array.isArray(settings.ledge_disabled) ? settings.ledge_disabled : []);
  const gridColsCount = 3 + settings.grid_cols;
  const gridRowsCount = 3 + settings.grid_rows;
  const totalGridSlots = gridColsCount * gridRowsCount;
  const totalSlots = totalGridSlots + settings.dock_n;

  const toggleLedgeSlot = (slotIdx: number) => {
    const next = new Set(disabledSet);
    if (next.has(slotIdx)) next.delete(slotIdx);
    else next.add(slotIdx);
    handleUpdate('ledge_disabled', Array.from(next).sort((a, b) => a - b));
  };

  const enableAllLedgeSlots = () => {
    handleUpdate('ledge_disabled', []);
    showToast('Toutes les cases activées');
  };

  const disableAllLedgeSlots = () => {
    const all = Array.from({ length: totalSlots }, (_, idx) => idx);
    handleUpdate('ledge_disabled', all);
    showToast('Toutes les cases désactivées');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setPendingCropUrl(result);
      }
    };
    reader.onerror = () => showToast('Impossible de lire cette photo');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const downloadExportFile = async (url: string, filename: string) => {
    try {
      showToast(`Téléchargement de ${filename}...`);
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objUrl), 3000);
    } catch {
      showToast('Erreur lors du téléchargement');
    }
  };

  const freqLabel4 = (v: number) =>
    v === 0 ? 'rare (~15 min)' : v === 1 ? 'normale (~8 min)' : v === 2 ? 'fréquente (~4 min)' : 'très fréquente (~1,5 min)';

  const vibAnyOn = settings.vib_bell_on || settings.vib_firework_on;
  const plowAnyOn = settings.tap_plow_on || settings.plowfreq > 0;
  const tiltAnyOn = settings.tilt_snow || settings.tilt_man || settings.tilt_ledge;

  const tabCounts: Partial<Record<TabId, { on: number; total: number }>> = {
    ambiance: {
      on: [settings.snow_on, settings.stars_on, vibAnyOn].filter(Boolean).length,
      total: 3,
    },
    personnages: {
      on: [settings.santa_on, settings.snowman_on, settings.elves_on, settings.chairlift_on].filter(Boolean).length,
      total: 4,
    },
    effets: {
      on: [settings.stalactites_on, plowAnyOn, settings.ledge_on, tiltAnyOn].filter(Boolean).length,
      total: 4,
    },
  };

  return (
    <div
      className={`cozy-backdrop-in fixed inset-0 z-30 flex justify-end transition-all duration-200 ${
        previewActive ? '' : 'backdrop-blur-[2px]'
      }`}
      style={{ backgroundColor: previewActive ? 'rgba(4, 12, 14, 0.0)' : 'rgba(4, 12, 14, 0.42)' }}
      onClick={onClose}
    >
      <div
        className={`cozy-panel-in relative flex h-full w-full max-w-[440px] flex-col transition-all duration-200 ${
          previewActive ? '' : 'border-l border-[#FFD97D]/20 shadow-2xl backdrop-blur-xl'
        }`}
        style={{
          background: previewActive
            ? 'transparent'
            : 'radial-gradient(ellipse at 85% 0%, rgba(255, 217, 125, 0.14) 0%, transparent 45%), radial-gradient(ellipse at 0% 30%, rgba(16, 185, 129, 0.1) 0%, transparent 50%), linear-gradient(180deg, rgba(11, 35, 31, 0.9) 0%, rgba(7, 21, 22, 0.94) 100%)',
          boxShadow: previewActive ? 'none' : '-18px 0 50px rgba(0, 0, 0, 0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar: logo + title + close + search + 4 tabs */}
        <div
          className="shrink-0 border-b border-white/10 px-4 pt-3.5 pb-2.5 transition-opacity duration-150"
          style={{
            backgroundColor: previewActive ? 'transparent' : 'rgba(8, 25, 23, 0.65)',
            borderColor: previewActive ? 'transparent' : undefined,
            opacity: previewActive ? 0.05 : 1,
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="shrink-0 rounded-[14px] bg-gradient-to-br from-[#BAE6FD]/25 via-[#A78BFA]/15 to-[#FFD97D]/20 p-0.5 shadow-md ring-1 ring-[#E0F2FE]/45">
                <img
                  src="/assets/cozy_neige_logo.png"
                  alt="Cozy Neige"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-xl"
                />
              </div>
              <div>
                <h1 className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#FFE39A]">
                  Cozy Neige
                </h1>
                <p className="text-[11.5px] text-[#9FBAB0]">
                  Ambiance &amp; réglages du fond d&apos;écran
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer les réglages"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#FFE39A] shadow-md transition-all duration-150 hover:scale-105 hover:bg-white/15 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 217, 125, 0.35)',
              }}
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Search bar */}
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8FAEA2]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un réglage…"
              aria-label="Rechercher un réglage"
              className="w-full rounded-[14px] border border-white/12 bg-black/30 py-2 pr-8 pl-9 text-[13px] text-[#F1F6F4] placeholder-[#8FAEA2] outline-none transition-all duration-150 focus:border-[#FFD97D]/60 focus:bg-black/40 focus:ring-2 focus:ring-[#FFD97D]/15"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#B9CFC3] transition hover:bg-white/15 active:scale-90"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* 4 season tabs in chronological order of the year */}
          <div className="mb-2 grid grid-cols-4 gap-1 rounded-[14px] border border-white/10 bg-black/35 p-1">
            {SEASONS.map((season) => {
              const selected = !isSearching && selectedSeason === season.id;
              return (
                <button
                  key={season.id}
                  type="button"
                  onClick={() => handleSeasonChange(season.id)}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-[10px] px-1 py-1.5 text-center transition-all duration-200 hover:brightness-110 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                  style={{
                    background: selected
                      ? `linear-gradient(135deg, ${season.accentFrom} 0%, ${season.accentTo} 100%)`
                      : 'transparent',
                    color: selected ? season.activeText : '#DCEAE4',
                    boxShadow: selected
                      ? `0 4px 12px ${season.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.5)`
                      : 'none',
                  }}
                >
                  <span className="text-[14px] leading-none">{season.emoji}</span>
                  <span className="mt-1 line-clamp-1 text-[10px] font-bold leading-tight">
                    {season.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sub-tabs: full winter tabs under Hiver, 3 seasonal preview tabs under Printemps/Été/Automne */}
          {isWinterView ? (
            <div className="grid grid-cols-4 gap-1.5 rounded-[14px] bg-black/25 p-1">
              {TABS.map((tab) => {
                const selected = !isSearching && activeTab === tab.id;
                const counts = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className="relative flex cursor-pointer flex-col items-center justify-center rounded-[11px] px-1 py-1.5 text-center transition-all duration-200 hover:brightness-110 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD97D]/70"
                    style={{
                      background: selected
                        ? 'linear-gradient(135deg, #FFE39A 0%, #F0B43E 100%)'
                        : 'transparent',
                      color: selected ? '#0B211A' : '#DCEAE4',
                      boxShadow: selected
                        ? '0 4px 14px rgba(240, 180, 62, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.55)'
                        : 'none',
                    }}
                  >
                    {counts && (
                      <span
                        className="absolute top-1 right-1 rounded-full px-1 text-[8.5px] font-bold leading-tight tabular-nums"
                        style={{
                          backgroundColor: selected
                            ? 'rgba(11, 33, 26, 0.16)'
                            : counts.on > 0
                              ? 'rgba(16, 185, 129, 0.25)'
                              : 'rgba(255, 255, 255, 0.08)',
                          color: selected
                            ? '#0B211A'
                            : counts.on > 0
                              ? '#6EE7B7'
                              : '#8FA39B',
                        }}
                      >
                        {counts.on}
                      </span>
                    )}
                    <span className="text-[14px] leading-none">{tab.emoji}</span>
                    <span className="mt-1 line-clamp-1 text-[10px] font-bold leading-tight">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 rounded-[14px] bg-black/25 p-1">
              {SEASON_SUBTABS.map((sub) => {
                const selected = seasonSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSeasonSubTab(sub.id)}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-[11px] px-1 py-1.5 text-center transition-all duration-200 hover:brightness-110 active:scale-[0.94]"
                    style={{
                      background: selected
                        ? `linear-gradient(135deg, ${currentSeasonDef.accentFrom} 0%, ${currentSeasonDef.accentTo} 100%)`
                        : 'transparent',
                      color: selected ? currentSeasonDef.activeText : '#DCEAE4',
                      boxShadow: selected
                        ? `0 4px 12px ${currentSeasonDef.glow}, inset 0 1px 0 rgba(255, 255, 255, 0.45)`
                        : 'none',
                    }}
                  >
                    <span className="text-[13px] leading-none">{sub.emoji}</span>
                    <span className="mt-1 line-clamp-1 text-[10px] font-bold leading-tight">
                      {sub.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable content area */}
        <div
          key={isSearching ? 'search' : `${selectedSeason}-${selectedSeason === 'hiver' ? activeTab : seasonSubTab}`}
          className="cozy-scroll cozy-tab-content flex-1 overflow-y-auto scroll-smooth px-4 pt-3.5 pb-12"
        >
          {isSearching && (
            <p className="mb-2.5 text-[12px] text-[#9FBAB0]">
              {visibleSectionIds.size === 0
                ? `Aucun réglage ne correspond à « ${searchQuery} ».`
                : `${visibleSectionIds.size} section${visibleSectionIds.size > 1 ? 's' : ''} trouvée${visibleSectionIds.size > 1 ? 's' : ''} pour « ${searchQuery} »`}
            </p>
          )}

          {!isWinterView && (
            <div className="space-y-3">
              <div
                className="rounded-[20px] p-4 shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${currentSeasonDef.glow} 0%, rgba(10, 26, 26, 0.72) 100%)`,
                  border: `1px solid ${currentSeasonDef.border}`,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[28px] leading-none">{currentSeasonDef.emoji}</span>
                  <div>
                    <h2 className="text-[17px] font-bold leading-tight text-white">
                      {currentSeasonDef.label}
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-snug text-[#D4E7E0]">
                      {currentSeasonDef.tagline}
                    </p>
                  </div>
                </div>
                <p className="mt-3 rounded-[12px] bg-black/25 px-3 py-2 text-[11.5px] leading-relaxed text-[#E2EFE9]">
                  Cet espace est prêt pour accueillir les effets de <strong>{currentSeasonDef.label.toLowerCase()}</strong>. Choisis un onglet ci-dessus puis dis-moi quel effet tu veux créer en premier !
                </p>
              </div>

              <div className="rounded-[20px] border border-white/10 bg-black/25 p-3.5">
                <h3 className="mb-2.5 text-[13.5px] font-bold text-[#F3F8F6]">
                  {currentSeasonDef.subtabs[seasonSubTab].title}
                </h3>
                <div className="space-y-2">
                  {currentSeasonDef.subtabs[seasonSubTab].items.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-start gap-2.5 rounded-[14px] border border-white/8 bg-white/[0.04] px-3 py-2.5"
                    >
                      <span className="mt-0.5 text-[18px] leading-none">{item.emoji}</span>
                      <div>
                        <p className="text-[13px] font-semibold text-white">{item.name}</p>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-[#9FBAB0]">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isWinterView && (
          <>

          {/* ================= AMBIANCE ================= */}

          {/* Decor, heure et photo */}
          {showSection('decor') && (
            <Card
              title="🖼️ Décor & ciel"
              open={isSectionOpen('decor')}
              onToggle={() => toggleSection('decor')}
            >
              <Note>
                Choisis un décor de Noël : le ciel suit l&apos;heure réelle (nuit, aube, matin, midi,
                après-midi, coucher de soleil).
              </Note>
              <ChoiceGrid
                options={[
                  '🌨️ Hiver',
                  '🌲 Forêt',
                  '🏔️ Chalet',
                  '🏘️ Village',
                  '🧊 Lac gelé',
                  '🎄 Sapin',
                  '🌌 Aurores',
                  '🎪 Marché de Noël',
                ]}
                value={settings.scene}
                cols={3}
                onChange={(v) => handleUpdate('scene', v)}
              />
              <ToggleRow
                label="Le ciel suit l'heure réelle"
                checked={settings.cycle_on}
                onChange={(v) => handleUpdate('cycle_on', v)}
              />
              <SliderRow
                label="Heure simulée (pour tester)"
                value={settings.sim_hour}
                max={24}
                format={(v) => (v === 0 ? 'heure réelle' : `${v - 1} h`)}
                onChange={(v) => handleUpdate('sim_hour', v)}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <ActionButton
                label="Choisir une photo de fond"
                color="#2E7D32"
                onClick={() => fileInputRef.current?.click()}
              />
              <ActionButton
                label="Retirer la photo (revenir au décor)"
                color="#37474F"
                onClick={() => {
                  handleUpdateMany({ hasbg: false, bgDataUrl: null });
                  showToast('Photo retirée');
                }}
              />
              <SliderRow
                label="Assombrir la photo"
                value={settings.dim}
                max={80}
                onChange={(v) => handleUpdate('dim', v)}
              />
              <Note>
                Une photo choisie remplace le décor intégré. Le ciel « Nuit » reste toujours nocturne.
              </Note>
            </Card>
          )}

          {/* Météo réelle */}
          {showSection('weather') && (
            <Card
              title="🌡️ Météo réelle (ville / village)"
              open={isSectionOpen('weather')}
              onToggle={() => toggleSection('weather')}
              switchChecked={settings.weather_on}
              onSwitchChange={(v) => handleUpdate('weather_on', v)}
            >
              <WeatherSettingsCard
                settings={settings}
                onUpdate={handleUpdate}
                onUpdateMany={handleUpdateMany}
                activePreviewSlider={isThermoPreview ? activePreviewSlider : null}
                previewActive={previewActive}
                onPreviewSliderChange={(s) => setActivePreviewSlider(s)}
                showToast={showToast}
              />
            </Card>
          )}

          {/* Aurores boréales */}
          {showSection('aurora') && (
            <Card
              title="🌌 Aurores boréales"
              open={isSectionOpen('aurora')}
              onToggle={() => toggleSection('aurora')}
              switchChecked={settings.aurora_on}
              onSwitchChange={(v) => handleUpdate('aurora_on', v)}
            >
              <ToggleRow
                label="Afficher les aurores boréales (la nuit)"
                checked={settings.aurora_on}
                onChange={(v) => handleUpdate('aurora_on', v)}
              />
              <p className="mt-2.5 mb-1.5 text-[14px] text-[#F3F7F4]">
                Couleur des aurores boréales (10 choix)
              </p>
              <div className="my-2 grid grid-cols-2 gap-2">
                {AURORA_COLOR_OPTIONS.map((opt, idx) => {
                  const selected = settings.aurora_color === idx;
                  const grad = `linear-gradient(125deg, ${opt.hexA} 0%, ${opt.hexB} 52%, ${opt.hexC} 100%)`;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleUpdate('aurora_color', idx)}
                      className="flex cursor-pointer items-center gap-2 rounded-[14px] px-2.5 py-2 text-left text-[12px] font-bold transition-[transform,filter,box-shadow,border-color] duration-150 hover:brightness-110 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                      style={{
                        background: selected
                          ? grad
                          : `linear-gradient(125deg, ${opt.hexA}44 0%, ${opt.hexB}38 52%, ${opt.hexC}38 100%)`,
                        color: '#FFFFFF',
                        border: `1.5px solid ${selected ? '#FFFFFF' : `${opt.hexA}88`}`,
                        boxShadow: selected
                          ? `0 0 14px ${opt.hexA}88, inset 0 1px 0 rgba(255,255,255,0.45)`
                          : 'inset 0 1px 0 rgba(255,255,255,0.12)',
                        textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                      }}
                    >
                      <span
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ring-1 ring-white/80"
                        style={{
                          background: selected ? 'rgba(15, 23, 42, 0.35)' : grad,
                          boxShadow: selected ? 'none' : `0 0 6px ${opt.hexA}99`,
                        }}
                      >
                        {selected && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <Note>
                Les aurores brillent automatiquement la nuit sur les décors intégrés et teintent doucement la neige.
              </Note>
            </Card>
          )}

          {/* La neige */}
          {showSection('snow') && (
            <Card
              title="❄️ Neige"
              open={isSectionOpen('snow')}
              onToggle={() => toggleSection('snow')}
              switchChecked={settings.snow_on}
              onSwitchChange={(v) => handleUpdate('snow_on', v)}
            >
              <ToggleRow
                label="Flocons réalistes & effets naturels"
                checked={settings.snow_realistic}
                onChange={(v) => handleUpdate('snow_realistic', v)}
              />
              <p className="mt-2 text-[14px] text-[#F3F7F4]">Taille des flocons</p>
              <ChoiceGrid
                options={['❄ Petits', '❅ Moyens', '❆ Gros']}
                value={settings.flake_size}
                cols={3}
                onChange={(v) => handleUpdate('flake_size', v)}
              />
              <p className="mt-2.5 text-[14px] text-[#F3F7F4]">Style des flocons</p>
              <ChoiceGrid
                options={['❄ Classiques', '✳ Cristaux', '〰 Flocons plats', '🌨 Mix naturel']}
                value={settings.flake_style}
                cols={2}
                onChange={(v) => handleUpdate('flake_style', v)}
              />
              <SliderRow
                label="Densité des flocons"
                value={settings.density}
                max={100}
                onChange={(v) => handleUpdate('density', v)}
              />
              <SliderRow
                label="Vitesse de chute"
                value={settings.speed}
                max={100}
                onChange={(v) => handleUpdate('speed', v)}
              />
              <SliderRow
                label="Accumulation au sol (vitesse)"
                value={settings.accum}
                max={100}
                onChange={(v) => handleUpdate('accum', v)}
              />
              <SliderRow
                label="Hauteur maximale de la neige au sol"
                value={settings.maxpile}
                max={100}
                onChange={(v) => handleUpdate('maxpile', v)}
              />
              <Note>
                Touche l&apos;écran : les flocons s&apos;écartent autour de ton curseur. En mode réaliste : profondeur 3D, flou de premier plan, bourrasques de vent et reflets de lumière.
              </Note>
            </Card>
          )}

          {/* Etoiles filantes */}
          {showSection('stars') && (
            <Card
              title="🌠 Étoiles filantes"
              open={isSectionOpen('stars')}
              onToggle={() => toggleSection('stars')}
              switchChecked={settings.stars_on}
              onSwitchChange={(v) => handleUpdate('stars_on', v)}
            >
              <ToggleRow
                label="Seulement la nuit (18 h – 7 h)"
                checked={settings.stars_night}
                onChange={(v) => handleUpdate('stars_night', v)}
              />
              <SliderRow
                label="Fréquence"
                value={settings.stars_freq}
                max={3}
                format={(v) =>
                  v === 0 ? 'rare' : v === 1 ? 'normale' : v === 2 ? 'fréquente' : 'très fréquente'
                }
                onChange={(v) => handleUpdate('stars_freq', v)}
              />
              <SliderRow
                label="Vitesse des étoiles filantes"
                value={settings.stars_speed}
                max={100}
                format={(v) => `${Math.round(35 + v * 1.85)} %`}
                onChange={(v) => handleUpdate('stars_speed', v)}
              />
              <p className="mt-2.5 mb-1 text-[14px] text-[#F3F7F4]">
                Couleurs des étoiles filantes (choix multiple)
              </p>
              <div className="my-2 grid grid-cols-2 gap-2">
                {STAR_COLOR_OPTIONS.map((opt, idx) => {
                  const selected = (settings.stars_colors || [0]).includes(idx);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => toggleStarColor(idx)}
                      className="flex cursor-pointer items-center gap-2 rounded-[14px] px-3 py-2 text-left text-[12px] font-bold transition-all duration-150 hover:brightness-110 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                      style={{
                        background: selected
                          ? `linear-gradient(135deg, ${opt.hex}F0 0%, ${opt.hex}C4 100%)`
                          : `linear-gradient(135deg, ${opt.hex}44 0%, ${opt.hex}24 100%)`,
                        color: selected ? '#0F172A' : '#FFFFFF',
                        border: `1.5px solid ${selected ? '#FFFFFF' : `${opt.hex}99`}`,
                        boxShadow: selected
                          ? `0 0 14px ${opt.hex}88, inset 0 1px 0 rgba(255,255,255,0.55)`
                          : `inset 0 1px 0 ${opt.hex}33`,
                        textShadow: selected ? 'none' : '0 1px 2px rgba(0,0,0,0.65)',
                      }}
                    >
                      <span
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ring-1"
                        style={{
                          backgroundColor: selected ? 'rgba(15, 23, 42, 0.16)' : opt.hex,
                          borderColor: selected ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255,255,255,0.75)',
                          boxShadow: selected ? 'none' : `0 0 6px ${opt.hex}`,
                        }}
                      >
                        {selected && <Check className="h-3 w-3 text-[#0F172A]" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <Note>Elles apparaissent sur la nuit étoilée ou sur une photo sombre.</Note>
            </Card>
          )}

          {/* Vibrations cloche & feux d'artifice */}
          {showSection('vibrations') && (
            <Card
              title="📳 Vibrations"
              open={isSectionOpen('vibrations')}
              onToggle={() => toggleSection('vibrations')}
              switchChecked={vibAnyOn}
              onSwitchChange={(v) =>
                handleUpdateMany({ vib_bell_on: v, vib_firework_on: v })
              }
            >
              <ToggleRow
                label="Vibration de la cloche"
                checked={settings.vib_bell_on}
                onChange={(v) => handleUpdate('vib_bell_on', v)}
              />
              <ToggleRow
                label="Vibration des feux d'artifice"
                checked={settings.vib_firework_on}
                onChange={(v) => handleUpdate('vib_firework_on', v)}
              />
              <SliderRow
                label="Longueur de la vibration"
                value={settings.vib_duration}
                max={100}
                format={(v) => `${30 + v * 2} %`}
                onChange={(v) => handleUpdate('vib_duration', v)}
              />
              <ActionButton
                label="📳 Tester la vibration"
                color="#1B5E20"
                onClick={() => {
                  onTestVibration();
                  showToast('Vibration testée !');
                }}
              />
              <Note>
                Active ou coupe séparément les vibrations au toucher de la cloche et à l&apos;explosion
                des feux d&apos;artifice sur les cadeaux, et règle leur longueur (de courte à longue).
              </Note>
            </Card>
          )}

          {/* ================= PERSONNAGES ================= */}

          {/* Pere Noel & cloche */}
          {showSection('santa') && (
            <Card
              title="🎅 Père Noël & cloche"
              open={isSectionOpen('santa')}
              onToggle={() => toggleSection('santa')}
              switchChecked={settings.santa_on}
              onSwitchChange={(v) => handleUpdate('santa_on', v)}
              dimBodyWhenOff={false}
              transparentChrome={previewActive}
            >
              <div
                aria-disabled={!settings.santa_on}
                className={
                  !settings.santa_on ? 'pointer-events-none select-none opacity-40' : ''
                }
              >
                <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                  {!settings.santa_on && (
                    <p className="mb-2 rounded-[12px] border border-white/10 bg-black/20 px-3 py-1.5 text-[12px] text-[#C8D6CE]">
                      Traîneau désactivé — active l&apos;interrupteur du titre pour régler le Père Noël.
                    </p>
                  )}
                  <SettingImage src="/assets/arrival_1.png" alt="Le Père Noël" />
                  <SliderRow
                    label="Fréquence de passage"
                    value={settings.santa_freq}
                    max={3}
                    format={freqLabel4}
                    onChange={(v) => handleUpdate('santa_freq', v)}
                  />
                  <SliderRow
                    label="Vitesse du traîneau"
                    value={settings.santa_speed}
                    max={100}
                    format={(v) => `${100 + 2 * v} dp/s`}
                    onChange={(v) => handleUpdate('santa_speed', v)}
                  />
                </div>
                <SliderRow
                  label="Hauteur du passage"
                  value={settings.santa_height}
                  max={100}
                  format={(v) => `${5 + Math.floor((55 * v) / 100)} % de l’écran`}
                  onChange={(v) => handleUpdate('santa_height', v)}
                  onDragStateChange={(d) => setActivePreviewSlider(d ? 'santa_height' : null)}
                  previewDimmed={previewActive && activePreviewSlider !== 'santa_height'}
                  previewActive={activePreviewSlider === 'santa_height'}
                />
                <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                  <SliderRow
                    label="Nombre de cadeaux"
                    value={settings.santa_gifts}
                    min={1}
                    max={10}
                    format={(v) => `${v}`}
                    onChange={(v) => handleUpdate('santa_gifts', v)}
                  />
                  <ActionButton
                    label="Faire passer le traîneau maintenant"
                    color="#C62828"
                    onClick={() => {
                      onTrigger('call_santa');
                      showToast('Le traîneau passe dans le ciel !');
                    }}
                  />
                </div>
              </div>

              <div
                className="my-3 pt-2 transition-[border-color] duration-150"
                style={{ borderTop: previewActive ? '1px solid transparent' : '1px solid rgba(255,255,255,0.15)' }}
              >
                <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                  <ToggleRow
                    label="Cloche / boule interactive"
                    checked={settings.bell_on}
                    onChange={(v) => handleUpdate('bell_on', v)}
                  />
                </div>
                <div
                  aria-disabled={!settings.bell_on}
                  className={
                    !settings.bell_on ? 'pointer-events-none select-none opacity-40' : ''
                  }
                >
                  <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                    <p className="mt-1.5 mb-1 text-[14px] text-[#F3F7F4]">
                      Cloches, grelots (10) &amp; boules de Noël (5)
                    </p>
                    <HorizontalPreviewCarousel
                      kind="bell"
                      options={BELL_STYLE_OPTIONS}
                      value={settings.bell_style}
                      onChange={(v) => handleUpdate('bell_style', v)}
                    />
                  </div>
                  <SliderRow
                    label="Position horizontale (gauche ↔ droite)"
                    value={settings.bell_x}
                    max={100}
                    onChange={(v) => handleUpdate('bell_x', v)}
                    onDragStateChange={(d) => setActivePreviewSlider(d ? 'bell_x' : null)}
                    previewDimmed={previewActive && activePreviewSlider !== 'bell_x'}
                    previewActive={activePreviewSlider === 'bell_x'}
                  />
                  <SliderRow
                    label="Hauteur sur l'écran (haut ↔ bas)"
                    value={settings.bell_y}
                    max={90}
                    onChange={(v) => handleUpdate('bell_y', v)}
                    onDragStateChange={(d) => setActivePreviewSlider(d ? 'bell_y' : null)}
                    previewDimmed={previewActive && activePreviewSlider !== 'bell_y'}
                    previewActive={activePreviewSlider === 'bell_y'}
                  />
                  <SliderRow
                    label="Longueur de la ficelle"
                    value={settings.bell_cord}
                    max={100}
                    onChange={(v) => handleUpdate('bell_cord', v)}
                    onDragStateChange={(d) => setActivePreviewSlider(d ? 'bell_cord' : null)}
                    previewDimmed={previewActive && activePreviewSlider !== 'bell_cord'}
                    previewActive={activePreviewSlider === 'bell_cord'}
                  />
                  <div
                    className="mt-3 pt-2 transition-opacity duration-150"
                    style={{
                      borderTop: previewActive ? '1px solid transparent' : '1px solid rgba(255,255,255,0.12)',
                      opacity: previewActive ? 0.06 : 1,
                    }}
                  >
                    <ToggleRow
                      label="Son de la cloche"
                      checked={settings.bell_sound_on}
                      onChange={(v) => handleUpdate('bell_sound_on', v)}
                    />
                    <div
                      aria-disabled={!settings.bell_sound_on}
                      className={!settings.bell_sound_on ? 'pointer-events-none select-none opacity-40' : ''}
                    >
                      <p className="mt-1.5 mb-1.5 text-[13px] text-[#B9CFC3]">
                        Choisis ton son de cloche (18 sons — appuie pour écouter)
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {BELL_SOUND_OPTIONS.map((label, idx) => {
                          const active = settings.bell_sound === idx;
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => {
                                handleUpdate('bell_sound', idx);
                                onPreviewBellSound?.(idx);
                              }}
                              className="rounded-[12px] px-2 py-2 text-center text-[12px] font-medium leading-tight text-white transition-all active:scale-[0.98]"
                              style={{
                                backgroundColor: active ? '#C62828' : 'rgba(255,255,255,0.13)',
                                border: active ? '2px solid #FFD166' : '1px solid rgba(255,255,255,0.08)',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2">
                        <ActionButton
                          label="🔊 Tester le son de la cloche"
                          color="#2E7D32"
                          onClick={() => {
                            onPreviewBellSound?.(settings.bell_sound);
                            showToast(BELL_SOUND_OPTIONS[settings.bell_sound] ?? 'Cloche !');
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                <Note>
                  Le Père Noël traverse le ciel en traîneau avec ses rennes et laisse tomber des cadeaux.
                  Appuie sur la cloche ou la boule à neige à l&apos;endroit choisi sur l&apos;écran pour
                  lancer son passage, ou sur un cadeau au sol pour le faire exploser en feu
                  d&apos;artifice multicolore !
                </Note>
              </div>
            </Card>
          )}

          {/* Bonhomme de neige */}
          {showSection('snowman') && (
            <Card
              title="⛄ Bonhomme de neige"
              open={isSectionOpen('snowman')}
              onToggle={() => toggleSection('snowman')}
              switchChecked={settings.snowman_on}
              onSwitchChange={(v) => handleUpdate('snowman_on', v)}
            >
              <p className="mt-1 mb-1 text-[14px] text-[#F3F7F4]">
                Position par rapport aux applications
              </p>
              <ChoiceGrid
                options={['Derrière les applications', 'Devant les applications']}
                value={settings.snowman_front ? 1 : 0}
                cols={2}
                onChange={(v) => handleUpdate('snowman_front', v === 1)}
              />
              <p className="mt-2.5 mb-1 text-[14px] text-[#F3F7F4]">
                Choisir le bonhomme de neige à 3 boules (10 modèles)
              </p>
              <HorizontalPreviewCarousel
                kind="snowman"
                options={SNOWMAN_STYLE_OPTIONS}
                value={settings.snowman_style}
                onChange={(v) => handleUpdate('snowman_style', v)}
              />
              <SliderRow
                label="Taille du bonhomme de neige"
                value={settings.size_snowman}
                max={100}
                format={(v) => `${50 + v} %`}
                onChange={(v) => handleUpdate('size_snowman', v)}
              />
              <SliderRow
                label="Délai d'apparition du bonhomme principal"
                value={settings.snowman_respawn ?? 0}
                max={SNOWMAN_RESPAWN_LABELS.length - 1}
                format={(v) => SNOWMAN_RESPAWN_LABELS[Math.max(0, Math.min(SNOWMAN_RESPAWN_LABELS.length - 1, v))]}
                onChange={(v) => handleUpdate('snowman_respawn', v)}
              />
              <SliderRow
                label="Sensibilité aux chocs"
                value={settings.shake}
                max={100}
                onChange={(v) => handleUpdate('shake', v)}
              />
              <ActionButton
                label="Secouer / faire tomber le bonhomme"
                color="#C62828"
                onClick={() => {
                  onTrigger('call_shake');
                  showToast('Secousse déclenchée !');
                }}
              />
              <Note>
                La nuit, il tient une lanterne dorée qui éclaire la neige ; le jour, il porte des
                lunettes de soleil. Déplace-le n&apos;importe où à l&apos;écran : il reste droit en
                s&apos;inclinant légèrement vers ton mouvement, retombe toujours droit au sol quand tu le
                lâches, et se casse puis se reconstruit si tu le lâches au-dessus de la moitié de
                l&apos;écran !
              </Note>
            </Card>
          )}

          {/* Lutins de Noel */}
          {showSection('elves') && (
            <Card
              title="🧝 Lutins"
              open={isSectionOpen('elves')}
              onToggle={() => toggleSection('elves')}
              switchChecked={settings.elves_on}
              onSwitchChange={(v) => handleUpdate('elves_on', v)}
            >
              <p className="mt-1 mb-1 text-[14px] text-[#F3F7F4]">
                Choisir le modèle des lutins (10 styles)
              </p>
              <HorizontalPreviewCarousel
                kind="elf"
                options={ELF_STYLE_OPTIONS}
                value={settings.elf_style}
                onChange={(v) => handleUpdate('elf_style', v)}
              />
              <ToggleRow
                label="Modèle aléatoire à chaque passage"
                checked={settings.elf_random_style}
                onChange={(v) => handleUpdate('elf_random_style', v)}
              />
              <p className="mt-2.5 mb-1 text-[14px] text-[#F3F7F4]">
                Action des lutins
              </p>
              <ChoiceGrid
                options={[
                  'Boules de neige',
                  'Bonhomme de neige',
                  'Pousser bonhomme',
                  'Au hasard',
                  'Pêche sur glace',
                  'Feu de camp',
                  'Patin à glace',
                  'Bataille (2 équipes)',
                  'Luge en duo',
                  'Ski',
                ]}
                value={settings.elf_mode}
                cols={2}
                onChange={(v) => handleUpdate('elf_mode', v)}
              />
              <SliderRow
                label="Nombre de lutins par animation"
                value={settings.elf_count}
                max={6}
                format={(v) =>
                  v === 0 ? 'Aléatoire (1–2)' : v === 1 ? '1 lutin' : `${v} lutins`
                }
                onChange={(v) => handleUpdate('elf_count', v)}
              />
              <SliderRow
                label="Vitesse de réapparition"
                value={settings.elf_respawn}
                max={11}
                format={(v) => ELF_RESPAWN_LABELS[v] ?? '10 min'}
                onChange={(v) => handleUpdate('elf_respawn', v)}
              />
              <SliderRow
                label="Taille du splash de neige"
                value={settings.splat_size}
                max={100}
                format={(v) => `${50 + v} %`}
                onChange={(v) => handleUpdate('splat_size', v)}
              />
              <SliderRow
                label="Vitesse de déplacement"
                value={settings.elf_speed}
                max={100}
                format={(v) => `${30 + Math.floor((140 * v) / 100)} %`}
                onChange={(v) => handleUpdate('elf_speed', v)}
              />
              <SliderRow
                label="Taille des lutins"
                value={settings.elf_size}
                max={100}
                format={(v) => `${25 + Math.floor((125 * v) / 100)} %`}
                onChange={(v) => handleUpdate('elf_size', v)}
              />
              <ActionButton
                label="Faire venir les lutins maintenant"
                color="#2E7D32"
                onClick={() => {
                  if (settings.elf_mode === 2 && !isSnowmanStanding()) {
                    showToast('Le bonhomme doit être debout pour que les lutins le poussent !');
                    return;
                  }
                  onTrigger('call_elves');
                  showToast('Les lutins arrivent !');
                }}
              />
              <Note>
                Les lutins peuvent lancer des boules de neige, construire un bonhomme de neige
                classique différent du tien, pousser le bonhomme, pêcher sur glace, préparer un feu
                de camp ou faire du patin à glace avec pirouettes et dérapages. À plusieurs, ils
                se coordonnent et interagissent avec le bonhomme de neige !
              </Note>
            </Card>
          )}

          {/* Télésiège alpin & télécabines */}
          {showSection('chairlift') && (
            <Card
              title="🚠 Télésiège & télécabines"
              open={isSectionOpen('chairlift')}
              onToggle={() => toggleSection('chairlift')}
              switchChecked={settings.chairlift_on}
              onSwitchChange={(v) => handleUpdate('chairlift_on', v)}
            >
              <p className="mt-1 mb-1 text-[14px] text-[#F3F7F4]">Type de véhicules</p>
              <ChoiceGrid
                options={['Mélange', 'Télésièges seuls', 'Télécabines seules']}
                value={settings.chairlift_vehicle}
                cols={3}
                onChange={(v) => handleUpdate('chairlift_vehicle', v)}
              />
              <SliderRow
                label="Fréquence de passage"
                value={settings.chairlift_freq}
                max={4}
                format={(v) =>
                  ['Très rare', 'Rare', 'Normale', 'Fréquente', 'En continu'][v] ?? 'Normale'
                }
                onChange={(v) => handleUpdate('chairlift_freq', v)}
              />
              <SliderRow
                label="Hauteur du câble"
                value={settings.chairlift_height - 10}
                max={55}
                format={(v) => `${10 + v} %`}
                onChange={(v) => handleUpdate('chairlift_height', 10 + v)}
              />
              <SliderRow
                label="Taille des cabines / sièges"
                value={settings.chairlift_size - 60}
                max={100}
                format={(v) => `${60 + v} %`}
                onChange={(v) => handleUpdate('chairlift_size', 60 + v)}
              />
              <SliderRow
                label="Mélange skieurs / snowboarders"
                value={settings.chairlift_snowboard_pct}
                max={100}
                format={(v) => `${100 - v} % ski · ${v} % surf`}
                onChange={(v) => handleUpdate('chairlift_snowboard_pct', v)}
              />
              <p className="mt-2 mb-1 text-[14px] text-[#F3F7F4]">Sens de circulation</p>
              <ChoiceGrid
                options={['Gauche → Droite', 'Droite → Gauche', 'Les deux']}
                value={settings.chairlift_dir}
                cols={3}
                onChange={(v) => handleUpdate('chairlift_dir', v)}
              />
              <Note>
                Les lutins skieurs (avec bâtons animés) et snowboarders traversent en télésiège ou
                en télécabines éclairées. Touche une cabine ou un siège pour les décrocher !
              </Note>
            </Card>
          )}

          {/* ================= EFFETS & ECRAN ================= */}

          {/* Stalactites */}
          {showSection('stalactites') && (
            <Card
              title="🧊 Stalactites"
              open={isSectionOpen('stalactites')}
              onToggle={() => toggleSection('stalactites')}
              switchChecked={settings.stalactites_on}
              onSwitchChange={(v) => handleUpdate('stalactites_on', v)}
              transparentChrome={previewActive}
            >
              <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                <p className="mt-1 mb-1 text-[14px] text-[#F3F7F4]">
                  Style des stalactites
                </p>
                <ChoiceGrid
                  options={STALACTITE_STYLE_OPTIONS}
                  value={settings.stalactite_style}
                  cols={2}
                  onChange={(v) => handleUpdate('stalactite_style', v)}
                />
                <SliderRow
                  label="Quantité de stalactites"
                  value={settings.stalactite_count}
                  max={12}
                  format={(v) => `${2 + v}`}
                  onChange={(v) => handleUpdate('stalactite_count', v)}
                />
              </div>
              <SliderRow
                label="Taille des stalactites"
                value={settings.stalactite_size}
                max={100}
                format={(v) => `${50 + v} %`}
                onChange={(v) => handleUpdate('stalactite_size', v)}
                onDragStateChange={(d) => setActivePreviewSlider(d ? 'stalactite_size' : null)}
                previewDimmed={previewActive && activePreviewSlider !== 'stalactite_size'}
                previewActive={activePreviewSlider === 'stalactite_size'}
              />
              <SliderRow
                label="Transparence des stalactites"
                value={settings.stalactite_opacity}
                max={100}
                onChange={(v) => handleUpdate('stalactite_opacity', v)}
                onDragStateChange={(d) => setActivePreviewSlider(d ? 'stalactite_opacity' : null)}
                previewDimmed={previewActive && activePreviewSlider !== 'stalactite_opacity'}
                previewActive={activePreviewSlider === 'stalactite_opacity'}
              />
              <div className="transition-opacity duration-150" style={{ opacity: previewActive ? 0.06 : 1 }}>
                <SliderRow
                  label="Délai de régénération"
                  value={settings.stalactite_regen}
                  max={115}
                  format={(v) => `${5 + v} s`}
                  onChange={(v) => handleUpdate('stalactite_regen', v)}
                />
                <Note>
                  Touche ou glisse sur une stalactite pour la faire tomber : elle se brise en éclats de
                  glace sur le sol.
                </Note>
              </div>
            </Card>
          )}

          {/* Chasse-neige */}
          {showSection('plow') && (
            <Card
              title="🚜 Chasse-neige"
              open={isSectionOpen('plow')}
              onToggle={() => toggleSection('plow')}
              switchChecked={plowAnyOn}
              onSwitchChange={(v) =>
                v
                  ? handleUpdateMany({
                      tap_plow_on: true,
                      plowfreq: settings.plowfreq > 0 ? settings.plowfreq : 2,
                    })
                  : handleUpdateMany({ tap_plow_on: false, plowfreq: 0 })
              }
            >
              <SettingImage src="/assets/plow.png" alt="Le chasse-neige" />
              <ToggleRow
                label="Passage au toucher en bas de l'écran"
                checked={settings.tap_plow_on}
                onChange={(v) => handleUpdate('tap_plow_on', v)}
              />
              <SliderRow
                label="Fréquence de passage"
                value={settings.plowfreq}
                max={4}
                format={(v) =>
                  v === 0
                    ? 'jamais'
                    : v === 1
                      ? 'rare (~10 min)'
                      : v === 2
                        ? 'normale (~5 min)'
                        : v === 3
                          ? 'fréquente (~2 min)'
                          : 'très fréquente (~1 min)'
                }
                onChange={(v) => handleUpdate('plowfreq', v)}
              />
              <SliderRow
                label="Vitesse de roulage"
                value={settings.plowspeed}
                max={100}
                onChange={(v) => handleUpdate('plowspeed', v)}
              />
              <SliderRow
                label="Taille du chasse-neige"
                value={settings.size_plow}
                max={100}
                format={(v) => `${50 + v} %`}
                onChange={(v) => handleUpdate('size_plow', v)}
              />
              <SliderRow
                label="Hauteur du sautillement"
                value={settings.plow_bounce}
                max={100}
                onChange={(v) => handleUpdate('plow_bounce', v)}
              />
              <ToggleRow
                label="Neige soulevée derrière le chasse-neige"
                checked={settings.plow_wake}
                onChange={(v) => handleUpdate('plow_wake', v)}
              />
              <ToggleRow
                label="Faire tout le tour de l'écran"
                checked={settings.plow_loop}
                onChange={(v) => handleUpdate('plow_loop', v)}
              />
              <ActionButton
                label="Le faire passer maintenant"
                color="#2E7D32"
                onClick={() => {
                  onTrigger('call_plow');
                  showToast('Chasse-neige en route !');
                }}
              />
              <Note>
                Le gyrophare clignote, les roues tournent, l&apos;échappement fume et le tas de neige
                grossit pendant la traversée.
              </Note>
              <Note>Tu peux aussi l&apos;appeler en touchant le bas de l&apos;écran.</Note>
            </Card>
          )}

          {/* Neige sur les icones */}
          {showSection('icons') && (
            <Card
              title="🏠 Neige sur icônes"
              open={isSectionOpen('icons')}
              onToggle={() => toggleSection('icons')}
              switchChecked={settings.ledge_on}
              onSwitchChange={(v) => handleUpdate('ledge_on', v)}
            >
              <SliderRow
                label="Vitesse d'accumulation"
                value={settings.ledge_rate}
                max={100}
                onChange={(v) => handleUpdate('ledge_rate', v)}
              />
              <Note>
                La neige s&apos;accumule sur le dessus des icônes : quand il y en a trop, elle déborde
                et tombe au sol en poussière très fine des deux côtés sans faire monter le niveau de la
                neige au sol.
              </Note>
              <p className="mt-3.5 mb-1 text-[15px] font-bold text-[#FFD166]">
                📐 Calibrage de la grille
              </p>
              <ToggleRow
                label="Afficher la grille de repérage (rectangles roses)"
                checked={settings.grid_show}
                onChange={(v) => handleUpdate('grid_show', v)}
              />
              <SliderRow
                label="Colonnes"
                value={settings.grid_cols}
                max={3}
                format={(v) => `${3 + v}`}
                onChange={(v) => handleUpdate('grid_cols', v)}
              />
              <SliderRow
                label="Lignes"
                value={settings.grid_rows}
                max={6}
                format={(v) => `${3 + v}`}
                onChange={(v) => handleUpdate('grid_rows', v)}
              />
              <SliderRow
                label="Marge en haut"
                value={settings.grid_top}
                max={30}
                onChange={(v) => handleUpdate('grid_top', v)}
              />
              <SliderRow
                label="Marge en bas (au-dessus du dock)"
                value={settings.grid_bottom}
                max={35}
                onChange={(v) => handleUpdate('grid_bottom', v)}
              />
              <SliderRow
                label="Position horizontale"
                value={settings.grid_x}
                max={100}
                format={(v) => `${Math.trunc((v - 50) * 0.4)}%`}
                onChange={(v) => handleUpdate('grid_x', v)}
              />
              <SliderRow
                label="Position verticale"
                value={settings.grid_y}
                max={100}
                format={(v) => `${Math.trunc((v - 50) * 0.4)}%`}
                onChange={(v) => handleUpdate('grid_y', v)}
              />
              <SliderRow
                label="Taille des icônes"
                value={settings.icon_size}
                max={44}
                format={(v) => `${36 + v} dp`}
                onChange={(v) => handleUpdate('icon_size', v)}
              />
              <SliderRow
                label="Réglage fin vertical"
                value={settings.icon_fine}
                max={40}
                format={(v) => `${v - 20} dp`}
                onChange={(v) => handleUpdate('icon_fine', v)}
              />
              <SliderRow
                label="Icônes dans le dock"
                value={settings.dock_n}
                max={6}
                format={(v) => (v === 0 ? 'aucune' : `${v}`)}
                onChange={(v) => handleUpdate('dock_n', v)}
              />
              <SliderRow
                label="Hauteur du dock"
                value={settings.dock_pos}
                max={15}
                onChange={(v) => handleUpdate('dock_pos', v)}
              />

              <p className="mt-4 mb-1 text-[15px] font-bold text-[#FFD166]">
                📱 Schéma de ton écran d&apos;accueil
              </p>
              <Note>
                Coche uniquement les cases où tu as des applications pour que la neige s&apos;accumule
                uniquement dessus :
              </Note>
              <div className="my-2 flex gap-2">
                <button
                  type="button"
                  onClick={enableAllLedgeSlots}
                  className="cozy-action-btn flex-1 cursor-pointer rounded-[14px] px-3 py-2 text-[12px] font-bold text-white"
                  style={{
                    background: 'linear-gradient(135deg, #16A36E 0%, #0F6E4A 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    boxShadow: '0 4px 12px rgba(22, 163, 110, 0.28)',
                  }}
                >
                  ✓ Tout cocher
                </button>
                <button
                  type="button"
                  onClick={disableAllLedgeSlots}
                  className="cozy-action-btn flex-1 cursor-pointer rounded-[14px] px-3 py-2 text-[12px] font-bold text-white"
                  style={{
                    background: 'linear-gradient(135deg, #435561 0%, #2B3942 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                  }}
                >
                  ✕ Tout décocher
                </button>
              </div>
              <div
                className="mt-2 rounded-[18px] p-3"
                style={{
                  backgroundColor: 'rgba(7, 18, 28, 0.72)',
                  border: '1px solid rgba(255, 209, 102, 0.3)',
                }}
              >
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${gridColsCount}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: totalGridSlots }, (_, idx) => {
                    const active = !disabledSet.has(idx);
                    return (
                      <button
                        key={`g-${idx}`}
                        type="button"
                        onClick={() => toggleLedgeSlot(idx)}
                        className="flex h-10 flex-col items-center justify-center rounded-[10px] text-[11px] font-bold transition active:scale-95"
                        style={{
                          backgroundColor: active
                            ? 'rgba(134, 191, 245, 0.25)'
                            : 'rgba(255, 255, 255, 0.05)',
                          color: active ? '#EAF4FF' : 'rgba(255,255,255,0.32)',
                          border: `1.5px ${active ? 'solid #86BFF5' : 'dashed rgba(255,255,255,0.2)'}`,
                        }}
                        title={`Case ${idx + 1}`}
                      >
                        <span className="leading-none">{active ? '❄️ ✓' : '—'}</span>
                      </button>
                    );
                  })}
                </div>
                {settings.dock_n > 0 && (
                  <>
                    <div className="my-2 h-[1px] w-full bg-white/15" />
                    <p className="mb-1.5 text-center text-[11px] font-semibold text-[#B9CFC3]">
                      Dock du bas
                    </p>
                    <div
                      className="grid gap-1.5"
                      style={{ gridTemplateColumns: `repeat(${settings.dock_n}, minmax(0, 1fr))` }}
                    >
                      {Array.from({ length: settings.dock_n }, (_, k) => {
                        const idx = totalGridSlots + k;
                        const active = !disabledSet.has(idx);
                        return (
                          <button
                            key={`d-${idx}`}
                            type="button"
                            onClick={() => toggleLedgeSlot(idx)}
                            className="flex h-10 flex-col items-center justify-center rounded-[10px] text-[11px] font-bold transition active:scale-95"
                            style={{
                              backgroundColor: active
                                ? 'rgba(255, 209, 102, 0.24)'
                                : 'rgba(255, 255, 255, 0.05)',
                              color: active ? '#FFD166' : 'rgba(255,255,255,0.32)',
                              border: `1.5px ${active ? 'solid #FFD166' : 'dashed rgba(255,255,255,0.2)'}`,
                            }}
                            title={`Dock ${k + 1}`}
                          >
                            <span className="leading-none">{active ? '❄️ ✓' : '—'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </Card>
          )}

          {/* Inclinaison */}
          {showSection('tilt') && (
            <Card
              title="📱 Inclinaison"
              open={isSectionOpen('tilt')}
              onToggle={() => toggleSection('tilt')}
              switchChecked={tiltAnyOn}
              onSwitchChange={(v) =>
                handleUpdateMany({ tilt_snow: v, tilt_man: v, tilt_ledge: v })
              }
            >
              <ToggleRow
                label="La neige du sol glisse dans le coin"
                checked={settings.tilt_snow}
                onChange={(v) => handleUpdate('tilt_snow', v)}
              />
              <ToggleRow
                label="Le bonhomme de neige roule dans le coin"
                checked={settings.tilt_man}
                onChange={(v) => handleUpdate('tilt_man', v)}
              />
              <ToggleRow
                label="La neige des icônes glisse en poudreuse"
                checked={settings.tilt_ledge}
                onChange={(v) => handleUpdate('tilt_ledge', v)}
              />
              <SliderRow
                label="Sensibilité à l'inclinaison"
                value={settings.tilt_sens}
                max={100}
                onChange={(v) => handleUpdate('tilt_sens', v)}
              />
              <SliderRow
                label="Simuler l'inclinaison (bureau)"
                value={settings.sim_tilt}
                min={-100}
                max={100}
                format={(v) => (v === 0 ? 'plat (0 %)' : `${v > 0 ? '+' : ''}${v} %`)}
                onChange={(v) => handleUpdate('sim_tilt', v)}
              />
              {settings.sim_tilt !== 0 && (
                <ActionButton
                  label="Remettre à plat"
                  color="#37474F"
                  onClick={() => handleUpdate('sim_tilt', 0)}
                />
              )}
              <Note>
                Penche vers la droite ou vers la gauche : la neige glisse et s&apos;entasse dans le
                coin le plus bas, et le bonhomme de neige roule.
              </Note>
            </Card>
          )}

          {/* ================= APP & EXPORT ================= */}

          {/* Événements automatiques & Modes de fête */}
          {showSection('events') && (
            <Card
              title="🎆 Événements & modes de fête"
              open={isSectionOpen('events')}
              onToggle={() => toggleSection('events')}
            >
              <ToggleRow
                label="Déclenchement auto du Réveillon (31 déc. → 1er janv.)"
                checked={settings.event_auto_nye}
                onChange={(v) => handleUpdate('event_auto_nye', v)}
              />
              <p className="mt-2 mb-1 text-[14px] text-[#F3F7F4]">Mode de fête (en 1 clic)</p>
              <ChoiceGrid
                options={[
                  'Auto (calendrier)',
                  'Normal',
                  'Réveillon / Nouvel An',
                  'Fête de Noël',
                  'Nuit de gala',
                ]}
                value={settings.event_mode}
                cols={2}
                onChange={(v) => {
                  handleUpdate('event_mode', v);
                  const names = [
                    'Calendrier automatique activé',
                    'Ambiance normale',
                    'Mode Réveillon / Nouvel An activé',
                    'Mode Fête de Noël activé',
                    'Mode Nuit de gala activé',
                  ];
                  showToast(names[v] ?? 'Mode mis à jour');
                }}
              />
              <div className="mt-2.5">
                <ActionButton
                  label="🎆 Lancer le compte à rebours (30 s)"
                  color="#D97706"
                  onClick={() => {
                    onTrigger('call_nye_show');
                    showToast('Les lutins s’installent pour le feu d’artifice !');
                  }}
                />
              </div>
              <Note>
                Pour le Réveillon (ou via le bouton ci-dessus), les lutins s&apos;installent sur
                des chaises pliantes ou directement sur la neige avec cierges magiques et lèvent les
                yeux pendant le compte à rebours puis le grand feu d&apos;artifice de minuit.
              </Note>
            </Card>
          )}

          {/* Mode économie de batterie */}
          {showSection('battery') && (
            <Card
              title="🔋 Économie de batterie"
              open={isSectionOpen('battery')}
              onToggle={() => toggleSection('battery')}
            >
              <div
                className="mb-2.5 rounded-xl px-3 py-2 text-[13px] font-medium"
                style={{
                  backgroundColor: batteryStatus?.active
                    ? 'rgba(245, 158, 11, 0.16)'
                    : 'rgba(16, 185, 129, 0.12)',
                  border: batteryStatus?.active
                    ? '1px solid rgba(251, 191, 36, 0.4)'
                    : '1px solid rgba(52, 211, 153, 0.28)',
                  color: batteryStatus?.active ? '#FDE68A' : '#A7F3D0',
                }}
              >
                {batteryStatus?.active
                  ? 'Mode économie actif (~30 ips, effets allégés)'
                  : 'Mode fluidité normale'}
                {batteryStatus?.supported && batteryStatus.levelPct !== null
                  ? ` · Batterie : ${batteryStatus.levelPct} %${batteryStatus.charging ? ' (en charge)' : ''}`
                  : ''}
              </div>
              <p className="mt-1 mb-1 text-[14px] text-[#F3F7F4]">Comportement</p>
              <ChoiceGrid
                options={['Auto (batterie faible)', 'Toujours actif', 'Désactivé']}
                value={settings.battery_saver_mode}
                cols={3}
                onChange={(v) => handleUpdate('battery_saver_mode', v)}
              />
              <SliderRow
                label="Seuil de batterie faible"
                value={settings.battery_saver_threshold - 10}
                max={40}
                format={(v) => `${10 + v} %`}
                onChange={(v) => handleUpdate('battery_saver_threshold', 10 + v)}
              />
              <Note>
                Sur Android, l&apos;application détecte automatiquement le mode économie
                d&apos;énergie du téléphone ainsi que le niveau de batterie. Quand il s&apos;active,
                la fréquence d&apos;images et les particules secondaires sont réduites pour
                économiser la batterie.
              </Note>
            </Card>
          )}

          {/* Export GitHub Actions build.yml & projet Android */}
          {showSection('export') && (
            <Card
              title="📦 Export GitHub Actions"
              open={isSectionOpen('export')}
              onToggle={() => toggleSection('export')}
            >
              <Note>
                Télécharge la structure Android simplifiée : un seul workflow{' '}
                <strong className="text-[#FFD166]">.github/workflows/build.yml</strong>, les sources
                Kotlin dans <strong className="text-[#FFD166]">android/</strong> et les images dans{' '}
                <strong className="text-[#FFD166]">public/assets/</strong>.
              </Note>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadExportFile('/downloads/cozy-neige-latest.zip', 'cozy-neige-latest.zip')
                  }
                  className="cozy-action-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] px-4 py-3 text-[14px] font-bold text-white"
                  style={{
                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    boxShadow: '0 6px 18px rgba(37, 99, 235, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  }}
                >
                  <Download className="h-4 w-4" />
                  <span>Télécharger toute la dernière version (.zip)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadExportFile('/downloads/cozy-neige-github.zip', 'cozy-neige-github.zip')
                  }
                  className="cozy-action-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] px-4 py-3 text-[14px] font-bold text-white"
                  style={{
                    background: 'linear-gradient(135deg, #16A36E 0%, #0F6E4A 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    boxShadow: '0 6px 18px rgba(22, 163, 110, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  }}
                >
                  <Download className="h-4 w-4" />
                  <span>Télécharger le pack Android GitHub (.zip)</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadExportFile('/downloads/build.yml', 'build.yml')}
                  className="cozy-action-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] px-4 py-2.5 text-[14px] font-bold text-white"
                  style={{
                    background: 'linear-gradient(135deg, #435561 0%, #2B3942 100%)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    boxShadow: '0 5px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
                  }}
                >
                  <Download className="h-4 w-4" />
                  <span>Télécharger build.yml uniquement</span>
                </button>
              </div>
              <Note>
                Le pack Android GitHub contient .github/workflows/build.yml, android/*.kt et
                public/assets/*.png prêts pour compiler l&apos;APK sur GitHub Actions.
              </Note>
            </Card>
          )}
          </>
          )}
        </div>

        {toast && (
          <div
            key={toast}
            className="cozy-toast-pop pointer-events-none fixed bottom-6 left-1/2 z-50 rounded-full px-4 py-2 text-sm font-semibold text-[#FFE39A] shadow-xl backdrop-blur-xl"
            style={{
              backgroundColor: 'rgba(10, 28, 26, 0.92)',
              border: '1px solid rgba(255, 217, 125, 0.42)',
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
            }}
          >
            {toast}
          </div>
        )}
        {pendingCropUrl && (
          <PhotoCropModal
            src={pendingCropUrl}
            onCancel={() => setPendingCropUrl(null)}
            onConfirm={(croppedDataUrl) => {
              setPendingCropUrl(null);
              handleUpdateMany({ bgDataUrl: croppedDataUrl, hasbg: true });
              showToast('Photo recadrée et enregistrée');
            }}
          />
        )}
      </div>
    </div>
  );
};

export type SkinId =
  | 'midnight-brass'
  | 'obsidian-stealth'
  | 'nordic-frost'
  | 'paper-ink'
  | 'nokia-3310'
  | 'amber-crt'
  | 'matrix-phosphor'
  | 'ocean-abyss'
  | 'crimson-carbon'
  | 'solarized-sand';

export interface SkinDefinition {
  id: SkinId;
  name: string;
  category: 'Dark' | 'Light' | 'Retro';
  description: string;
  themeColor: string;
  isLight: boolean;
  swatches: [string, string, string, string]; // canvas, surface, decode accent, encode accent
}

export const DEFAULT_SKIN: SkinId = 'midnight-brass';

export const SKINS: SkinDefinition[] = [
  {
    id: 'midnight-brass',
    name: 'Midnight Brass',
    category: 'Dark',
    description: 'Deep slate with warm amber and emerald accents',
    themeColor: '#0c1729',
    isLight: false,
    swatches: ['#0c1729', '#111d33', '#f59e0b', '#10b981'],
  },
  {
    id: 'obsidian-stealth',
    name: 'Obsidian Stealth',
    category: 'Dark',
    description: 'True dark black with crisp silver and ice accents',
    themeColor: '#09090b',
    isLight: false,
    swatches: ['#09090b', '#18181b', '#e4e4e7', '#38bdf8'],
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frost',
    category: 'Light',
    description: 'Cool icy daylight canvas with cobalt and teal',
    themeColor: '#f1f5f9',
    isLight: true,
    swatches: ['#f1f5f9', '#ffffff', '#2563eb', '#0d9488'],
  },
  {
    id: 'paper-ink',
    name: 'Paper Ink',
    category: 'Light',
    description: 'Clean warm paper with sharp charcoal typography',
    themeColor: '#faf8f4',
    isLight: true,
    swatches: ['#faf8f4', '#ffffff', '#1d4ed8', '#15803d'],
  },
  {
    id: 'nokia-3310',
    name: 'Classic Nokia LCD',
    category: 'Retro',
    description: 'Iconic monochrome olive-green backlit keypad screen',
    themeColor: '#9bbc0f',
    isLight: true,
    swatches: ['#9bbc0f', '#b2ce2d', '#0f380f', '#306230'],
  },
  {
    id: 'amber-crt',
    name: 'Amber CRT',
    category: 'Retro',
    description: 'Vintage phosphor terminal charcoal and amber',
    themeColor: '#120f0a',
    isLight: false,
    swatches: ['#120f0a', '#1d1810', '#ffb000', '#e5c158'],
  },
  {
    id: 'matrix-phosphor',
    name: 'Matrix Phosphor',
    category: 'Retro',
    description: 'Carbon black with sharp glowing emerald digits',
    themeColor: '#06110b',
    isLight: false,
    swatches: ['#06110b', '#0d1f15', '#34d399', '#86efac'],
  },
  {
    id: 'ocean-abyss',
    name: 'Ocean Abyss',
    category: 'Dark',
    description: 'Deep nautical teal with coral and seafoam signals',
    themeColor: '#061d24',
    isLight: false,
    swatches: ['#061d24', '#0c2c36', '#fb923c', '#2dd4bf'],
  },
  {
    id: 'crimson-carbon',
    name: 'Crimson Carbon',
    category: 'Dark',
    description: 'Graphite surface paired with ruby red and jade',
    themeColor: '#121014',
    isLight: false,
    swatches: ['#121014', '#1d1920', '#f43f5e', '#10b981'],
  },
  {
    id: 'solarized-sand',
    name: 'Solarized Sand',
    category: 'Light',
    description: 'Low-glare parchment with burnt orange and cyan',
    themeColor: '#fdf6e3',
    isLight: true,
    swatches: ['#fdf6e3', '#f5ebd1', '#cb4b16', '#2aa198'],
  },
];

export const SKIN_STORAGE_KEY = 'my_decoder_skin_v1';

export function isValidSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && SKINS.some((s) => s.id === value);
}

export function getSkinById(id: SkinId): SkinDefinition {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function loadSavedSkin(): SkinId {
  if (typeof window === 'undefined') return DEFAULT_SKIN;
  try {
    const raw = window.localStorage.getItem(SKIN_STORAGE_KEY);
    return isValidSkinId(raw) ? raw : DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN;
  }
}

export function applySkin(id: SkinId): void {
  if (typeof document === 'undefined') return;
  const skin = getSkinById(id);
  document.documentElement.dataset.skin = skin.id;
  document.documentElement.style.colorScheme = skin.isLight ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', skin.themeColor);
  }
}

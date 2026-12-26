import { CareerStats, Difficulty, SavedPrefs } from './types';

const STATS_KEY = 'bermuda_drop_stats_v1';
const PREFS_KEY = 'bermuda_drop_prefs_v1';

const DEFAULT_STATS: CareerStats = {
  matches: 0,
  wins: 0,
  totalKills: 0,
  bestPlacement: 20,
};

const DEFAULT_PREFS: SavedPrefs = {
  muted: false,
  difficulty: 'survivor',
};

export function loadCareerStats(): CareerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      matches: typeof parsed.matches === 'number' ? parsed.matches : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
      bestPlacement:
        typeof parsed.bestPlacement === 'number' && parsed.bestPlacement > 0
          ? parsed.bestPlacement
          : 20,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function recordMatchStats(won: boolean, kills: number, placement: number): CareerStats {
  const current = loadCareerStats();
  const next: CareerStats = {
    matches: current.matches + 1,
    wins: current.wins + (won ? 1 : 0),
    totalKills: current.totalKills + kills,
    bestPlacement: Math.min(current.matches === 0 ? placement : current.bestPlacement, placement),
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    const validDiff: Difficulty[] = ['rookie', 'survivor', 'heroic'];
    return {
      muted: Boolean(parsed.muted),
      difficulty:
        parsed.difficulty && validDiff.includes(parsed.difficulty)
          ? parsed.difficulty
          : 'survivor',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: SavedPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

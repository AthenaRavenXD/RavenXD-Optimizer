export type GameGenre = 'shooter' | 'racing' | 'strategy-moba' | 'action' | 'general';

export interface GameCapabilities {
  genre: GameGenre;
  touchAim: boolean;
  refreshRateFps: boolean;
  dnsAntiLag: boolean;
  explanation: string;
}

const RULES: Array<{ genre: GameGenre; terms: string[] }> = [
  { genre: 'shooter', terms: ['pubg', 'free fire', 'freefire', 'call of duty', 'codm', 'warzone', 'fortnite', 'valorant', 'critical ops', 'standoff', 'arena breakout', 'blood strike'] },
  { genre: 'racing', terms: ['asphalt', 'need for speed', 'nfs', 'carx', 'real racing', 'grid autosport', 'racing', 'drift'] },
  { genre: 'strategy-moba', terms: ['mobile legends', 'mlbb', 'league of legends', 'wild rift', 'dota', 'clash of clans', 'clash royale', 'arena of valor', 'honor of kings', 'pokemon unite', 'strategy', 'moba'] },
  { genre: 'action', terms: ['genshin', 'wuthering waves', 'honkai', 'devil may cry', 'dead cells', 'action rpg', 'minecraft'] },
];

export function matchGameCapabilities(appName: string, packageName = ''): GameCapabilities {
  const identity = `${appName} ${packageName.replace(/[._]/g, ' ')}`.toLowerCase();
  const match = RULES.find((rule) => rule.terms.some((term) => identity.includes(term)));
  const genre = match?.genre ?? 'general';

  if (genre === 'shooter') {
    return { genre, touchAim: true, refreshRateFps: true, dnsAntiLag: true, explanation: 'Shooter profile: touch and aim calibration plus display/network diagnostics.' };
  }
  if (genre === 'racing' || genre === 'strategy-moba') {
    return { genre, touchAim: false, refreshRateFps: true, dnsAntiLag: true, explanation: 'Performance profile: display refresh diagnostics and DNS connectivity tools.' };
  }
  if (genre === 'action') {
    return { genre, touchAim: true, refreshRateFps: true, dnsAntiLag: false, explanation: 'Action profile: touch calibration and display diagnostics.' };
  }
  return { genre, touchAim: false, refreshRateFps: false, dnsAntiLag: false, explanation: 'General profile: no genre-specific controls are enabled automatically.' };
}

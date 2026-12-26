export type GameScreen = 'TITLE_MENU' | 'GUIDE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type Difficulty = 'rookie' | 'survivor' | 'heroic';

export type WeaponId = 'g18' | 'mp40' | 'scar' | 'ak47' | 'm1887' | 'awm';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  category: 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper';
  damage: number;
  pellets: number;
  fireRate: number; // shots per second
  reloadTime: number; // seconds
  magSize: number;
  reserveMax: number;
  spreadRad: number;
  bulletSpeed: number;
  range: number;
  critChance: number;
  critMult: number;
  recoilKick: number;
  shake: number;
  barrelLength: number;
  color: string;
  accent: string;
  auto: boolean;
  rarity: 'common' | 'rare' | 'epic';
}

export interface WeaponSlot {
  id: WeaponId;
  ammo: number;
  reserve: number;
}

export interface Entity {
  id: string;
  name: string;
  isPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  vestLevel: 0 | 1 | 2 | 3;
  vestHp: number;
  vestMaxHp: number;
  weapons: [WeaponSlot | null, WeaponSlot | null, WeaponSlot | null];
  activeSlot: 0 | 1 | 2;
  medkits: number;
  glooWalls: number;
  alive: boolean;
  kills: number;
  damageDealt: number;
  shotsFired: number;
  shotsHit: number;
  fireCooldown: number;
  reloading: boolean;
  reloadTimer: number;
  healing: boolean;
  healTimer: number;
  recoilOffset: number;
  muzzleFlash: number;
  hitFlash: number;
  walkPhase: number;
  suitColor: string;
  trimColor: string;
  skinTone: string;
  // AI fields
  aiState: 'loot' | 'roam' | 'engage' | 'zone' | 'retreat';
  aiTargetId: string | null;
  aiWaypointX: number;
  aiWaypointY: number;
  aiDecisionTimer: number;
  aiStrafeDir: number;
  aiStrafeTimer: number;
  aiGlooCooldown: number;
  aiAggression: number;
}

export interface Bullet {
  id: number;
  ownerId: string;
  weaponId: WeaponId;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  damage: number;
  critChance: number;
  critMult: number;
  distTraveled: number;
  maxDist: number;
  color: string;
}

export interface GlooWall {
  id: number;
  ownerId: string;
  cx: number;
  cy: number;
  angle: number; // facing normal
  radius: number; // arc radius
  halfSpan: number; // radians
  hp: number;
  maxHp: number;
  spawnAnim: number; // 0 -> 1
  hitFlash: number;
}

export type LootKind = 'weapon' | 'vest' | 'medkit' | 'gloo' | 'ammo';

export interface LootItem {
  id: number;
  kind: LootKind;
  x: number;
  y: number;
  weaponId?: WeaponId;
  vestLevel?: 1 | 2 | 3;
  amount: number;
  bobOffset: number;
  fromAirdrop?: boolean;
}

export interface RectObstacle {
  id: string;
  kind: 'wall' | 'building' | 'container' | 'crate' | 'sandbag';
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  border: string;
  roofColor?: string;
  blocksBullets: boolean;
  height: number; // for subtle shadow offset
}

export interface CircleObstacle {
  id: string;
  kind: 'tree' | 'rock' | 'bush';
  x: number;
  y: number;
  radius: number; // collision radius (0 for bush)
  visualRadius: number;
  color: string;
  accent: string;
  blocksBullets: boolean;
}

export interface PoiLabel {
  name: string;
  x: number;
  y: number;
}

export interface RoadSegment {
  points: Array<{ x: number; y: number }>;
  width: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  drag: number;
  kind: 'spark' | 'smoke' | 'casing' | 'shard' | 'blood' | 'ring';
  angle?: number;
  spin?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface GunPing {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  isPlayer: boolean;
}

export interface Airdrop {
  id: number;
  x: number;
  y: number;
  state: 'flying' | 'falling' | 'landed' | 'looted';
  planeX: number;
  planeY: number;
  planeAngle: number;
  altitude: number; // 1 -> 0
  smokeTimer: number;
}

export interface SafeZone {
  phase: number;
  cx: number;
  cy: number;
  radius: number;
  startCx: number;
  startCy: number;
  startRadius: number;
  targetCx: number;
  targetCy: number;
  targetRadius: number;
  state: 'waiting' | 'shrinking';
  timer: number;
  phaseDuration: number;
  dps: number;
}

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  isPlayerInvolved: boolean;
  isZone: boolean;
  createdAt: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  vestLevel: 0 | 1 | 2 | 3;
  vestHp: number;
  vestMaxHp: number;
  aliveCount: number;
  totalCount: number;
  kills: number;
  damageDealt: number;
  weapons: Array<{
    id: WeaponId;
    name: string;
    category: WeaponDef['category'];
    ammo: number;
    magSize: number;
    reserve: number;
    accent: string;
  } | null>;
  activeSlot: 0 | 1 | 2;
  medkits: number;
  glooWalls: number;
  reloading: boolean;
  reloadProgress: number;
  healing: boolean;
  healProgress: number;
  inDangerZone: boolean;
  zonePhase: number;
  zoneState: 'waiting' | 'shrinking';
  zoneTimer: number;
  killFeed: KillFeedItem[];
  notice: string | null;
  airdropActive: boolean;
  survivalTime: number;
  placement: number;
  accuracy: number;
  hitMarker: number;
}

export interface MatchSummary {
  won: boolean;
  placement: number;
  totalPlayers: number;
  kills: number;
  damageDealt: number;
  survivalTime: number;
  accuracy: number;
  eliminatedBy: string | null;
  difficulty: Difficulty;
}

export interface CareerStats {
  matches: number;
  wins: number;
  totalKills: number;
  bestPlacement: number;
}

export interface SavedPrefs {
  muted: boolean;
  difficulty: Difficulty;
}

export interface InputState {
  moveX: number;
  moveY: number;
  aimX: number; // world or screen relative
  aimY: number;
  aimActive: boolean; // true if touch aim stick active
  mouseScreenX: number;
  mouseScreenY: number;
  firing: boolean;
  sprinting: boolean;
}

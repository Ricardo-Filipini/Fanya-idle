export type RigArchetype =
  | 'blade'
  | 'arcanist'
  | 'warden'
  | 'ranger'
  | 'techsmith'
  | 'monolith'
  | 'beast'
  | 'wraith';

export type WeaponType =
  | 'greatsword'
  | 'staff'
  | 'daggers'
  | 'shield_spear'
  | 'rifle'
  | 'claws'
  | 'orb';

export type VfxType =
  | 'slash_arc'
  | 'fireball'
  | 'lightning_bolt'
  | 'frost_nova'
  | 'void_rift'
  | 'solar_heal'
  | 'aegis_dome'
  | 'drone_volley'
  | 'seismic_slam';

export type HorizonStyle = 'mountains' | 'spires' | 'floating_isles' | 'ruins' | 'arches';
export type WeatherStyle = 'embers' | 'rain' | 'snow' | 'data_motes' | 'mist' | 'petals';
export type ItemRarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario';

export interface VisualTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  horizonStyle: HorizonStyle;
  weather: WeatherStyle;
  lightingMood: string;
}

export interface VisualBlueprint {
  archetype: RigArchetype;
  weaponType: WeaponType;
  cloakStyle: string;
  auraStyle: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  scale: number;
  emblemSvg?: string;
}

export interface OkfConcept {
  id: string;
  type: string;
  title: string;
  tags: string[];
  links: string[];
  rawMarkdown: string;
}

export interface OkfBundle {
  specVersion: string;
  indexMd: string;
  logMd: string;
  concepts: OkfConcept[];
}

export interface WorldRule {
  id: string;
  title: string;
  description: string;
  mechanicalEffect: string;
}

export interface WorldBiome {
  id: string;
  name: string;
  difficulty: number;
  description: string;
  ambientColor: string;
}

export interface WorldFaction {
  id: string;
  name: string;
  ethos: string;
  tension: string;
}

export interface WorldMob {
  id: string;
  name: string;
  biomeId: string;
  archetype: RigArchetype;
  weaponType: WeaponType;
  primaryColor: string;
  accentColor: string;
  hp: number;
  attack: number;
  xpReward: number;
  goldReward: number;
  lore: string;
}

export interface WorldBoss {
  id: string;
  name: string;
  title: string;
  archetype: RigArchetype;
  weaponType: WeaponType;
  primaryColor: string;
  accentColor: string;
  maxHp: number;
  lore: string;
  weakness: string;
}

export interface WorldQuest {
  id: string;
  title: string;
  description: string;
  targetKills: number;
  rewardXp: number;
  rewardGold: number;
  rewardFate: number;
  progress?: number;
  completed?: boolean;
}

export interface WorldDoc {
  id: string;
  ownerId: string;
  ownerName: string;
  isPublic: boolean;
  isSeeded?: boolean;
  title: string;
  genre: string;
  summary: string;
  rules: WorldRule[];
  biomes: WorldBiome[];
  factions: WorldFaction[];
  mobs: WorldMob[];
  boss: WorldBoss;
  bossState: {
    hp: number;
    maxHp: number;
    defeatedCount: number;
    lastSlayer: string | null;
  };
  quests: WorldQuest[];
  visualTheme: VisualTheme;
  portraitUrl: string | null;
  forkedFrom: { id: string; title: string } | null;
  okfBundle: OkfBundle;
  createdAt: string;
  updatedAt: string;
}

export interface StatBlock {
  vit: number;
  pwr: number;
  arc: number;
  agi: number;
  res: number;
}

export interface HeroSkill {
  id: string;
  name: string;
  description: string;
  damageMult: number;
  cooldownSec: number;
  cost: number;
  vfxType: VfxType;
  target: 'enemy' | 'self' | 'party';
  effect: string;
}

export interface HeroItem {
  id: string;
  name: string;
  slot: string;
  rarity: string;
  glowColor?: string;
  statBonus: Partial<StatBlock>;
  lore: string;
}

export interface CharacterDoc {
  id: string;
  ownerId: string;
  ownerName: string;
  isPublic: boolean;
  isTemplate?: boolean;
  name: string;
  title: string;
  archetype: RigArchetype;
  backstory: string;
  traits: string[];
  baseStats: StatBlock;
  skills: HeroSkill[];
  starterItems: HeroItem[];
  visualBlueprint: VisualBlueprint;
  powerSealed?: boolean;
  sealNote?: string | null;
  portraitUrl: string | null;
  okfBundle: OkfBundle;
  createdAt: string;
  updatedAt: string;
}

export interface SynergyEntry {
  title: string;
  description: string;
  bonusStat: keyof StatBlock;
  bonusValue: number;
  kind: 'synergy' | 'tension';
}

export interface StoryChoice {
  id: string;
  label: string;
  intentHint: string;
}

export interface StoryLogEntry {
  id: string;
  title: string;
  narrative: string;
  actionLabel: string;
  damage?: number;
  healAmount?: number;
  enemyDamageTaken?: number;
  xpGained?: number;
  goldGained?: number;
  decisionModel?: string;
  createdAt: string;
}

export interface StatusEffect {
  id: string;
  label: string;
  stacks: number;
}

export interface EnemyIntent {
  kind: 'quick_strike' | 'heavy_charge' | 'arcane_drain' | 'fortify';
  label: string;
  incomingDamage: number;
  description: string;
}

export interface CombatState {
  energy: number;
  maxEnergy: number;
  turnCount: number;
  heroStatuses: StatusEffect[];
  enemyStatuses: StatusEffect[];
  enemyIntent: EnemyIntent;
}

export interface JourneyDoc {
  id: string;
  ownerId: string;
  ownerName: string;
  worldId: string;
  worldTitle: string;
  characterId: string;
  characterName: string;
  characterTitle: string;
  characterArchetype: RigArchetype;
  visualBlueprint: VisualBlueprint;
  baseStats: StatBlock;
  adaptedStats: StatBlock;
  adaptedSkills: HeroSkill[];
  synergies: SynergyEntry[];
  originHook: string;
  equipment: HeroItem[];
  inventory: HeroItem[];
  level: number;
  xp: number;
  gold: number;
  fatePoints: number;
  hp: number;
  maxHp: number;
  currentBiomeId: string;
  mode: 'idle' | 'tactical';
  combatState?: CombatState;
  activeQuests: WorldQuest[];
  currentChapter: {
    title: string;
    narrative: string;
    choices: StoryChoice[];
  };
  storyLog: StoryLogEntry[];
  lastTickAt: number;
  createdAt: string;
  updatedAt: string;
}

export interface PartyMember {
  uid: string;
  displayName: string;
  characterName: string;
  archetype: RigArchetype;
  level: number;
  visualBlueprint: VisualBlueprint | null;
}

export interface PartyDoc {
  id: string;
  worldId: string;
  leaderId: string;
  leaderName: string;
  name: string;
  code: string;
  isOpen: boolean;
  memberIds: string[];
  members: PartyMember[];
  activeVote: {
    id: string;
    question: string;
    options: string[];
    votes: Record<string, string>;
    createdBy: string;
    createdAt: string;
  } | null;
  deleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorldPresenceDoc {
  id: string;
  worldId: string;
  worldIsPublic?: boolean;
  worldOwnerId?: string;
  uid: string;
  displayName: string;
  characterName: string;
  archetype: string;
  level: number;
  biomeId: string;
  partyId: string | null;
  status: string;
  lastSeenAt: number;
}

export interface WorldMessageDoc {
  id: string;
  worldId: string;
  worldIsPublic?: boolean;
  worldOwnerId?: string;
  senderId: string;
  senderName: string;
  characterName: string;
  kind: 'chat' | 'event' | 'narrative';
  text: string;
  createdAt: string;
}

export interface PartyMessageDoc {
  id: string;
  partyId: string;
  worldId: string;
  memberIds: string[];
  senderId: string;
  senderName: string;
  characterName: string;
  text: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  avatarSeed: string;
}

export interface AiSettings {
  openrouterKey: string;
  openrouterModel: string;
  decisionModel: string;
  cfAccountId: string;
  cfApiToken: string;
}

export interface ForgeMessage {
  role: 'user' | 'assistant';
  text: string;
}

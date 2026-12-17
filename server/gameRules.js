import dns from 'node:dns';
import net from 'node:net';
import { sanitizeEmblemSvg } from './okf.js';

export const VALID_ARCHETYPES = ['blade', 'arcanist', 'warden', 'ranger', 'techsmith', 'monolith', 'beast', 'wraith'];
export const VALID_WEAPONS = ['greatsword', 'staff', 'daggers', 'shield_spear', 'rifle', 'claws', 'orb'];
export const VALID_VFX = [
  'slash_arc',
  'fireball',
  'lightning_bolt',
  'frost_nova',
  'void_rift',
  'solar_heal',
  'aegis_dome',
  'drone_volley',
  'seismic_slam'
];
export const VALID_HORIZONS = ['mountains', 'spires', 'floating_isles', 'ruins', 'arches'];
export const VALID_WEATHERS = ['embers', 'rain', 'snow', 'data_motes', 'mist', 'petals'];

const GOD_MODE_REGEX = /\b(imortal|onipotente|invenc[ií]vel|infinit[oa]|deus supremo|mata tudo|one[- ]?shot|god[- ]?mode|omnipotent)\b/i;

export function safeHex(val, fallback = '#d4a359') {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;
}

export function normalizeVisualTheme(raw = {}) {
  return {
    primaryColor: safeHex(raw.primaryColor, '#261b18'),
    secondaryColor: safeHex(raw.secondaryColor, '#3b2822'),
    accentColor: safeHex(raw.accentColor, '#d4a359'),
    skyTop: safeHex(raw.skyTop, '#111318'),
    skyBottom: safeHex(raw.skyBottom, '#2b2024'),
    groundColor: safeHex(raw.groundColor, '#1c1817'),
    horizonStyle: VALID_HORIZONS.includes(raw.horizonStyle) ? raw.horizonStyle : 'mountains',
    weather: VALID_WEATHERS.includes(raw.weather) ? raw.weather : 'embers',
    lightingMood: ['dusk', 'eclipse', 'neon_dusk', 'golden', 'abyssal'].includes(raw.lightingMood)
      ? raw.lightingMood
      : 'dusk'
  };
}

export function normalizeVisualBlueprint(raw = {}) {
  const accentColor = safeHex(raw.accentColor, '#d4a359');
  return {
    archetype: VALID_ARCHETYPES.includes(raw.archetype) ? raw.archetype : 'blade',
    weaponType: VALID_WEAPONS.includes(raw.weaponType) ? raw.weaponType : 'greatsword',
    cloakStyle: ['tattered', 'royal', 'circuit', 'hooded', 'plated', 'none'].includes(raw.cloakStyle)
      ? raw.cloakStyle
      : 'tattered',
    auraStyle: ['embers', 'runes', 'sparks', 'void', 'frost', 'radiant', 'none'].includes(raw.auraStyle)
      ? raw.auraStyle
      : 'embers',
    primaryColor: safeHex(raw.primaryColor, '#2b3340'),
    secondaryColor: safeHex(raw.secondaryColor, '#5a6675'),
    accentColor,
    scale: Math.min(1.15, Math.max(0.9, Number(raw.scale) || 1)),
    emblemSvg: sanitizeEmblemSvg(raw.emblemSvg, accentColor)
  };
}

export function normalizeCharacterBudget(raw = {}, promptContext = '') {
  const rawStats = raw.baseStats || {};
  const keys = ['vit', 'pwr', 'arc', 'agi', 'res'];
  const clamped = {};
  let rawSum = 0;
  for (const k of keys) {
    const num = Number(rawStats[k]);
    const valid = Number.isFinite(num) ? num : 5;
    rawSum += valid;
    clamped[k] = Math.min(9, Math.max(2, Math.round(valid)));
  }

  let currentSum = keys.reduce((acc, k) => acc + clamped[k], 0);
  const powerSealed = rawSum > 28 || GOD_MODE_REGEX.test(promptContext || '');

  // Strictly enforce exact Lv 1 Power Budget = 24
  let guard = 0;
  while (currentSum !== 24 && guard < 100) {
    guard++;
    if (currentSum > 24) {
      const candidate = keys.filter((k) => clamped[k] > 2).sort((a, b) => clamped[b] - clamped[a])[0];
      if (!candidate) break;
      clamped[candidate] -= 1;
      currentSum -= 1;
    } else {
      const candidate = keys.filter((k) => clamped[k] < 9).sort((a, b) => clamped[a] - clamped[b])[0];
      if (!candidate) break;
      clamped[candidate] += 1;
      currentSum += 1;
    }
  }

  const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];
  const defaultSkills = [
    { id: 'sk-1', name: 'Golpe Inicial', description: 'Ataque preciso que gera energia.', damageMult: 1.15, cooldownSec: 2.5, cost: 0, vfxType: 'slash_arc', target: 'enemy', effect: 'strike' },
    { id: 'sk-2', name: 'Ruptura Elemental', description: 'Descarga concentrada contra o alvo.', damageMult: 1.65, cooldownSec: 6, cost: 15, vfxType: 'fireball', target: 'enemy', effect: 'burst' },
    { id: 'sk-3', name: 'Égide do Despertar', description: 'Ergue proteção e recupera fôlego.', damageMult: 1.0, cooldownSec: 8, cost: 20, vfxType: 'aegis_dome', target: 'self', effect: 'shield_heal' }
  ];

  const skills = [0, 1, 2].map((idx) => {
    const src = rawSkills[idx] || defaultSkills[idx];
    const target = ['enemy', 'self', 'party'].includes(src.target) ? src.target : 'enemy';
    return {
      id: String(src.id || `sk-${idx + 1}`).slice(0, 32),
      name: String(src.name || defaultSkills[idx].name).slice(0, 48),
      description: String(src.description || defaultSkills[idx].description).slice(0, 180),
      damageMult: Number(Math.min(1.85, Math.max(0.85, Number(src.damageMult) || 1.2)).toFixed(2)),
      cooldownSec: Number(Math.min(10, Math.max(2, Number(src.cooldownSec) || 4)).toFixed(1)),
      cost: Math.min(30, Math.max(0, Math.round(Number(src.cost) || 0))),
      vfxType: VALID_VFX.includes(src.vfxType) ? src.vfxType : defaultSkills[idx].vfxType,
      target,
      effect: String(src.effect || defaultSkills[idx].effect).slice(0, 24)
    };
  });

  const rawItems = Array.isArray(raw.starterItems) ? raw.starterItems : [];
  const starterItems = [0, 1].map((idx) => {
    const fallbackSlot = idx === 0 ? 'weapon' : 'relic';
    const src = rawItems[idx] || {};
    const statBonus = {};
    if (src.statBonus && typeof src.statBonus === 'object') {
      for (const [k, v] of Object.entries(src.statBonus)) {
        if (keys.includes(k)) {
          statBonus[k] = Math.min(3, Math.max(0, Math.round(Number(v) || 1)));
        }
      }
    }
    if (Object.keys(statBonus).length === 0) {
      statBonus[idx === 0 ? 'pwr' : 'arc'] = 1;
    }
    return {
      id: String(src.id || `item-${idx + 1}`).slice(0, 32),
      name: String(src.name || (idx === 0 ? 'Lâmina de Viagem' : 'Amuleto Rúnico')).slice(0, 48),
      slot: ['weapon', 'relic', 'charm'].includes(src.slot) ? src.slot : fallbackSlot,
      rarity: ['comum', 'incomum', 'raro'].includes(src.rarity) ? src.rarity : 'comum',
      statBonus,
      lore: String(src.lore || 'Forjado para o ritual de travessia entre mundos.').slice(0, 160)
    };
  });

  return {
    baseStats: clamped,
    skills,
    starterItems,
    powerSealed,
    sealNote: powerSealed
      ? 'Selo do Despertar aplicado: o poder absoluto foi selado ao Nível 1 (24 pts) para preservar o equilíbrio do mundo.'
      : null,
    visualBlueprint: normalizeVisualBlueprint({
      ...(raw.visualBlueprint || {}),
      archetype: raw.visualBlueprint?.archetype || raw.archetype
    })
  };
}

export function computeAdaptedStats(baseStats, synergies = [], equipment = [], level = 1) {
  const stats = { ...baseStats };
  for (const syn of synergies) {
    if (syn.bonusStat && stats[syn.bonusStat] !== undefined) {
      stats[syn.bonusStat] = Math.max(1, stats[syn.bonusStat] + (Number(syn.bonusValue) || 0));
    }
  }
  for (const item of equipment) {
    if (item?.statBonus) {
      for (const [k, v] of Object.entries(item.statBonus)) {
        if (stats[k] !== undefined) stats[k] += Number(v) || 0;
      }
    }
  }
  const lvBonus = Math.max(0, level - 1);
  stats.vit += lvBonus;
  stats.pwr += lvBonus;
  stats.arc += lvBonus;
  return stats;
}

export function maxHpFromStats(stats, level = 1) {
  return 90 + (stats?.vit || 5) * 16 + (level - 1) * 24;
}

export function xpNeededForLevel(level = 1) {
  return Math.round(110 * Math.pow(level, 1.25));
}

export function computeOfflineProgress(journey, world, partySize = 1) {
  const now = Date.now();
  const last = Number(journey.lastTickAt || now);
  const elapsedMinutes = Math.min(480, Math.max(0, Math.floor((now - last) / 60000)));
  if (elapsedMinutes < 1) {
    return { elapsedMinutes: 0, xpGained: 0, goldGained: 0, kills: 0, fatePointsGained: 0 };
  }
  const biome = (world?.biomes || []).find((b) => b.id === journey.currentBiomeId) || world?.biomes?.[0];
  const diff = Number(biome?.difficulty || 1);
  const partyMult = 1 + Math.max(0, partySize - 1) * 0.15;
  const kills = Math.max(1, Math.floor(elapsedMinutes * 0.65));
  const xpGained = Math.round(kills * (16 + diff * 8) * partyMult);
  const goldGained = Math.round(kills * (10 + diff * 5) * partyMult);
  const fatePointsGained = elapsedMinutes >= 15 ? Math.min(3, Math.floor(elapsedMinutes / 30)) : 0;

  return { elapsedMinutes, xpGained, goldGained, kills, fatePointsGained };
}

export function applyRewardsToJourney(journey, world, { xpGained = 0, goldGained = 0, kills = 0, fateGained = 0 }) {
  journey.xp = (journey.xp || 0) + xpGained;
  journey.gold = (journey.gold || 0) + goldGained;
  journey.fatePoints = Math.min(20, (journey.fatePoints || 0) + fateGained);

  let leveledUp = false;
  while (journey.xp >= xpNeededForLevel(journey.level || 1)) {
    journey.xp -= xpNeededForLevel(journey.level || 1);
    journey.level = (journey.level || 1) + 1;
    leveledUp = true;
  }

  journey.adaptedStats = computeAdaptedStats(
    journey.baseStats || { vit: 5, pwr: 5, arc: 5, agi: 5, res: 4 },
    journey.synergies || [],
    journey.equipment || [],
    journey.level
  );
  journey.maxHp = maxHpFromStats(journey.adaptedStats, journey.level);
  journey.hp = leveledUp ? journey.maxHp : Math.min(journey.maxHp, Math.max(1, journey.hp || journey.maxHp));

  const completedQuests = [];
  if (kills > 0 && Array.isArray(journey.activeQuests)) {
    for (const q of journey.activeQuests) {
      if (q.completed) continue;
      q.progress = Math.min(q.targetKills, (q.progress || 0) + kills);
      if (q.progress >= q.targetKills) {
        q.completed = true;
        journey.xp += q.rewardXp || 100;
        journey.gold += q.rewardGold || 60;
        journey.fatePoints = Math.min(20, journey.fatePoints + (q.rewardFate || 1));
        completedQuests.push(q);
      }
    }
  }

  journey.lastTickAt = Date.now();
  journey.updatedAt = new Date().toISOString();
  return { leveledUp, completedQuests };
}

function isPrivateOrBlockedIp(ip) {
  if (!ip) return true;
  const clean = ip.replace(/^::ffff:/i, '');
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    const lower = clean.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    return false;
  }
  return true;
}

export async function fetchSafeReferenceUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let currentUrl;
  try {
    currentUrl = new URL(rawUrl.trim());
  } catch {
    throw new Error('URL de referência inválida.');
  }

  for (let hop = 0; hop < 3; hop++) {
    if (!['http:', 'https:'].includes(currentUrl.protocol)) {
      throw new Error('Apenas URLs HTTP/HTTPS são permitidas.');
    }
    const host = currentUrl.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === 'metadata.google.internal'
    ) {
      throw new Error('Host interno bloqueado por segurança.');
    }

    if (net.isIP(host)) {
      if (isPrivateOrBlockedIp(host)) {
        throw new Error('Endereço IP privado bloqueado.');
      }
    } else {
      const resolved = await dns.promises.lookup(host, { all: true });
      if (!resolved.length || resolved.some((entry) => isPrivateOrBlockedIp(entry.address))) {
        throw new Error('Destino resolve para endereço privado/bloqueado.');
      }
    }

    const resp = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
      headers: {
        'User-Agent': 'Fanya-OKF-ReferenceFetcher/1.0',
        Accept: 'text/plain, text/markdown, text/html, application/json'
      }
    });

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get('location');
      if (!location) break;
      currentUrl = new URL(location, currentUrl);
      continue;
    }

    if (!resp.ok) {
      throw new Error(`Falha ao ler referência (${resp.status}).`);
    }

    const rawText = (await resp.text()).slice(0, 50000);
    const cleaned = rawText
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3500);
    return cleaned;
  }
  return '';
}

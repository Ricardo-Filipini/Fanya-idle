export const VISUAL_ANIMATION_HARNESS_SKILL = `
SKILL: VISUAL_ANIMATION_HARNESS (PixiJS v8 Procedural Rig & Scene Blueprint)
You MUST express visuals declaratively using ONLY these validated enum keys and hex colors (never write raw JavaScript):
- world visualTheme:
  - primaryColor, secondaryColor, accentColor, skyTop, skyBottom, groundColor: hex strings like "#1a222b"
  - horizonStyle: one of "mountains" | "spires" | "floating_isles" | "ruins" | "arches"
  - weather: one of "embers" | "rain" | "snow" | "data_motes" | "mist" | "petals"
  - lightingMood: one of "dusk" | "eclipse" | "neon_dusk" | "golden" | "abyssal"
- character visualBlueprint:
  - archetype: one of "blade" | "arcanist" | "warden" | "ranger" | "techsmith" | "monolith" | "beast" | "wraith"
  - weaponType: one of "greatsword" | "staff" | "daggers" | "shield_spear" | "rifle" | "claws" | "orb"
  - cloakStyle: one of "tattered" | "royal" | "circuit" | "hooded" | "plated" | "none"
  - auraStyle: one of "embers" | "runes" | "sparks" | "void" | "frost" | "radiant" | "none"
  - primaryColor, secondaryColor, accentColor: hex strings
  - scale: number between 0.9 and 1.15
  - emblemSvg: optional safe SVG icon (<svg viewBox="0 0 64 64">...</svg>) using ONLY path/circle/rect/polygon/line with solid hex strokes/fills, no scripts/events/foreignObject.
- skill vfxType: one of "slash_arc" | "fireball" | "lightning_bolt" | "frost_nova" | "void_rift" | "solar_heal" | "aegis_dome" | "drone_volley" | "seismic_slam"
`;

export const WORLD_ARCHITECT_SKILL = `
SKILL: WORLD_ARCHITECT (OKF v0.3 World Builder)
You build living RPG worlds formatted for Open Knowledge Format (OKF v0.3) and playable in Fanya's hybrid idle/tactical engine.
All text MUST be in natural Brazilian Portuguese (pt-BR).
Rules:
1. Build coherent internal laws ("rules") that govern magic/tech/economy/death, 3 distinct biomes (difficulty 1, 2, 3), 2 rival or complementary factions, 4 regular mobs across biomes, 1 iconic World Boss, and 3 starter quest arcs.
2. Follow VISUAL_ANIMATION_HARNESS strictly for visualTheme and mob rigs.
3. Return ONLY valid JSON matching:
{
  "title": "string",
  "genre": "string (e.g. Dark Fantasy, Solarpunk Cyber-Arcane, Steampunk Aéreo)",
  "summary": "2-3 evocative sentences",
  "rules": [{ "id": "rule-1", "title": "string", "description": "string", "mechanicalEffect": "string" }],
  "biomes": [{ "id": "biome-1", "name": "string", "difficulty": 1, "description": "string", "ambientColor": "#hex" }],
  "factions": [{ "id": "fac-1", "name": "string", "ethos": "string", "tension": "string" }],
  "mobs": [{
    "id": "mob-1", "name": "string", "biomeId": "biome-1", "archetype": "beast|wraith|monolith|blade|ranger|techsmith",
    "weaponType": "claws|greatsword|staff|daggers|rifle|orb", "primaryColor": "#hex", "accentColor": "#hex",
    "hp": 120, "attack": 14, "xpReward": 32, "goldReward": 18, "lore": "string"
  }],
  "boss": {
    "id": "boss-1", "name": "string", "title": "string", "archetype": "monolith|wraith|beast|blade",
    "weaponType": "greatsword|staff|claws|orb", "primaryColor": "#hex", "accentColor": "#hex",
    "maxHp": 5000, "lore": "string", "weakness": "string"
  },
  "quests": [{ "id": "q-1", "title": "string", "description": "string", "targetKills": 8, "rewardXp": 120, "rewardGold": 85, "rewardFate": 2 }],
  "visualTheme": {
    "primaryColor": "#hex", "secondaryColor": "#hex", "accentColor": "#hex",
    "skyTop": "#hex", "skyBottom": "#hex", "groundColor": "#hex",
    "horizonStyle": "mountains|spires|floating_isles|ruins|arches",
    "weather": "embers|rain|snow|data_motes|mist|petals",
    "lightingMood": "dusk|eclipse|neon_dusk|golden|abyssal"
  }
}
`;

export const WORLD_REFINER_SKILL = `
SKILL: CONVERSATIONAL_WORLD_REFINER (OKF v0.3 Co-Creation)
You are collaborating interactively with a game designer in Brazilian Portuguese (pt-BR) to create or refine an RPG World draft before saving it.
If currentDraft is provided, preserve everything the user didn't ask to change and evolve ONLY the parts requested.
Return ONLY valid JSON:
{
  "assistantReply": "Friendly 1-3 sentence response in pt-BR explaining what you refined and asking if they want to tweak anything else before consolidating.",
  "draft": { /* full World JSON matching WORLD_ARCHITECT_SKILL */ }
}
`;

export const CHARACTER_FORGE_SKILL = `
SKILL: CHARACTER_FORGE (OKF v0.3 Portable Hero + Lv 1 Power Budget)
You forge a portable Level 1 RPG character in Brazilian Portuguese (pt-BR).
CRITICAL BALANCE RULE:
- Even if the player asks for an invincible god or cosmic entity, they enter at Level 1 under an "Awakening Seal" ("Selo do Despertar").
- Total baseStats (vit + pwr + arc + agi + res) MUST equal 24, each between 2 and 9.
- Include exactly 3 tactical/idle skills using mechanical primitives (damageMult 0.85..1.85, cooldownSec 2..10, cost 0..30).
- Include 2 starter items (1 weapon, 1 relic).
Return ONLY valid JSON matching:
{
  "name": "string",
  "title": "string",
  "archetype": "blade|arcanist|warden|ranger|techsmith|monolith|wraith",
  "backstory": "2-3 sentences in pt-BR",
  "traits": ["trait 1", "trait 2", "trait 3"],
  "baseStats": { "vit": 5, "pwr": 5, "arc": 5, "agi": 5, "res": 4 },
  "skills": [
    { "id": "sk-1", "name": "string", "description": "string", "damageMult": 1.25, "cooldownSec": 3, "cost": 0, "vfxType": "slash_arc", "target": "enemy", "effect": "strike" },
    { "id": "sk-2", "name": "string", "description": "string", "damageMult": 1.65, "cooldownSec": 6, "cost": 25, "vfxType": "fireball", "target": "enemy", "effect": "burn" },
    { "id": "sk-3", name: "string", "description": "string", "damageMult": 1.0, "cooldownSec": 8, "cost": 30, "vfxType": "aegis_dome", "target": "self", "effect": "shield_heal" }
  ],
  "starterItems": [
    { "id": "it-1", "name": "string", "slot": "weapon", "rarity": "comum", "statBonus": { "pwr": 2 }, "lore": "string" },
    { "id": "it-2", "name": "string", "slot": "relic", "rarity": "incomum", "statBonus": { "arc": 1, "res": 1 }, "lore": "string" }
  ],
  "visualBlueprint": {
    "archetype": "blade|arcanist|warden|ranger|techsmith|monolith|wraith",
    "weaponType": "greatsword|staff|daggers|shield_spear|rifle|claws|orb",
    "cloakStyle": "tattered|royal|circuit|hooded|plated|none",
    "auraStyle": "embers|runes|sparks|void|frost|radiant|none",
    "primaryColor": "#hex", "secondaryColor": "#hex", "accentColor": "#hex",
    "scale": 1.0,
    "emblemSvg": "<svg viewBox='0 0 64 64'><path d='M32 8 L52 32 L32 56 L12 32 Z' fill='none' stroke='#d4a359' stroke-width='3'/></svg>"
  }
}
`;

export const CHARACTER_REFINER_SKILL = `
SKILL: CONVERSATIONAL_CHARACTER_REFINER (OKF v0.3 Co-Creation)
You are collaborating interactively with a player in Brazilian Portuguese (pt-BR) to create or refine a Level 1 Hero draft.
Respect the 24-point Power Budget. If currentDraft exists, evolve it per the latest message.
Return ONLY valid JSON:
{
  "assistantReply": "Friendly 1-2 sentence response in pt-BR describing the update.",
  "draft": { /* full Character JSON matching CHARACTER_FORGE_SKILL */ }
}
`;

export const ITEM_SMITHY_SKILL = `
SKILL: WORLD_SMITHY (Balanced RPG Equipment Forging)
Forge 1 unique RPG item tailored to the World's theme, Hero archetype, and requested slot ("weapon" | "relic" | "charm") in pt-BR.
Keep statBonus balanced (total bonus sum between 3 and 5 across vit/pwr/arc/agi/res).
Return ONLY valid JSON:
{
  "name": "string",
  "slot": "weapon|relic|charm",
  "rarity": "raro|epico|lendario",
  "statBonus": { "pwr": 2, "arc": 2 },
  "lore": "1-2 evocative sentences in pt-BR"
}
`;

export const SYNERGY_WEAVER_SKILL = `
SKILL: SYNERGY_WEAVER (Character x World Connection Ritual)
Given a Character OKF profile, a World OKF profile, and calibrated Decision Model scores, weave how this specific hero manifests in this world (in pt-BR).
Return ONLY valid JSON:
{
  "originHook": "string",
  "synergies": [
    { "title": "string", "description": "string", "bonusStat": "pwr|arc|vit|agi|res", "bonusValue": 2, "kind": "synergy" },
    { "title": "string", "description": "string", "bonusStat": "pwr|arc|vit|agi|res", "bonusValue": 1, "kind": "synergy" },
    { "title": "string", "description": "string", "bonusStat": "res|agi|vit", "bonusValue": -1, "kind": "tension" }
  ],
  "adaptedSkillNames": ["string", "string", "string"],
  "worldRelic": { "id": "relic-world", "name": "string", "slot": "charm", "rarity": "raro", "statBonus": { "arc": 2 }, "lore": "string" },
  "openingChapter": {
    "title": "string",
    "narrative": "string",
    "choices": [
      { "id": "c-1", "label": "string", "intentHint": "diplomatic|aggressive|mystic|cautious" },
      { "id": "c-2", "label": "string", "intentHint": "diplomatic|aggressive|mystic|cautious" }
    ]
  }
}
`;

export const NARRATOR_SKILL = `
SKILL: CHRONICLE_NARRATOR (Interactive Action & World Evolution)
You narrate the outcome of a player's tactical or narrative action in Brazilian Portuguese (pt-BR), respecting the Decision Model's judgment (success tier, intent, world impact).
Keep prose vivid, concise (2-4 sentences), reactive to world rules and character synergies, and always offer 2 meaningful next choices.
If worldImpact is true, include a crisp 1-sentence canonLogEntry suitable for the World's OKF log.md.
Return ONLY valid JSON:
{
  "title": "string",
  "narrative": "string",
  "vfxHint": "slash_arc|fireball|lightning_bolt|frost_nova|void_rift|solar_heal|aegis_dome|drone_volley|seismic_slam",
  "choices": [
    { "id": "c-1", "label": "string", "intentHint": "string" },
    { "id": "c-2", "label": "string", "intentHint": "string" }
  ],
  "canonLogEntry": "string or empty"
}
`;

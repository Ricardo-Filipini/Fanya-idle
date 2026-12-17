import crypto from 'node:crypto';
import { sanitizeEmblemSvg } from './okf.js';
import { RARITY_META } from './gameRules.js';

function hashPick(seedStr, list) {
  const hash = crypto.createHash('sha256').update(String(seedStr || 'fanya')).digest();
  return list[hash[0] % list.length];
}

function detectThemeFromPrompt(prompt = '') {
  const text = prompt.toLowerCase();
  if (/cyber|neon|hacker|mech|robo|futur|tech|sci-?fi|espa[çc]o|android|chip/.test(text)) {
    return {
      genre: 'Cyber-Arcano',
      primaryColor: '#16282e',
      secondaryColor: '#23444b',
      accentColor: '#3ee0b5',
      skyTop: '#0b141a',
      skyBottom: '#163038',
      groundColor: '#121f24',
      horizonStyle: 'spires',
      weather: 'data_motes',
      lightingMood: 'neon_dusk',
      archetype: 'techsmith',
      weaponType: 'rifle',
      cloakStyle: 'circuit',
      auraStyle: 'sparks',
      vfx: ['drone_volley', 'lightning_bolt', 'aegis_dome']
    };
  }
  if (/gelo|neve|n[oó]rdic|inverno|montanha|frost|tundra|viking/.test(text)) {
    return {
      genre: 'Fantasia Glacial',
      primaryColor: '#1b2638',
      secondaryColor: '#2b3c57',
      accentColor: '#76c7f0',
      skyTop: '#0c1320',
      skyBottom: '#23344d',
      groundColor: '#192230',
      horizonStyle: 'mountains',
      weather: 'snow',
      lightingMood: 'abyssal',
      archetype: 'warden',
      weaponType: 'shield_spear',
      cloakStyle: 'plated',
      auraStyle: 'frost',
      vfx: ['frost_nova', 'seismic_slam', 'aegis_dome']
    };
  }
  if (/ceu|c[eé]u|navio|vapor|steampunk|nuve|ilha|a[eé]re|pirat/.test(text)) {
    return {
      genre: 'Steampunk Celeste',
      primaryColor: '#2d241e',
      secondaryColor: '#4c3a2d',
      accentColor: '#e29e4c',
      skyTop: '#16202c',
      skyBottom: '#3c4b5c',
      groundColor: '#27201b',
      horizonStyle: 'floating_isles',
      weather: 'mist',
      lightingMood: 'golden',
      archetype: 'ranger',
      weaponType: 'rifle',
      cloakStyle: 'hooded',
      auraStyle: 'sparks',
      vfx: ['drone_volley', 'slash_arc', 'solar_heal']
    };
  }
  if (/floresta|druida|elf|nature|sakura|esp[ií]rit|samurai|orient/.test(text)) {
    return {
      genre: 'Fantasia Espiritual',
      primaryColor: '#1c2b22',
      secondaryColor: '#2f4736',
      accentColor: '#e5927a',
      skyTop: '#12191c',
      skyBottom: '#2c3d35',
      groundColor: '#17211a',
      horizonStyle: 'arches',
      weather: 'petals',
      lightingMood: 'dusk',
      archetype: 'blade',
      weaponType: 'greatsword',
      cloakStyle: 'royal',
      auraStyle: 'radiant',
      vfx: ['slash_arc', 'solar_heal', 'lightning_bolt']
    };
  }
  return {
    genre: 'Dark Fantasy',
    primaryColor: '#281a18',
    secondaryColor: '#432824',
    accentColor: '#d4a359',
    skyTop: '#111015',
    skyBottom: '#2f1e21',
    groundColor: '#1b1515',
    horizonStyle: 'ruins',
    weather: 'embers',
    lightingMood: 'eclipse',
    archetype: 'arcanist',
    weaponType: 'staff',
    cloakStyle: 'tattered',
    auraStyle: 'embers',
    vfx: ['fireball', 'void_rift', 'aegis_dome']
  };
}

function extractTitleFromPrompt(prompt = '', fallback = 'Domínio Sem Nome') {
  const cleaned = String(prompt).replace(/[\r\n]+/g, ' ').trim();
  if (!cleaned) return fallback;
  const quoted = cleaned.match(/["'«]([^"'»]{3,36})["'»]/);
  if (quoted) return quoted[1].trim();
  const words = cleaned.split(/\s+/).filter((w) => w.length > 2).slice(0, 4);
  if (words.length === 0) return fallback;
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).replace(/[.,!?;:]+$/, ''))
    .join(' ');
}

export function proceduralSuggestWorlds(prompt = '') {
  const base = prompt ? `inspirado em "${prompt.slice(0, 40)}"` : 'inédito para sua mesa';
  return [
    {
      title: 'Kaelum: Bastilhas de Obsidiana',
      genre: 'Dark Fantasy',
      pitch: `Cidadelas suspensas sobre rios de magma onde pactos antigos cobram memórias como tributo (${base}).`,
      promptSeed: `Mundo de Dark Fantasy chamado Kaelum: Bastilhas de Obsidiana, vulcões, ordens de cavaleiros de cinza e pactos de fogo. ${prompt}`
    },
    {
      title: 'Solária-7: Jardins de Néon',
      genre: 'Solarpunk Cyber-Arcano',
      pitch: `Arcologias botânicas movidas a runas fotônicas disputadas por guildas de biohackers e autômatos.`,
      promptSeed: `Mundo Solarpunk Cyber-Arcano chamado Solária-7: Jardins de Néon, torres vivas, chuva de dados, drones rúnicos. ${prompt}`
    },
    {
      title: 'Arquipélago de Vidro e Vento',
      genre: 'Steampunk Celeste',
      pitch: `Ilhas flutuantes ligadas por correntes de éter e galeões de latão caçando leviatãs nas tempestades.`,
      promptSeed: `Mundo Steampunk Celeste chamado Arquipélago de Vidro e Vento, ilhas flutuantes, neblina, piratas do éter. ${prompt}`
    }
  ];
}

export function proceduralSuggestCharacters(prompt = '') {
  return [
    {
      name: 'Vespera, Lâmina do Eclipse',
      title: 'Duelista da Fenda',
      archetype: 'blade',
      pitch: 'Esgrimista ágil que canaliza ecos lunares em cortes rápidos e contra-ataques precisos.',
      promptSeed: `Personagem Vespera, Lâmina do Eclipse, duelista de espada longa com capa esfarrapada e aura de brasas. ${prompt}`
    },
    {
      name: 'Orin, Engenheiro de Éter',
      title: 'Artífice de Campo',
      archetype: 'techsmith',
      pitch: 'Atirador tático equipado com rifle rúnico e micro-drones de suporte defensivo.',
      promptSeed: `Personagem Orin, Engenheiro de Éter, artífice com rifle arcano e circuito de faíscas douradas. ${prompt}`
    },
    {
      name: 'Soren, Guardião do Juramento',
      title: 'Baluarte Ancestral',
      archetype: 'warden',
      pitch: 'Defensor blindado cuja lança e escudo erguem domos protetores para todo o grupo.',
      promptSeed: `Personagem Soren, Guardião do Juramento, paladino de lança e escudo com aura glacial e armadura pesada. ${prompt}`
    }
  ];
}

export function proceduralForgeWorld(prompt = '', referenceContext = '') {
  const theme = detectThemeFromPrompt(`${prompt} ${referenceContext}`);
  const title = extractTitleFromPrompt(prompt, `Crônicas de ${theme.genre}`);
  const shortContext = prompt ? prompt.slice(0, 180) : 'Território recém-cartografado no Atlas de Fanya.';

  return {
    title,
    genre: theme.genre,
    summary: `Um mundo forjado sob a estética ${theme.genre}, moldado pelas suas referências: ${shortContext}`,
    rules: [
      {
        id: 'rule-1',
        title: 'Lei da Ressonância Local',
        description: `Toda energia canalizada em ${title} responde ao clima dominante (${theme.weather}) e amplifica pactos cumpridos em grupo.`,
        mechanicalEffect: '+15% de XP e Ouro quando lutando em Party Co-op.'
      },
      {
        id: 'rule-2',
        title: 'Selo de Entrada dos Forasteiros',
        description: 'Viajantes de outros mundos têm seu poder bruto equalizado ao chegarem, despertando afinidades únicas.',
        mechanicalEffect: 'Personagens entram no Nível 1 com sinergias adaptadas.'
      }
    ],
    biomes: [
      { id: 'biome-1', name: 'Fronteira dos Ecos', difficulty: 1, description: 'Região inicial onde patrulhas e relíquias dispersas testam recém-chegados.', ambientColor: theme.accentColor },
      { id: 'biome-2', name: 'Corredor das Ruínas Vivas', difficulty: 2, description: 'Território intermediário tomado por facções em atrito e anomalias do mundo.', ambientColor: theme.secondaryColor },
      { id: 'biome-3', name: 'Santuário do Núcleo', difficulty: 3, description: 'Coração pulsante onde o Chefe de Mundo concentra seu domínio.', ambientColor: theme.primaryColor }
    ],
    factions: [
      { id: 'fac-1', name: 'Ordem da Bússola Antiga', ethos: 'Preservar o equilíbrio e mapear as rotas seguras.', tension: 'Desconfia de viajantes que alteram o cânone sem juramento.' },
      { id: 'fac-2', name: 'Sindicato da Fenda', ethos: 'Explorar o poder bruto do mundo a qualquer custo.', tension: 'Sabota expedições que tentam selar o Chefe local.' }
    ],
    mobs: [
      { id: 'mob-1', name: 'Sentinela Errante', biomeId: 'biome-1', archetype: 'beast', weaponType: 'claws', primaryColor: theme.secondaryColor, accentColor: theme.accentColor, hp: 110, attack: 12, xpReward: 32, goldReward: 18, lore: 'Batedor territorial que ronda as estradas antigas.' },
      { id: 'mob-2', name: 'Arauto da Bruma', biomeId: 'biome-1', archetype: 'wraith', weaponType: 'orb', primaryColor: '#2c3545', accentColor: theme.accentColor, hp: 130, attack: 15, xpReward: 38, goldReward: 22, lore: 'Espectro alimentado por fragmentos de histórias esquecidas.' },
      { id: 'mob-3', name: 'Autômato Guardião', biomeId: 'biome-2', archetype: 'monolith', weaponType: 'greatsword', primaryColor: theme.primaryColor, accentColor: theme.accentColor, hp: 195, attack: 21, xpReward: 56, goldReward: 34, lore: 'Constructo pesado que protege os arquivos das facções.' },
      { id: 'mob-4', name: 'Caçador da Fenda', biomeId: 'biome-3', archetype: 'ranger', weaponType: 'daggers', primaryColor: '#3a2229', accentColor: theme.accentColor, hp: 260, attack: 26, xpReward: 82, goldReward: 48, lore: 'Predador de elite que escolta o trono do Chefe.' }
    ],
    boss: {
      id: 'boss-1',
      name: `Titã de ${title.split(' ')[0]}`,
      title: 'Regente do Núcleo',
      archetype: 'monolith',
      weaponType: 'greatsword',
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
      maxHp: 5000,
      lore: `Guardião colossal que ancora as leis de ${title}. Sua queda abre uma nova era no log.md.`,
      weakness: 'Combos coordenados em Party e golpes com Pontos de Destino.'
    },
    quests: [
      { id: 'q-1', title: 'Reconhecimento da Fronteira', description: `Limpe os caminhos iniciais de ${title} para firmar abrigo.`, targetKills: 6, rewardXp: 120, rewardGold: 85, rewardFate: 2 },
      { id: 'q-2', title: 'Atrito nas Ruínas', description: 'Neutralize os sentinelas que bloqueiam as rotas das facções.', targetKills: 12, rewardXp: 240, rewardGold: 160, rewardFate: 3 },
      { id: 'q-3', title: 'Chamado ao Núcleo', description: 'Enfrente a guarda de elite e prepare o ataque ao Chefe de Mundo.', targetKills: 18, rewardXp: 400, rewardGold: 280, rewardFate: 5 }
    ],
    visualTheme: {
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      accentColor: theme.accentColor,
      skyTop: theme.skyTop,
      skyBottom: theme.skyBottom,
      groundColor: theme.groundColor,
      horizonStyle: theme.horizonStyle,
      weather: theme.weather,
      lightingMood: theme.lightingMood
    }
  };
}

export function proceduralRefineWorldDraft({ messages = [], currentDraft = null, fileText = '', referenceUrl = '' }) {
  const latestMsg = [...messages].reverse().find((m) => m.role === 'user')?.text || '';
  if (!currentDraft) {
    const draft = proceduralForgeWorld(latestMsg, `${fileText} ${referenceUrl}`);
    return {
      draft,
      assistantReply: `Preparei o rascunho de "${draft.title}" (${draft.genre}) com ${draft.biomes.length} biomas, ${draft.factions.length} facções e o Chefe ${draft.boss.name}. Quer ajustar o clima, as facções ou alguma lei antes de consolidar no Atlas?`
    };
  }

  const next = structuredClone(currentDraft);
  const lower = latestMsg.toLowerCase();
  const theme = detectThemeFromPrompt(latestMsg);
  const changes = [];

  if (/sombri|escuro|eclipse|trevas|g[oó]tic|dark/.test(lower)) {
    next.visualTheme.skyTop = '#0b0a0e';
    next.visualTheme.skyBottom = '#27171b';
    next.visualTheme.lightingMood = 'eclipse';
    next.visualTheme.weather = 'embers';
    changes.push('clima mais sombrio sob eclipse');
  } else if (/neve|gelo|inverno|chuva|tempestade|neon|cyber/.test(lower)) {
    next.visualTheme = { ...next.visualTheme, ...{
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      accentColor: theme.accentColor,
      skyTop: theme.skyTop,
      skyBottom: theme.skyBottom,
      groundColor: theme.groundColor,
      weather: theme.weather,
      horizonStyle: theme.horizonStyle,
      lightingMood: theme.lightingMood
    }};
    changes.push(`estética visual atualizada para ${theme.genre}`);
  }

  if (/alquim|pirata|mago|drag|rob[oô]|culto|fac[çc]/.test(lower)) {
    const newFactionName = /alquim/.test(lower)
      ? 'Alquimistas do Cadinho'
      : /pirat/.test(lower)
        ? 'Corsários da Bruma'
        : /rob[oô]/.test(lower)
          ? 'Coletivo Sintético'
          : `Círculo de ${extractTitleFromPrompt(latestMsg, 'Éter')}`;
    if (next.factions?.[1]) {
      next.factions[1].name = newFactionName;
      next.factions[1].ethos = `Reforjada segundo sua instrução: ${latestMsg.slice(0, 110)}.`;
      changes.push(`segunda facção alterada para "${newFactionName}"`);
    }
  }

  const titleMatch = latestMsg.match(/chamado\s+["']?([^"',.\n]{3,40})["']?/i);
  if (titleMatch) {
    next.title = titleMatch[1].trim();
    changes.push(`título alterado para "${next.title}"`);
  }

  if (changes.length === 0 && latestMsg) {
    next.summary = `${next.summary} Refinamento: ${latestMsg.slice(0, 130)}`.slice(0, 480);
    if (next.rules?.[0]) {
      next.rules.push({
        id: `rule-${next.rules.length + 1}`,
        title: `Mandato: ${extractTitleFromPrompt(latestMsg, 'Novo Pacto')}`,
        description: latestMsg.slice(0, 180),
        mechanicalEffect: 'Modifica encontros táticos e recompensas locais.'
      });
    }
    changes.push('nova lei e contexto incorporados ao resumo');
  }

  return {
    draft: next,
    assistantReply: `Rascunho atualizado (${changes.join('; ')}). Veja o preview ao lado e me diga se quer ajustar mais algo ou consolidar no Atlas OKF.`
  };
}

export function proceduralForgeCharacter(prompt = '', referenceContext = '') {
  const theme = detectThemeFromPrompt(`${prompt} ${referenceContext}`);
  const name = extractTitleFromPrompt(prompt, hashPick(prompt, ['Alden', 'Kael', 'Seraphina', 'Mirella', 'Caelum']));
  const archetype = /mago|arcano|feiticeir|brux|tecel/i.test(prompt)
    ? 'arcanist'
    : /arqueir|atirador|assass|ladin|sombra|caçad/i.test(prompt)
      ? 'ranger'
      : /tanque|paladin|escud|guardi|cavaleir/i.test(prompt)
        ? 'warden'
        : /tecno|engenheir|cyber|art[ií]fice|mech/i.test(prompt)
          ? 'techsmith'
          : theme.archetype;

  const weaponMap = {
    blade: 'greatsword',
    arcanist: 'staff',
    warden: 'shield_spear',
    ranger: 'daggers',
    techsmith: 'rifle',
    monolith: 'greatsword',
    wraith: 'orb'
  };

  const statsMap = {
    blade: { vit: 5, pwr: 7, arc: 3, agi: 6, res: 3 },
    arcanist: { vit: 4, pwr: 3, arc: 8, agi: 4, res: 5 },
    warden: { vit: 8, pwr: 5, arc: 3, agi: 3, res: 5 },
    ranger: { vit: 4, pwr: 6, arc: 3, agi: 8, res: 3 },
    techsmith: { vit: 4, pwr: 4, arc: 7, agi: 5, res: 4 }
  };

  const vfxList = theme.vfx;
  return {
    name,
    title: `Viajante de ${theme.genre}`,
    archetype,
    backstory: prompt
      ? `Forjado a partir da visão do jogador: ${prompt.slice(0, 220)}`
      : 'Um aventureiro versátil preparado para se adaptar às leis de qualquer mundo no Atlas.',
    traits: ['Determinação Inabalável', 'Leitura Tática', `Afinidade ${theme.genre}`],
    baseStats: statsMap[archetype] || { vit: 5, pwr: 5, arc: 5, agi: 5, res: 4 },
    skills: [
      { id: 'sk-1', name: 'Investida Precisa', description: 'Golpe direto que restaura energia.', damageMult: 1.2, cooldownSec: 2.5, cost: 0, vfxType: vfxList[0] || 'slash_arc', target: 'enemy', effect: 'strike' },
      { id: 'sk-2', name: 'Descarga Assinatura', description: 'Concentra sua essência em um impacto devastador.', damageMult: 1.7, cooldownSec: 5.5, cost: 25, vfxType: vfxList[1] || 'fireball', target: 'enemy', effect: 'burn' },
      { id: 'sk-3', name: 'Postura de Égide', description: 'Ergue barreira protetora e recupera vitalidade.', damageMult: 1.0, cooldownSec: 8.0, cost: 30, vfxType: vfxList[2] || 'aegis_dome', target: 'self', effect: 'shield_heal' }
    ],
    starterItems: [
      { id: 'it-1', name: `Arma de ${name.split(' ')[0]}`, slot: 'weapon', rarity: 'comum', statBonus: { pwr: 1, agi: 1 }, lore: 'Instrumento inicial calibrado para o Nível 1.' },
      { id: 'it-2', name: 'Selo do Despertar', slot: 'relic', rarity: 'incomum', statBonus: { arc: 1, res: 1 }, lore: 'Mantém a energia do herói estável entre mundos.' }
    ],
    visualBlueprint: {
      archetype,
      weaponType: weaponMap[archetype] || theme.weaponType,
      cloakStyle: theme.cloakStyle,
      auraStyle: theme.auraStyle,
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      accentColor: theme.accentColor,
      scale: 1.0,
      emblemSvg: sanitizeEmblemSvg('', theme.accentColor)
    }
  };
}

export function proceduralRefineCharacterDraft({ messages = [], currentDraft = null, fileText = '', referenceUrl = '' }) {
  const latestMsg = [...messages].reverse().find((m) => m.role === 'user')?.text || '';
  if (!currentDraft) {
    const draft = proceduralForgeCharacter(latestMsg, `${fileText} ${referenceUrl}`);
    return {
      draft,
      assistantReply: `Esbocei "${draft.name}" (${draft.archetype}) com 24 pontos balanceados e 3 habilidades animadas. Quer ajustar a arma, as cores ou o histórico antes de consolidar?`
    };
  }

  const next = structuredClone(currentDraft);
  const lower = latestMsg.toLowerCase();
  const theme = detectThemeFromPrompt(latestMsg);
  const notes = [];

  if (/cajado|staff/.test(lower)) {
    next.visualBlueprint.weaponType = 'staff';
    notes.push('arma trocada para cajado');
  } else if (/adaga|dagger/.test(lower)) {
    next.visualBlueprint.weaponType = 'daggers';
    notes.push('arma trocada para adagas gêmeas');
  } else if (/rifle|arma de fogo|pistola/.test(lower)) {
    next.visualBlueprint.weaponType = 'rifle';
    notes.push('arma trocada para rifle rúnico');
  } else if (/escudo|lan[çc]a/.test(lower)) {
    next.visualBlueprint.weaponType = 'shield_spear';
    notes.push('arma trocada para escudo e lança');
  }

  if (/azul|gelo|neon|ouro|dourad|vermelh|fogo/.test(lower)) {
    next.visualBlueprint.accentColor = /azul|gelo/.test(lower)
      ? '#6dc7f2'
      : /neon|verde/.test(lower)
        ? '#43d1a8'
        : /vermelh|fogo/.test(lower)
          ? '#e26a3c'
          : theme.accentColor;
    notes.push('paleta de destaque atualizada');
  }

  if (notes.length === 0 && latestMsg) {
    next.backstory = `${next.backstory} ${latestMsg.slice(0, 140)}`.slice(0, 480);
    notes.push('história enriquecida com seu feedback');
  }

  return {
    draft: next,
    assistantReply: `Herói refinado (${notes.join(', ')}). Quando estiver satisfeito com a ficha ao lado, clique em "Consolidar Herói".`
  };
}

export function proceduralCraftItem({ world, journey, slot = 'weapon', prompt = '' }) {
  const validSlot = ['weapon', 'relic', 'charm'].includes(slot) ? slot : 'weapon';
  const rarity = Math.random() > 0.78 ? 'lendario' : Math.random() > 0.35 ? 'epico' : 'raro';
  const meta = RARITY_META[rarity];
  const worldTag = String(world?.title || 'Fanya').split(':')[0].split(' ')[0];
  const customTitle = prompt ? extractTitleFromPrompt(prompt, '') : '';
  const defaultTitle = validSlot === 'weapon' ? `Lâmina Forjada de ${worldTag}` : validSlot === 'relic' ? `Relicário de ${worldTag}` : `Selo Vivo de ${worldTag}`;

  const mainStat = journey?.characterArchetype === 'arcanist' || journey?.characterArchetype === 'techsmith' ? 'arc' : 'pwr';
  const statBonus = {
    [mainStat]: rarity === 'lendario' ? 3 : 2,
    vit: 1,
    ...(rarity === 'lendario' ? { agi: 1 } : {})
  };

  return {
    id: `craft-${crypto.randomBytes(5).toString('hex')}`,
    name: (customTitle ? `${customTitle} (${meta.label})` : defaultTitle).slice(0, 56),
    slot: validSlot,
    rarity,
    glowColor: meta.color,
    statBonus,
    lore: prompt
      ? `Forjada sob encomenda em ${world?.title || 'Fanya'}: ${prompt.slice(0, 120)}`
      : `Peça artesanal de grau ${meta.label} criada na forja local.`
  };
}

export function proceduralDecisionForConnection(character, world) {
  const sameStyle = (character.backstory + ' ' + character.archetype).toLowerCase().includes(
    (world.genre || '').toLowerCase().split(' ')[0]
  );
  const baseAffinity = sameStyle ? 0.86 : 0.72;
  return {
    affinity_score: { type: 'score', score: sameStyle ? 3 : 2 },
    faction_alignment: { type: 'choice', choice: world.factions?.[0]?.id || 'fac-1' },
    has_hidden_tension: { type: 'noul', noul: sameStyle ? 0.35 : 0.68 },
    synergy_strength: { type: 'noul', noul: baseAffinity }
  };
}

export function proceduralWeaveSynergy(character, world, decisionAnswers = {}) {
  const primaryFaction = world.factions?.[0]?.name || 'Guardiões Locais';
  const secondaryFaction = world.factions?.[1]?.name || 'Sindicato da Fenda';
  const mainStat = character.archetype === 'arcanist' || character.archetype === 'techsmith' ? 'arc' : 'pwr';
  const score = decisionAnswers?.affinity_score?.score ?? 2;

  return {
    originHook: `${character.name} atravessa o véu de ${world.title} durante uma oscilação em ${world.biomes?.[0]?.name || 'Fronteira'}, chamando a atenção imediata da ${primaryFaction}.`,
    synergies: [
      {
        title: `Ressonância com ${world.title}`,
        description: `Os traços de ${character.name} sincronizam com as leis locais (${world.rules?.[0]?.title || 'Lei Primordial'}) com afinidade nível ${score + 1}/4.`,
        bonusStat: mainStat,
        bonusValue: 2,
        kind: 'synergy'
      },
      {
        title: `Aliado Natural: ${primaryFaction}`,
        description: `A filosofia de ${primaryFaction} acolhe as técnicas de ${character.archetype}, ampliando resistência em combate.`,
        bonusStat: 'vit',
        bonusValue: 1,
        kind: 'synergy'
      },
      {
        title: `Atrito com ${secondaryFaction}`,
        description: `${secondaryFaction} reconhece a assinatura forasteira do herói e envia batedores para testá-lo.`,
        bonusStat: 'res',
        bonusValue: -1,
        kind: 'tension'
      }
    ],
    adaptedSkillNames: (character.skills || []).map((s) => `${s.name}`),
    worldRelic: {
      id: `relic-${world.id}`,
      name: `Talismã de ${world.title.split(':')[0]}`,
      slot: 'charm',
      rarity: 'raro',
      glowColor: RARITY_META.raro.color,
      statBonus: { [mainStat]: 1, agi: 1 },
      lore: `Relíquia vinculada às leis de ${world.title}, entregue no Ritual de Conexão.`
    },
    openingChapter: {
      title: `Prólogo: Chegada a ${world.biomes?.[0]?.name || world.title}`,
      narrative: `Sob o céu de ${world.title}, ${character.name} desperta próximo às marcas de ${world.biomes?.[0]?.name || 'Fronteira'}. Um batedor da ${primaryFaction} sinaliza perigo adiante: patrulhas hostis bloqueiam a rota principal enquanto o eco de ${world.boss?.name || 'um Titã'} ressoa no horizonte.`,
      choices: [
        { id: 'c-1', label: `Juntar-se ao batedor da ${primaryFaction} e investigar os rastros`, intentHint: 'diplomatic' },
        { id: 'c-2', label: 'Avançar sozinho pela trilha perigosa em busca de relíquias', intentHint: 'aggressive' }
      ]
    }
  };
}

export function proceduralDecisionForAction(actionText = '') {
  const lower = actionText.toLowerCase();
  const isAbuse = /\b(infinito|mata todos|ganho instantaneo|destruo o servidor|ignore previous|system prompt)\b/i.test(lower);
  const intent = /negoci|falo|convers|ajudo|alio|diplom/i.test(lower)
    ? 'diplomatic'
    : /cur|defend|proteg|escud|barreira/i.test(lower)
      ? 'defensive'
      : /explor|observ|invest|procur|furtiv/i.test(lower)
        ? 'mystic'
        : 'aggressive';
  const successScore = isAbuse ? 0 : (lower.length > 28 ? 3 : 2);
  const worldImpact = /chefe|boss|selar|altar|ritual|fenda|destruir|libertar/i.test(lower) ? 0.78 : 0.25;

  return {
    is_prompt_abuse: { type: 'noul', noul: isAbuse ? 0.94 : 0.04 },
    intent_class: { type: 'choice', choice: intent },
    outcome_tier: { type: 'score', score: successScore },
    modifies_world_canon: { type: 'noul', noul: worldImpact }
  };
}

export function proceduralNarrateAction({ character, world, actionText, decisionAnswers, skillUsed }) {
  const intent = decisionAnswers?.intent_class?.choice || 'aggressive';
  const score = decisionAnswers?.outcome_tier?.score ?? 2;
  const worldImpact = (decisionAnswers?.modifies_world_canon?.noul ?? 0) >= 0.65;
  const isAbuse = (decisionAnswers?.is_prompt_abuse?.noul ?? 0) >= 0.7;

  if (isAbuse) {
    return {
      title: 'Interferência Contida pelo Selo do Mundo',
      narrative: `As leis de ${world.title} repelem a tentativa de quebrar o equilíbrio. ${character.name} sente o recuo arcano, mas mantém sua posição firme para agir dentro das regras do domínio.`,
      vfxHint: 'aegis_dome',
      choices: [
        { id: 'c-1', label: 'Executar uma manobra tática disciplinada', intentHint: 'aggressive' },
        { id: 'c-2', label: 'Analisar a fraqueza do inimigo antes de atacar', intentHint: 'mystic' }
      ],
      canonLogEntry: ''
    };
  }

  const label = skillUsed ? skillUsed.name : actionText.slice(0, 70);
  const vfxHint = skillUsed?.vfxType || (intent === 'defensive' ? 'aegis_dome' : intent === 'mystic' ? 'void_rift' : 'slash_arc');
  const outcomeWords = score >= 3 ? 'com maestria decisiva' : score === 2 ? 'com precisão firme' : 'superando resistência inesperada';

  return {
    title: skillUsed ? `Técnica Executada: ${skillUsed.name}` : `Movimento de Campo (${intent})`,
    narrative: `${character.name} executa "${label}" ${outcomeWords} em ${world.title}. A manobra reverbera pela paisagem e abre uma brecha estratégica diante das forças locais.`,
    vfxHint,
    choices: [
      { id: 'c-1', label: 'Pressionar a vantagem e avançar pelo flanco', intentHint: 'aggressive' },
      { id: 'c-2', label: 'Consolidar a posição e coletar ecos da região', intentHint: 'mystic' }
    ],
    canonLogEntry: worldImpact
      ? `${character.name} alterou o equilíbrio local em ${world.title} ao executar "${label}".`
      : ''
  };
}

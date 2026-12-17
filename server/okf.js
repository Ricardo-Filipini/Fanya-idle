function yamlList(items = []) {
  if (!Array.isArray(items) || items.length === 0) return '[]';
  return `[${items.map((x) => `"${String(x).replace(/"/g, '\\"')}"`).join(', ')}]`;
}

function makeConcept({ id, type, title, tags = [], links = [], body }) {
  const safeType = String(type || 'concept').trim();
  const safeTitle = String(title || id).replace(/"/g, '\\"');
  const rawMarkdown = [
    '---',
    `id: ${id}`,
    `type: ${safeType}`,
    `title: "${safeTitle}"`,
    `tags: ${yamlList(tags)}`,
    `links: ${yamlList(links)}`,
    '---',
    '',
    `# ${title}`,
    '',
    body.trim(),
    ''
  ].join('\n');

  return {
    id,
    type: safeType,
    title,
    tags,
    links,
    rawMarkdown
  };
}

export function buildWorldOkfBundle(world) {
  const concepts = [];

  for (const rule of world.rules || []) {
    concepts.push(
      makeConcept({
        id: rule.id,
        type: 'world_rule',
        title: rule.title,
        tags: ['lei', world.genre || 'rpg'],
        links: (world.biomes || []).map((b) => b.id),
        body: `${rule.description}\n\n**Efeito Mecânico:** ${rule.mechanicalEffect}`
      })
    );
  }

  for (const biome of world.biomes || []) {
    concepts.push(
      makeConcept({
        id: biome.id,
        type: 'biome',
        title: biome.name,
        tags: ['bioma', `tier-${biome.difficulty || 1}`],
        links: (world.mobs || []).filter((m) => m.biomeId === biome.id).map((m) => m.id),
        body: `**Dificuldade:** Nível ${biome.difficulty || 1} | **Cor Ambiente:** \`${biome.ambientColor}\`\n\n${biome.description}`
      })
    );
  }

  for (const fac of world.factions || []) {
    concepts.push(
      makeConcept({
        id: fac.id,
        type: 'faction',
        title: fac.name,
        tags: ['faccao'],
        links: (world.quests || []).map((q) => q.id),
        body: `**Ethos:** ${fac.ethos}\n\n**Tensão Atual:** ${fac.tension}`
      })
    );
  }

  for (const mob of world.mobs || []) {
    concepts.push(
      makeConcept({
        id: mob.id,
        type: 'mob',
        title: mob.name,
        tags: ['criatura', mob.archetype || 'beast'],
        links: [mob.biomeId].filter(Boolean),
        body: `${mob.lore}\n\n- **HP Base:** ${mob.hp}\n- **Ataque:** ${mob.attack}\n- **Recompensa:** ${mob.xpReward} XP / ${mob.goldReward} Ouro\n- **Rig Visual:** \`${mob.archetype}\` (${mob.weaponType})`
      })
    );
  }

  if (world.boss) {
    concepts.push(
      makeConcept({
        id: world.boss.id || 'boss-1',
        type: 'npc',
        title: `${world.boss.name} — ${world.boss.title}`,
        tags: ['chefe-de-mundo', 'canon'],
        links: (world.biomes || []).map((b) => b.id),
        body: `${world.boss.lore}\n\n- **HP Máximo:** ${world.boss.maxHp}\n- **Fraqueza Tática:** ${world.boss.weakness}`
      })
    );
  }

  for (const quest of world.quests || []) {
    concepts.push(
      makeConcept({
        id: quest.id,
        type: 'quest_arc',
        title: quest.title,
        tags: ['quest'],
        links: (world.factions || []).map((f) => f.id),
        body: `${quest.description}\n\n- **Objetivo:** Derrotar ${quest.targetKills} ameaças\n- **Recompensas:** ${quest.rewardXp} XP, ${quest.rewardGold} Ouro, ${quest.rewardFate} Pontos de Destino`
      })
    );
  }

  const indexMd = [
    `# ${world.title} — Índice OKF v0.3`,
    '',
    `> Gênero: **${world.genre}** | Tema Visual: \`${world.visualTheme?.horizonStyle || 'mountains'}\` + \`${world.visualTheme?.weather || 'embers'}\``,
    '',
    world.summary,
    '',
    '## Mapa de Conceitos',
    ...concepts.map((c) => `- [\`${c.type}\`] **${c.title}** (\`${c.id}\`)`)
  ].join('\n');

  const logMd = world.okfBundle?.logMd || [
    `# Crônica Canônica — ${world.title}`,
    '',
    `- **Era 0 [Gênese]:** O mundo de *${world.title}* foi consolidado no Atlas OKF. Chefe guardião ativo: **${world.boss?.name || 'Guardião Primordial'}**.`
  ].join('\n');

  return {
    specVersion: '0.3',
    indexMd,
    logMd,
    concepts
  };
}

export function buildCharacterOkfBundle(char) {
  const concepts = [
    makeConcept({
      id: `${char.id || 'hero'}-core`,
      type: 'character_core',
      title: `${char.name} — ${char.title}`,
      tags: ['personagem', char.archetype],
      links: (char.skills || []).map((s) => s.id),
      body: `${char.backstory}\n\n- **Arquétipo:** ${char.archetype}\n- **Orçamento de Poder (Nível 1):** VIT ${char.baseStats?.vit} | PWR ${char.baseStats?.pwr} | ARC ${char.baseStats?.arc} | AGI ${char.baseStats?.agi} | RES ${char.baseStats?.res}\n- **Traços:** ${(char.traits || []).join(', ')}`
    }),
    ...(char.skills || []).map((sk) =>
      makeConcept({
        id: sk.id,
        type: 'skill_tree',
        title: sk.name,
        tags: ['habilidade', sk.vfxType],
        links: [`${char.id || 'hero'}-core`],
        body: `${sk.description}\n\n- **Multiplicador:** ${sk.damageMult}x | **Recarga:** ${sk.cooldownSec}s | **Custo:** ${sk.cost} Energia\n- **Coreografia VFX:** \`${sk.vfxType}\``
      })
    ),
    ...(char.starterItems || []).map((it) =>
      makeConcept({
        id: it.id,
        type: 'item',
        title: it.name,
        tags: ['equipamento', it.slot, it.rarity],
        links: [`${char.id || 'hero'}-core`],
        body: `${it.lore}\n\n- **Slot:** ${it.slot} | **Bônus:** ${JSON.stringify(it.statBonus)}`
      })
    )
  ];

  const indexMd = [
    `# ${char.name} — Ficha OKF v0.3`,
    '',
    `> ${char.title} (\`${char.archetype}\`)`,
    '',
    char.backstory,
    '',
    '## Conceitos Vinculados',
    ...concepts.map((c) => `- [\`${c.type}\`] **${c.title}** (\`${c.id}\`)`)
  ].join('\n');

  const logMd = [
    `# Diário do Herói — ${char.name}`,
    '',
    `- **Despertar:** Ficha forjada sob o Selo de Equilíbrio (24 pontos totais).`
  ].join('\n');

  return {
    specVersion: '0.3',
    indexMd,
    logMd,
    concepts
  };
}

export function appendWorldLog(world, { author = 'Crônica', title, summary }) {
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const line = `- **[${stamp}] ${title} (${author}):** ${summary}`;
  const currentLog = world.okfBundle?.logMd || `# Crônica Canônica — ${world.title}\n`;
  const nextLog = `${currentLog.trimEnd()}\n${line}\n`;
  if (!world.okfBundle) {
    world.okfBundle = buildWorldOkfBundle(world);
  }
  world.okfBundle.logMd = nextLog;
  return line;
}

export function validateOkfBundle(bundle) {
  const errors = [];
  if (!bundle || typeof bundle !== 'object') {
    return { valid: false, errors: ['Bundle ausente'], conceptCount: 0 };
  }
  if (!bundle.indexMd || typeof bundle.indexMd !== 'string') {
    errors.push('index.md obrigatório ausente');
  }
  if (!bundle.logMd || typeof bundle.logMd !== 'string') {
    errors.push('log.md obrigatório ausente');
  }
  const concepts = Array.isArray(bundle.concepts) ? bundle.concepts : [];
  for (const concept of concepts) {
    const raw = concept?.rawMarkdown || '';
    if (!raw.startsWith('---\n') || raw.indexOf('\n---\n', 4) === -1) {
      errors.push(`Conceito "${concept?.id}" sem frontmatter YAML válido`);
      continue;
    }
    const fmEnd = raw.indexOf('\n---\n', 4);
    const fm = raw.slice(4, fmEnd);
    if (!/^type:\s*\S+/m.test(fm)) {
      errors.push(`Conceito "${concept?.id}" sem campo obrigatório type`);
    }
  }
  return {
    valid: errors.length === 0,
    errors,
    conceptCount: concepts.length
  };
}

const ALLOWED_SVG_TAGS = new Set(['svg', 'path', 'circle', 'rect', 'polygon', 'line', 'polyline', 'g']);
const ALLOWED_ATTRS = new Set([
  'viewbox', 'd', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'ry',
  'points', 'x1', 'y1', 'x2', 'y2', 'fill', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'opacity', 'transform'
]);

export function sanitizeEmblemSvg(rawSvg, fallbackColor = '#d4a359') {
  const fallback = `<svg viewBox="0 0 64 64"><polygon points="32,6 56,32 32,58 8,32" fill="none" stroke="${fallbackColor}" stroke-width="3"/><circle cx="32" cy="32" r="9" fill="${fallbackColor}" opacity="0.85"/></svg>`;
  if (!rawSvg || typeof rawSvg !== 'string') return fallback;
  const trimmed = rawSvg.trim();
  if (!trimmed.startsWith('<svg') || trimmed.length > 4000) return fallback;
  if (/script|foreignObject|iframe|object|embed|on\w+\s*=|javascript:|data:/i.test(trimmed)) {
    return fallback;
  }

  const tagRegex = /<\/?([a-zA-Z0-9]+)([^>]*)>/g;
  let match;
  let out = '';
  let lastIndex = 0;

  while ((match = tagRegex.exec(trimmed)) !== null) {
    out += trimmed.slice(lastIndex, match.index);
    lastIndex = tagRegex.lastIndex;

    const full = match[0];
    const tag = match[1].toLowerCase();
    const isClosing = full.startsWith('</');
    const selfClosing = full.endsWith('/>');
    if (!ALLOWED_SVG_TAGS.has(tag)) continue;

    if (isClosing) {
      out += `</${tag}>`;
      continue;
    }

    const attrsRaw = match[2] || '';
    const attrPairs = [];
    const attrRegex = /([a-zA-Z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(attrsRaw)) !== null) {
      const k = attrMatch[1].toLowerCase();
      const v = attrMatch[2] ?? attrMatch[3] ?? '';
      if (!ALLOWED_ATTRS.has(k)) continue;
      if (/url\(|expression|javascript:/i.test(v)) continue;
      const outKey = k === 'viewbox' ? 'viewBox' : k;
      attrPairs.push(`${outKey}="${v.replace(/"/g, '')}"`);
    }
    if (tag === 'svg' && !attrPairs.some((a) => a.startsWith('viewBox='))) {
      attrPairs.unshift('viewBox="0 0 64 64"');
    }
    out += `<${tag}${attrPairs.length ? ' ' + attrPairs.join(' ') : ''}${selfClosing ? '/' : ''}>`;
  }

  out += trimmed.slice(lastIndex);
  return out.includes('<svg') && out.includes('</svg>') ? out : fallback;
}

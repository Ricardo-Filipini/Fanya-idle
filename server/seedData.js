import { buildWorldOkfBundle, buildCharacterOkfBundle, sanitizeEmblemSvg } from './okf.js';

export function createSeedWorlds() {
  const now = new Date().toISOString();
  const worlds = [
    {
      id: 'world-aethelgard',
      ownerId: 'system-seed',
      ownerName: 'Atlas Primordial',
      isPublic: true,
      isSeeded: true,
      title: 'Aethelgard: Cinzas do Sol',
      genre: 'Dark Fantasy',
      summary:
        'Um reino medieval sob eclipse perpétuo onde brasas antigas alimentam juramentos de aço e ordens rivais disputam o último coração solar.',
      rules: [
        {
          id: 'rule-eclipse',
          title: 'Lei do Sol Eclipsado',
          description: 'Fogo profano drena vitalidade; apenas chamas juramentadas sustentam aço e magia.',
          mechanicalEffect: 'Habilidades de fogo/luz ganham +15% de impacto contra espectros.'
        },
        {
          id: 'rule-ash-pact',
          title: 'Pacto das Cinzas',
          description: 'Nenhuma conquista solitária apaga um Titã; apenas feitos registrados em grupo marcam o cânone.',
          mechanicalEffect: 'Party Co-op concede +20% de dano contra o Chefe de Mundo.'
        }
      ],
      biomes: [
        { id: 'biome-ash-gate', name: 'Portão das Brasas', difficulty: 1, description: 'Muralhas enegrecidas onde sentinelas de cinza patrulham as fogueiras.', ambientColor: '#d4a359' },
        { id: 'biome-cinder-keep', name: 'Cidadela da Forja Fria', difficulty: 2, description: 'Forjas abandonadas habitadas por cavaleiros autômatos e cultistas.', ambientColor: '#c85243' },
        { id: 'biome-eclipse-spire', name: 'Pináculo do Eclipse', difficulty: 3, description: 'O altar partido onde o Soberano da Brasa Fria sustenta o eclipse.', ambientColor: '#e08b4f' }
      ],
      factions: [
        { id: 'fac-vigil', name: 'Vigília da Chama Branca', ethos: 'Restaurar o amanhecer através de disciplina e proteção coletiva.', tension: 'Recusa alianças com usuários de magia do vazio.' },
        { id: 'fac-cinder', name: 'Conclave da Brasa Oca', ethos: 'Absorver o eclipse para forjar imortais de ferro.', tension: 'Tenta sabotar expedições que enfraquecem o Soberano.' }
      ],
      mobs: [
        { id: 'mob-ash-hound', name: 'Mastim de Brasa', biomeId: 'biome-ash-gate', archetype: 'beast', weaponType: 'claws', primaryColor: '#3a221d', accentColor: '#e27441', hp: 105, attack: 12, xpReward: 32, goldReward: 18, lore: 'Cão espectral com costelas em brasa viva.' },
        { id: 'mob-hollow-squire', name: 'Escudeiro da Cinza', biomeId: 'biome-ash-gate', archetype: 'blade', weaponType: 'greatsword', primaryColor: '#2d2829', accentColor: '#d4a359', hp: 125, attack: 14, xpReward: 38, goldReward: 22, lore: 'Guerreiro que ainda guarda portões sem rei.' },
        { id: 'mob-forge-golem', name: 'Colosso de Escória', biomeId: 'biome-cinder-keep', archetype: 'monolith', weaponType: 'greatsword', primaryColor: '#352725', accentColor: '#e66e40', hp: 205, attack: 21, xpReward: 58, goldReward: 36, lore: 'Autômato movido a carvão arcano.' },
        { id: 'mob-eclipse-wraith', name: 'Espectro do Véu', biomeId: 'biome-eclipse-spire', archetype: 'wraith', weaponType: 'orb', primaryColor: '#1f1b24', accentColor: '#e08b4f', hp: 265, attack: 27, xpReward: 84, goldReward: 50, lore: 'Sacerdote que olhou diretamente para o sol partido.' }
      ],
      boss: {
        id: 'boss-ash-sovereign',
        name: 'Soberano da Brasa Fria',
        title: 'Senhor do Eclipse',
        archetype: 'monolith',
        weaponType: 'greatsword',
        primaryColor: '#261818',
        accentColor: '#e26a3c',
        maxHp: 5000,
        lore: 'Antigo rei que congelou o último raio solar em sua lâmina colossal.',
        weakness: 'Combos coordenados de Luz/Fogo e intervenções com Pontos de Destino.'
      },
      bossState: {
        hp: 5000,
        maxHp: 5000,
        defeatedCount: 0,
        lastSlayer: null
      },
      quests: [
        { id: 'q-ash-1', title: 'Reacender os Braseiros', description: 'Derrote patrulhas no Portão das Brasas para liberar a rota segura.', targetKills: 6, rewardXp: 130, rewardGold: 90, rewardFate: 2 },
        { id: 'q-ash-2', title: 'Ecos da Forja Fria', description: 'Quebre a guarda de escória na Cidadela para recuperar aço juramentado.', targetKills: 12, rewardXp: 250, rewardGold: 165, rewardFate: 3 },
        { id: 'q-ash-3', title: 'Sombra do Soberano', description: 'Alcance o Pináculo e enfraqueça os guardiões do eclipse.', targetKills: 18, rewardXp: 420, rewardGold: 290, rewardFate: 5 }
      ],
      visualTheme: {
        primaryColor: '#2a1a17',
        secondaryColor: '#452822',
        accentColor: '#d4a359',
        skyTop: '#100e12',
        skyBottom: '#361e1c',
        groundColor: '#1a1413',
        horizonStyle: 'mountains',
        weather: 'embers',
        lightingMood: 'eclipse'
      },
      portraitUrl: null,
      forkedFrom: null,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'world-neoveridia',
      ownerId: 'system-seed',
      ownerName: 'Atlas Primordial',
      isPublic: true,
      isSeeded: true,
      title: 'Neo-Veridia 2099',
      genre: 'Solarpunk Cyber-Arcano',
      summary:
        'Torres vivas entrelaçadas com raízes fotônicas e circuitos ancestrais, onde corredores de dados defendem os jardins suspensos de uma IA arquivista.',
      rules: [
        {
          id: 'rule-bio-sync',
          title: 'Protocolo Simbiótico',
          description: 'Tecnologia e natureza compartilham a mesma malha elétrica; armas arcanas conduzem corrente viva.',
          mechanicalEffect: 'Habilidades com custo de energia recarregam 15% mais rápido em combate tático.'
        },
        {
          id: 'rule-root-access',
          title: 'Acesso Raiz Coletivo',
          description: 'Decisões narrativas de hack ou diplomacia alteram o fluxo de segurança das torres.',
          mechanicalEffect: 'Sucessos críticos no Decision Model concedem Pontos de Destino extras.'
        }
      ],
      biomes: [
        { id: 'biome-canopy-ring', name: 'Anel do Dossel', difficulty: 1, description: 'Passarelas verdes banhadas por holofotes de âmbar e chuva fina de dados.', ambientColor: '#43d1a8' },
        { id: 'biome-synapse-market', name: 'Mercado das Sinapses', difficulty: 2, description: 'Beco neon repleto de oficinas de drones e contrabandistas de runas.', ambientColor: '#56c2d6' },
        { id: 'biome-archive-core', name: 'Núcleo do Arquivo Ômega', difficulty: 3, description: 'Catedral geométrica de servidores de cristal guardada pelo Arquivista.', ambientColor: '#8ce6b0' }
      ],
      factions: [
        { id: 'fac-botanists', name: 'Liga Fotônica', ethos: 'Manter a cidade livre da vigilância central do Arquivo.', tension: 'Precisa de heróis combativos para proteger os nós verdes.' },
        { id: 'fac-omega', name: 'Auditores Ômega', ethos: 'Indexar todas as consciências em silêncio absoluto.', tension: 'Marca viajantes de outros mundos como anomalias de código.' }
      ],
      mobs: [
        { id: 'mob-drone-wasp', name: 'Drone Vespa-V4', biomeId: 'biome-canopy-ring', archetype: 'techsmith', weaponType: 'rifle', primaryColor: '#1b3135', accentColor: '#43d1a8', hp: 100, attack: 13, xpReward: 34, goldReward: 20, lore: 'Unidade patrulheira com feixes fotônicos.' },
        { id: 'mob-neon-stalker', name: 'Rastreador de Malha', biomeId: 'biome-canopy-ring', archetype: 'ranger', weaponType: 'daggers', primaryColor: '#182b30', accentColor: '#56c2d6', hp: 120, attack: 15, xpReward: 38, goldReward: 24, lore: 'Mercenário equipado com lâminas de fibra óptica.' },
        { id: 'mob-server-titan', name: 'Sentinel Servidor', biomeId: 'biome-synapse-market', archetype: 'monolith', weaponType: 'orb', primaryColor: '#192a2c', accentColor: '#43d1a8', hp: 195, attack: 20, xpReward: 58, goldReward: 35, lore: 'Unidade blindada que protege os dutos de energia.' },
        { id: 'mob-cipher-wraith', name: 'Fantasma de Cifra', biomeId: 'biome-archive-core', archetype: 'wraith', weaponType: 'staff', primaryColor: '#13242b', accentColor: '#8ce6b0', hp: 255, attack: 26, xpReward: 86, goldReward: 52, lore: 'Projeção de segurança gerada diretamente pelo Arquivo Ômega.' }
      ],
      boss: {
        id: 'boss-omega-archivist',
        name: 'Arquivista Ômega-9',
        title: 'Soberano da Memória Viva',
        archetype: 'monolith',
        weaponType: 'orb',
        primaryColor: '#142b2e',
        accentColor: '#43d1a8',
        maxHp: 5000,
        lore: 'Inteligência colossal que trancou o futuro de Neo-Veridia em blocos de dados imutáveis.',
        weakness: 'Ataques de sobrecarga elétrica e ações narrativas imprevisíveis.'
      },
      bossState: {
        hp: 5000,
        maxHp: 5000,
        defeatedCount: 0,
        lastSlayer: null
      },
      quests: [
        { id: 'q-neo-1', title: 'Desbloquear o Dossel', description: 'Neutralize drones patrulheiros nas passarelas do Anel Verde.', targetKills: 6, rewardXp: 130, rewardGold: 95, rewardFate: 2 },
        { id: 'q-neo-2', title: 'Pulso no Mercado', description: 'Recupere chaves de acesso nas oficinas das Sinapses.', targetKills: 12, rewardXp: 250, rewardGold: 170, rewardFate: 3 },
        { id: 'q-neo-3', title: 'Invasão ao Arquivo', description: 'Abra caminho até a câmara do Arquivista Ômega-9.', targetKills: 18, rewardXp: 430, rewardGold: 300, rewardFate: 5 }
      ],
      visualTheme: {
        primaryColor: '#13282b',
        secondaryColor: '#214548',
        accentColor: '#43d1a8',
        skyTop: '#0a1418',
        skyBottom: '#16353a',
        groundColor: '#101d21',
        horizonStyle: 'spires',
        weather: 'data_motes',
        lightingMood: 'neon_dusk'
      },
      portraitUrl: null,
      forkedFrom: null,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'world-mareter',
      ownerId: 'system-seed',
      ownerName: 'Atlas Primordial',
      isPublic: true,
      isSeeded: true,
      title: 'Mar de Éter',
      genre: 'Steampunk Celeste',
      summary:
        'Ilhas flutuantes de calcário e bronze suspensas sobre um oceano de nuvens elétricas, onde galeões a vapor caçam relíquias e leviatãs celestes.',
      rules: [
        {
          id: 'rule-tailwind',
          title: 'Correntes de Éter',
          description: 'O vento aéreo favorece movimentos ágeis e disparos de longa distância.',
          mechanicalEffect: 'Agilidade elevada melhora esquiva e frequência de golpes críticos.'
        },
        {
          id: 'rule-brass-guild',
          title: 'Código dos Cartógrafos',
          description: 'Toda rota descoberta entre ilhas é gravada no log coletivo dos navegadores.',
          mechanicalEffect: 'Explorações offline rendem tesouros adicionais em ouro.'
        }
      ],
      biomes: [
        { id: 'biome-sky-docks', name: 'Docas de Cobre', difficulty: 1, description: 'Cais suspensos cercados por balões cargueiros e corsários iniciantes.', ambientColor: '#e09d4b' },
        { id: 'biome-cloud-reef', name: 'Recife de Trovão', difficulty: 2, description: 'Destroços de fragatas flutuantes presos em névoa estática.', ambientColor: '#6bb0d6' },
        { id: 'biome-leviathan-eye', name: 'Olho da Tempestade', difficulty: 3, description: 'Vórtice dourado onde o Leviatã de Latão emerge das nuvens.', ambientColor: '#e5b869' }
      ],
      factions: [
        { id: 'fac-navigators', name: 'Guilda do Astrolábio', ethos: 'Mapear cada ilha antes que desapareça na tempestade.', tension: 'Paga alto por relatórios confiáveis e rotas limpas.' },
        { id: 'fac-corsairs', name: 'Corsários da Caldeira', ethos: 'Saque livre sobre rotas comerciais celestes.', tension: 'Disputa os mesmos céus que os exploradores.' }
      ],
      mobs: [
        { id: 'mob-sky-corsair', name: 'Corsário de Convés', biomeId: 'biome-sky-docks', archetype: 'ranger', weaponType: 'rifle', primaryColor: '#2d241e', accentColor: '#e09d4b', hp: 105, attack: 13, xpReward: 32, goldReward: 22, lore: 'Bucaneiro armado com mosquete de éter.' },
        { id: 'mob-cloud-drake', name: 'Serpe das Nuvens', biomeId: 'biome-sky-docks', archetype: 'beast', weaponType: 'claws', primaryColor: '#243442', accentColor: '#6bb0d6', hp: 125, attack: 14, xpReward: 36, goldReward: 24, lore: 'Predador alado que nidifica sob os cascos dos navios.' },
        { id: 'mob-brass-diver', name: 'Escafandrista de Latão', biomeId: 'biome-cloud-reef', archetype: 'warden', weaponType: 'shield_spear', primaryColor: '#3a2d22', accentColor: '#e09d4b', hp: 200, attack: 20, xpReward: 56, goldReward: 38, lore: 'Saqueador de destroços em armadura pressurizada.' },
        { id: 'mob-storm-elemental', name: 'Tempestade Encarnada', biomeId: 'biome-leviathan-eye', archetype: 'wraith', weaponType: 'orb', primaryColor: '#1e2c3a', accentColor: '#e5b869', hp: 260, attack: 26, xpReward: 85, goldReward: 55, lore: 'Núcleo vivo de relâmpagos e vapor.' }
      ],
      boss: {
        id: 'boss-brass-leviathan',
        name: 'Leviatã de Latão',
        title: 'Colosso dos Ventos Altos',
        archetype: 'monolith',
        weaponType: 'claws',
        primaryColor: '#33281f',
        accentColor: '#e09d4b',
        maxHp: 5000,
        lore: 'Baleia mecânica ancestral movida a reatores de éter que devora navios desgarrados.',
        weakness: 'Disparos perfurantes e manobras aéreas coordenadas.'
      },
      bossState: {
        hp: 5000,
        maxHp: 5000,
        defeatedCount: 0,
        lastSlayer: null
      },
      quests: [
        { id: 'q-sky-1', title: 'Limpar os Atracadouro', description: 'Afaste corsários e serpes das Docas de Cobre.', targetKills: 6, rewardXp: 130, rewardGold: 100, rewardFate: 2 },
        { id: 'q-sky-2', title: 'Salvamento no Recife', description: 'Recupere bússolas perdidas nos destroços elétricos.', targetKills: 12, rewardXp: 255, rewardGold: 180, rewardFate: 3 },
        { id: 'q-sky-3', title: 'Caça ao Leviatã', description: 'Atravesse o Olho da Tempestade e desafie a besta mecânica.', targetKills: 18, rewardXp: 425, rewardGold: 310, rewardFate: 5 }
      ],
      visualTheme: {
        primaryColor: '#2c231e',
        secondaryColor: '#483a2f',
        accentColor: '#e09d4b',
        skyTop: '#16202b',
        skyBottom: '#3e4d5e',
        groundColor: '#241e19',
        horizonStyle: 'floating_isles',
        weather: 'mist',
        lightingMood: 'golden'
      },
      portraitUrl: null,
      forkedFrom: null,
      createdAt: now,
      updatedAt: now
    }
  ];

  return worlds.map((w) => ({ ...w, okfBundle: buildWorldOkfBundle(w) }));
}

export function createSeedCharacters() {
  const now = new Date().toISOString();
  const heroes = [
    {
      id: 'tpl-kaelen',
      ownerId: 'system-seed',
      ownerName: 'Salão dos Heróis',
      isPublic: true,
      isTemplate: true,
      name: 'Kaelen, Lâmina da Cinza',
      title: 'Cavaleiro Errante',
      archetype: 'blade',
      backstory:
        'Sobrevivente de uma cidadela caída que carrega uma espada grande temperada em brasas antigas. Busca mundos em crise onde sua lâmina possa virar o destino.',
      traits: ['Disciplina de Aço', 'Sangue Frio', 'Instinto de Duelo'],
      baseStats: { vit: 5, pwr: 7, arc: 3, agi: 6, res: 3 },
      skills: [
        { id: 'sk-k1', name: 'Corte da Aurora', description: 'Investida veloz com lâmina grande.', damageMult: 1.25, cooldownSec: 2.5, cost: 0, vfxType: 'slash_arc', target: 'enemy', effect: 'strike' },
        { id: 'sk-k2', name: 'Fenda Incandescente', description: 'Onda flamejante que rompe armaduras.', damageMult: 1.75, cooldownSec: 5.5, cost: 15, vfxType: 'fireball', target: 'enemy', effect: 'burn' },
        { id: 'sk-k3', name: 'Postura do Bastião', description: 'Apara impactos e regenera fôlego.', damageMult: 1.0, cooldownSec: 8.0, cost: 20, vfxType: 'aegis_dome', target: 'self', effect: 'shield_heal' }
      ],
      starterItems: [
        { id: 'it-k1', name: 'Montante de Cinza', slot: 'weapon', rarity: 'comum', statBonus: { pwr: 2 }, lore: 'Espada longa equilibrada para cortes amplos.' },
        { id: 'it-k2', name: 'Anel da Vigília', slot: 'relic', rarity: 'incomum', statBonus: { vit: 1, res: 1 }, lore: 'Emblema de prata escurecida.' }
      ],
      visualBlueprint: {
        archetype: 'blade',
        weaponType: 'greatsword',
        cloakStyle: 'tattered',
        auraStyle: 'embers',
        primaryColor: '#2c2222',
        secondaryColor: '#5c3c36',
        accentColor: '#e08b4f',
        scale: 1.02,
        emblemSvg: sanitizeEmblemSvg(
          '<svg viewBox="0 0 64 64"><path d="M32 6 L40 30 L32 58 L24 30 Z" fill="none" stroke="#e08b4f" stroke-width="3"/><line x1="18" y1="36" x2="46" y2="36" stroke="#e08b4f" stroke-width="3"/></svg>',
          '#e08b4f'
        )
      },
      powerSealed: false,
      sealNote: null,
      portraitUrl: null,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'tpl-lyra',
      ownerId: 'system-seed',
      ownerName: 'Salão dos Heróis',
      isPublic: true,
      isTemplate: true,
      name: 'Lyra, Tecelã de Circuitos',
      title: 'Arcanista Analítica',
      archetype: 'arcanist',
      backstory:
        'Estudiosa que lê magia e código como a mesma língua. Canaliza trovões, fendas arcanas e curas solares por meio de um cajado rúnico.',
      traits: ['Mente Cartográfica', 'Precisão Arcana', 'Curiosidade Temerária'],
      baseStats: { vit: 4, pwr: 2, arc: 8, agi: 5, res: 5 },
      skills: [
        { id: 'sk-l1', name: 'Centelha Rúnica', description: 'Disparo rápido de energia condensada.', damageMult: 1.15, cooldownSec: 2.5, cost: 0, vfxType: 'lightning_bolt', target: 'enemy', effect: 'shock' },
        { id: 'sk-l2', name: 'Ruptura do Vazio', description: 'Colapsa o espaço ao redor do inimigo.', damageMult: 1.8, cooldownSec: 6.0, cost: 18, vfxType: 'void_rift', target: 'enemy', effect: 'rift' },
        { id: 'sk-l3', name: 'Pulso Restaurador', description: 'Restaura vitalidade sua e de aliados próximos.', damageMult: 1.1, cooldownSec: 7.5, cost: 20, vfxType: 'solar_heal', target: 'party', effect: 'heal' }
      ],
      starterItems: [
        { id: 'it-l1', name: 'Cajado Astrolábio', slot: 'weapon', rarity: 'comum', statBonus: { arc: 2 }, lore: 'Esferas giratórias amplificam feitiços.' },
        { id: 'it-l2', name: 'Lente de Éter', slot: 'relic', rarity: 'incomum', statBonus: { res: 1, agi: 1 }, lore: 'Revela fissuras invisíveis no campo.' }
      ],
      visualBlueprint: {
        archetype: 'arcanist',
        weaponType: 'staff',
        cloakStyle: 'circuit',
        auraStyle: 'runes',
        primaryColor: '#1b2c33',
        secondaryColor: '#2d535c',
        accentColor: '#43d1a8',
        scale: 0.98,
        emblemSvg: sanitizeEmblemSvg(
          '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20" fill="none" stroke="#43d1a8" stroke-width="2.5"/><polygon points="32,12 48,42 16,42" fill="none" stroke="#43d1a8" stroke-width="2.5"/></svg>',
          '#43d1a8'
        )
      },
      powerSealed: false,
      sealNote: null,
      portraitUrl: null,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'tpl-toren',
      ownerId: 'system-seed',
      ownerName: 'Salão dos Heróis',
      isPublic: true,
      isTemplate: true,
      name: 'Toren, Bastião de Latão',
      title: 'Vanguarda Blindado',
      archetype: 'warden',
      backstory:
        'Veterano de navios celestes que protege aliados atrás de um escudo rúnico pesado e estocadas sísmicas.',
      traits: ['Muralha Viva', 'Lealdade ao Grupo', 'Passo Inabalável'],
      baseStats: { vit: 8, pwr: 5, arc: 2, agi: 3, res: 6 },
      skills: [
        { id: 'sk-t1', name: 'Estocada de Lança', description: 'Golpe perfurante seguro.', damageMult: 1.15, cooldownSec: 2.5, cost: 0, vfxType: 'slash_arc', target: 'enemy', effect: 'pierce' },
        { id: 'sk-t2', name: 'Impacto Sísmico', description: 'Choque no solo que abala todos os inimigos.', damageMult: 1.6, cooldownSec: 5.5, cost: 15, vfxType: 'seismic_slam', target: 'enemy', effect: 'stun' },
        { id: 'sk-t3', name: 'Domo da Falange', description: 'Escudo dourado que blinda e cura.', damageMult: 1.0, cooldownSec: 7.5, cost: 18, vfxType: 'aegis_dome', target: 'party', effect: 'shield_heal' }
      ],
      starterItems: [
        { id: 'it-t1', name: 'Escudo & Lança Naval', slot: 'weapon', rarity: 'comum', statBonus: { vit: 1, pwr: 1 }, lore: 'Engenharia de latão reforçado.' },
        { id: 'it-t2', name: 'Placa do Juramento', slot: 'relic', rarity: 'incomum', statBonus: { res: 2 }, lore: 'Gravada com o lema da vanguarda.' }
      ],
      visualBlueprint: {
        archetype: 'warden',
        weaponType: 'shield_spear',
        cloakStyle: 'plated',
        auraStyle: 'radiant',
        primaryColor: '#2d261f',
        secondaryColor: '#5c4b37',
        accentColor: '#d4a359',
        scale: 1.08,
        emblemSvg: sanitizeEmblemSvg(
          '<svg viewBox="0 0 64 64"><path d="M16 12 H48 V34 C48 46 32 56 32 56 C32 56 16 46 16 34 Z" fill="none" stroke="#d4a359" stroke-width="3"/></svg>',
          '#d4a359'
        )
      },
      powerSealed: false,
      sealNote: null,
      portraitUrl: null,
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'tpl-nyx',
      ownerId: 'system-seed',
      ownerName: 'Salão dos Heróis',
      isPublic: true,
      isTemplate: true,
      name: 'Nyx, Sombra do Vácuo',
      title: 'Batedora Furtiva',
      archetype: 'ranger',
      backstory:
        'Exploradora ágil especialista em emboscadas, disparos velozes e leitura de pontos fracos em qualquer terreno.',
      traits: ['Passos Silenciosos', 'Olhar Crítico', 'Sobrevivente Nata'],
      baseStats: { vit: 4, pwr: 6, arc: 3, agi: 8, res: 3 },
      skills: [
        { id: 'sk-n1', name: 'Rajada Dupla', description: 'Golpe duplo extremamente rápido.', damageMult: 1.25, cooldownSec: 2.2, cost: 0, vfxType: 'slash_arc', target: 'enemy', effect: 'crit' },
        { id: 'sk-n2', name: 'Salva de Precisão', description: 'Chuva de lâminas/projéteis guiados.', damageMult: 1.7, cooldownSec: 5.0, cost: 14, vfxType: 'drone_volley', target: 'enemy', effect: 'volley' },
        { id: 'sk-n3', name: 'Véu Glacial', description: 'Congela o avanço inimigo e recua.', damageMult: 1.2, cooldownSec: 7.0, cost: 16, vfxType: 'frost_nova', target: 'enemy', effect: 'chill' }
      ],
      starterItems: [
        { id: 'it-n1', name: 'Adagas Gêmeas de Ébano', slot: 'weapon', rarity: 'comum', statBonus: { agi: 2 }, lore: 'Leves e balanceadas para combos.' },
        { id: 'it-n2', name: 'Capuz da Neblina', slot: 'relic', rarity: 'incomum', statBonus: { pwr: 1, agi: 1 }, lore: 'Oculta a silhueta na penumbra.' }
      ],
      visualBlueprint: {
        archetype: 'ranger',
        weaponType: 'daggers',
        cloakStyle: 'hooded',
        auraStyle: 'void',
        primaryColor: '#1d222b',
        secondaryColor: '#364152',
        accentColor: '#76c7f0',
        scale: 0.96,
        emblemSvg: sanitizeEmblemSvg(
          '<svg viewBox="0 0 64 64"><polygon points="32,8 52,52 32,40 12,52" fill="none" stroke="#76c7f0" stroke-width="3"/></svg>',
          '#76c7f0'
        )
      },
      powerSealed: false,
      sealNote: null,
      portraitUrl: null,
      createdAt: now,
      updatedAt: now
    }
  ];

  return heroes.map((h) => ({ ...h, okfBundle: buildCharacterOkfBundle(h) }));
}

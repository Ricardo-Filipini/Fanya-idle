import { Application, Container } from 'pixi.js';
import type { HeroSkill, JourneyDoc, PartyMember, VisualBlueprint, VfxType, WorldDoc } from '../types/game';
import { BiomeRenderer } from './BiomeRenderer';
import { CharacterRig } from './CharacterRig';
import { VfxSystem } from './VfxSystem';

const DEFAULT_HERO_BP: VisualBlueprint = {
  archetype: 'blade',
  weaponType: 'greatsword',
  cloakStyle: 'tattered',
  auraStyle: 'embers',
  primaryColor: '#2c2222',
  secondaryColor: '#5c3c36',
  accentColor: '#d4a359',
  scale: 1
};

export interface StageCallbacks {
  onIdleKill?: (info: { mobName: string; isBossHit: boolean; bossDamage: number }) => void;
}

export class GameStage {
  private app: Application | null = null;
  private worldContainer = new Container();
  private actorsLayer = new Container();
  private biomeRenderer: BiomeRenderer | null = null;
  private vfx = new VfxSystem();
  private heroRig: CharacterRig | null = null;
  private allyRigs: CharacterRig[] = [];
  private enemyRig: CharacterRig | null = null;

  private world: WorldDoc | null = null;
  private journey: JourneyDoc | null = null;
  private partyMembers: PartyMember[] = [];
  private mode: 'idle' | 'tactical' = 'idle';
  private fightingBoss = false;

  private mobHp = 100;
  private mobMaxHp = 100;
  private currentMobIndex = 0;
  private idleCooldown = 1.1;
  private enemyCooldown = 2.1;
  private callbacks: StageCallbacks = {};
  private destroyed = false;

  public async mount(host: HTMLElement, callbacks: StageCallbacks = {}) {
    this.callbacks = callbacks;
    const app = new Application();
    await app.init({
      resizeTo: host,
      antialias: true,
      backgroundAlpha: 0
    });

    if (this.destroyed) {
      app.destroy(true, { children: true });
      return;
    }

    this.app = app;
    host.innerHTML = '';
    host.appendChild(app.canvas);

    this.worldContainer.addChild(this.actorsLayer, this.vfx.container);
    app.stage.addChild(this.worldContainer);

    if (this.world) {
      this.applyScene();
    }

    app.ticker.add((ticker) => {
      if (this.destroyed || !this.app) return;
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this.tick(dt);
    });
  }

  public setData(options: {
    world: WorldDoc;
    journey: JourneyDoc | null;
    partyMembers?: PartyMember[];
    fightingBoss?: boolean;
  }) {
    const worldChanged = this.world?.id !== options.world.id;
    const bossChanged = this.fightingBoss !== Boolean(options.fightingBoss);
    const charChanged = this.journey?.characterId !== options.journey?.characterId;
    const biomeChanged = this.journey?.currentBiomeId !== options.journey?.currentBiomeId;
    const partyCountChanged = (options.partyMembers?.length || 0) !== this.partyMembers.length;

    this.world = options.world;
    this.journey = options.journey;
    this.partyMembers = options.partyMembers || [];
    this.fightingBoss = Boolean(options.fightingBoss);
    this.mode = options.journey?.mode || 'idle';

    this.biomeRenderer?.setTravelState(this.mode === 'idle', this.fightingBoss);
    this.heroRig?.setWalking(this.mode === 'idle');

    if (this.app && (worldChanged || bossChanged || charChanged || biomeChanged || partyCountChanged || !this.heroRig)) {
      this.applyScene();
    } else if (this.heroRig && this.journey) {
      this.heroRig.setHpRatio((this.journey.hp || 1) / Math.max(1, this.journey.maxHp || 1));
      this.heroRig.setLabel(`${this.journey.characterName} (Nv.${this.journey.level})`);
      if (this.journey.visualBlueprint) {
        this.heroRig.updateBlueprint(this.journey.visualBlueprint);
      }
    }
  }

  public setMode(mode: 'idle' | 'tactical') {
    this.mode = mode;
    this.biomeRenderer?.setTravelState(mode === 'idle', this.fightingBoss);
    this.heroRig?.setWalking(mode === 'idle');
  }

  public spawnLootVisual(rarityColor = '#5f9dc7') {
    if (!this.heroRig || !this.enemyRig) return;
    this.vfx.spawnLootOrb(
      this.enemyRig.root.x,
      this.enemyRig.root.y - 24,
      this.heroRig.root.x,
      this.heroRig.root.y - 36,
      rarityColor
    );
  }

  public playSkill(skill: HeroSkill, damage: number, healAmount = 0) {
    if (!this.heroRig || !this.enemyRig) return;
    const isSupport = skill.target !== 'enemy';
    this.heroRig.play(isSupport ? 'cast' : 'attack', 0.45);
    const from = this.heroRig.getWeaponOriginWorld();
    const to = isSupport ? { x: this.heroRig.root.x, y: this.heroRig.root.y - 36 } : { x: this.enemyRig.root.x, y: this.enemyRig.root.y - 36 };
    const accent = this.journey?.visualBlueprint?.accentColor || this.world?.visualTheme?.accentColor || '#d4a359';

    this.vfx.spawnSkillEffect(skill.vfxType, from, to, accent);

    if (healAmount > 0) {
      this.vfx.spawnDamageText(this.heroRig.root.x, this.heroRig.root.y - 84, `+${healAmount} HP`, 'heal');
    } else if (damage > 0) {
      this.enemyRig.play('hit', 0.32);
      this.vfx.spawnDamageText(this.enemyRig.root.x, this.enemyRig.root.y - 80, `-${damage}`, 'crit');
      this.damageEnemyLocal(damage);
    }
  }

  public playNarrativeVfx(vfxType: VfxType, damage = 0, healAmount = 0) {
    if (!this.heroRig || !this.enemyRig) return;
    this.heroRig.play('cast', 0.5);
    const accent = this.world?.visualTheme?.accentColor || '#d4a359';
    this.vfx.spawnSkillEffect(
      vfxType,
      this.heroRig.getWeaponOriginWorld(),
      { x: this.enemyRig.root.x, y: this.enemyRig.root.y - 36 },
      accent
    );
    if (damage > 0) {
      this.enemyRig.play('hit', 0.35);
      this.vfx.spawnDamageText(this.enemyRig.root.x, this.enemyRig.root.y - 82, `-${damage}`, 'crit');
      this.damageEnemyLocal(damage);
    }
    if (healAmount > 0) {
      this.vfx.spawnDamageText(this.heroRig.root.x, this.heroRig.root.y - 82, `+${healAmount}`, 'heal');
    }
  }

  private applyScene() {
    if (!this.app || !this.world) return;
    const w = this.app.screen.width || 900;
    const h = this.app.screen.height || 500;

    if (!this.biomeRenderer) {
      this.biomeRenderer = new BiomeRenderer(this.world.visualTheme);
      this.worldContainer.addChildAt(this.biomeRenderer.container, 0);
    } else {
      this.biomeRenderer.setTheme(this.world.visualTheme);
    }
    this.biomeRenderer.setTravelState(this.mode === 'idle', this.fightingBoss);
    this.biomeRenderer.resize(w, h);

    this.actorsLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.allyRigs = [];

    const groundY = h * 0.8;

    const heroBp = this.journey?.visualBlueprint || DEFAULT_HERO_BP;
    const heroLabel = this.journey ? `${this.journey.characterName} (Nv.${this.journey.level})` : 'Explorador (Preview)';
    this.heroRig = new CharacterRig(heroLabel, heroBp, { facing: 1 });
    this.heroRig.setBasePosition(w * 0.28, groundY);
    this.heroRig.setWalking(this.mode === 'idle');
    if (this.journey) {
      this.heroRig.setHpRatio(this.journey.hp / Math.max(1, this.journey.maxHp));
    }
    this.actorsLayer.addChild(this.heroRig.root);

    const others = this.partyMembers.filter((m) => m.characterName !== this.journey?.characterName).slice(0, 3);
    others.forEach((ally, idx) => {
      const rig = new CharacterRig(
        ally.characterName,
        ally.visualBlueprint || { ...DEFAULT_HERO_BP, archetype: ally.archetype, scale: 0.9 },
        { facing: 1 }
      );
      rig.setBasePosition(w * (0.17 - idx * 0.055), groundY + (idx % 2 === 0 ? -18 : 16));
      rig.setWalking(this.mode === 'idle');
      this.allyRigs.push(rig);
      this.actorsLayer.addChild(rig.root);
    });

    this.spawnCurrentEnemy(w, groundY);
  }

  private spawnCurrentEnemy(w: number, groundY: number) {
    if (!this.world) return;
    if (this.enemyRig) {
      this.actorsLayer.removeChild(this.enemyRig.root);
      this.enemyRig.root.destroy({ children: true });
    }

    if (this.fightingBoss && this.world.boss) {
      const boss = this.world.boss;
      this.mobMaxHp = this.world.bossState?.maxHp || boss.maxHp || 5000;
      this.mobHp = this.world.bossState?.hp ?? this.mobMaxHp;
      this.enemyRig = new CharacterRig(
        `${boss.name}`,
        {
          archetype: boss.archetype || 'monolith',
          weaponType: boss.weaponType || 'greatsword',
          cloakStyle: 'royal',
          auraStyle: 'embers',
          primaryColor: boss.primaryColor || '#261818',
          secondaryColor: '#482828',
          accentColor: boss.accentColor || '#e26a3c',
          scale: 1.05
        },
        { facing: -1, isBoss: true }
      );
      this.enemyRig.setBasePosition(w * 0.74, groundY - 6);
      this.enemyRig.setHpRatio(this.mobHp / Math.max(1, this.mobMaxHp));
      this.actorsLayer.addChild(this.enemyRig.root);
      return;
    }

    const biomeMobs = (this.world.mobs || []).filter(
      (m) => !this.journey?.currentBiomeId || m.biomeId === this.journey.currentBiomeId
    );
    const pool = biomeMobs.length > 0 ? biomeMobs : this.world.mobs || [];
    const mob = pool[this.currentMobIndex % Math.max(1, pool.length)];

    this.mobMaxHp = mob?.hp || 120;
    this.mobHp = this.mobMaxHp;

    this.enemyRig = new CharacterRig(
      mob?.name || 'Sentinela',
      {
        archetype: mob?.archetype || 'beast',
        weaponType: mob?.weaponType || 'claws',
        cloakStyle: 'none',
        auraStyle: 'none',
        primaryColor: mob?.primaryColor || '#332424',
        secondaryColor: '#4e3a3a',
        accentColor: mob?.accentColor || '#e08b4f',
        scale: 0.96
      },
      { facing: -1 }
    );
    this.enemyRig.setBasePosition(w * 0.72, groundY);
    this.enemyRig.setHpRatio(1);
    this.actorsLayer.addChild(this.enemyRig.root);
  }

  private damageEnemyLocal(damage: number) {
    if (!this.enemyRig || !this.app || !this.world || !this.heroRig) return;
    this.mobHp = Math.max(0, this.mobHp - damage);
    this.enemyRig.setHpRatio(this.mobHp / Math.max(1, this.mobMaxHp));

    if (this.mobHp <= 0 && !this.fightingBoss) {
      const mobName = this.world.mobs?.[this.currentMobIndex % Math.max(1, this.world.mobs.length)]?.name || 'Sentinela';
      this.enemyRig.play('defeat', 0.45);
      this.vfx.spawnDamageText(this.enemyRig.root.x, this.enemyRig.root.y - 98, '+XP +Ouro', 'gold');
      this.vfx.spawnLootOrb(
        this.enemyRig.root.x,
        this.enemyRig.root.y - 24,
        this.heroRig.root.x,
        this.heroRig.root.y - 36,
        this.world.visualTheme?.accentColor || '#d4a359'
      );
      this.callbacks.onIdleKill?.({ mobName, isBossHit: false, bossDamage: 0 });
      this.currentMobIndex++;
      setTimeout(() => {
        if (!this.destroyed && this.app) {
          this.spawnCurrentEnemy(this.app.screen.width, this.app.screen.height * 0.8);
        }
      }, 480);
    } else if (this.fightingBoss) {
      this.callbacks.onIdleKill?.({ mobName: this.world.boss?.name || 'Boss', isBossHit: true, bossDamage: damage });
    }
  }

  private tick(dtSec: number) {
    if (!this.app) return;
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    this.biomeRenderer?.resize(w, h);
    this.biomeRenderer?.update(dtSec);

    this.heroRig?.update(dtSec);
    for (const ally of this.allyRigs) ally.update(dtSec);
    this.enemyRig?.update(dtSec);
    this.vfx.update(dtSec);

    if (this.vfx.shakeRemaining > 0) {
      this.worldContainer.x = (Math.random() - 0.5) * this.vfx.shakeMagnitude;
      this.worldContainer.y = (Math.random() - 0.5) * this.vfx.shakeMagnitude;
    } else {
      this.worldContainer.x = 0;
      this.worldContainer.y = 0;
    }

    if (this.mode === 'idle' && this.heroRig && this.enemyRig) {
      this.idleCooldown -= dtSec;
      this.enemyCooldown -= dtSec;

      if (this.idleCooldown <= 0) {
        this.idleCooldown = 1.65;
        const skill = this.journey?.adaptedSkills?.[Math.floor(Math.random() * 2)] || {
          id: 'auto',
          name: 'Golpe',
          description: '',
          damageMult: 1.2,
          cooldownSec: 2,
          cost: 0,
          vfxType: 'slash_arc' as VfxType,
          target: 'enemy' as const,
          effect: 'strike'
        };
        const pwr = Math.max(this.journey?.adaptedStats?.pwr || 6, this.journey?.adaptedStats?.arc || 6);
        const dmg = Math.round((22 + pwr * 5 + (this.journey?.level || 1) * 6) * (0.9 + Math.random() * 0.25));

        this.heroRig.play(skill.vfxType === 'slash_arc' ? 'attack' : 'cast', 0.38);
        this.vfx.spawnSkillEffect(
          skill.vfxType,
          this.heroRig.getWeaponOriginWorld(),
          { x: this.enemyRig.root.x, y: this.enemyRig.root.y - 36 },
          this.journey?.visualBlueprint?.accentColor || this.world?.visualTheme?.accentColor || '#d4a359'
        );
        this.enemyRig.play('hit', 0.28);
        this.vfx.spawnDamageText(this.enemyRig.root.x, this.enemyRig.root.y - 74, `-${dmg}`, 'damage');
        this.damageEnemyLocal(dmg);

        for (const ally of this.allyRigs) {
          ally.play('attack', 0.32);
        }
      }

      if (this.enemyCooldown <= 0 && this.mobHp > 0) {
        this.enemyCooldown = 2.6;
        this.enemyRig.play('attack', 0.34);
        this.heroRig.play('hit', 0.25);
        this.vfx.spawnSkillEffect(
          'slash_arc',
          this.enemyRig.getWeaponOriginWorld(),
          { x: this.heroRig.root.x, y: this.heroRig.root.y - 36 },
          '#c85243'
        );
      }
    }
  }

  public destroy() {
    this.destroyed = true;
    if (this.app) {
      this.app.destroy(true, { children: true });
      this.app = null;
    }
  }
}

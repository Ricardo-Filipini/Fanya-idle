import { Container, Graphics, Text } from 'pixi.js';
import type { RigArchetype, VisualBlueprint, WeaponType } from '../types/game';

function hexNum(hex: string | undefined, fallback = 0xd4a359): number {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  return parseInt(hex.slice(1), 16);
}

export type RigAnimationState = 'idle' | 'attack' | 'cast' | 'hit' | 'defeat';

export class CharacterRig {
  public readonly root = new Container();
  private readonly bodyGroup = new Container();
  private readonly shadow = new Graphics();
  private readonly aura = new Graphics();
  private readonly cloak = new Graphics();
  private readonly torso = new Graphics();
  private readonly head = new Graphics();
  private readonly weaponGroup = new Container();
  private readonly weaponGraphic = new Graphics();
  private readonly hpBar = new Graphics();
  private readonly nameLabel: Text;

  private blueprint: VisualBlueprint;
  private facing: 1 | -1;
  private baseX = 0;
  private baseY = 0;
  private state: RigAnimationState = 'idle';
  private stateTimer = 0;
  private stateDuration = 0.4;
  private elapsed = Math.random() * 6;
  private hpRatio = 1;
  private isBoss = false;

  constructor(
    label: string,
    blueprint: VisualBlueprint,
    options: { facing?: 1 | -1; isBoss?: boolean } = {}
  ) {
    this.blueprint = blueprint;
    this.facing = options.facing ?? 1;
    this.isBoss = Boolean(options.isBoss);

    this.nameLabel = new Text({
      text: label,
      style: {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: this.isBoss ? 13 : 11,
        fontWeight: '600',
        fill: '#f2eadc',
        dropShadow: { color: '#000000', distance: 1.5, alpha: 0.85 }
      }
    });
    this.nameLabel.anchor.set(0.5, 1);

    this.weaponGroup.addChild(this.weaponGraphic);
    this.bodyGroup.addChild(this.aura, this.cloak, this.torso, this.head, this.weaponGroup);
    this.root.addChild(this.shadow, this.bodyGroup, this.hpBar, this.nameLabel);

    this.rebuildVisuals();
  }

  public setBasePosition(x: number, y: number) {
    this.baseX = x;
    this.baseY = y;
    this.root.x = x;
    this.root.y = y;
  }

  public setHpRatio(ratio: number) {
    this.hpRatio = Math.max(0, Math.min(1, ratio));
    this.drawHpBar();
  }

  public setLabel(label: string) {
    this.nameLabel.text = label;
  }

  public updateBlueprint(bp: VisualBlueprint) {
    this.blueprint = bp;
    this.rebuildVisuals();
  }

  public play(state: RigAnimationState, duration = 0.42) {
    this.state = state;
    this.stateTimer = 0;
    this.stateDuration = duration;
  }

  public getWeaponOriginWorld(): { x: number; y: number } {
    return {
      x: this.root.x + this.facing * 26 * (this.blueprint.scale || 1),
      y: this.root.y - 44 * (this.blueprint.scale || 1)
    };
  }

  private drawHpBar() {
    const w = this.isBoss ? 92 : 58;
    const h = this.isBoss ? 7 : 5;
    const y = this.isBoss ? -128 : -94;
    this.hpBar.clear();
    this.hpBar.roundRect(-w / 2, y, w, h, 3).fill({ color: 0x0c0e11, alpha: 0.85 });
    const barColor = this.facing === 1 ? 0x4a9b84 : 0xc85243;
    if (this.hpRatio > 0) {
      this.hpBar.roundRect(-w / 2 + 1, y + 1, Math.max(2, (w - 2) * this.hpRatio), h - 2, 2).fill({ color: barColor });
    }
    this.nameLabel.y = y - 4;
  }

  private rebuildVisuals() {
    const bp = this.blueprint;
    const s = (bp.scale || 1) * (this.isBoss ? 1.42 : 1.0);
    const primary = hexNum(bp.primaryColor, 0x2c3440);
    const secondary = hexNum(bp.secondaryColor, 0x526070);
    const accent = hexNum(bp.accentColor, 0xd4a359);
    const arch: RigArchetype = bp.archetype || 'blade';
    const weapon: WeaponType = bp.weaponType || 'greatsword';

    this.bodyGroup.scale.set(this.facing * s, s);

    // Shadow
    this.shadow.clear();
    this.shadow.ellipse(0, 0, 26 * s, 8 * s).fill({ color: 0x050608, alpha: 0.55 });

    // Aura ring
    this.aura.clear();
    if (bp.auraStyle !== 'none') {
      this.aura.ellipse(0, -6, 28, 10).stroke({ width: 2, color: accent, alpha: 0.45 });
      this.aura.circle(0, -34, 24).fill({ color: accent, alpha: 0.08 });
    }

    // Cloak
    this.cloak.clear();
    if (bp.cloakStyle !== 'none') {
      this.cloak
        .poly([-12, -56, -25, -10, -4, -6, 2, -46])
        .fill({ color: secondary, alpha: 0.92 })
        .stroke({ width: 1.5, color: accent, alpha: 0.35 });
    }

    // Torso & Legs by Archetype
    this.torso.clear();
    if (arch === 'beast') {
      this.torso.roundRect(-22, -42, 44, 26, 12).fill({ color: primary }).stroke({ width: 2, color: accent, alpha: 0.65 });
      this.torso.rect(-18, -18, 8, 18).fill({ color: secondary });
      this.torso.rect(8, -18, 8, 18).fill({ color: secondary });
    } else if (arch === 'wraith') {
      this.torso.poly([-16, -54, 16, -54, 22, -10, 0, -2, -22, -10]).fill({ color: primary, alpha: 0.9 }).stroke({ width: 1.5, color: accent, alpha: 0.65 });
    } else if (arch === 'monolith' || arch === 'warden') {
      this.torso.rect(-14, -22, 10, 22).fill({ color: secondary });
      this.torso.rect(4, -22, 10, 22).fill({ color: secondary });
      this.torso.roundRect(-18, -58, 36, 38, 6).fill({ color: primary }).stroke({ width: 2, color: accent, alpha: 0.75 });
      this.torso.rect(-12, -50, 24, 6).fill({ color: accent, alpha: 0.85 });
    } else {
      // blade, arcanist, ranger, techsmith
      this.torso.rect(-10, -22, 7, 22).fill({ color: secondary });
      this.torso.rect(3, -22, 7, 22).fill({ color: secondary });
      this.torso.roundRect(-14, -56, 28, 36, 6).fill({ color: primary }).stroke({ width: 1.8, color: accent, alpha: 0.65 });
      this.torso.circle(0, -42, 4).fill({ color: accent });
    }

    // Head / Helm / Crest
    this.head.clear();
    if (arch === 'beast') {
      this.head.circle(16, -42, 12).fill({ color: primary }).stroke({ width: 1.5, color: accent });
      this.head.circle(21, -44, 2.8).fill({ color: accent });
    } else {
      this.head.circle(0, -68, 11).fill({ color: primary }).stroke({ width: 1.8, color: secondary });
      // Glowing eyes / visor
      this.head.rect(2, -70, 7, 3).fill({ color: accent });
      if (arch === 'arcanist' || arch === 'ranger') {
        this.head.poly([-12, -68, 0, -84, 12, -68]).fill({ color: secondary });
      } else if (arch === 'monolith' || arch === 'warden') {
        this.head.rect(-8, -82, 4, 8).fill({ color: accent });
        this.head.rect(4, -82, 4, 8).fill({ color: accent });
      }
    }

    // Weapon attached to arm pivot
    this.weaponGroup.position.set(12, -40);
    this.weaponGraphic.clear();
    if (weapon === 'staff') {
      this.weaponGraphic.rect(-2, -32, 4, 48).fill({ color: secondary });
      this.weaponGraphic.circle(0, -35, 7).fill({ color: accent, alpha: 0.9 }).stroke({ width: 2, color: 0xf2eadc });
    } else if (weapon === 'daggers') {
      this.weaponGraphic.poly([0, -2, 22, -12, 6, 4]).fill({ color: accent });
    } else if (weapon === 'shield_spear') {
      this.weaponGraphic.rect(0, -36, 3.5, 52).fill({ color: 0xd8d0c0 });
      this.weaponGraphic.poly([2, -44, -3, -34, 7, -34]).fill({ color: accent });
      this.weaponGraphic.roundRect(-10, -14, 16, 26, 4).fill({ color: primary }).stroke({ width: 2, color: accent });
    } else if (weapon === 'rifle') {
      this.weaponGraphic.rect(-4, -5, 32, 6).fill({ color: secondary }).stroke({ width: 1.5, color: accent });
      this.weaponGraphic.circle(28, -2, 3.5).fill({ color: accent });
    } else if (weapon === 'orb') {
      this.weaponGraphic.circle(12, -8, 8).fill({ color: accent, alpha: 0.85 }).stroke({ width: 2, color: 0xf2eadc });
    } else if (weapon === 'claws') {
      this.weaponGraphic.poly([4, -6, 22, -14, 10, -2]).fill({ color: accent });
      this.weaponGraphic.poly([4, 2, 22, 0, 10, 8]).fill({ color: accent });
    } else {
      // greatsword
      this.weaponGraphic.rect(-3, -44, 6, 42).fill({ color: 0xe6dfd0 }).stroke({ width: 1.5, color: accent });
      this.weaponGraphic.rect(-9, -4, 18, 4).fill({ color: accent });
    }

    this.drawHpBar();
  }

  public update(dtSec: number) {
    this.elapsed += dtSec;
    const breath = Math.sin(this.elapsed * 3.2) * 2.2;
    this.aura.alpha = 0.65 + Math.sin(this.elapsed * 4.5) * 0.25;
    this.cloak.skew.x = Math.sin(this.elapsed * 4.0) * 0.06;

    if (this.state === 'idle') {
      this.root.x = this.baseX;
      this.root.y = this.baseY;
      this.bodyGroup.y = breath;
      this.bodyGroup.alpha = 1;
      this.weaponGroup.rotation = Math.sin(this.elapsed * 2.4) * 0.08;
      return;
    }

    this.stateTimer += dtSec;
    const p = Math.min(1, this.stateTimer / this.stateDuration);

    if (this.state === 'attack') {
      const lunge = Math.sin(p * Math.PI) * 58 * this.facing;
      this.root.x = this.baseX + lunge;
      this.bodyGroup.y = -Math.sin(p * Math.PI) * 14;
      this.weaponGroup.rotation = Math.sin(p * Math.PI) * 1.45;
    } else if (this.state === 'cast') {
      this.bodyGroup.y = -Math.sin(p * Math.PI) * 18;
      this.weaponGroup.rotation = -0.5 + Math.sin(p * Math.PI * 2) * 0.25;
      this.aura.alpha = 1;
    } else if (this.state === 'hit') {
      this.root.x = this.baseX - Math.sin(p * Math.PI) * 16 * this.facing;
      this.bodyGroup.alpha = p < 0.5 ? 0.55 : 1;
    } else if (this.state === 'defeat') {
      this.bodyGroup.alpha = Math.max(0, 1 - p);
      this.bodyGroup.y = p * 18;
    }

    if (p >= 1) {
      this.state = 'idle';
      this.root.x = this.baseX;
      this.bodyGroup.y = 0;
      this.bodyGroup.alpha = 1;
      this.weaponGroup.rotation = 0;
    }
  }
}

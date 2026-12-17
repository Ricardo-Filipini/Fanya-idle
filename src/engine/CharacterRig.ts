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
  private readonly leftLeg = new Graphics();
  private readonly rightLeg = new Graphics();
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
  private walking = false;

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
    this.bodyGroup.addChild(
      this.aura,
      this.cloak,
      this.leftLeg,
      this.rightLeg,
      this.torso,
      this.head,
      this.weaponGroup
    );
    this.root.addChild(this.shadow, this.bodyGroup, this.hpBar, this.nameLabel);

    this.rebuildVisuals();
  }

  public setBasePosition(x: number, y: number) {
    this.baseX = x;
    this.baseY = y;
    this.root.x = x;
    this.root.y = y;
  }

  public setWalking(walking: boolean) {
    this.walking = walking;
  }

  public setHpRatio(ratio: number) {
    this.hpRatio = Math.max(0, Math.min(1, ratio));
    this.drawHpBar();
  }

  public setLabel(label: string) {
    this.nameLabel.text = label;
  }

  public updateBlueprint(bp: VisualBlueprint) {
    const changed =
      bp.accentColor !== this.blueprint.accentColor ||
      bp.weaponType !== this.blueprint.weaponType ||
      bp.archetype !== this.blueprint.archetype;
    this.blueprint = bp;
    if (changed) {
      this.rebuildVisuals();
    }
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
    const w = this.isBoss ? 96 : 62;
    const h = this.isBoss ? 7 : 5;
    const y = this.isBoss ? -132 : -98;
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
    const s = (bp.scale || 1) * (this.isBoss ? 1.44 : 1.0);
    const primary = hexNum(bp.primaryColor, 0x2c3440);
    const secondary = hexNum(bp.secondaryColor, 0x526070);
    const accent = hexNum(bp.accentColor, 0xd4a359);
    const arch: RigArchetype = bp.archetype || 'blade';
    const weapon: WeaponType = bp.weaponType || 'greatsword';

    this.bodyGroup.scale.set(this.facing * s, s);

    this.shadow.clear();
    this.shadow.ellipse(0, 0, 28 * s, 8 * s).fill({ color: 0x050608, alpha: 0.58 });

    // Aura ring + orbiting motes
    this.aura.clear();
    if (bp.auraStyle !== 'none') {
      this.aura.ellipse(0, -4, 30, 10).stroke({ width: 2, color: accent, alpha: 0.5 });
      this.aura.circle(0, -36, 26).fill({ color: accent, alpha: 0.09 });
      this.aura.circle(-22, -48, 2.5).fill({ color: accent, alpha: 0.8 });
      this.aura.circle(20, -30, 2).fill({ color: accent, alpha: 0.7 });
    }

    // Flowing Cloak
    this.cloak.clear();
    if (bp.cloakStyle !== 'none') {
      this.cloak
        .poly([-12, -57, -28, -14, -18, -6, -4, -10, 2, -46])
        .fill({ color: secondary, alpha: 0.94 })
        .stroke({ width: 1.5, color: accent, alpha: 0.42 });
    }

    // Articulated Legs
    this.leftLeg.clear();
    this.rightLeg.clear();
    if (arch !== 'wraith') {
      this.leftLeg.position.set(-7, -22);
      this.leftLeg.roundRect(-4, 0, 8, 22, 3).fill({ color: secondary }).stroke({ width: 1, color: primary });
      this.rightLeg.position.set(6, -22);
      this.rightLeg.roundRect(-4, 0, 8, 22, 3).fill({ color: secondary }).stroke({ width: 1, color: primary });
    }

    // Torso + Shoulder Pauldrons
    this.torso.clear();
    if (arch === 'beast') {
      this.torso.roundRect(-22, -44, 44, 26, 12).fill({ color: primary }).stroke({ width: 2, color: accent, alpha: 0.75 });
      this.torso.poly([-10, -44, -2, -54, 6, -44]).fill({ color: accent, alpha: 0.7 });
    } else if (arch === 'wraith') {
      this.torso.poly([-17, -56, 17, -56, 23, -10, 0, -2, -23, -10]).fill({ color: primary, alpha: 0.92 }).stroke({ width: 1.8, color: accent, alpha: 0.75 });
      this.torso.circle(0, -38, 5).fill({ color: accent, alpha: 0.85 });
    } else if (arch === 'monolith' || arch === 'warden') {
      this.torso.roundRect(-19, -59, 38, 39, 7).fill({ color: primary }).stroke({ width: 2, color: accent, alpha: 0.8 });
      // Pauldrons
      this.torso.circle(-18, -52, 8).fill({ color: secondary }).stroke({ width: 1.5, color: accent });
      this.torso.circle(16, -52, 8).fill({ color: secondary }).stroke({ width: 1.5, color: accent });
      this.torso.rect(-11, -48, 22, 6).fill({ color: accent, alpha: 0.85 });
    } else {
      this.torso.roundRect(-14, -57, 28, 37, 6).fill({ color: primary }).stroke({ width: 1.8, color: accent, alpha: 0.7 });
      // Belt & shoulder guard
      this.torso.rect(-14, -28, 28, 4).fill({ color: accent, alpha: 0.75 });
      this.torso.circle(-13, -52, 6).fill({ color: secondary }).stroke({ width: 1.2, color: accent });
      this.torso.circle(0, -43, 4.5).fill({ color: accent });
    }

    // Head / Helm / Crest
    this.head.clear();
    if (arch === 'beast') {
      this.head.circle(16, -44, 12).fill({ color: primary }).stroke({ width: 1.8, color: accent });
      this.head.circle(21, -46, 3).fill({ color: accent });
    } else {
      this.head.circle(0, -70, 11.5).fill({ color: primary }).stroke({ width: 1.8, color: secondary });
      this.head.rect(2, -72, 7.5, 3.2).fill({ color: accent });
      if (arch === 'arcanist' || arch === 'ranger') {
        this.head.poly([-13, -70, 0, -87, 13, -70]).fill({ color: secondary }).stroke({ width: 1.2, color: accent, alpha: 0.6 });
      } else if (arch === 'monolith' || arch === 'warden' || arch === 'blade') {
        this.head.poly([-6, -80, -2, -91, 2, -80]).fill({ color: accent });
        this.head.poly([2, -80, 6, -89, 10, -80]).fill({ color: accent, alpha: 0.75 });
      }
    }

    // Detailed Weapon with Rarity Accent Glow
    this.weaponGroup.position.set(13, -40);
    this.weaponGraphic.clear();
    if (weapon === 'staff') {
      this.weaponGraphic.rect(-2, -34, 4, 52).fill({ color: secondary });
      this.weaponGraphic.circle(0, -38, 9).fill({ color: accent, alpha: 0.25 });
      this.weaponGraphic.circle(0, -38, 6.5).fill({ color: accent, alpha: 0.95 }).stroke({ width: 2, color: 0xf2eadc });
    } else if (weapon === 'daggers') {
      this.weaponGraphic.poly([0, -2, 24, -14, 7, 5]).fill({ color: 0xf2eadc }).stroke({ width: 1.5, color: accent });
      this.weaponGraphic.poly([-4, 6, 18, 12, 2, 16]).fill({ color: accent });
    } else if (weapon === 'shield_spear') {
      this.weaponGraphic.rect(1, -38, 4, 54).fill({ color: 0xd8d0c0 });
      this.weaponGraphic.poly([3, -47, -3, -36, 9, -36]).fill({ color: accent });
      this.weaponGraphic.roundRect(-11, -15, 17, 28, 5).fill({ color: primary }).stroke({ width: 2.2, color: accent });
      this.weaponGraphic.circle(-2.5, -1, 3.5).fill({ color: accent });
    } else if (weapon === 'rifle') {
      this.weaponGraphic.rect(-4, -5, 34, 7).fill({ color: secondary }).stroke({ width: 1.5, color: accent });
      this.weaponGraphic.rect(6, -8, 14, 3).fill({ color: accent, alpha: 0.8 });
      this.weaponGraphic.circle(30, -1.5, 4).fill({ color: accent });
    } else if (weapon === 'orb') {
      this.weaponGraphic.circle(13, -9, 12).fill({ color: accent, alpha: 0.22 });
      this.weaponGraphic.circle(13, -9, 7.5).fill({ color: accent, alpha: 0.9 }).stroke({ width: 2, color: 0xf2eadc });
    } else if (weapon === 'claws') {
      this.weaponGraphic.poly([4, -6, 24, -15, 10, -2]).fill({ color: accent });
      this.weaponGraphic.poly([4, 2, 24, 0, 10, 8]).fill({ color: accent });
    } else {
      // Greatsword with fuller + crossguard + rarity aura
      this.weaponGraphic.rect(-5, -48, 10, 46).fill({ color: accent, alpha: 0.16 });
      this.weaponGraphic.rect(-3.2, -46, 6.4, 44).fill({ color: 0xe6dfd0 }).stroke({ width: 1.5, color: accent });
      this.weaponGraphic.rect(-10, -4, 20, 4.5).fill({ color: accent });
      this.weaponGraphic.circle(0, 6, 3.5).fill({ color: accent });
    }

    this.drawHpBar();
  }

  public update(dtSec: number) {
    this.elapsed += dtSec;
    const stride = this.walking ? Math.sin(this.elapsed * 8.5) : Math.sin(this.elapsed * 2.2) * 0.15;
    const breath = Math.sin(this.elapsed * 3.4) * (this.walking ? 3.0 : 2.0);
    this.aura.alpha = 0.68 + Math.sin(this.elapsed * 4.5) * 0.28;
    this.aura.rotation = Math.sin(this.elapsed * 2) * 0.08;
    this.cloak.skew.x = Math.sin(this.elapsed * (this.walking ? 6.5 : 3.8)) * (this.walking ? 0.12 : 0.06);

    this.leftLeg.rotation = stride * 0.35;
    this.rightLeg.rotation = -stride * 0.35;

    if (this.state === 'idle') {
      this.root.x = this.baseX;
      this.root.y = this.baseY;
      this.bodyGroup.y = breath;
      this.bodyGroup.alpha = 1;
      this.weaponGroup.rotation = Math.sin(this.elapsed * 2.4) * 0.09;
      return;
    }

    this.stateTimer += dtSec;
    const p = Math.min(1, this.stateTimer / this.stateDuration);

    if (this.state === 'attack') {
      const lunge = Math.sin(p * Math.PI) * 62 * this.facing;
      this.root.x = this.baseX + lunge;
      this.bodyGroup.y = -Math.sin(p * Math.PI) * 16;
      this.weaponGroup.rotation = Math.sin(p * Math.PI) * 1.55;
      this.leftLeg.rotation = 0.45;
      this.rightLeg.rotation = -0.5;
    } else if (this.state === 'cast') {
      this.bodyGroup.y = -Math.sin(p * Math.PI) * 20;
      this.weaponGroup.rotation = -0.55 + Math.sin(p * Math.PI * 2) * 0.3;
      this.aura.alpha = 1;
    } else if (this.state === 'hit') {
      this.root.x = this.baseX - Math.sin(p * Math.PI) * 18 * this.facing;
      this.bodyGroup.alpha = p < 0.45 ? 0.45 : 1;
    } else if (this.state === 'defeat') {
      this.bodyGroup.alpha = Math.max(0, 1 - p);
      this.bodyGroup.y = p * 20;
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

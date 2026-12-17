import { Container, Graphics, Text } from 'pixi.js';
import type { VfxType } from '../types/game';

function hexNum(hex: string | undefined, fallback = 0xd4a359): number {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  return parseInt(hex.slice(1), 16);
}

interface ActiveEffect {
  g: Graphics;
  age: number;
  duration: number;
  update: (t: number) => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  age: number;
  duration: number;
}

interface LootOrb {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  color: number;
  age: number;
  duration: number;
}

interface FloatingNumber {
  label: Text;
  age: number;
  duration: number;
  vy: number;
}

export class VfxSystem {
  public readonly container = new Container();
  private effects: ActiveEffect[] = [];
  private sparks: Spark[] = [];
  private orbs: LootOrb[] = [];
  private sparkLayer = new Graphics();
  private orbLayer = new Graphics();
  private numbers: FloatingNumber[] = [];
  public shakeRemaining = 0;
  public shakeMagnitude = 0;
  public hitStopRemaining = 0;

  constructor() {
    this.container.addChild(this.sparkLayer, this.orbLayer);
  }

  public spawnSparks(x: number, y: number, accentHex = '#d4a359', count = 10) {
    const color = hexNum(accentHex, 0xd4a359);
    for (let i = 0; i < count; i++) {
      const ang = (Math.random() - 0.5) * Math.PI * 1.4 - Math.PI * 0.5;
      const spd = 70 + Math.random() * 140;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd * (Math.random() > 0.5 ? 1 : -1),
        vy: Math.sin(ang) * spd,
        color,
        age: 0,
        duration: 0.35 + Math.random() * 0.25
      });
    }
  }

  public spawnLootOrb(fromX: number, fromY: number, toX: number, toY: number, rarityColor = '#5f9dc7') {
    this.orbs.push({
      x: fromX,
      y: fromY,
      startX: fromX,
      startY: fromY,
      targetX: toX,
      targetY: toY,
      color: hexNum(rarityColor, 0x5f9dc7),
      age: 0,
      duration: 0.95
    });
  }

  public spawnSkillEffect(
    type: VfxType,
    from: { x: number; y: number },
    to: { x: number; y: number },
    accentHex = '#d4a359'
  ) {
    const color = hexNum(accentHex, 0xd4a359);
    const g = new Graphics();
    this.container.addChild(g);

    const duration = type === 'void_rift' || type === 'seismic_slam' ? 0.65 : 0.48;
    if (type === 'seismic_slam' || type === 'fireball' || type === 'void_rift') {
      this.triggerShake(0.25, 7);
      this.hitStopRemaining = 0.045;
    } else {
      this.triggerShake(0.14, 3);
    }

    this.spawnSparks(to.x, to.y, accentHex, 9);

    this.effects.push({
      g,
      age: 0,
      duration,
      update: (t) => {
        g.clear();
        const inv = 1 - t;
        if (type === 'slash_arc') {
          g.arc(to.x, to.y, 26 + t * 32, -1.25, 1.15).stroke({ width: 5.5 * inv + 1, color, alpha: inv });
          g.arc(to.x, to.y, 18 + t * 24, -0.8, 0.9).stroke({ width: 2.5, color: 0xffffff, alpha: inv });
        } else if (type === 'fireball') {
          const cx = from.x + (to.x - from.x) * Math.min(1, t * 1.45);
          const cy = from.y + (to.y - from.y) * Math.min(1, t * 1.45);
          if (t < 0.7) {
            g.circle(cx, cy, 15).fill({ color: 0xff773d, alpha: 0.92 });
            g.circle(cx, cy, 7.5).fill({ color: 0xffe49e });
          } else {
            const r = (t - 0.65) * 145;
            g.circle(to.x, to.y, r).fill({ color: 0xff6b35, alpha: inv * 0.7 });
            g.circle(to.x, to.y, r * 0.55).stroke({ width: 3, color: 0xffe08a, alpha: inv });
          }
        } else if (type === 'lightning_bolt') {
          const midX = (from.x + to.x) * 0.5 + (Math.random() - 0.5) * 28;
          const midY = Math.min(from.y, to.y) - 52;
          g.moveTo(from.x, from.y - 10)
            .lineTo(midX, midY)
            .lineTo(to.x, to.y)
            .stroke({ width: 4.5, color, alpha: inv });
          g.circle(to.x, to.y, 18 + t * 28).stroke({ width: 2.5, color: 0xffffff, alpha: inv });
        } else if (type === 'frost_nova') {
          const r = 12 + t * 65;
          g.circle(to.x, to.y, r).stroke({ width: 3.5, color: 0x8be0ff, alpha: inv });
          for (let i = 0; i < 6; i++) {
            const ang = (Math.PI * 2 * i) / 6 + t * 1.2;
            g.moveTo(to.x, to.y)
              .lineTo(to.x + Math.cos(ang) * r, to.y + Math.sin(ang) * r)
              .stroke({ width: 2, color: 0xdff7ff, alpha: inv });
          }
        } else if (type === 'void_rift') {
          g.ellipse(to.x, to.y, 20 + t * 36, 10 + t * 55).fill({ color: 0x16141f, alpha: inv * 0.85 }).stroke({ width: 3, color, alpha: inv });
          g.circle(to.x, to.y, 12 + t * 26).stroke({ width: 2, color: 0xf2eadc, alpha: inv });
        } else if (type === 'solar_heal' || type === 'aegis_dome') {
          const target = from;
          const r = 36 + Math.sin(t * Math.PI) * 14;
          const col = type === 'solar_heal' ? 0x5be3ad : color;
          g.circle(target.x, target.y, r).fill({ color: col, alpha: inv * 0.24 }).stroke({ width: 3, color: col, alpha: inv });
        } else if (type === 'drone_volley') {
          for (let i = 0; i < 3; i++) {
            const prog = Math.min(1, Math.max(0, t * 1.5 - i * 0.14));
            const px = from.x + (to.x - from.x) * prog;
            const py = from.y - 16 + i * 12 + (to.y - from.y) * prog;
            g.circle(px, py, 4.5).fill({ color });
            g.moveTo(px - 14, py).lineTo(px, py).stroke({ width: 2, color: 0xffffff, alpha: inv });
          }
        } else {
          g.ellipse(to.x, to.y + 28, 22 + t * 68, 9 + t * 22).stroke({ width: 4, color, alpha: inv });
          g.ellipse(to.x, to.y + 28, 12 + t * 42, 5 + t * 13).stroke({ width: 2, color: 0xf2eadc, alpha: inv });
        }
      }
    });
  }

  public spawnDamageText(x: number, y: number, valueText: string, kind: 'damage' | 'crit' | 'heal' | 'gold' = 'damage') {
    const colorMap = {
      damage: '#f2eadc',
      crit: '#ffbe5c',
      heal: '#6be6b9',
      gold: '#e8c474'
    };
    const label = new Text({
      text: valueText,
      style: {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: kind === 'crit' ? 18 : 14,
        fontWeight: '700',
        fill: colorMap[kind],
        dropShadow: { color: '#000000', distance: 2, alpha: 0.9 }
      }
    });
    label.anchor.set(0.5);
    label.x = x + (Math.random() - 0.5) * 18;
    label.y = y;
    this.container.addChild(label);
    this.numbers.push({ label, age: 0, duration: 0.95, vy: -38 });
  }

  public triggerShake(duration: number, magnitude: number) {
    this.shakeRemaining = Math.max(this.shakeRemaining, duration);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  public update(dtSec: number) {
    if (this.hitStopRemaining > 0) {
      this.hitStopRemaining = Math.max(0, this.hitStopRemaining - dtSec);
      return;
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dtSec;
      const t = Math.min(1, fx.age / fx.duration);
      fx.update(t);
      if (fx.age >= fx.duration) {
        this.container.removeChild(fx.g);
        fx.g.destroy();
        this.effects.splice(i, 1);
      }
    }

    this.sparkLayer.clear();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dtSec;
      s.vy += 320 * dtSec;
      s.x += s.vx * dtSec;
      s.y += s.vy * dtSec;
      const alpha = Math.max(0, 1 - s.age / s.duration);
      this.sparkLayer.circle(s.x, s.y, 2.2).fill({ color: s.color, alpha });
      if (s.age >= s.duration) {
        this.sparks.splice(i, 1);
      }
    }

    this.orbLayer.clear();
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.age += dtSec;
      const t = Math.min(1, o.age / o.duration);
      if (t < 0.45) {
        const bounceT = t / 0.45;
        o.x = o.startX;
        o.y = o.startY - Math.sin(bounceT * Math.PI) * 34;
      } else {
        const flyT = (t - 0.45) / 0.55;
        o.x = o.startX + (o.targetX - o.startX) * flyT;
        o.y = o.startY + (o.targetY - o.startY) * flyT - Math.sin(flyT * Math.PI) * 44;
      }
      this.orbLayer.circle(o.x, o.y, 9).fill({ color: o.color, alpha: 0.28 });
      this.orbLayer.circle(o.x, o.y, 4.5).fill({ color: o.color, alpha: 0.95 }).stroke({ width: 1.5, color: 0xffffff });
      if (t >= 1) {
        this.orbs.splice(i, 1);
      }
    }

    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.age += dtSec;
      n.label.y += n.vy * dtSec;
      n.vy *= 0.96;
      n.label.alpha = Math.max(0, 1 - n.age / n.duration);
      if (n.age >= n.duration) {
        this.container.removeChild(n.label);
        n.label.destroy();
        this.numbers.splice(i, 1);
      }
    }

    if (this.shakeRemaining > 0) {
      this.shakeRemaining = Math.max(0, this.shakeRemaining - dtSec);
    }
  }
}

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

interface FloatingNumber {
  label: Text;
  age: number;
  duration: number;
  vy: number;
}

export class VfxSystem {
  public readonly container = new Container();
  private effects: ActiveEffect[] = [];
  private numbers: FloatingNumber[] = [];
  public shakeRemaining = 0;
  public shakeMagnitude = 0;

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
      this.triggerShake(0.24, 6);
    } else {
      this.triggerShake(0.14, 3);
    }

    this.effects.push({
      g,
      age: 0,
      duration,
      update: (t) => {
        g.clear();
        const inv = 1 - t;
        if (type === 'slash_arc') {
          g.arc(to.x, to.y, 26 + t * 28, -1.2, 1.1).stroke({ width: 5 * inv + 1, color, alpha: inv });
          g.arc(to.x, to.y, 18 + t * 22, -0.8, 0.9).stroke({ width: 2.5, color: 0xffffff, alpha: inv });
        } else if (type === 'fireball') {
          const cx = from.x + (to.x - from.x) * Math.min(1, t * 1.45);
          const cy = from.y + (to.y - from.y) * Math.min(1, t * 1.45);
          if (t < 0.7) {
            g.circle(cx, cy, 14).fill({ color: 0xff773d, alpha: 0.9 });
            g.circle(cx, cy, 7).fill({ color: 0xffe49e });
          } else {
            const r = (t - 0.65) * 140;
            g.circle(to.x, to.y, r).fill({ color: 0xff6b35, alpha: inv * 0.7 });
            g.circle(to.x, to.y, r * 0.55).stroke({ width: 3, color: 0xffe08a, alpha: inv });
          }
        } else if (type === 'lightning_bolt') {
          const midX = (from.x + to.x) * 0.5 + (Math.random() - 0.5) * 28;
          const midY = Math.min(from.y, to.y) - 48;
          g.moveTo(from.x, from.y - 10)
            .lineTo(midX, midY)
            .lineTo(to.x, to.y)
            .stroke({ width: 4, color, alpha: inv });
          g.circle(to.x, to.y, 16 + t * 26).stroke({ width: 2.5, color: 0xffffff, alpha: inv });
        } else if (type === 'frost_nova') {
          const r = 12 + t * 62;
          g.circle(to.x, to.y, r).stroke({ width: 3.5, color: 0x8be0ff, alpha: inv });
          for (let i = 0; i < 6; i++) {
            const ang = (Math.PI * 2 * i) / 6 + t * 1.2;
            g.moveTo(to.x, to.y)
              .lineTo(to.x + Math.cos(ang) * r, to.y + Math.sin(ang) * r)
              .stroke({ width: 2, color: 0xdff7ff, alpha: inv });
          }
        } else if (type === 'void_rift') {
          g.ellipse(to.x, to.y, 20 + t * 34, 10 + t * 52).fill({ color: 0x16141f, alpha: inv * 0.85 }).stroke({ width: 3, color, alpha: inv });
          g.circle(to.x, to.y, 12 + t * 24).stroke({ width: 2, color: 0xf2eadc, alpha: inv });
        } else if (type === 'solar_heal' || type === 'aegis_dome') {
          const target = from;
          const r = 34 + Math.sin(t * Math.PI) * 14;
          const col = type === 'solar_heal' ? 0x5be3ad : color;
          g.circle(target.x, target.y, r).fill({ color: col, alpha: inv * 0.22 }).stroke({ width: 2.8, color: col, alpha: inv });
        } else if (type === 'drone_volley') {
          for (let i = 0; i < 3; i++) {
            const prog = Math.min(1, Math.max(0, t * 1.5 - i * 0.14));
            const px = from.x + (to.x - from.x) * prog;
            const py = from.y - 16 + i * 12 + (to.y - from.y) * prog;
            g.circle(px, py, 4.5).fill({ color });
            g.moveTo(px - 14, py).lineTo(px, py).stroke({ width: 2, color: 0xffffff, alpha: inv });
          }
        } else {
          // seismic_slam
          g.ellipse(to.x, to.y + 28, 22 + t * 65, 9 + t * 20).stroke({ width: 4, color, alpha: inv });
          g.ellipse(to.x, to.y + 28, 12 + t * 40, 5 + t * 12).stroke({ width: 2, color: 0xf2eadc, alpha: inv });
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

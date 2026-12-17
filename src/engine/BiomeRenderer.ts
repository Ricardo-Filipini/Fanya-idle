import { Container, Graphics } from 'pixi.js';
import type { VisualTheme } from '../types/game';

function hexNum(hex: string | undefined, fallback = 0x1a1e24): number {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  return parseInt(hex.slice(1), 16);
}

interface WeatherMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface ParallaxProp {
  x: number;
  scale: number;
  variant: number;
}

export class BiomeRenderer {
  public readonly container = new Container();
  private skyLayer = new Graphics();
  private farHorizon = new Graphics();
  private midHorizon = new Graphics();
  private propsLayer = new Graphics();
  private groundLayer = new Graphics();
  private weatherLayer = new Graphics();

  private width = 960;
  private height = 540;
  private theme: VisualTheme;
  private motes: WeatherMote[] = [];
  private props: ParallaxProp[] = [];
  private elapsed = 0;
  private travelSpeed = 42;
  private bossMood = false;

  constructor(theme: VisualTheme) {
    this.theme = theme;
    this.container.addChild(
      this.skyLayer,
      this.farHorizon,
      this.midHorizon,
      this.propsLayer,
      this.groundLayer,
      this.weatherLayer
    );
    this.seedMotes();
    this.seedProps();
    this.redrawStatic();
  }

  public resize(width: number, height: number) {
    this.width = Math.max(320, width);
    this.height = Math.max(220, height);
    this.redrawStatic();
  }

  public setTheme(theme: VisualTheme) {
    this.theme = theme;
    this.seedMotes();
    this.redrawStatic();
  }

  public setTravelState(isIdleMoving: boolean, isBoss: boolean) {
    this.travelSpeed = isIdleMoving ? (isBoss ? 14 : 46) : 0;
    if (this.bossMood !== isBoss) {
      this.bossMood = isBoss;
      this.redrawStatic();
    }
  }

  private seedMotes() {
    this.motes = [];
    for (let i = 0; i < 48; i++) {
      this.motes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 28,
        vy: this.theme.weather === 'embers' || this.theme.weather === 'data_motes'
          ? -(18 + Math.random() * 34)
          : 25 + Math.random() * 45,
        size: 1.8 + Math.random() * 3.2,
        alpha: 0.25 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  private seedProps() {
    this.props = [];
    for (let i = 0; i < 7; i++) {
      this.props.push({
        x: i * 190 + Math.random() * 60,
        scale: 0.75 + Math.random() * 0.45,
        variant: i % 3
      });
    }
  }

  private redrawStatic() {
    const w = this.width;
    const h = this.height;
    const skyTop = hexNum(this.theme.skyTop, 0x101218);
    const skyBottom = hexNum(this.theme.skyBottom, 0x2c2024);
    const primary = hexNum(this.theme.primaryColor, 0x261a18);
    const secondary = hexNum(this.theme.secondaryColor, 0x412924);
    const accent = hexNum(this.bossMood ? '#c85243' : this.theme.accentColor, 0xd4a359);
    const ground = hexNum(this.theme.groundColor, 0x1a1514);
    const horizonY = h * 0.68;

    this.skyLayer.clear();
    const bands = 12;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const r1 = (skyTop >> 16) & 255;
      const g1 = (skyTop >> 8) & 255;
      const b1 = skyTop & 255;
      const r2 = (skyBottom >> 16) & 255;
      const g2 = (skyBottom >> 8) & 255;
      const b2 = skyBottom & 255;
      const r = Math.round(r1 + (r2 - r1) * t);
      const g = Math.round(g1 + (g2 - g1) * t);
      const b = Math.round(b1 + (b2 - b1) * t);
      const col = (r << 16) | (g << 8) | b;
      const y0 = (horizonY / bands) * i;
      this.skyLayer.rect(0, y0, w, horizonY / bands + 2).fill({ color: col });
    }

    for (let i = 0; i < 32; i++) {
      const sx = ((i * 197) % 100) * (w / 100);
      const sy = ((i * 113) % 52) * (horizonY / 100);
      this.skyLayer.circle(sx, sy, (i % 3) * 0.5 + 0.7).fill({ color: 0xf2eadc, alpha: 0.38 });
    }

    const sunX = w * 0.73;
    const sunY = h * 0.26;
    this.skyLayer.circle(sunX, sunY, h * 0.16).fill({ color: accent, alpha: this.bossMood ? 0.18 : 0.11 });
    this.skyLayer.circle(sunX, sunY, h * 0.095).fill({ color: accent, alpha: 0.22 });
    if (this.theme.lightingMood === 'eclipse' || this.bossMood) {
      this.skyLayer.circle(sunX, sunY, h * 0.065).fill({ color: skyTop, alpha: 0.96 }).stroke({ width: 2.8, color: accent, alpha: 0.9 });
    } else {
      this.skyLayer.circle(sunX, sunY, h * 0.055).fill({ color: accent, alpha: 0.76 });
    }

    this.farHorizon.clear();
    const style = this.theme.horizonStyle;
    if (style === 'spires') {
      const cols = 12;
      for (let i = 0; i < cols; i++) {
        const bw = w / cols;
        const bh = h * (0.16 + ((i * 37) % 5) * 0.045);
        const bx = i * bw;
        this.farHorizon.rect(bx + 2, horizonY - bh, bw - 6, bh + 8).fill({ color: primary, alpha: 0.85 });
        this.farHorizon.rect(bx + bw * 0.35, horizonY - bh + 12, 3, bh * 0.55).fill({ color: accent, alpha: 0.42 });
      }
    } else if (style === 'floating_isles') {
      const isles = [
        { x: w * 0.18, y: h * 0.34, rx: 68, ry: 18 },
        { x: w * 0.52, y: h * 0.26, rx: 88, ry: 22 },
        { x: w * 0.84, y: h * 0.38, rx: 56, ry: 15 }
      ];
      for (const isl of isles) {
        this.farHorizon.poly([
          isl.x - isl.rx, isl.y,
          isl.x + isl.rx, isl.y,
          isl.x + isl.rx * 0.3, isl.y + isl.ry * 2.4,
          isl.x - isl.rx * 0.2, isl.y + isl.ry * 2.1
        ]).fill({ color: primary, alpha: 0.88 });
        this.farHorizon.ellipse(isl.x, isl.y, isl.rx, isl.ry * 0.45).fill({ color: secondary, alpha: 0.95 });
      }
    } else if (style === 'arches' || style === 'ruins') {
      const pillars = 7;
      for (let i = 0; i < pillars; i++) {
        const px = (w / pillars) * i + 28;
        const ph = h * (0.18 + ((i * 23) % 4) * 0.04);
        this.farHorizon.rect(px, horizonY - ph, 26, ph + 6).fill({ color: primary, alpha: 0.85 });
        if (i % 2 === 0 && i + 1 < pillars) {
          this.farHorizon.rect(px, horizonY - ph, w / pillars + 14, 14).fill({ color: secondary, alpha: 0.8 });
        }
      }
    } else {
      const pts: number[] = [0, horizonY + 8];
      const steps = 9;
      for (let i = 0; i <= steps; i++) {
        const px = (w / steps) * i;
        const peak = i % 2 === 1 ? h * (0.17 + (i % 3) * 0.05) : h * 0.07;
        pts.push(px, horizonY - peak);
      }
      pts.push(w, horizonY + 8);
      this.farHorizon.poly(pts).fill({ color: primary, alpha: 0.9 });
    }

    this.midHorizon.clear();
    const midPts: number[] = [0, horizonY + 12];
    for (let i = 0; i <= 12; i++) {
      const px = (w / 12) * i;
      const py = horizonY - (Math.sin(i * 1.4) * 18 + 20);
      midPts.push(px, py);
    }
    midPts.push(w, horizonY + 12);
    this.midHorizon.poly(midPts).fill({ color: secondary, alpha: 0.72 });
    this.midHorizon.rect(0, horizonY - 22, w, 28).fill({ color: skyBottom, alpha: 0.28 });

    this.groundLayer.clear();
    this.groundLayer.rect(0, horizonY, w, h - horizonY).fill({ color: ground });
    this.groundLayer.rect(0, horizonY, w, 3).fill({ color: accent, alpha: 0.4 });
    this.groundLayer
      .ellipse(w * 0.5, h * 0.82, w * 0.44, h * 0.095)
      .fill({ color: primary, alpha: 0.55 })
      .stroke({ width: 1.5, color: accent, alpha: 0.25 });
  }

  public update(dtSec: number) {
    this.elapsed += dtSec;
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.68;
    const secondary = hexNum(this.theme.secondaryColor, 0x412924);
    const accent = hexNum(this.bossMood ? '#c85243' : this.theme.accentColor, 0xd4a359);

    this.farHorizon.x = Math.sin(this.elapsed * 0.25) * 4;
    this.midHorizon.x = Math.cos(this.elapsed * 0.35) * 7;

    // Scrolling Parallax Props along the horizon road
    this.propsLayer.clear();
    for (const p of this.props) {
      if (this.travelSpeed > 0) {
        p.x -= this.travelSpeed * dtSec;
        if (p.x < -80) p.x = w + 80 + Math.random() * 60;
      }
      const s = p.scale;
      if (p.variant === 0) {
        // Runic monolith / lantern post
        this.propsLayer.rect(p.x - 5 * s, horizonY - 46 * s, 10 * s, 46 * s).fill({ color: secondary, alpha: 0.72 });
        this.propsLayer.circle(p.x, horizonY - 50 * s, 5 * s).fill({ color: accent, alpha: 0.65 });
      } else if (p.variant === 1) {
        // Broken ruin stone
        this.propsLayer.poly([
          p.x - 14 * s, horizonY,
          p.x - 8 * s, horizonY - 26 * s,
          p.x + 12 * s, horizonY - 18 * s,
          p.x + 16 * s, horizonY
        ]).fill({ color: secondary, alpha: 0.68 });
      } else {
        // Road stone marker
        this.propsLayer.ellipse(p.x, horizonY + 26, 16 * s, 4 * s).fill({ color: accent, alpha: 0.14 });
      }
    }

    this.weatherLayer.clear();
    const weather = this.theme.weather;
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.elapsed * 1.8 + m.phase) * 12) * dtSec;
      m.y += m.vy * dtSec;

      if (m.y < -12) m.y = h + 10;
      if (m.y > h + 12) m.y = -10;
      if (m.x < -12) m.x = w + 10;
      if (m.x > w + 12) m.x = -10;

      if (weather === 'rain') {
        this.weatherLayer
          .moveTo(m.x, m.y)
          .lineTo(m.x - 4, m.y + 14)
          .stroke({ width: 1.3, color: accent, alpha: m.alpha * 0.7 });
      } else if (weather === 'data_motes') {
        this.weatherLayer
          .rect(m.x, m.y, m.size * 1.3, m.size * 2.1)
          .fill({ color: accent, alpha: m.alpha * 0.85 });
      } else if (weather === 'mist') {
        this.weatherLayer
          .ellipse(m.x, Math.max(h * 0.55, m.y), m.size * 9, m.size * 2.6)
          .fill({ color: 0xf2eadc, alpha: 0.05 });
      } else if (weather === 'snow') {
        this.weatherLayer.circle(m.x, m.y, m.size).fill({ color: 0xf4f7fb, alpha: m.alpha });
      } else if (weather === 'petals') {
        this.weatherLayer
          .ellipse(m.x, m.y, m.size * 1.6, m.size * 0.85)
          .fill({ color: accent, alpha: m.alpha * 0.8 });
      } else {
        this.weatherLayer.circle(m.x, m.y, m.size).fill({ color: accent, alpha: m.alpha });
      }
    }
  }
}

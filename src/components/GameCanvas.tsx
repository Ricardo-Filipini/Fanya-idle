import { useEffect, useRef } from 'react';
import { Flame, PauseCircle, PlayCircle, Shield, Skull, Sparkles, Zap } from 'lucide-react';
import { GameStage } from '../engine/GameStage';
import type { JourneyDoc, PartyMember, WorldDoc } from '../types/game';

interface GameCanvasProps {
  world: WorldDoc;
  journey: JourneyDoc | null;
  partyMembers: PartyMember[];
  fightingBoss: boolean;
  onToggleBoss: () => void;
  onToggleMode: (mode: 'idle' | 'tactical') => void;
  onChangeBiome: (biomeId: string) => void;
  onIdleKill: (info: { mobName: string; isBossHit: boolean; bossDamage: number }) => void;
  stageRef: React.MutableRefObject<GameStage | null>;
}

export function GameCanvas({
  world,
  journey,
  partyMembers,
  fightingBoss,
  onToggleBoss,
  onToggleMode,
  onChangeBiome,
  onIdleKill,
  stageRef
}: GameCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const idleKillRef = useRef(onIdleKill);
  idleKillRef.current = onIdleKill;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const stage = new GameStage();
    stageRef.current = stage;

    stage
      .mount(host, {
        onIdleKill: (info) => idleKillRef.current(info)
      })
      .then(() => {
        if (cancelled) {
          stage.destroy();
          return;
        }
        stage.setData({ world, journey, partyMembers, fightingBoss });
      });

    return () => {
      cancelled = true;
      stage.destroy();
      if (stageRef.current === stage) {
        stageRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    stageRef.current?.setData({ world, journey, partyMembers, fightingBoss });
  }, [world, journey, partyMembers, fightingBoss, stageRef]);

  const bossHp = world.bossState?.hp ?? world.boss?.maxHp ?? 5000;
  const bossMax = world.bossState?.maxHp ?? world.boss?.maxHp ?? 5000;
  const bossPct = Math.max(0, Math.min(100, (bossHp / Math.max(1, bossMax)) * 100));

  const heroHp = journey?.hp ?? 180;
  const heroMaxHp = journey?.maxHp ?? 180;
  const heroPct = Math.max(0, Math.min(100, (heroHp / Math.max(1, heroMaxHp)) * 100));
  const energy = journey?.combatState?.energy ?? 100;
  const maxEnergy = journey?.combatState?.maxEnergy ?? 100;
  const energyPct = Math.max(0, Math.min(100, (energy / Math.max(1, maxEnergy)) * 100));
  const xpNeeded = journey ? Math.round(110 * Math.pow(journey.level, 1.25)) : 110;
  const xpPct = journey ? Math.max(0, Math.min(100, (journey.xp / Math.max(1, xpNeeded)) * 100)) : 20;

  const intent = journey?.combatState?.enemyIntent;
  const heroStatuses = journey?.combatState?.heroStatuses || [];
  const enemyStatuses = journey?.combatState?.enemyStatuses || [];

  return (
    <div className="stage-frame">
      <div ref={hostRef} className="pixi-host" />

      {/* Top HUD */}
      <div className="stage-hud-top">
        <div className="hud-pill" style={{ flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              {world.title}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {world.genre} · Clima: {world.visualTheme?.weather}
            </div>
          </div>

          <select
            className="select"
            aria-label="Selecionar bioma"
            style={{ width: 'auto', padding: '4px 8px', fontSize: '0.76rem' }}
            value={journey?.currentBiomeId || world.biomes?.[0]?.id || ''}
            onChange={(e) => onChangeBiome(e.target.value)}
            disabled={!journey}
          >
            {(world.biomes || []).map((b) => (
              <option key={b.id} value={b.id}>
                Nv.{b.difficulty} — {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="boss-bar-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: '0.74rem', marginBottom: 4 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
              <Skull size={13} color="#e07a6c" />
              {world.boss?.name || 'Chefe de Mundo'}
            </span>
            <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {bossHp}/{bossMax}
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${bossPct}%`, background: 'var(--crimson)' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              Quedas: {world.bossState?.defeatedCount || 0}
            </span>
            {journey && (
              <button className="btn btn-sm" style={{ padding: '3px 8px', fontSize: '0.7rem' }} onClick={onToggleBoss}>
                {fightingBoss ? 'Voltar ao Bioma' : 'Desafiar Chefe'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Enemy Tactical Intent & Active Statuses */}
      {journey && (intent || heroStatuses.length > 0 || enemyStatuses.length > 0) && (
        <div className="stage-hud-mid">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {heroStatuses.map((s, idx) => (
              <span key={`${s.id}-${idx}`} className="badge badge-verdigris">
                <Shield size={11} /> {s.label} ({s.stacks})
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            {intent && (
              <div
                className="intent-pill"
                title={intent.description}
              >
                <Flame size={12} color={intent.kind === 'heavy_charge' ? '#f0826d' : '#d4a359'} />
                <span>Próx. turno inimigo: <strong>{intent.label}</strong> ({intent.incomingDamage} dano)</span>
              </div>
            )}
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {enemyStatuses.map((s, idx) => (
                <span key={`${s.id}-${idx}`} className="badge badge-crimson">
                  {s.label} ({s.stacks})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom HUD */}
      <div className="stage-hud-bottom">
        {journey ? (
          <div className="hud-pill" style={{ gap: 14, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 165 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.74rem', marginBottom: 3 }}>
                <span style={{ fontWeight: 600 }}>{journey.characterName}</span>
                <span className="mono" style={{ color: 'var(--world-accent)' }}>Nv.{journey.level}</span>
              </div>
              <div className="progress-track" style={{ marginBottom: 3 }} title={`HP: ${heroHp}/${heroMaxHp}`}>
                <div className="progress-fill" style={{ width: `${heroPct}%`, background: 'var(--verdigris)' }} />
              </div>
              <div className="progress-track" style={{ height: 4, marginBottom: 3 }} title={`Energia: ${energy}/${maxEnergy}`}>
                <div className="progress-fill" style={{ width: `${energyPct}%`, background: 'var(--cerulean)' }} />
              </div>
              <div className="progress-track" style={{ height: 3 }} title={`XP: ${journey.xp}/${xpNeeded}`}>
                <div className="progress-fill" style={{ width: `${xpPct}%`, background: 'var(--world-accent)' }} />
              </div>
            </div>
            <div className="mono" style={{ fontSize: '0.75rem', display: 'flex', gap: 10, alignItems: 'center' }}>
              <span title="Energia" style={{ color: 'var(--cerulean)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Zap size={12} /> {energy}
              </span>
              <span title="Ouro">{journey.gold} Ouro</span>
              <span title="Pontos de Destino" style={{ color: 'var(--world-accent)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Sparkles size={12} /> {journey.fatePoints} Destino
              </span>
            </div>
          </div>
        ) : (
          <div className="hud-pill" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Modo Observador — Conecte um herói para gravar sua história neste mundo
          </div>
        )}

        {journey && (
          <div className="hud-pill" style={{ padding: 4, gap: 4 }}>
            <button
              className={`btn btn-sm ${journey.mode === 'idle' ? 'btn-verdigris' : 'btn-ghost'}`}
              onClick={() => onToggleMode('idle')}
            >
              <PlayCircle size={14} /> Idle Auto
            </button>
            <button
              className={`btn btn-sm ${journey.mode === 'tactical' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onToggleMode('tactical')}
            >
              <PauseCircle size={14} /> Tático
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

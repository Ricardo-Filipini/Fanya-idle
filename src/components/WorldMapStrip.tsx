import { Flame, Skull, Tent, MapPin } from 'lucide-react';
import type { WorldDoc, WorldPresenceDoc } from '../types/game';

interface WorldMapStripProps {
  world: WorldDoc;
  currentBiomeId: string;
  fightingBoss: boolean;
  presence: WorldPresenceDoc[];
  hasJourney: boolean;
  busy: boolean;
  onSelectBiome: (biomeId: string) => void;
  onCampRest: () => void;
  onToggleBoss: (forceBoss: boolean) => void;
}

export function WorldMapStrip({
  world,
  currentBiomeId,
  fightingBoss,
  presence,
  hasJourney,
  busy,
  onSelectBiome,
  onCampRest,
  onToggleBoss
}: WorldMapStripProps) {
  const biomes = world.biomes || [];

  return (
    <div className="surface map-strip" aria-label="Mapa de nós do mundo">
      {/* Camp Node */}
      <button
        type="button"
        className="map-node map-node-camp"
        disabled={!hasJourney || busy}
        title="Descansar no Acampamento (restaura 100% HP e Energia)"
        onClick={onCampRest}
      >
        <Tent size={14} color="var(--verdigris)" />
        <span>Acampamento</span>
      </button>

      <div className="map-connector" />

      {/* Biome Nodes */}
      {biomes.map((b, idx) => {
        const isActive = !fightingBoss && currentBiomeId === b.id;
        const playersHere = presence.filter((p) => p.biomeId === b.id).length;
        return (
          <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className={`map-node ${isActive ? 'active' : ''}`}
              disabled={!hasJourney || busy}
              onClick={() => {
                if (fightingBoss) onToggleBoss(false);
                onSelectBiome(b.id);
              }}
            >
              <MapPin size={13} color={isActive ? 'var(--world-accent)' : 'var(--text-muted)'} />
              <span>Nv.{b.difficulty} {b.name}</span>
              {playersHere > 0 && (
                <span className="map-pop mono">{playersHere}</span>
              )}
            </button>
            {idx < biomes.length - 1 && <div className="map-connector" />}
          </div>
        );
      })}

      <div className="map-connector" />

      {/* Boss Pinnacle Node */}
      <button
        type="button"
        className={`map-node map-node-boss ${fightingBoss ? 'active' : ''}`}
        disabled={!hasJourney || busy}
        onClick={() => onToggleBoss(!fightingBoss)}
      >
        <Flame size={13} color="#e07a6c" />
        <Skull size={13} color="#e07a6c" />
        <span>{world.boss?.name || 'Chefe'}</span>
      </button>
    </div>
  );
}

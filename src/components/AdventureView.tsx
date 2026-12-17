import { useState, useRef } from 'react';
import {
  Compass,
  Send,
  Shield,
  Sparkles,
  Swords,
  Users,
  MessageSquare,
  BookOpen,
  Copy,
  Check,
  Wand2,
  Hammer,
  Package
} from 'lucide-react';
import type {
  CharacterDoc,
  HeroSkill,
  JourneyDoc,
  PartyDoc,
  PartyMessageDoc,
  UserProfile,
  WorldDoc,
  WorldMessageDoc,
  WorldPresenceDoc
} from '../types/game';
import type { GameStage } from '../engine/GameStage';
import { GameCanvas } from './GameCanvas';
import { WorldMapStrip } from './WorldMapStrip';

interface AdventureViewProps {
  user: UserProfile;
  world: WorldDoc;
  journey: JourneyDoc | null;
  characters: CharacterDoc[];
  presence: WorldPresenceDoc[];
  worldMessages: WorldMessageDoc[];
  party: PartyDoc | null;
  openParties: PartyDoc[];
  partyMessages: PartyMessageDoc[];
  fightingBoss: boolean;
  busyAction: boolean;
  onToggleBoss: (force?: boolean) => void;
  onToggleMode: (mode: 'idle' | 'tactical') => void;
  onChangeBiome: (biomeId: string) => void;
  onCampRest: () => Promise<void>;
  onIdleKill: (info: { mobName: string; isBossHit: boolean; bossDamage: number }) => void;
  onCastSkill: (skill: HeroSkill, spendFate: boolean, stage: GameStage | null) => void;
  onSendNarrativeAction: (text: string, spendFate: boolean, stage: GameStage | null) => Promise<void>;
  onEquipItem: (itemId: string, stage: GameStage | null) => Promise<void>;
  onCraftItem: (slot: 'weapon' | 'relic' | 'charm', prompt: string) => Promise<void>;
  onQuickConnect: (characterId: string) => void;
  onOpenHeroes: () => void;
  onOpenOkf: () => void;
  onSendWorldChat: (text: string) => Promise<void>;
  onCreateParty: (name: string) => Promise<void>;
  onJoinParty: (partyIdOrCode: string, isCode?: boolean) => Promise<void>;
  onLeaveParty: () => Promise<void>;
  onSendPartyChat: (text: string) => Promise<void>;
  onPartyVote: (question?: string, options?: string[], choice?: string) => Promise<void>;
  stageRef?: React.MutableRefObject<GameStage | null>;
}

const RARITY_COLORS: Record<string, string> = {
  comum: '#aba291',
  incomum: '#4a9b84',
  raro: '#5f9dc7',
  epico: '#d4a359',
  lendario: '#f07a4b'
};

export function AdventureView({
  user,
  world,
  journey,
  characters,
  presence,
  worldMessages,
  party,
  openParties,
  partyMessages,
  fightingBoss,
  busyAction,
  onToggleBoss,
  onToggleMode,
  onChangeBiome,
  onCampRest,
  onIdleKill,
  onCastSkill,
  onSendNarrativeAction,
  onEquipItem,
  onCraftItem,
  onQuickConnect,
  onOpenHeroes,
  onOpenOkf,
  onSendWorldChat,
  onCreateParty,
  onJoinParty,
  onLeaveParty,
  onSendPartyChat,
  onPartyVote,
  stageRef: externalStageRef
}: AdventureViewProps) {
  const internalStageRef = useRef<GameStage | null>(null);
  const stageRef = externalStageRef || internalStageRef;
  const [rightTab, setRightTab] = useState<'story' | 'bag' | 'party' | 'world' | 'okf'>('story');
  const [actionInput, setActionInput] = useState('');
  const [spendFate, setSpendFate] = useState(false);
  const [worldChatInput, setWorldChatInput] = useState('');
  const [partyChatInput, setPartyChatInput] = useState('');
  const [partyNameInput, setPartyNameInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedQuickCharId, setSelectedQuickCharId] = useState(characters[0]?.id || '');
  const [craftSlot, setCraftSlot] = useState<'weapon' | 'relic' | 'charm'>('weapon');
  const [craftPrompt, setCraftPrompt] = useState('');

  const handleNarrativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = actionInput.trim();
    if (!text || !journey || busyAction) return;
    setActionInput('');
    await onSendNarrativeAction(text, spendFate, stageRef.current);
    setSpendFate(false);
  };

  const handleWorldChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = worldChatInput.trim();
    if (!text) return;
    setWorldChatInput('');
    await onSendWorldChat(text);
  };

  const handlePartyChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = partyChatInput.trim();
    if (!text) return;
    setPartyChatInput('');
    await onSendPartyChat(text);
  };

  const handleCraftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!journey || busyAction) return;
    await onCraftItem(craftSlot, craftPrompt);
    setCraftPrompt('');
  };

  const activeSkills = journey?.adaptedSkills || [];
  const currentEnergy = journey?.combatState?.energy ?? 100;

  return (
    <div className="adventure-grid">
      {/* Left Stage, Node Map & Action Deck */}
      <div className="stage-column">
        <WorldMapStrip
          world={world}
          currentBiomeId={journey?.currentBiomeId || world.biomes?.[0]?.id || ''}
          fightingBoss={fightingBoss}
          presence={presence}
          hasJourney={Boolean(journey)}
          busy={busyAction}
          onSelectBiome={onChangeBiome}
          onCampRest={onCampRest}
          onToggleBoss={(force) => onToggleBoss(force)}
        />

        <GameCanvas
          world={world}
          journey={journey}
          partyMembers={party?.members || []}
          fightingBoss={fightingBoss}
          onToggleBoss={() => onToggleBoss()}
          onToggleMode={onToggleMode}
          onChangeBiome={onChangeBiome}
          onIdleKill={onIdleKill}
          stageRef={stageRef}
        />

        {!journey ? (
          <div className="surface action-deck">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: '1.05rem', marginBottom: 4 }}>
                  Conecte um Herói a {world.title}
                </h2>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  O Ritual de Conexão usa o Decision Model para calcular sinergias exclusivas, adaptar habilidades e iniciar seu capítulo.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  value={selectedQuickCharId || characters[0]?.id || ''}
                  onChange={(e) => setSelectedQuickCharId(e.target.value)}
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.archetype})
                    </option>
                  ))}
                </select>
                <button
                  className="btn btn-primary"
                  disabled={busyAction || !(selectedQuickCharId || characters[0]?.id)}
                  onClick={() => onQuickConnect(selectedQuickCharId || characters[0]?.id)}
                >
                  <Wand2 size={15} /> {busyAction ? 'Conectando...' : 'Iniciar Aventura'}
                </button>
                <button className="btn" onClick={onOpenHeroes}>
                  Forjar Herói
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="surface action-deck">
            <div className="skills-row">
              {activeSkills.map((sk, idx) => {
                const lacksEnergy = sk.cost > 0 && currentEnergy < sk.cost;
                return (
                  <button
                    key={sk.id}
                    className="skill-card"
                    disabled={busyAction || lacksEnergy}
                    onClick={() => onCastSkill(sk, spendFate, stageRef.current)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-parchment)' }}>
                        {idx + 1}. {sk.name}
                      </span>
                      <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--world-accent)' }}>
                        {sk.damageMult}x
                      </span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      {sk.description}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                      <span className="badge" style={{ fontSize: '0.66rem', padding: '1px 6px' }}>
                        {sk.vfxType}
                      </span>
                      <span
                        className={`badge ${lacksEnergy ? 'badge-crimson' : ''}`}
                        style={{ fontSize: '0.66rem', padding: '1px 6px' }}
                      >
                        {sk.cost === 0 ? '+22 Energia' : `${sk.cost} Energia`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {journey.currentChapter && (
              <div className="chapter-box">
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--world-accent)', marginBottom: 4 }}>
                  {journey.currentChapter.title}
                </div>
                <div style={{ fontSize: '0.86rem', lineHeight: 1.55, color: 'var(--text-parchment)' }}>
                  {journey.currentChapter.narrative}
                </div>
                <div className="choices-row">
                  {(journey.currentChapter.choices || []).map((ch) => (
                    <button
                      key={ch.id}
                      className="choice-btn"
                      disabled={busyAction}
                      onClick={() => onSendNarrativeAction(ch.label, spendFate, stageRef.current)}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form className="freeform-row" onSubmit={handleNarrativeSubmit}>
              <input
                className="input"
                placeholder="Descreva qualquer ação livre (ex.: 'Invoco as runas do portão para selar a fenda e negociar com o guarda')..."
                value={actionInput}
                onChange={(e) => setActionInput(e.target.value)}
                disabled={busyAction}
              />
              <button
                type="button"
                className={`btn btn-sm ${spendFate ? 'btn-primary' : ''}`}
                title="Gastar 1 Ponto de Destino (+45% impacto e narrativa épica)"
                disabled={journey.fatePoints < 1 || busyAction}
                onClick={() => setSpendFate((v) => !v)}
              >
                <Sparkles size={14} /> Destino ({journey.fatePoints})
              </button>
              <button type="submit" className="btn btn-primary" disabled={busyAction || !actionInput.trim()}>
                <Swords size={15} /> {busyAction ? 'Julgando...' : 'Agir'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Right Chronicle, Bag/Smithy & Multiplayer Panel */}
      <aside className="surface chronicle-panel">
        <div className="chronicle-tabs" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          <button className={`chronicle-tab ${rightTab === 'story' ? 'active' : ''}`} onClick={() => setRightTab('story')}>
            História
          </button>
          <button className={`chronicle-tab ${rightTab === 'bag' ? 'active' : ''}`} onClick={() => setRightTab('bag')}>
            Mochila ({journey?.inventory?.length || 0})
          </button>
          <button className={`chronicle-tab ${rightTab === 'party' ? 'active' : ''}`} onClick={() => setRightTab('party')}>
            Party ({party?.members.length || 0}/4)
          </button>
          <button className={`chronicle-tab ${rightTab === 'world' ? 'active' : ''}`} onClick={() => setRightTab('world')}>
            Mundo ({presence.length})
          </button>
          <button className={`chronicle-tab ${rightTab === 'okf' ? 'active' : ''}`} onClick={() => setRightTab('okf')}>
            Sinergias
          </button>
        </div>

        <div className="chronicle-body">
          {rightTab === 'story' && (
            <>
              {journey ? (
                <>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Quests em {world.title}
                  </div>
                  {(journey.activeQuests || []).map((q) => (
                    <div key={q.id} className="surface-inner" style={{ padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600 }}>
                        <span>{q.title}</span>
                        <span className="mono" style={{ color: q.completed ? 'var(--verdigris)' : 'var(--world-accent)' }}>
                          {q.completed ? 'Concluída' : `${q.progress || 0}/${q.targetKills}`}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 3 }}>{q.description}</div>
                    </div>
                  ))}

                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 8 }}>
                    Diário da Jornada
                  </div>
                  {(journey.storyLog || []).map((entry) => (
                    <div key={entry.id} className="surface-inner" style={{ padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: '0.8rem', fontWeight: 600 }}>
                        <span style={{ color: 'var(--world-accent)' }}>{entry.title}</span>
                        {entry.damage ? <span className="mono" style={{ fontSize: '0.72rem' }}>{entry.damage} dmg</span> : null}
                      </div>
                      <div style={{ fontSize: '0.78rem', lineHeight: 1.45, marginTop: 4 }}>{entry.narrative}</div>
                      {entry.decisionModel && (
                        <div className="mono" style={{ fontSize: '0.67rem', color: 'var(--text-dim)', marginTop: 5 }}>
                          Árbitro: {entry.decisionModel}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <div className="surface-inner" style={{ padding: 14, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Conecte um personagem acima para desbloquear suas quests, escolhas e diário vivo neste mundo.
                </div>
              )}
            </>
          )}

          {rightTab === 'bag' && (
            <>
              {journey ? (
                <>
                  {/* World Smithy */}
                  <form onSubmit={handleCraftSubmit} className="surface-inner" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Hammer size={14} color="var(--world-accent)" /> Ferreiro de {world.title.split(':')[0]}
                      </span>
                      <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--world-accent)' }}>60 Ouro</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <select
                        className="select"
                        style={{ width: 'auto', padding: '6px 8px', fontSize: '0.76rem' }}
                        value={craftSlot}
                        onChange={(e) => setCraftSlot(e.target.value as 'weapon' | 'relic' | 'charm')}
                      >
                        <option value="weapon">Arma</option>
                        <option value="relic">Relíquia</option>
                        <option value="charm">Amuleto</option>
                      </select>
                      <input
                        className="input"
                        style={{ padding: '6px 8px', fontSize: '0.78rem' }}
                        placeholder="Inspiração (ex.: lâmina solar)..."
                        value={craftPrompt}
                        onChange={(e) => setCraftPrompt(e.target.value)}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-sm btn-primary"
                      disabled={busyAction || journey.gold < 60}
                    >
                      <Hammer size={13} /> Forjar Item Único (60 Ouro)
                    </button>
                  </form>

                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Equipado ({journey.equipment?.length || 0})
                  </div>
                  {(journey.equipment || []).map((eq) => {
                    const color = eq.glowColor || RARITY_COLORS[eq.rarity] || '#aba291';
                    return (
                      <div key={eq.id} className="surface-inner" style={{ padding: 9, borderLeft: `3px solid ${color}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                          <span style={{ color }}>{eq.name}</span>
                          <span className="badge">{eq.slot}</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {Object.entries(eq.statBonus || {}).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(' · ')}
                        </div>
                      </div>
                    );
                  })}

                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 4 }}>
                    Mochila ({journey.inventory?.length || 0})
                  </div>
                  {(journey.inventory || []).map((item) => {
                    const color = item.glowColor || RARITY_COLORS[item.rarity] || '#aba291';
                    return (
                      <div key={item.id} className="surface-inner" style={{ padding: 9, borderLeft: `3px solid ${color}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 600, color }}>{item.name}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {item.slot} · {item.rarity} · {Object.entries(item.statBonus || {}).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(' ')}
                          </div>
                        </div>
                        <button
                          className="btn btn-sm btn-verdigris"
                          disabled={busyAction}
                          onClick={() => onEquipItem(item.id, stageRef.current)}
                        >
                          Equipar
                        </button>
                      </div>
                    );
                  })}
                  {(!journey.inventory || journey.inventory.length === 0) && (
                    <div className="surface-inner" style={{ padding: 12, fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Package size={15} /> Derrote monstros ou visite o Ferreiro para obter novos equipamentos.
                    </div>
                  )}
                </>
              ) : (
                <div className="surface-inner" style={{ padding: 14, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Conecte um herói para abrir sua mochila e forjar equipamentos neste mundo.
                </div>
              )}
            </>
          )}

          {rightTab === 'party' && (
            <>
              {party ? (
                <>
                  <div className="surface-inner" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{party.name}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          Código Co-op: <span className="mono" style={{ color: 'var(--world-accent)' }}>{party.code}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-sm"
                          onClick={() => {
                            navigator.clipboard?.writeText(party.code);
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 1600);
                          }}
                        >
                          {copiedCode ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                        <button className="btn btn-sm" onClick={onLeaveParty}>Sair</button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                      {party.members.map((m) => (
                        <div key={m.uid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: 6 }}>
                          <span>{m.characterName} <span style={{ color: 'var(--text-muted)' }}>({m.displayName})</span></span>
                          <span className="mono" style={{ color: 'var(--verdigris)' }}>Nv.{m.level} · {m.archetype}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                      {party.activeVote ? (
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--world-accent)' }}>
                            Votação Co-op: {party.activeVote.question}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                            {party.activeVote.options.map((opt) => {
                              const count = Object.values(party.activeVote?.votes || {}).filter((v) => v === opt).length;
                              const myVote = party.activeVote?.votes?.[user.uid] === opt;
                              return (
                                <button
                                  key={opt}
                                  className={`btn btn-sm ${myVote ? 'btn-primary' : ''}`}
                                  style={{ justifyContent: 'space-between' }}
                                  onClick={() => onPartyVote(undefined, undefined, opt)}
                                >
                                  <span>{opt}</span>
                                  <span className="mono">{count} voto(s)</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <button
                          className="btn btn-sm"
                          onClick={() =>
                            onPartyVote(
                              `Próximo passo do grupo em ${world.title}?`,
                              ['Desafiar o Chefe de Mundo', 'Explorar o próximo Bioma', 'Investigar as Facções']
                            )
                          }
                        >
                          <Compass size={13} /> Propor Decisão em Grupo
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Chat da Party
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    {partyMessages.filter((m) => m.partyId === party.id).map((m) => (
                      <div key={m.id} className="surface-inner" style={{ padding: '7px 10px', fontSize: '0.8rem' }}>
                        <strong style={{ color: 'var(--world-accent)' }}>{m.characterName}:</strong> {m.text}
                      </div>
                    ))}
                  </div>
                  <form className="freeform-row" onSubmit={handlePartyChatSubmit}>
                    <input
                      className="input"
                      placeholder="Combinar tática no grupo..."
                      value={partyChatInput}
                      onChange={(e) => setPartyChatInput(e.target.value)}
                    />
                    <button type="submit" className="btn btn-sm btn-primary"><Send size={14} /></button>
                  </form>
                </>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="surface-inner" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}>Criar Grupo Co-op (2–4 jogadores)</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="input"
                        placeholder="Nome da expedição..."
                        value={partyNameInput}
                        onChange={(e) => setPartyNameInput(e.target.value)}
                      />
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          onCreateParty(partyNameInput || `Grupo de ${user.displayName}`);
                          setPartyNameInput('');
                        }}
                      >
                        <Users size={14} /> Criar
                      </button>
                    </div>
                  </div>

                  <div className="surface-inner" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}>Entrar por Código</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="input mono"
                        placeholder="Ex: A7K9P2"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      />
                      <button
                        className="btn btn-sm"
                        disabled={!joinCodeInput.trim()}
                        onClick={() => {
                          onJoinParty(joinCodeInput.trim(), true);
                          setJoinCodeInput('');
                        }}
                      >
                        Entrar
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Grupos Abertos neste Mundo ({openParties.length})
                  </div>
                  {openParties.map((p) => (
                    <div key={p.id} className="surface-inner" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {p.members.length}/4 jogadores · Cód: <span className="mono">{p.code}</span>
                        </div>
                      </div>
                      <button className="btn btn-sm btn-verdigris" onClick={() => onJoinParty(p.id, false)}>
                        Juntar-se
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {rightTab === 'world' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Jogadores Online no Mundo ({presence.length})
                </span>
                <button className="btn btn-sm" onClick={onOpenOkf}>
                  <BookOpen size={13} /> Ver log.md
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {presence.map((p) => (
                  <span key={p.id} className="badge badge-verdigris">
                    {p.characterName} · Nv.{p.level} ({p.displayName})
                  </span>
                ))}
                {presence.length === 0 && (
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Nenhum outro explorador neste segundo.</span>
                )}
              </div>

              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 6 }}>
                Chat &amp; Eventos Canônicos
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                {worldMessages.map((m) => (
                  <div
                    key={m.id}
                    className="surface-inner"
                    style={{
                      padding: '7px 10px',
                      fontSize: '0.8rem',
                      borderLeft: m.kind !== 'chat' ? '3px solid var(--world-accent)' : undefined
                    }}
                  >
                    <strong style={{ color: m.kind === 'chat' ? 'var(--cerulean)' : 'var(--world-accent)' }}>
                      {m.kind === 'chat' ? `${m.characterName}:` : `[${m.senderName}]`}
                    </strong>{' '}
                    {m.text}
                  </div>
                ))}
              </div>
              <form className="freeform-row" onSubmit={handleWorldChatSubmit}>
                <input
                  className="input"
                  placeholder="Falar no chat global deste mundo..."
                  value={worldChatInput}
                  onChange={(e) => setWorldChatInput(e.target.value)}
                />
                <button type="submit" className="btn btn-sm btn-primary"><MessageSquare size={14} /></button>
              </form>
            </>
          )}

          {rightTab === 'okf' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Sinergias &amp; Regras
                </span>
                <button className="btn btn-sm" onClick={onOpenOkf}>
                  <BookOpen size={13} /> Inspetor OKF
                </button>
              </div>

              {journey ? (
                <>
                  <div className="surface-inner" style={{ padding: 10, fontSize: '0.8rem' }}>
                    <div style={{ color: 'var(--world-accent)', fontWeight: 600, marginBottom: 4 }}>Gancho de Origem</div>
                    {journey.originHook}
                  </div>

                  {(journey.synergies || []).map((syn, idx) => (
                    <div key={idx} className="surface-inner" style={{ padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600 }}>
                        <span>{syn.title}</span>
                        <span className={`badge ${syn.kind === 'synergy' ? 'badge-verdigris' : 'badge-crimson'}`}>
                          {syn.bonusValue >= 0 ? `+${syn.bonusValue}` : syn.bonusValue} {syn.bonusStat.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>{syn.description}</div>
                    </div>
                  ))}

                  <div className="stat-grid">
                    {Object.entries(journey.adaptedStats).map(([k, v]) => (
                      <div key={k} className="stat-cell">
                        <div className="stat-label">{k}</div>
                        <div className="stat-val">{v}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                (world.rules || []).map((r) => (
                  <div key={r.id} className="surface-inner" style={{ padding: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Shield size={14} color="var(--world-accent)" /> {r.title}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 3 }}>{r.description}</div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

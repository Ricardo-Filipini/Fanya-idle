import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Compass, Cpu, Globe, Shield, Swords, Users } from 'lucide-react';
import {
  apiRequest,
  connectEventStream,
  loadAiSettings,
  loadLocalUser,
  saveAiSettings,
  saveLocalUser
} from './api/client';
import type {
  AiSettings,
  CharacterDoc,
  HeroSkill,
  JourneyDoc,
  OkfBundle,
  PartyDoc,
  PartyMessageDoc,
  UserProfile,
  WorldDoc,
  WorldMessageDoc,
  WorldPresenceDoc
} from './types/game';
import type { GameStage } from './engine/GameStage';
import { AdventureView } from './components/AdventureView';
import { WorldsAtlasView } from './components/WorldsAtlasView';
import { HeroesHallView } from './components/HeroesHallView';
import { OkfInspectorModal } from './components/OkfInspectorModal';
import { AiSettingsModal } from './components/AiSettingsModal';
import { AccountModal } from './components/AccountModal';

interface BootstrapPayload {
  user: UserProfile;
  worlds: WorldDoc[];
  characters: CharacterDoc[];
  journeys: JourneyDoc[];
  parties: PartyDoc[];
  presence: WorldPresenceDoc[];
  worldMessages: WorldMessageDoc[];
  partyMessages: PartyMessageDoc[];
}

export default function App() {
  const [user, setUser] = useState<UserProfile>(() => loadLocalUser());
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [activeTab, setActiveTab] = useState<'adventure' | 'worlds' | 'heroes'>('adventure');

  const [worlds, setWorlds] = useState<WorldDoc[]>([]);
  const [characters, setCharacters] = useState<CharacterDoc[]>([]);
  const [journeys, setJourneys] = useState<JourneyDoc[]>([]);
  const [parties, setParties] = useState<PartyDoc[]>([]);
  const [presence, setPresence] = useState<WorldPresenceDoc[]>([]);
  const [worldMessages, setWorldMessages] = useState<WorldMessageDoc[]>([]);
  const [partyMessages, setPartyMessages] = useState<PartyMessageDoc[]>([]);

  const [activeWorldId, setActiveWorldId] = useState<string>('world-aethelgard');
  const [fightingBoss, setFightingBoss] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [okfInspect, setOkfInspect] = useState<{ title: string; bundle: OkfBundle } | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const pendingKillsRef = useRef(0);
  const pendingBossDamageRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const loadAll = useCallback(async (targetUser: UserProfile) => {
    setLoading(true);
    try {
      const data = await apiRequest<BootstrapPayload>('/api/bootstrap', { user: targetUser });
      setWorlds(data.worlds);
      setCharacters(data.characters);
      setJourneys(data.journeys);
      setParties(data.parties);
      setPresence(data.presence);
      setWorldMessages(data.worldMessages);
      setPartyMessages(data.partyMessages);

      if (data.worlds.length > 0 && !data.worlds.some((w) => w.id === activeWorldId)) {
        setActiveWorldId(data.worlds[0].id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha ao carregar Fanya');
    } finally {
      setLoading(false);
    }
  }, [activeWorldId, showToast]);

  useEffect(() => {
    loadAll(user);
  }, [user, loadAll]);

  const activeWorld = useMemo(
    () => worlds.find((w) => w.id === activeWorldId) || worlds[0] || null,
    [worlds, activeWorldId]
  );

  // Adapt UI accent variable to current World's palette
  useEffect(() => {
    const accent = activeWorld?.visualTheme?.accentColor || '#d4a359';
    document.documentElement.style.setProperty('--world-accent', accent);
  }, [activeWorld]);

  const activeJourney = useMemo(
    () => journeys.find((j) => j.worldId === activeWorld?.id) || null,
    [journeys, activeWorld]
  );

  const activeParty = useMemo(
    () =>
      parties.find(
        (p) => p.worldId === activeWorld?.id && p.memberIds.includes(user.uid)
      ) || null,
    [parties, activeWorld, user.uid]
  );

  const openParties = useMemo(
    () =>
      parties.filter(
        (p) => p.worldId === activeWorld?.id && p.isOpen && !p.memberIds.includes(user.uid)
      ),
    [parties, activeWorld, user.uid]
  );

  const worldPresence = useMemo(
    () => presence.filter((p) => p.worldId === activeWorld?.id),
    [presence, activeWorld]
  );

  const activeWorldMessages = useMemo(
    () => worldMessages.filter((m) => m.worldId === activeWorld?.id),
    [worldMessages, activeWorld]
  );

  // Real-time SSE Multiplayer Subscription
  useEffect(() => {
    if (!activeWorld) return;
    const disconnect = connectEventStream(user, activeWorld.id, {
      world_updated: (payload) => {
        const w = (payload as { world: WorldDoc }).world;
        if (!w) return;
        setWorlds((prev) => {
          const exists = prev.some((item) => item.id === w.id);
          return exists ? prev.map((item) => (item.id === w.id ? w : item)) : [w, ...prev];
        });
      },
      journey_updated: (payload) => {
        const j = (payload as { journey: JourneyDoc }).journey;
        if (!j || j.ownerId !== user.uid) return;
        setJourneys((prev) => {
          const exists = prev.some((item) => item.id === j.id);
          return exists ? prev.map((item) => (item.id === j.id ? j : item)) : [j, ...prev];
        });
      },
      presence_updated: (payload) => {
        const p = payload as { worldId: string; presence: WorldPresenceDoc[] };
        setPresence((prev) => [...prev.filter((item) => item.worldId !== p.worldId), ...(p.presence || [])]);
      },
      world_message: (payload) => {
        const msg = payload as WorldMessageDoc;
        setWorldMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      },
      party_updated: (payload) => {
        const p = (payload as { party: PartyDoc }).party;
        if (!p) return;
        setParties((prev) => {
          if (p.deleted) return prev.filter((item) => item.id !== p.id);
          const exists = prev.some((item) => item.id === p.id);
          return exists ? prev.map((item) => (item.id === p.id ? p : item)) : [p, ...prev];
        });
      },
      party_message: (payload) => {
        const msg = payload as PartyMessageDoc;
        setPartyMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    });
    return disconnect;
  }, [user, activeWorld?.id]);

  // Presence Heartbeat
  useEffect(() => {
    if (!activeWorld) return;
    const sendHeartbeat = () => {
      apiRequest<{ worldPresence?: WorldPresenceDoc[] }>('/api/presence', {
        method: 'POST',
        user,
        body: {
          worldId: activeWorld.id,
          characterName: activeJourney?.characterName || user.displayName,
          archetype: activeJourney?.characterArchetype || 'explorer',
          level: activeJourney?.level || 1,
          biomeId: activeJourney?.currentBiomeId || activeWorld.biomes?.[0]?.id || 'biome-1',
          partyId: activeParty?.id || null,
          status: activeJourney?.mode || 'observing'
        }
      })
        .then((res) => {
          if (res.worldPresence) {
            setPresence((prev) => [
              ...prev.filter((item) => item.worldId !== activeWorld.id),
              ...res.worldPresence!
            ]);
          }
        })
        .catch(() => {});
    };
    sendHeartbeat();
    const timer = setInterval(sendHeartbeat, 25000);
    return () => clearInterval(timer);
  }, [user, activeWorld?.id, activeJourney?.characterName, activeJourney?.level, activeJourney?.mode, activeParty?.id]);

  // Idle Sync Interval (commits accumulated kills/boss damage & claims offline gains)
  useEffect(() => {
    if (!activeJourney) return;
    const syncNow = async (claimOffline = false) => {
      const kills = pendingKillsRef.current;
      const bossDamage = pendingBossDamageRef.current;
      if (!claimOffline && kills === 0 && bossDamage === 0) return;
      pendingKillsRef.current = 0;
      pendingBossDamageRef.current = 0;
      try {
        const res = await apiRequest<{
          journey: JourneyDoc;
          worldBossState?: WorldDoc['bossState'];
          offline?: { elapsedMinutes: number; xpGained: number; goldGained: number };
          bossDefeated?: boolean;
        }>(`/api/journeys/${activeJourney.id}/sync-idle`, {
          method: 'POST',
          user,
          body: { kills, bossDamage, claimOffline }
        });
        setJourneys((prev) => prev.map((j) => (j.id === res.journey.id ? res.journey : j)));
        if (res.worldBossState && activeWorld) {
          setWorlds((prev) =>
            prev.map((w) => (w.id === activeWorld.id ? { ...w, bossState: res.worldBossState! } : w))
          );
        }
        if (claimOffline && res.offline && res.offline.elapsedMinutes >= 1) {
          showToast(
            `Progresso offline (${res.offline.elapsedMinutes}m): +${res.offline.xpGained} XP, +${res.offline.goldGained} Ouro`
          );
        }
        if (res.bossDefeated) {
          showToast('Chefe de Mundo derrotado! O log.md foi atualizado.');
        }
      } catch {
        // ignore transient sync error
      }
    };

    syncNow(true);
    const timer = setInterval(() => syncNow(false), 6000);
    return () => clearInterval(timer);
  }, [activeJourney?.id, user]);

  const handleIdleKill = useCallback((info: { mobName: string; isBossHit: boolean; bossDamage: number }) => {
    if (info.isBossHit) {
      pendingBossDamageRef.current += info.bossDamage;
    } else {
      pendingKillsRef.current += 1;
    }
  }, []);

  const handleConnect = async (characterId: string, worldId: string) => {
    setBusy(true);
    try {
      const res = await apiRequest<{
        journey: JourneyDoc;
        character: CharacterDoc;
        telemetry: { decisionModel: string; decisionSource: string };
      }>('/api/journeys/connect', {
        method: 'POST',
        user,
        aiSettings,
        body: { characterId, worldId }
      });
      setJourneys((prev) => [res.journey, ...prev.filter((j) => j.id !== res.journey.id)]);
      setCharacters((prev) => (prev.some((c) => c.id === res.character.id) ? prev : [res.character, ...prev]));
      setActiveWorldId(worldId);
      setActiveTab('adventure');
      showToast(`Ritual concluído! Sinergias geradas via ${res.telemetry.decisionModel}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao conectar');
    } finally {
      setBusy(false);
    }
  };

  const handleCastSkill = async (skill: HeroSkill, spendFate: boolean, stage: GameStage | null) => {
    if (!activeJourney || busy) return;
    setBusy(true);
    try {
      const res = await apiRequest<{
        journey: JourneyDoc;
        outcome: { damage: number; healAmount: number; canonUpdated?: boolean };
        worldBossState?: WorldDoc['bossState'];
      }>(`/api/journeys/${activeJourney.id}/action`, {
        method: 'POST',
        user,
        aiSettings,
        body: { skillId: skill.id, spendFate, targetBoss: fightingBoss }
      });
      setJourneys((prev) => prev.map((j) => (j.id === res.journey.id ? res.journey : j)));
      if (res.worldBossState && activeWorld) {
        setWorlds((prev) => prev.map((w) => (w.id === activeWorld.id ? { ...w, bossState: res.worldBossState! } : w)));
      }
      stage?.playSkill(skill, res.outcome.damage, res.outcome.healAmount);
      if (res.outcome.canonUpdated) {
        showToast('Seu feito entrou para o log.md canônico do mundo!');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao usar habilidade');
    } finally {
      setBusy(false);
    }
  };

  const handleSendNarrativeAction = async (text: string, spendFate: boolean, stage: GameStage | null) => {
    if (!activeJourney || busy) return;
    setBusy(true);
    try {
      const res = await apiRequest<{
        journey: JourneyDoc;
        outcome: { damage: number; healAmount: number; vfxHint?: HeroSkill['vfxType']; canonUpdated?: boolean };
        worldBossState?: WorldDoc['bossState'];
        telemetry: { decisionModel: string };
      }>(`/api/journeys/${activeJourney.id}/action`, {
        method: 'POST',
        user,
        aiSettings,
        body: { actionText: text, spendFate, targetBoss: fightingBoss }
      });
      setJourneys((prev) => prev.map((j) => (j.id === res.journey.id ? res.journey : j)));
      if (res.worldBossState && activeWorld) {
        setWorlds((prev) => prev.map((w) => (w.id === activeWorld.id ? { ...w, bossState: res.worldBossState! } : w)));
      }
      stage?.playNarrativeVfx(res.outcome.vfxHint || 'void_rift', res.outcome.damage, res.outcome.healAmount);
      if (res.outcome.canonUpdated) {
        showToast(`Ação canônica gravada no log.md (${res.telemetry.decisionModel})!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro na ação narrativa');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMode = async (mode: 'idle' | 'tactical') => {
    if (!activeJourney) return;
    setJourneys((prev) => prev.map((j) => (j.id === activeJourney.id ? { ...j, mode } : j)));
    apiRequest(`/api/journeys/${activeJourney.id}/sync-idle`, {
      method: 'POST',
      user,
      body: { mode }
    }).catch(() => {});
  };

  const handleChangeBiome = async (biomeId: string) => {
    if (!activeJourney) return;
    setJourneys((prev) => prev.map((j) => (j.id === activeJourney.id ? { ...j, currentBiomeId: biomeId } : j)));
    apiRequest(`/api/journeys/${activeJourney.id}/sync-idle`, {
      method: 'POST',
      user,
      body: { biomeId }
    }).catch(() => {});
  };

  const handleForgeWorld = async (payload: { prompt: string; fileText: string; referenceUrl: string; images: string[] }) => {
    setBusy(true);
    try {
      const res = await apiRequest<{
        world: WorldDoc;
        telemetry: { llmModel: string; okfConceptCount: number };
      }>('/api/ai/forge-world', {
        method: 'POST',
        user,
        aiSettings,
        body: payload
      });
      setWorlds((prev) => [res.world, ...prev]);
      setActiveWorldId(res.world.id);
      showToast(`Mundo "${res.world.title}" forjado (${res.telemetry.okfConceptCount} conceitos OKF)!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha ao forjar mundo');
    } finally {
      setBusy(false);
    }
  };

  const handleForkWorld = async (worldId: string, twist: string) => {
    setBusy(true);
    try {
      const res = await apiRequest<{ world: WorldDoc }>(`/api/worlds/${worldId}/fork`, {
        method: 'POST',
        user,
        body: { twist }
      });
      setWorlds((prev) => [res.world, ...prev]);
      setActiveWorldId(res.world.id);
      showToast(`Remix "${res.world.title}" criado no Atlas!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha no remix');
    } finally {
      setBusy(false);
    }
  };

  const handleForgeCharacter = async (payload: { prompt: string; fileText: string; referenceUrl: string; images: string[] }) => {
    setBusy(true);
    try {
      const res = await apiRequest<{
        character: CharacterDoc;
        telemetry: { powerSealed: boolean; llmModel: string };
      }>('/api/ai/forge-character', {
        method: 'POST',
        user,
        aiSettings,
        body: payload
      });
      setCharacters((prev) => [res.character, ...prev]);
      showToast(
        res.telemetry.powerSealed
          ? `${res.character.name} forjado com Selo do Despertar (24 pts Nv.1)!`
          : `${res.character.name} forjado no Salão de Heróis!`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha ao forjar personagem');
    } finally {
      setBusy(false);
    }
  };

  const handleCloneTemplate = async (templateId: string) => {
    setBusy(true);
    try {
      const res = await apiRequest<{ character: CharacterDoc }>('/api/characters/clone-template', {
        method: 'POST',
        user,
        body: { templateId }
      });
      setCharacters((prev) => [res.character, ...prev]);
      showToast(`Ficha de ${res.character.name} clonada para sua conta!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Falha ao clonar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Shield size={18} />
          </div>
          <div>
            <div className="brand-title">FANYA</div>
            <div className="brand-subtitle">Mundos Vivos · RPG Co-op</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Navegação principal">
          <button className={`nav-tab ${activeTab === 'adventure' ? 'active' : ''}`} onClick={() => setActiveTab('adventure')}>
            <Swords size={15} /> Aventura
          </button>
          <button className={`nav-tab ${activeTab === 'worlds' ? 'active' : ''}`} onClick={() => setActiveTab('worlds')}>
            <Globe size={15} /> Mundos
          </button>
          <button className={`nav-tab ${activeTab === 'heroes' ? 'active' : ''}`} onClick={() => setActiveTab('heroes')}>
            <Compass size={15} /> Heróis
          </button>
        </nav>

        <div className="topbar-actions">
          <button className="btn btn-sm" onClick={() => setShowAiModal(true)}>
            <Cpu size={14} color="var(--world-accent)" />
            <span>IA {aiSettings.openrouterKey ? '(Conectada)' : '(Local)'}</span>
          </button>
          <button className="btn btn-sm" onClick={() => setShowAccountModal(true)}>
            <Users size={14} />
            <span>{user.displayName}</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {loading && !activeWorld ? (
          <div className="surface" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
            Despertando o Atlas de Mundos...
          </div>
        ) : (
          <>
            {activeTab === 'adventure' && activeWorld && (
              <AdventureView
                user={user}
                world={activeWorld}
                journey={activeJourney}
                characters={characters}
                presence={worldPresence}
                worldMessages={activeWorldMessages}
                party={activeParty}
                openParties={openParties}
                partyMessages={partyMessages}
                fightingBoss={fightingBoss}
                busyAction={busy}
                onToggleBoss={() => setFightingBoss((v) => !v)}
                onToggleMode={handleToggleMode}
                onChangeBiome={handleChangeBiome}
                onIdleKill={handleIdleKill}
                onCastSkill={handleCastSkill}
                onSendNarrativeAction={handleSendNarrativeAction}
                onQuickConnect={(charId) => handleConnect(charId, activeWorld.id)}
                onOpenHeroes={() => setActiveTab('heroes')}
                onOpenOkf={() => setOkfInspect({ title: activeWorld.title, bundle: activeWorld.okfBundle })}
                onSendWorldChat={async (text) => {
                  await apiRequest(`/api/worlds/${activeWorld.id}/messages`, {
                    method: 'POST',
                    user,
                    body: { text, characterName: activeJourney?.characterName || user.displayName }
                  });
                }}
                onCreateParty={async (name) => {
                  const res = await apiRequest<{ party: PartyDoc }>('/api/parties', {
                    method: 'POST',
                    user,
                    body: {
                      worldId: activeWorld.id,
                      name,
                      characterName: activeJourney?.characterName || user.displayName,
                      archetype: activeJourney?.characterArchetype || 'blade',
                      level: activeJourney?.level || 1,
                      visualBlueprint: activeJourney?.visualBlueprint || null
                    }
                  });
                  setParties((prev) => [res.party, ...prev.filter((p) => p.id !== res.party.id)]);
                  showToast(`Party "${res.party.name}" criada! Código: ${res.party.code}`);
                }}
                onJoinParty={async (partyIdOrCode, isCode) => {
                  const res = await apiRequest<{ party: PartyDoc }>('/api/parties/join', {
                    method: 'POST',
                    user,
                    body: {
                      ...(isCode ? { code: partyIdOrCode } : { partyId: partyIdOrCode }),
                      characterName: activeJourney?.characterName || user.displayName,
                      archetype: activeJourney?.characterArchetype || 'blade',
                      level: activeJourney?.level || 1,
                      visualBlueprint: activeJourney?.visualBlueprint || null
                    }
                  });
                  setParties((prev) => [res.party, ...prev.filter((p) => p.id !== res.party.id)]);
                  showToast(`Entrou no grupo "${res.party.name}"!`);
                }}
                onLeaveParty={async () => {
                  if (!activeParty) return;
                  await apiRequest(`/api/parties/${activeParty.id}/leave`, { method: 'POST', user, body: {} });
                  setParties((prev) => prev.filter((p) => p.id !== activeParty.id));
                }}
                onSendPartyChat={async (text) => {
                  if (!activeParty) return;
                  await apiRequest(`/api/parties/${activeParty.id}/message`, {
                    method: 'POST',
                    user,
                    body: { text, characterName: activeJourney?.characterName || user.displayName }
                  });
                }}
                onPartyVote={async (question, options, choice) => {
                  if (!activeParty) return;
                  const res = await apiRequest<{ party: PartyDoc }>(`/api/parties/${activeParty.id}/vote`, {
                    method: 'POST',
                    user,
                    body: { question, options, option: choice }
                  });
                  setParties((prev) => prev.map((p) => (p.id === res.party.id ? res.party : p)));
                }}
              />
            )}

            {activeTab === 'worlds' && (
              <WorldsAtlasView
                worlds={worlds}
                activeWorldId={activeWorld?.id || ''}
                busy={busy}
                onSelectWorld={(id) => {
                  setActiveWorldId(id);
                  setFightingBoss(false);
                  setActiveTab('adventure');
                }}
                onInspectOkf={(w) => setOkfInspect({ title: w.title, bundle: w.okfBundle })}
                onForkWorld={handleForkWorld}
                onSuggestWorlds={async (prompt) => {
                  const res = await apiRequest<{ suggestions: Array<{ title: string; genre: string; pitch: string; promptSeed: string }> }>('/api/ai/suggest', {
                    method: 'POST',
                    user,
                    aiSettings,
                    body: { kind: 'world', prompt }
                  });
                  return res.suggestions;
                }}
                onForgeWorld={handleForgeWorld}
              />
            )}

            {activeTab === 'heroes' && (
              <HeroesHallView
                characters={characters}
                worlds={worlds}
                activeWorldId={activeWorld?.id || ''}
                busy={busy}
                onInspectOkf={(c) => setOkfInspect({ title: c.name, bundle: c.okfBundle })}
                onCloneTemplate={handleCloneTemplate}
                onConnectToWorld={handleConnect}
                onSuggestCharacters={async (prompt) => {
                  const res = await apiRequest<{ suggestions: Array<{ name: string; title: string; archetype: string; pitch: string; promptSeed: string }> }>('/api/ai/suggest', {
                    method: 'POST',
                    user,
                    aiSettings,
                    body: { kind: 'character', prompt }
                  });
                  return res.suggestions;
                }}
                onForgeCharacter={handleForgeCharacter}
              />
            )}
          </>
        )}
      </main>

      {okfInspect && (
        <OkfInspectorModal
          title={okfInspect.title}
          bundle={okfInspect.bundle}
          onClose={() => setOkfInspect(null)}
        />
      )}

      {showAiModal && (
        <AiSettingsModal
          settings={aiSettings}
          onSave={(next) => {
            setAiSettings(next);
            saveAiSettings(next);
            showToast('Preferências de IA atualizadas nesta sessão.');
          }}
          onClose={() => setShowAiModal(false)}
        />
      )}

      {showAccountModal && (
        <AccountModal
          currentUser={user}
          onSelectUser={(next) => {
            saveLocalUser(next);
            setUser(next);
            showToast(`Jogando agora como ${next.displayName}`);
          }}
          onClose={() => setShowAccountModal(false)}
        />
      )}

      {toast && <div className="toast-banner" role="status">{toast}</div>}
    </div>
  );
}

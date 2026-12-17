import { useState } from 'react';
import {
  BookOpen,
  Copy,
  ImagePlus,
  Link2,
  Paperclip,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Wand2
} from 'lucide-react';
import type { CharacterDoc, WorldDoc } from '../types/game';
import { ProceduralPortrait } from './ProceduralPortrait';

interface CharSuggestion {
  name: string;
  title: string;
  archetype: string;
  pitch: string;
  promptSeed: string;
}

interface HeroesHallViewProps {
  characters: CharacterDoc[];
  worlds: WorldDoc[];
  activeWorldId: string;
  busy: boolean;
  onInspectOkf: (char: CharacterDoc) => void;
  onCloneTemplate: (templateId: string) => Promise<void>;
  onConnectToWorld: (characterId: string, worldId: string) => Promise<void>;
  onSuggestCharacters: (prompt: string) => Promise<CharSuggestion[]>;
  onForgeCharacter: (payload: {
    prompt: string;
    fileText: string;
    referenceUrl: string;
    images: string[];
  }) => Promise<void>;
}

export function HeroesHallView({
  characters,
  worlds,
  activeWorldId,
  busy,
  onInspectOkf,
  onCloneTemplate,
  onConnectToWorld,
  onSuggestCharacters,
  onForgeCharacter
}: HeroesHallViewProps) {
  const [prompt, setPrompt] = useState('');
  const [fileText, setFileText] = useState('');
  const [fileName, setFileName] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<CharSuggestion[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [targetWorldByHero, setTargetWorldByHero] = useState<Record<string, string>>({});

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 2);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev.slice(-1), reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleTextFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileText(reader.result.slice(0, 4000));
      }
    };
    reader.readAsText(file);
  };

  const handleSuggest = async () => {
    setSuggesting(true);
    try {
      const list = await onSuggestCharacters(prompt);
      setSuggestions(list);
    } finally {
      setSuggesting(false);
    }
  };

  const handleForgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onForgeCharacter({ prompt, fileText, referenceUrl, images });
    setPrompt('');
    setFileText('');
    setFileName('');
    setReferenceUrl('');
    setImages([]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Multimodal Character Forge */}
      <section className="surface" style={{ padding: 18 }}>
        <div className="section-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserPlus size={20} color="var(--world-accent)" /> Forja de Personagens (Orçamento de Poder Nv.1)
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Crie qualquer conceito em linguagem natural ou via referências. O Árbitro garante equilíbrio multiplayer (24 pontos base + 3 habilidades animadas em código).
            </p>
          </div>
          <button className="btn" disabled={suggesting || busy} onClick={handleSuggest}>
            <Sparkles size={15} color="var(--world-accent)" />
            {suggesting ? 'Gerando ideias...' : 'Sugerir Heróis com IA'}
          </button>
        </div>

        {suggestions.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10, marginBottom: 14 }}>
            {suggestions.map((s, idx) => (
              <div key={idx} className="surface-inner" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--world-accent)' }}>{s.name}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.title} · {s.archetype}</div>
                <div style={{ fontSize: '0.78rem', lineHeight: 1.4 }}>{s.pitch}</div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginTop: 'auto' }}
                  onClick={() => setPrompt(s.promptSeed)}
                >
                  Usar este conceito
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleForgeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <textarea
            className="textarea"
            placeholder="Descreva seu herói: origem, estilo de combate, arma, personalidade, referências visuais..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link2 size={15} color="var(--text-muted)" />
              <input
                className="input"
                type="url"
                placeholder="URL de referência..."
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
              />
            </div>

            <label className="btn" style={{ justifyContent: 'flex-start' }}>
              <Paperclip size={15} />
              <span>{fileName ? `Arquivo: ${fileName}` : 'Anexar Ficha (.md / .txt)'}</span>
              <input type="file" accept=".md,.txt,.json" hidden onChange={handleTextFileUpload} />
            </label>

            <label className="btn" style={{ justifyContent: 'flex-start' }}>
              <ImagePlus size={15} />
              <span>{images.length > 0 ? `${images.length} imagem(ns) anexada(s)` : 'Anexar Imagem de Referência'}</span>
              <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || (!prompt.trim() && !fileText && !referenceUrl && images.length === 0)}
            >
              <Wand2 size={15} /> {busy ? 'Forjando Herói...' : 'Forjar Personagem'}
            </button>
          </div>
        </form>
      </section>

      {/* Character Roster */}
      <section>
        <div className="section-header" style={{ marginBottom: 12 }}>
          <h2 style={{ fontSize: '1.15rem' }}>Salão de Heróis ({characters.length})</h2>
        </div>

        <div className="catalog-grid">
          {characters.map((c) => {
            const selectedWorld = targetWorldByHero[c.id] || activeWorldId || worlds[0]?.id || '';
            return (
              <article key={c.id} className="surface hero-card">
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <ProceduralPortrait portraitUrl={c.portraitUrl} blueprint={c.visualBlueprint} name={c.name} size={64} />
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '1.02rem' }}>{c.name}</h3>
                    <div style={{ fontSize: '0.78rem', color: 'var(--world-accent)' }}>
                      {c.title} · <span className="mono">{c.archetype}</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {c.isTemplate ? 'Arquétipo Inicial' : `Criado por ${c.ownerName}`}
                    </div>
                  </div>
                </div>

                {c.powerSealed && (
                  <div className="badge badge-crimson" style={{ borderRadius: 8, padding: '6px 10px', whiteSpace: 'normal' }}>
                    <ShieldAlert size={14} style={{ flexShrink: 0 }} />
                    <span>{c.sealNote}</span>
                  </div>
                )}

                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  {c.backstory}
                </p>

                <div className="stat-grid">
                  {Object.entries(c.baseStats).map(([k, v]) => (
                    <div key={k} className="stat-cell">
                      <div className="stat-label">{k}</div>
                      <div className="stat-val">{v}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(c.skills || []).map((sk) => (
                    <span key={sk.id} className="badge">{sk.name}</span>
                  ))}
                </div>

                <div className="surface-inner" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Conectar a um Mundo (Ritual de Sinergia)
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <select
                      className="select"
                      style={{ fontSize: '0.78rem', padding: '6px 8px' }}
                      value={selectedWorld}
                      onChange={(e) => setTargetWorldByHero((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    >
                      {worlds.map((w) => (
                        <option key={w.id} value={w.id}>{w.title}</option>
                      ))}
                    </select>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={busy || !selectedWorld}
                      onClick={() => onConnectToWorld(c.id, selectedWorld)}
                    >
                      Conectar
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  {c.isTemplate && (
                    <button className="btn btn-sm" style={{ flex: 1 }} disabled={busy} onClick={() => onCloneTemplate(c.id)}>
                      <Copy size={13} /> Clonar Ficha
                    </button>
                  )}
                  <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => onInspectOkf(c)}>
                    <BookOpen size={13} /> Ver OKF
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

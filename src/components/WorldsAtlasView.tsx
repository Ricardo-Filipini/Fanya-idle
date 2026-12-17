import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  GitFork,
  ImagePlus,
  Link2,
  Paperclip,
  RotateCcw,
  Send,
  Sparkles,
  Wand2
} from 'lucide-react';
import type { ForgeMessage, OkfBundle, WorldDoc } from '../types/game';

interface WorldSuggestion {
  title: string;
  genre: string;
  pitch: string;
  promptSeed: string;
}

export interface WorldDraft {
  title: string;
  genre: string;
  summary: string;
  rules: WorldDoc['rules'];
  biomes: WorldDoc['biomes'];
  factions: WorldDoc['factions'];
  boss: WorldDoc['boss'];
  visualTheme: WorldDoc['visualTheme'];
}

interface WorldsAtlasViewProps {
  worlds: WorldDoc[];
  activeWorldId: string;
  busy: boolean;
  onSelectWorld: (worldId: string) => void;
  onInspectOkf: (world: WorldDoc) => void;
  onForkWorld: (worldId: string, twist: string) => Promise<void>;
  onSuggestWorlds: (prompt: string) => Promise<WorldSuggestion[]>;
  onDraftWorld: (payload: {
    messages: ForgeMessage[];
    currentDraft: WorldDraft | null;
    fileText: string;
    referenceUrl: string;
    images: string[];
  }) => Promise<{ draft: WorldDraft; assistantReply: string; okfPreview?: OkfBundle }>;
  onCommitWorldDraft: (draft: WorldDraft) => Promise<void>;
}

export function WorldsAtlasView({
  worlds,
  activeWorldId,
  busy,
  onSelectWorld,
  onInspectOkf,
  onForkWorld,
  onSuggestWorlds,
  onDraftWorld,
  onCommitWorldDraft
}: WorldsAtlasViewProps) {
  const [prompt, setPrompt] = useState('');
  const [fileText, setFileText] = useState('');
  const [fileName, setFileName] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<WorldSuggestion[]>([]);
  const [suggesting, setSuggesting] = useState(false);

  const [messages, setMessages] = useState<ForgeMessage[]>([
    {
      role: 'assistant',
      text: 'Descreva o mundo que você imagina. Você pode conversar comigo em várias rodadas para refinar clima, facções, regras e visual antes de consolidá-lo no Atlas!'
    }
  ]);
  const [currentDraft, setCurrentDraft] = useState<WorldDraft | null>(null);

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
      const list = await onSuggestWorlds(prompt);
      setSuggestions(list);
    } finally {
      setSuggesting(false);
    }
  };

  const handleSendDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text && !fileText && !referenceUrl && images.length === 0) return;

    const nextMessages: ForgeMessage[] = [...messages, { role: 'user', text: text || 'Analisar referências anexadas.' }];
    setMessages(nextMessages);
    setPrompt('');

    try {
      const res = await onDraftWorld({
        messages: nextMessages,
        currentDraft,
        fileText,
        referenceUrl,
        images
      });
      setCurrentDraft(res.draft);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.assistantReply }]);
    } catch {
      // handled by parent toast
    }
  };

  const handleCommit = async () => {
    if (!currentDraft) return;
    await onCommitWorldDraft(currentDraft);
    setCurrentDraft(null);
    setFileText('');
    setFileName('');
    setReferenceUrl('');
    setImages([]);
    setMessages([
      {
        role: 'assistant',
        text: 'Mundo consolidado no Atlas OKF! Quer começar outro conceito?'
      }
    ]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Conversational Multimodal World Studio */}
      <section className="surface" style={{ padding: 18 }}>
        <div className="section-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Wand2 size={20} color="var(--world-accent)" /> Estúdio Conversacional de Mundos (OKF v0.3)
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Converse, refine detalhes ao vivo e anexe imagens, lore (.md/.txt) ou URLs antes de consolidar no Atlas.
            </p>
          </div>
          <button className="btn" disabled={suggesting || busy} onClick={handleSuggest}>
            <Sparkles size={15} color="var(--world-accent)" />
            {suggesting ? 'Pensando ideias...' : 'Sugerir Mundos com IA'}
          </button>
        </div>

        {suggestions.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10, marginBottom: 14 }}>
            {suggestions.map((s, idx) => (
              <div key={idx} className="surface-inner" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--world-accent)' }}>{s.title}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.genre}</div>
                <div style={{ fontSize: '0.78rem', lineHeight: 1.4 }}>{s.pitch}</div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginTop: 'auto' }}
                  onClick={() => setPrompt(s.promptSeed)}
                >
                  Usar esta semente
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="forge-studio">
          {/* Left: Iterative Chat + Multimodal Inputs */}
          <form onSubmit={handleSendDraft} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="chat-thread">
              {messages.map((m, idx) => (
                <div key={idx} className={`chat-bubble ${m.role}`}>
                  {m.text}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder={
                  currentDraft
                    ? 'Peça um ajuste (ex.: "deixa o clima mais sombrio e muda a segunda facção para alquimistas")...'
                    : 'Descreva o mundo inicial (tema, atmosfera, regras, facções, monstros)...'
                }
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || (!prompt.trim() && !fileText && !referenceUrl && images.length === 0)}
              >
                <Send size={15} /> {busy ? '...' : currentDraft ? 'Refinar' : 'Esboçar'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Link2 size={14} color="var(--text-muted)" />
                <input
                  className="input"
                  style={{ padding: '6px 9px', fontSize: '0.78rem' }}
                  type="url"
                  placeholder="URL de referência..."
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                />
              </div>

              <label className="btn btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Paperclip size={14} />
                <span>{fileName ? fileName.slice(0, 18) : 'Anexar Lore (.md/.txt)'}</span>
                <input type="file" accept=".md,.txt,.json" hidden onChange={handleTextFileUpload} />
              </label>

              <label className="btn btn-sm" style={{ justifyContent: 'flex-start' }}>
                <ImagePlus size={14} />
                <span>{images.length > 0 ? `${images.length} img(s)` : 'Anexar Imagem'}</span>
                <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
              </label>
            </div>
          </form>

          {/* Right: Live World Draft Preview */}
          <div className="surface-inner" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {currentDraft ? (
              <>
                <div
                  className="world-banner"
                  style={{
                    height: 92,
                    background: `linear-gradient(160deg, ${currentDraft.visualTheme?.skyTop || '#111'} 0%, ${currentDraft.visualTheme?.skyBottom || '#2b2024'} 60%, ${currentDraft.visualTheme?.groundColor || '#1b1515'} 100%)`
                  }}
                >
                  <div>
                    <span className="badge badge-accent">{currentDraft.genre}</span>
                    <h3 style={{ fontSize: '1rem', marginTop: 4 }}>{currentDraft.title}</h3>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  {currentDraft.summary}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <span className="badge">Horizonte: {currentDraft.visualTheme?.horizonStyle}</span>
                  <span className="badge">Clima: {currentDraft.visualTheme?.weather}</span>
                  <span className="badge">Chefe: {currentDraft.boss?.name}</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  <strong>Facções:</strong> {(currentDraft.factions || []).map((f) => f.name).join(' vs. ')}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button className="btn btn-sm" onClick={() => setCurrentDraft(null)}>
                    <RotateCcw size={13} /> Descartar
                  </button>
                  <button className="btn btn-sm btn-verdigris" style={{ flex: 1 }} disabled={busy} onClick={handleCommit}>
                    <CheckCircle2 size={14} /> Consolidar no Atlas OKF
                  </button>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '24px 8px', textAlign: 'center' }}>
                Envie sua primeira ideia no chat ao lado para gerar o preview ao vivo do mundo, regras, biomas e paleta visual.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Worlds Catalog */}
      <section>
        <div className="section-header" style={{ marginBottom: 12 }}>
          <h2 style={{ fontSize: '1.15rem' }}>Atlas de Mundos ({worlds.length})</h2>
        </div>

        <div className="catalog-grid">
          {worlds.map((w) => {
            const isSelected = w.id === activeWorldId;
            return (
              <article key={w.id} className="surface world-card">
                <div
                  className="world-banner"
                  style={{
                    background: w.portraitUrl
                      ? `linear-gradient(180deg, transparent 20%, rgba(15,17,20,0.92)), url(${w.portraitUrl}) center/cover`
                      : `linear-gradient(160deg, ${w.visualTheme?.skyTop || '#111'} 0%, ${w.visualTheme?.skyBottom || '#2b2024'} 60%, ${w.visualTheme?.groundColor || '#1b1515'} 100%)`
                  }}
                >
                  <div style={{ position: 'relative', zIndex: 1, width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span className="badge badge-accent">{w.genre}</span>
                      <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-parchment)' }}>
                        {w.okfBundle?.concepts?.length || 0} conceitos OKF
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.06rem' }}>{w.title}</h3>
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {w.summary}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <span className="badge">Clima: {w.visualTheme?.weather}</span>
                  <span className="badge">Chefe: {w.boss?.name}</span>
                  {w.forkedFrom && <span className="badge badge-verdigris">Remix de {w.forkedFrom.title}</span>}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
                  <button
                    className={`btn btn-sm ${isSelected ? 'btn-verdigris' : 'btn-primary'}`}
                    style={{ flex: 1 }}
                    onClick={() => onSelectWorld(w.id)}
                  >
                    <Compass size={14} /> {isSelected ? 'Mundo Ativo' : 'Entrar'}
                  </button>
                  <button
                    className="btn btn-sm"
                    disabled={busy}
                    title="Criar linha temporal alternativa (Remix)"
                    onClick={() => {
                      const twist = window.prompt(`Opcional: qual mudança altera a história de "${w.title}"?`, '');
                      if (twist !== null) onForkWorld(w.id, twist);
                    }}
                  >
                    <GitFork size={14} /> Remix
                  </button>
                  <button className="btn btn-sm" onClick={() => onInspectOkf(w)}>
                    <BookOpen size={14} /> OKF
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

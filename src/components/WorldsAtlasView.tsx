import { useState } from 'react';
import {
  BookOpen,
  Compass,
  GitFork,
  ImagePlus,
  Link2,
  Paperclip,
  Sparkles,
  Wand2
} from 'lucide-react';
import type { WorldDoc } from '../types/game';

interface WorldSuggestion {
  title: string;
  genre: string;
  pitch: string;
  promptSeed: string;
}

interface WorldsAtlasViewProps {
  worlds: WorldDoc[];
  activeWorldId: string;
  busy: boolean;
  onSelectWorld: (worldId: string) => void;
  onInspectOkf: (world: WorldDoc) => void;
  onForkWorld: (worldId: string, twist: string) => Promise<void>;
  onSuggestWorlds: (prompt: string) => Promise<WorldSuggestion[]>;
  onForgeWorld: (payload: {
    prompt: string;
    fileText: string;
    referenceUrl: string;
    images: string[];
  }) => Promise<void>;
}

export function WorldsAtlasView({
  worlds,
  activeWorldId,
  busy,
  onSelectWorld,
  onInspectOkf,
  onForkWorld,
  onSuggestWorlds,
  onForgeWorld
}: WorldsAtlasViewProps) {
  const [prompt, setPrompt] = useState('');
  const [fileText, setFileText] = useState('');
  const [fileName, setFileName] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<WorldSuggestion[]>([]);
  const [suggesting, setSuggesting] = useState(false);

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

  const handleForgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onForgeWorld({ prompt, fileText, referenceUrl, images });
    setPrompt('');
    setFileText('');
    setFileName('');
    setReferenceUrl('');
    setImages([]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Multimodal World Forge */}
      <section className="surface" style={{ padding: 18 }}>
        <div className="section-header" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Wand2 size={20} color="var(--world-accent)" /> Forja Multimodal de Mundos (OKF v0.3)
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Converse em linguagem natural, anexe imagens, arquivos de lore (.md/.txt) ou cole URLs de referência para criar um mundo vivo com biomas, regras, monstros e visual procedural.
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

        <form onSubmit={handleForgeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <textarea
            className="textarea"
            placeholder="Descreva seu mundo: estética, leis de magia/tecnologia, atmosfera, facções, monstros e o Chefe de Mundo..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link2 size={15} color="var(--text-muted)" />
              <input
                className="input"
                type="url"
                placeholder="URL de referência (wiki, lore, artigo)..."
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
              />
            </div>

            <label className="btn" style={{ justifyContent: 'flex-start' }}>
              <Paperclip size={15} />
              <span>{fileName ? `Arquivo: ${fileName}` : 'Anexar Lore (.md / .txt)'}</span>
              <input type="file" accept=".md,.txt,.json" hidden onChange={handleTextFileUpload} />
            </label>

            <label className="btn" style={{ justifyContent: 'flex-start' }}>
              <ImagePlus size={15} />
              <span>{images.length > 0 ? `${images.length} imagem(ns) anexada(s)` : 'Anexar Referência Visual'}</span>
              <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || (!prompt.trim() && !fileText && !referenceUrl && images.length === 0)}
            >
              <Wand2 size={15} /> {busy ? 'Forjando Mundo em OKF...' : 'Forjar Mundo Agora'}
            </button>
          </div>
        </form>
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

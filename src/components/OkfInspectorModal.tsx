import { useState } from 'react';
import { BookOpen, Copy, Check, Download, X } from 'lucide-react';
import type { OkfBundle } from '../types/game';

interface OkfInspectorModalProps {
  title: string;
  bundle: OkfBundle;
  onClose: () => void;
}

export function OkfInspectorModal({ title, bundle, onClose }: OkfInspectorModalProps) {
  const [selectedTab, setSelectedTab] = useState<'index' | 'log' | string>('index');
  const [copied, setCopied] = useState(false);

  const activeContent =
    selectedTab === 'index'
      ? bundle.indexMd
      : selectedTab === 'log'
        ? bundle.logMd
        : bundle.concepts.find((c) => c.id === selectedTab)?.rawMarkdown || '';

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const triggerDownload = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fanya-okf';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="surface modal-panel modal-panel-wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={20} color="var(--world-accent)" />
            <div>
              <h2 style={{ fontSize: '1.1rem' }}>Inspetor OKF v{bundle.specVersion || '0.3'} — {title}</h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Conhecimento vivo em Markdown + YAML frontmatter ({bundle.concepts.length} conceitos vinculados)
              </div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar inspetor">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            className={`btn btn-sm ${selectedTab === 'index' ? 'btn-primary' : ''}`}
            onClick={() => setSelectedTab('index')}
          >
            index.md
          </button>
          <button
            className={`btn btn-sm ${selectedTab === 'log' ? 'btn-primary' : ''}`}
            onClick={() => setSelectedTab('log')}
          >
            log.md (Cânone)
          </button>
          {bundle.concepts.map((c) => (
            <button
              key={c.id}
              className={`btn btn-sm ${selectedTab === c.id ? 'btn-primary' : ''}`}
              onClick={() => setSelectedTab(c.id)}
            >
              [{c.type}] {c.title.slice(0, 22)}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-sm"
            onClick={() => triggerDownload(`${slug}-index.md`, bundle.indexMd, 'text/markdown;charset=utf-8')}
          >
            <Download size={14} /> Baixar index.md
          </button>
          <button
            className="btn btn-sm"
            onClick={() => triggerDownload(`${slug}-okf.json`, JSON.stringify(bundle, null, 2), 'application/json')}
          >
            <Download size={14} /> Baixar OKF (.json)
          </button>
          <button className="btn btn-sm btn-primary" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copiado!' : 'Copiar Markdown'}
          </button>
        </div>

        <pre className="okf-code" style={{ maxHeight: 420, overflowY: 'auto' }}>{activeContent}</pre>
      </div>
    </div>
  );
}

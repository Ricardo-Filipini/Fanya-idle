import { useState } from 'react';
import { Cpu, Sparkles, X, Image as ImageIcon } from 'lucide-react';
import type { AiSettings } from '../types/game';

interface AiSettingsModalProps {
  settings: AiSettings;
  onSave: (next: AiSettings) => void;
  onClose: () => void;
}

const LLM_OPTIONS = [
  { id: 'meta/muse-ember-1.1:free', label: 'Meta Muse Ember 1.1 (:free) — Visão + Tools (1M ctx)' },
  { id: 'z-ai/glm-5.3:free', label: 'Z.ai GLM 5.3 (:free) — Raciocínio & OKF (1M ctx)' },
  { id: 'nvidia/nemotron-3.5-super-vl:free', label: 'NVIDIA Nemotron 3.5 Super VL (:free) — Visão + Tools' },
  { id: 'google/gemma-4-31b-it:free', label: 'Google Gemma 4 31B (:free) — Multimodal' },
  { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'NVIDIA Nemotron 3 Ultra 550B (:free)' },
  { id: 'openrouter/free', label: 'OpenRouter Auto-Router (:free) — Fallback Automático' }
];

const DECISION_OPTIONS = [
  { id: 'perplexity/pplx-decider-v1.3:free', label: 'Perplexity Decider V1.3 (:free) — Julgamentos & Sinergia' },
  { id: 'perplexity/pplx-decider-flash-v1.3:free', label: 'Perplexity Decider Flash V1.3 (:free) — Ultra Rápido' },
  { id: 'typesafe/jev-1.14', label: 'TypeSafe Jev 1.14 — System One ($0.042/1M input)' },
  { id: 'microsoft/microsoft-decision-1', label: 'Microsoft Decision 1 — Classificação & Guardrails' }
];

export function AiSettingsModal({ settings, onSave, onClose }: AiSettingsModalProps) {
  const [draft, setDraft] = useState<AiSettings>(settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="surface modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Cpu size={20} color="var(--world-accent)" />
            <div>
              <h2 style={{ fontSize: '1.1rem' }}>Motores de IA &amp; OpenRouter</h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Suas chaves ficam apenas na sessão do navegador (não são salvas no banco).
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="surface-inner" style={{ padding: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Sem chave configurada, o protótipo usa o <strong style={{ color: 'var(--text-parchment)' }}>Simulador Procedural Local</strong> para que você valide todo o jogo instantaneamente. Ao informar uma chave gratuita do OpenRouter, a Forja, Sinergias e Decision Models passam a rodar em tempo real pela API.
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem' }}>
          <span>OpenRouter API Key (Opcional — BYOK de sessão)</span>
          <input
            type="password"
            className="input mono"
            placeholder="sk-or-v1-..."
            value={draft.openrouterKey}
            onChange={(e) => setDraft({ ...draft, openrouterKey: e.target.value })}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} color="var(--world-accent)" /> Modelo LLM Preferido (com fallback :free)
          </span>
          <select
            className="select"
            value={draft.openrouterModel}
            onChange={(e) => setDraft({ ...draft, openrouterModel: e.target.value })}
          >
            {LLM_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.84rem' }}>
          <span>Modelo de Decisão (Decisions API — Jev / Microsoft / Decider)</span>
          <select
            className="select"
            value={draft.decisionModel}
            onChange={(e) => setDraft({ ...draft, decisionModel: e.target.value })}
          >
            {DECISION_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>

        <div className="surface-inner" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
            <ImageIcon size={15} color="var(--world-accent)" /> Geração de Retratos/Capas (Cloudflare Workers AI — Opcional)
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Conta gratuita Cloudflare dá 10.000 Neurons/dia (~230 imagens/dia em FLUX.1 schnell). Se vazio, o Fanya gera retratos vetoriais procedurais automaticamente.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              type="text"
              className="input mono"
              placeholder="Cloudflare Account ID"
              value={draft.cfAccountId}
              onChange={(e) => setDraft({ ...draft, cfAccountId: e.target.value })}
            />
            <input
              type="password"
              className="input mono"
              placeholder="Cloudflare API Token"
              value={draft.cfApiToken}
              onChange={(e) => setDraft({ ...draft, cfApiToken: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary">Salvar Preferências</button>
        </div>
      </form>
    </div>
  );
}

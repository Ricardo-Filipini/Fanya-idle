import { useState } from 'react';
import { Users, X, ShieldCheck } from 'lucide-react';
import { PRESET_PERSONAS } from '../api/client';
import type { UserProfile } from '../types/game';

interface AccountModalProps {
  currentUser: UserProfile;
  onSelectUser: (user: UserProfile) => void;
  onClose: () => void;
}

export function AccountModal({ currentUser, onSelectUser, onClose }: AccountModalProps) {
  const [customName, setCustomName] = useState(currentUser.displayName);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customName.trim();
    if (!cleaned) return;
    const slug = cleaned.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'player';
    onSelectUser({
      uid: `local-${slug}`,
      displayName: cleaned,
      avatarSeed: slug
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="surface modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={20} color="var(--world-accent)" />
            <div>
              <h2 style={{ fontSize: '1.1rem' }}>Identidade &amp; Teste Multiplayer Local</h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Alterne entre jogadores para testar Party Co-op e presença em tempo real entre abas.
              </div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="surface-inner" style={{ padding: 12, display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <ShieldCheck size={18} color="var(--verdigris)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            Este ambiente está rodando em modo de <strong style={{ color: 'var(--text-parchment)' }}>validação local</strong>. Quando você publicar na nuvem, o botão entra diretamente com sua <strong style={{ color: 'var(--text-parchment)' }}>Conta Google</strong> real.
          </div>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Perfis Rápidos para Teste Co-op</div>
          {PRESET_PERSONAS.map((p) => {
            const active = p.uid === currentUser.uid;
            return (
              <button
                key={p.uid}
                className="btn"
                style={{
                  justifyContent: 'space-between',
                  borderColor: active ? 'var(--world-accent)' : undefined,
                  background: active ? 'rgba(212, 163, 89, 0.12)' : undefined
                }}
                onClick={() => {
                  onSelectUser(p);
                  onClose();
                }}
              >
                <span>{p.displayName}</span>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {active ? 'Ativo agora' : 'Trocar para este jogador'}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCustomSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Ou entre com um nome personalizado
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Seu nome de jogador..."
              maxLength={40}
            />
            <button type="submit" className="btn btn-primary">Usar Nome</button>
          </div>
        </form>
      </div>
    </div>
  );
}

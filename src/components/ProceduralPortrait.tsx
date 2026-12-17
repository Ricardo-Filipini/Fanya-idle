import type { VisualBlueprint } from '../types/game';

interface ProceduralPortraitProps {
  portraitUrl?: string | null;
  blueprint?: VisualBlueprint;
  name: string;
  size?: number;
}

export function ProceduralPortrait({ portraitUrl, blueprint, name, size = 64 }: ProceduralPortraitProps) {
  if (portraitUrl && portraitUrl.startsWith('data:image/')) {
    return (
      <img
        src={portraitUrl}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: 10,
          objectFit: 'cover',
          border: '1px solid rgba(242, 234, 220, 0.2)',
          flexShrink: 0
        }}
      />
    );
  }

  const primary = blueprint?.primaryColor || '#262b35';
  const secondary = blueprint?.secondaryColor || '#485466';
  const accent = blueprint?.accentColor || '#d4a359';
  const arch = blueprint?.archetype || 'blade';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-label={name}
      style={{
        borderRadius: 10,
        border: '1px solid rgba(242, 234, 220, 0.18)',
        background: `radial-gradient(circle at 50% 25%, ${secondary} 0%, ${primary} 72%, #0e1013 100%)`,
        flexShrink: 0
      }}
    >
      <circle cx="32" cy="30" r="24" fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.35" />
      {/* Shoulders & Cloak */}
      <path d="M12 60 C14 42, 50 42, 52 60 Z" fill={secondary} stroke={accent} strokeWidth="1.3" strokeOpacity="0.6" />
      {/* Head / Helm */}
      <circle cx="32" cy="27" r="11" fill={primary} stroke={accent} strokeWidth="1.6" />
      {/* Eyes / Visor */}
      <rect x="25" y="25" width="14" height="3" rx="1.5" fill={accent} />
      {/* Archetype Signature Crest */}
      {arch === 'arcanist' && (
        <polygon points="32,8 39,17 25,17" fill="none" stroke={accent} strokeWidth="1.6" />
      )}
      {arch === 'warden' && (
        <path d="M23 14 L32 10 L41 14" fill="none" stroke={accent} strokeWidth="2.2" />
      )}
      {arch === 'blade' && (
        <line x1="46" y1="12" x2="18" y2="52" stroke="#e9e1d2" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {arch === 'ranger' && (
        <path d="M20 24 Q32 9 44 24" fill="none" stroke={accent} strokeWidth="2" />
      )}
      {arch === 'techsmith' && (
        <circle cx="43" cy="22" r="4" fill={accent} fillOpacity="0.85" />
      )}
    </svg>
  );
}

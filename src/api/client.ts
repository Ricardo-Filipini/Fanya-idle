import type { AiSettings, UserProfile } from '../types/game';

const USER_STORAGE_KEY = 'fanya_local_user_v1';
const AI_STORAGE_KEY = 'fanya_ai_settings_v1';

export const PRESET_PERSONAS: UserProfile[] = [
  { uid: 'ricardo-local', displayName: 'Ricardo (Explorador)', avatarSeed: 'ricardo-local' },
  { uid: 'aria-coop-2', displayName: 'Aria (Co-op 2)', avatarSeed: 'aria-coop-2' },
  { uid: 'dante-coop-3', displayName: 'Dante (Co-op 3)', avatarSeed: 'dante-coop-3' }
];

export const DEFAULT_AI_SETTINGS: AiSettings = {
  openrouterKey: '',
  openrouterModel: 'meta/muse-ember-1.1:free',
  decisionModel: 'perplexity/pplx-decider-v1.3:free',
  cfAccountId: '',
  cfApiToken: ''
};

export function loadLocalUser(): UserProfile {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY) || localStorage.getItem(USER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.uid && parsed?.displayName) return parsed;
    }
  } catch {
    // ignore
  }
  return PRESET_PERSONAS[0];
}

export function saveLocalUser(user: UserProfile) {
  try {
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export function loadAiSettings(): AiSettings {
  try {
    const raw = sessionStorage.getItem(AI_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_AI_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_AI_SETTINGS };
}

export function saveAiSettings(settings: AiSettings) {
  try {
    sessionStorage.setItem(AI_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    user: UserProfile;
    aiSettings?: AiSettings;
  }
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-fanya-user': btoa(unescape(encodeURIComponent(JSON.stringify(options.user))))
  };

  if (options.aiSettings) {
    if (options.aiSettings.openrouterKey) {
      headers['x-openrouter-key'] = options.aiSettings.openrouterKey.trim();
    }
    if (options.aiSettings.openrouterModel) {
      headers['x-openrouter-model'] = options.aiSettings.openrouterModel;
    }
    if (options.aiSettings.decisionModel) {
      headers['x-decision-model'] = options.aiSettings.decisionModel;
    }
    if (options.aiSettings.cfAccountId) {
      headers['x-cf-account-id'] = options.aiSettings.cfAccountId.trim();
    }
    if (options.aiSettings.cfApiToken) {
      headers['x-cf-api-token'] = options.aiSettings.cfApiToken.trim();
    }
  }

  const resp = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data?.error || `Erro HTTP ${resp.status}`);
  }
  return data as T;
}

export function connectEventStream(
  user: UserProfile,
  worldId: string,
  handlers: Record<string, (payload: unknown) => void>
) {
  const params = new URLSearchParams({
    uid: user.uid,
    name: user.displayName,
    worldId
  });
  const es = new EventSource(`/api/events?${params.toString()}`);

  for (const [eventName, fn] of Object.entries(handlers)) {
    es.addEventListener(eventName, (ev) => {
      try {
        const parsed = JSON.parse((ev as MessageEvent).data);
        fn(parsed);
      } catch {
        // ignore parse errors
      }
    });
  }

  return () => es.close();
}

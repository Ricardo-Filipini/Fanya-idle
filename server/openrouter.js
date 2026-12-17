export const FREE_TEXT_MODELS = [
  'meta/muse-ember-1.1:free',
  'z-ai/glm-5.3:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'google/gemma-4-31b-it:free',
  'openrouter/free'
];

export const FREE_VISION_MODELS = [
  'meta/muse-ember-1.1:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
  'openrouter/free'
];

export const DECISION_MODELS = [
  'perplexity/pplx-decider-v1.3:free',
  'perplexity/pplx-decider-flash-v1.3:free',
  'typesafe/jev-1.14',
  'microsoft/microsoft-decision-1'
];

export function extractAiConfig(req) {
  const apiKey = String(req.headers['x-openrouter-key'] || process.env.OPENROUTER_API_KEY || '').trim();
  const preferredModel = String(req.headers['x-openrouter-model'] || '').trim();
  const decisionModel = String(req.headers['x-decision-model'] || 'perplexity/pplx-decider-v1.3:free').trim();
  const cfAccountId = String(req.headers['x-cf-account-id'] || '').trim();
  const cfApiToken = String(req.headers['x-cf-api-token'] || '').trim();

  return {
    apiKey,
    preferredModel,
    decisionModel: decisionModel || 'perplexity/pplx-decider-v1.3:free',
    cfAccountId,
    cfApiToken
  };
}

function extractJsonFromText(text) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function callOpenRouterJson({
  systemPrompt,
  userPrompt,
  images = [],
  aiConfig,
  requireVision = false,
  temperature = 0.75
}) {
  if (!aiConfig?.apiKey) {
    return { ok: false, reason: 'NO_API_KEY', data: null, modelUsed: 'local-procedural' };
  }

  const baseChain = requireVision && images.length > 0 ? FREE_VISION_MODELS : FREE_TEXT_MODELS;
  const candidates = [];
  if (aiConfig.preferredModel) candidates.push(aiConfig.preferredModel);
  for (const m of baseChain) {
    if (!candidates.includes(m)) candidates.push(m);
  }

  const validImages = (images || [])
    .filter((img) => typeof img === 'string' && img.startsWith('data:image/'))
    .slice(0, 3);

  const userContent = validImages.length > 0
    ? [
        { type: 'text', text: userPrompt },
        ...validImages.map((url) => ({ type: 'image_url', image_url: { url } }))
      ]
    : userPrompt;

  for (const model of candidates) {
    try {
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(22000),
        headers: {
          Authorization: `Bearer ${aiConfig.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://fanya.local',
          'X-Title': 'Fanya Living RPG'
        },
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: 2400,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent }
          ]
        })
      });

      if (!resp.ok) {
        continue;
      }
      const payload = await resp.json();
      const rawText = payload?.choices?.[0]?.message?.content;
      const parsed = extractJsonFromText(rawText);
      if (parsed) {
        return {
          ok: true,
          data: parsed,
          modelUsed: payload?.model || model
        };
      }
    } catch {
      // Try next free model in cascade
    }
  }

  return { ok: false, reason: 'UPSTREAM_FALLBACK', data: null, modelUsed: 'local-procedural' };
}

export async function callDecisionModel({ state, questions, aiConfig, localFallbackFn }) {
  const startedAt = Date.now();
  if (!aiConfig?.apiKey) {
    return {
      source: 'local-decider',
      modelUsed: `${aiConfig?.decisionModel || 'perplexity/pplx-decider-v1.3:free'} (simulador local)`,
      latencyMs: Date.now() - startedAt,
      answers: localFallbackFn()
    };
  }

  const preferred = aiConfig.decisionModel || 'perplexity/pplx-decider-v1.3:free';
  const candidates = [preferred];
  if (preferred !== 'perplexity/pplx-decider-flash-v1.3:free') {
    candidates.push('perplexity/pplx-decider-flash-v1.3:free');
  }

  for (const model of candidates) {
    try {
      const resp = await fetch('https://openrouter.ai/api/v1/decisions', {
        method: 'POST',
        signal: AbortSignal.timeout(9000),
        headers: {
          Authorization: `Bearer ${aiConfig.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://fanya.local',
          'X-Title': 'Fanya Decision Engine'
        },
        body: JSON.stringify({ model, state, questions })
      });

      if (!resp.ok) continue;
      const json = await resp.json();
      if (json && json.answers) {
        const normalized = {};
        for (const [k, ans] of Object.entries(json.answers)) {
          normalized[k] = {
            type: ans?.type || questions[k]?.type,
            noul: typeof ans?.noul === 'number' ? ans.noul : undefined,
            choice: ans?.choice ?? ans?.value ?? ans?.winning_key,
            score: typeof ans?.score === 'number' ? ans.score : (typeof ans?.value === 'number' ? ans.value : undefined),
            probabilities: ans?.probabilities || null
          };
        }
        return {
          source: 'openrouter-decisions',
          modelUsed: json.model || model,
          latencyMs: Date.now() - startedAt,
          answers: normalized
        };
      }
    } catch {
      // Fallback to next decision model or local engine
    }
  }

  return {
    source: 'local-decider',
    modelUsed: `${preferred} (fallback local)`,
    latencyMs: Date.now() - startedAt,
    answers: localFallbackFn()
  };
}

export async function generateCloudflareImage({ prompt, aiConfig }) {
  if (!aiConfig?.cfAccountId || !aiConfig?.cfApiToken || !prompt) {
    return null;
  }
  try {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(aiConfig.cfAccountId)}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: `Bearer ${aiConfig.cfApiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: `${prompt}, painterly dark fantasy tabletop RPG illustration, rich lighting, no text`,
        num_steps: 4
      })
    });
    if (!resp.ok) return null;
    const contentType = resp.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await resp.json();
      const b64 = json?.result?.image;
      if (typeof b64 === 'string' && b64.length > 100) {
        return `data:image/jpeg;base64,${b64}`;
      }
      return null;
    }
    const buf = Buffer.from(await resp.arrayBuffer());
    return `data:image/png;base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

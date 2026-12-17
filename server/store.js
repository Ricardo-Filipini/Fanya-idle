import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'fanya-db.json');

const EMPTY_DB = () => ({
  users: {},
  worlds: {},
  characters: {},
  journeys: {},
  parties: {},
  worldPresence: {},
  worldMessages: [],
  partyMessages: []
});

let dbState = null;
let writeQueue = Promise.resolve();
const subscribers = new Set();

export function createId(prefix = 'id') {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

export async function loadStore() {
  if (dbState) return dbState;
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    dbState = {
      ...EMPTY_DB(),
      ...parsed,
      worldMessages: Array.isArray(parsed.worldMessages) ? parsed.worldMessages : [],
      partyMessages: Array.isArray(parsed.partyMessages) ? parsed.partyMessages : []
    };
  } catch {
    dbState = EMPTY_DB();
    await persistStore();
  }
  return dbState;
}

export function getStoreSync() {
  if (!dbState) {
    throw new Error('Store has not been initialized yet');
  }
  return dbState;
}

export async function persistStore() {
  if (!dbState) return;
  const payload = JSON.stringify(dbState, null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpFile, payload, 'utf8');
    await fs.rename(tmpFile, DB_FILE);
  });
  return writeQueue;
}

export function sanitizeUid(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 48);
  return cleaned.length >= 2 ? cleaned : 'ricardo-local';
}

export function sanitizeDisplayName(raw) {
  const cleaned = String(raw || '').trim().slice(0, 48);
  return cleaned || 'Aventureiro Local';
}

export function verifyLocalUser(req) {
  const headerRaw = req.headers['x-fanya-user'];
  if (typeof headerRaw === 'string' && headerRaw.trim()) {
    try {
      const decoded = headerRaw.trim().startsWith('{')
        ? JSON.parse(headerRaw)
        : JSON.parse(Buffer.from(headerRaw, 'base64').toString('utf8'));
      return {
        uid: sanitizeUid(decoded.uid),
        displayName: sanitizeDisplayName(decoded.displayName),
        avatarSeed: String(decoded.avatarSeed || decoded.uid || 'fanya').slice(0, 32)
      };
    } catch {
      // Fallback to query or default
    }
  }
  if (req.query && typeof req.query.uid === 'string' && req.query.uid.trim()) {
    return {
      uid: sanitizeUid(req.query.uid),
      displayName: sanitizeDisplayName(req.query.name || 'Aventureiro'),
      avatarSeed: sanitizeUid(req.query.uid)
    };
  }
  return {
    uid: 'ricardo-local',
    displayName: 'Ricardo (Explorador)',
    avatarSeed: 'ricardo-local'
  };
}

export function subscribeEvents(req, res, { uid, worldId }) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const client = {
    uid,
    worldId: worldId || '',
    res
  };
  subscribers.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ uid, worldId, ts: Date.now() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(keepAlive);
      subscribers.delete(client);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    subscribers.delete(client);
  });
}

export function broadcastEvent(type, payload) {
  const frame = `event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of subscribers) {
    try {
      if (type === 'party_message' && Array.isArray(payload.memberIds)) {
        if (!payload.memberIds.includes(client.uid)) continue;
      }
      if (type === 'journey_updated' && payload.ownerId && payload.ownerId !== client.uid) {
        continue;
      }
      client.res.write(frame);
    } catch {
      subscribers.delete(client);
    }
  }
}

import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');

let firebaseConfig = null;
let isCloudMode = false;
let adminAuth = null;
let adminDb = null;

if (fs.existsSync(configPath)) {
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed?.projectId && parsed?.apiKey && parsed?.firestoreDatabaseId) {
      firebaseConfig = parsed;
      if (Boolean(process.env.K_SERVICE) || process.env.USE_FIRESTORE === 'true') {
        const app = getApps().length ? getApps()[0] : initializeApp({ projectId: parsed.projectId });
        adminAuth = getAuth(app);
        adminDb = getFirestore(app, parsed.firestoreDatabaseId);
        isCloudMode = true;
      }
    }
  } catch (err) {
    console.warn('Could not load firebase-applet-config.json:', err?.message || err);
  }
}

export { isCloudMode, firebaseConfig, adminAuth, adminDb };

export async function verifyCloudBearerToken(req) {
  if (!isCloudMode || !adminAuth) return null;
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    throw new Error('UNAUTHENTICATED');
  }
  const token = authHeader.slice(7).trim();
  const decoded = await adminAuth.verifyIdToken(token);
  return {
    uid: decoded.uid,
    displayName: decoded.name || decoded.email?.split('@')[0] || 'Aventureiro',
    avatarSeed: decoded.uid,
    photoURL: decoded.picture || ''
  };
}

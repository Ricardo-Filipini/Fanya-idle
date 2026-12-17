import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  appId?: string;
  firestoreDatabaseId: string;
}

let fbApp: FirebaseApp | null = null;
let fbAuth: Auth | null = null;
let fbDb: Firestore | null = null;

export function ensureLocalhostGuard(): string {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
  }
  return standaloneUrl.toString();
}

export function initFirebaseClient(config: FirebaseRuntimeConfig) {
  if (!config?.projectId || !config?.apiKey) return null;
  if (!fbApp) {
    fbApp = getApps().length ? getApps()[0] : initializeApp(config);
    fbAuth = getAuth(fbApp);
    fbDb = getFirestore(fbApp, config.firestoreDatabaseId);
  }
  return { app: fbApp, auth: fbAuth!, db: fbDb! };
}

export function getFirebaseHandles() {
  return { app: fbApp, auth: fbAuth, db: fbDb };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = fbAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo: u?.providerData?.map((p) => ({ providerId: p.providerId, email: p.email })) || []
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function signInWithGooglePopup(): Promise<{
  user: User | null;
  needsExternalBrowser: boolean;
  standaloneUrl: string;
}> {
  const standaloneUrl = ensureLocalhostGuard();
  if (!fbAuth) {
    return { user: null, needsExternalBrowser: false, standaloneUrl };
  }
  if (window.self !== window.top) {
    return { user: null, needsExternalBrowser: true, standaloneUrl };
  }
  try {
    const result = await signInWithPopup(fbAuth, new GoogleAuthProvider());
    return { user: result.user, needsExternalBrowser: false, standaloneUrl };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      return { user: null, needsExternalBrowser: true, standaloneUrl };
    }
    throw err;
  }
}

export async function signOutFirebase() {
  if (fbAuth) {
    await signOut(fbAuth);
  }
}

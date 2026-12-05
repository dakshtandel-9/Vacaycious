import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

// Server only. Service-account credentials from Firebase console → Project settings → Service accounts →
// Generate new private key. Never prefix these with NEXT_PUBLIC_.
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
// .env files and the Vercel dashboard often store the key with literal "\n" sequences.
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

export const adminReady = Boolean(projectId && clientEmail && privateKey);

function app(): App {
  return getApps().length ? getApp() : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}

export function adminDb(): Firestore {
  return getFirestore(app());
}

export function adminAuth(): Auth {
  return getAuth(app());
}

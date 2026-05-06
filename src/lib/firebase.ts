import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber
} from "firebase/auth";
import { initializeFirestore, memoryLocalCache } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import firebaseConfig from '../../firebase-applet-config.json';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId
};

// Initialize Firebase SDK
const app = initializeApp(config);

if (import.meta.env.DEV) {
  console.log(`[Firebase] Initialized in ${import.meta.env.MODE} mode`);
  console.log(`[Firebase] Host: ${window.location.host}`);
}

export const auth = getAuth(app);
export const functions = getFunctions(app);

// Use initializeFirestore with settings optimized for the iFrame environment
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  localCache: memoryLocalCache(),
  ignoreUndefinedProperties: true,
});

console.log("[Firebase] Database ID: (default)");

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Log a secure audit event to Firestore
 * Part of the "Proof of Effort" and "Indisputable Audit Trail" philosophy.
 */
export async function logAuditEvent(userId: string, action: string, metadata: any = {}) {
  try {
    const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
    await addDoc(collection(db, "users", userId, "audit_logs"), {
      action,
      timestamp: serverTimestamp(),
      metadata,
      environment: import.meta.env.MODE,
      origin: window.location.origin
    });
  } catch (err) {
    console.error("[Audit] Failed to log event:", err);
  }
}

export { 
  signInWithPopup, 
  signOut, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  httpsCallable
};

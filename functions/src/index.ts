import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin
if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * Cloud Functions for Proof Apply
 */

// Placeholder for future sovereign verification functions
export const healthCheck = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be logged in.');
  }
  return { status: 'ok', timestamp: new Date().toISOString() };
});

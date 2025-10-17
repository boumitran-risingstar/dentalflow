
import { initializeApp, getApps, App, cert } from "firebase-admin/app";

/**
 * Initializes the Firebase Admin SDK if it hasn't been already.
 * This is a server-side utility.
 */
export function initializeAdminApp(): App {
  const apps = getApps();
  if (apps.length > 0) {
    return apps[0];
  }

  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (serviceAccountKey) {
    try {
      // The key is often base64 encoded in CI/CD environments. Decode if necessary.
      const decodedKey = Buffer.from(serviceAccountKey, 'base64').toString('utf-8');
      const serviceAccount = JSON.parse(decodedKey);
      
      return initializeApp({
        credential: cert(serviceAccount),
      });
    } catch (e) {
      // If base64 decoding or parsing fails, try to parse it directly.
      // This handles cases where the key is a raw JSON string.
      try {
        const serviceAccount = JSON.parse(serviceAccountKey);
        return initializeApp({
          credential: cert(serviceAccount),
        });
      } catch (jsonError) {
         console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY as Base64 or direct JSON:', jsonError);
         // Fallback to default initialization as a last resort.
         return initializeApp();
      }
    }
  } else {
    // For deployed environments (App Hosting) without the env var,
    // this will use Application Default Credentials.
    return initializeApp();
  }
}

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
  
  // When running in a Google Cloud environment (like App Hosting),
  // the SDK automatically detects the service account credentials if no options are passed.
  // For local development, we check for the existence of the credentials environment variable.
  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (serviceAccountKey) {
    try {
      const serviceAccount = JSON.parse(serviceAccountKey);
      // For local development with a service account key
      return initializeApp({
        credential: cert(serviceAccount),
      });
    } catch (e) {
      console.error('Error parsing FIREBASE_SERVICE_ACCOUNT_KEY:', e);
      // Fallback to default initialization if JSON parsing fails,
      // which might work in some environments but will likely fail if key was intended.
      return initializeApp();
    }
  } else {
    // For deployed environments (App Hosting), initialize without arguments
    // to automatically detect Application Default Credentials.
    return initializeApp();
  }
}

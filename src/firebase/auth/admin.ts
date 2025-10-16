'use server';

import { initializeApp, getApps, getApp, App, cert } from "firebase-admin/app";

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
  // the SDK automatically detects the service account credentials.
  // For local development, we check for the existence of the credentials environment variable.
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
    : undefined;

  const app = initializeApp({
    credential: serviceAccount ? cert(serviceAccount) : undefined,
  });

  return app;
}

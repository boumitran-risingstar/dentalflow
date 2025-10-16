'use server';

import { initializeApp, getApps, App } from "firebase-admin/app";
import { firebaseConfig } from "../config";

/**
 * Initializes the Firebase Admin SDK if it hasn't been already.
 * This is a server-side utility.
 */
export async function initializeAdminApp(): Promise<App> {
  if (getApps().length > 0) {
    return getApps()[0];
  }
  
  // Credentials are not needed in App Hosting environment.
  // The Admin SDK automatically detects the service account credentials.
  const app = initializeApp({
      projectId: firebaseConfig.projectId,
  });

  return app;
}

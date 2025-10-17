
import { initializeApp, getApps, App, cert } from "firebase-admin/app";

/**
 * Initializes the Firebase Admin SDK if it hasn't been already.
 * This is a server-side utility.
 */
export function initializeAdminApp(): App {
  // If the app is already initialized, return the existing instance.
  if (getApps().length) {
    return getApps()[0];
  }

  // In Firebase App Hosting and other Google Cloud environments,
  // initializeApp() automatically discovers credentials from the environment.
  // We remove the complex logic attempting to parse a service account key
  // from environment variables, as it's not the standard way and is causing issues.
  return initializeApp();
}

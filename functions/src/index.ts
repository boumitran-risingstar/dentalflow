/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import {onSchedule} from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import {initializeApp} from "firebase-admin/app";

initializeApp();

// This is a sample scheduled function that runs every 5 minutes.
export const scheduledFunction = onSchedule("every 5 minutes", (event) => {
  logger.info("This is a scheduled function running!", {structuredData: true});
  return null;
});

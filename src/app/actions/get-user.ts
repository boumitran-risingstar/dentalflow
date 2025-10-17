
'use server';

import { getAuth, UserRecord } from "firebase-admin/auth";
import { initializeAdminApp } from "@/firebase/auth/admin";

interface GetUserResult {
    success: boolean;
    user?: {
        uid: string;
        email: string | undefined;
        displayName: string | undefined;
        emailVerified: boolean;
    };
    error?: string;
}

export async function getAuthUserByEmail(email: string): Promise<GetUserResult> {
  try {
    const adminApp = initializeAdminApp();
    const auth = getAuth(adminApp);

    const userRecord: UserRecord = await auth.getUserByEmail(email);

    return {
        success: true,
        user: {
            uid: userRecord.uid,
            email: userRecord.email,
            displayName: userRecord.displayName,
            emailVerified: userRecord.emailVerified,
        }
    };

  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      return { success: false, error: 'User not found.' };
    }
    console.error('Error in getAuthUserByEmail server action:', error);
    return { success: false, error: error.message || 'An unexpected error occurred on the server.' };
  }
}

    
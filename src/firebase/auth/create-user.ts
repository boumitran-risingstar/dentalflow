'use server';

import { getAuth } from "firebase-admin/auth";
import { initializeAdminApp } from "./admin";

interface CreateUserParams {
    email: string;
    displayName: string;
}

/**
 * Creates a new Firebase user using the Admin SDK.
 * This is a server-side operation.
 */
export async function createUser(params: CreateUserParams) {
    try {
        await initializeAdminApp();
        const auth = getAuth();
        const userRecord = await auth.createUser({
            email: params.email,
            displayName: params.displayName,
            emailVerified: false, // User will verify via password reset link
        });
        return userRecord;
    } catch (error: any) {
        console.error("Error creating user:", error);
        // It's often useful to re-throw or handle the error in a specific way
        if (error.code === 'auth/email-already-exists') {
            throw new Error('A user with this email address already exists.');
        }
        throw new Error('Failed to create user account on the server.');
    }
}

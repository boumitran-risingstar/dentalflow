'use server';

import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeAdminApp } from "@/firebase/auth/admin";
import { z } from 'zod';


const inviteCustomerSchema = z.object({
  inviterUid: z.string(),
  businessId: z.string(),
  customer: z.object({
    name: z.string(),
    email: z.string().email(),
    phoneNumber: z.string().optional(),
  }),
});

type InviteCustomerInput = z.infer<typeof inviteCustomerSchema>;


export async function inviteCustomer(input: InviteCustomerInput): Promise<{ success: boolean; error?: string }> {
  try {
    const { inviterUid, businessId, customer } = inviteCustomerSchema.parse(input);

    const adminApp = initializeAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);

    // 1. Check if user already exists in Firebase Auth
    try {
      await auth.getUserByEmail(customer.email);
      // If it doesn't throw, the user exists.
      return { success: false, error: 'A user with this email address already exists.' };
    } catch (error: any) {
      if (error.code !== 'auth/user-not-found') {
        // A different error occurred
        throw error;
      }
      // This is expected: user does not exist, so we can proceed.
    }

    // 2. Create the user in Firebase Auth (no password)
    const userRecord = await auth.createUser({
      email: customer.email,
      displayName: customer.name,
      emailVerified: true, 
    });

    const batch = firestore.batch();

    // 3. Create the user profile in the top-level 'users' collection
    const userProfileRef = firestore.collection('users').doc(userRecord.uid);
    batch.set(userProfileRef, {
      uid: userRecord.uid,
      email: customer.email,
      displayName: customer.name,
      displayName_lowercase: customer.name.toLowerCase(),
      phoneNumber: customer.phoneNumber || '',
      createdAt: FieldValue.serverTimestamp(),
    });

    // 4. Add the user to the business's 'customers' subcollection
    const customerRef = firestore.collection(`businesses/${businessId}/customers`).doc();
    batch.set(customerRef, {
      ...customer,
      userId: userRecord.uid,
      businessId: businessId,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: inviterUid,
    });
    
    // Commit the Firestore writes
    await batch.commit();

    // The password reset email will now be triggered from the client-side
    // after this server action successfully completes.

    return { success: true };

  } catch (error: any) {
    console.error('Error in inviteCustomer server action:', error);
    return { success: false, error: error.message || 'An unexpected error occurred on the server.' };
  }
}

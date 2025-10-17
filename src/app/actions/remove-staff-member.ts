
'use server';

import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeAdminApp } from "@/firebase/auth/admin";
import { z } from 'zod';
import { UserProfile } from "@/lib/types";

const removeStaffMemberSchema = z.object({
  businessId: z.string(),
  staffDocId: z.string(),
  staffUserId: z.string(),
});

type RemoveStaffMemberInput = z.infer<typeof removeStaffMemberSchema>;

interface RemoveStaffResult {
    success: boolean;
    error?: string;
}

export async function removeStaffMember(input: RemoveStaffMemberInput): Promise<RemoveStaffResult> {
  try {
    const { businessId, staffDocId, staffUserId } = removeStaffMemberSchema.parse(input);

    const adminApp = initializeAdminApp();
    const firestore = getFirestore(adminApp);
    
    const batch = firestore.batch();
    
    // 1. Reference to the document in the 'staff' subcollection
    const staffDocRef = firestore.doc(`businesses/${businessId}/staff/${staffDocId}`);

    // 2. Reference to the user's profile document
    const userDocRef = firestore.doc(`users/${staffUserId}`);

    // 3. Get the user's current profile to update their employment history
    const userDoc = await userDocRef.get();
    if (!userDoc.exists) {
        // If the user profile doesn't exist, we can still remove them from staff,
        // but we should log this inconsistency.
        console.warn(`Attempted to remove staff member, but user profile not found for userId: ${staffUserId}`);
        batch.delete(staffDocRef); // Just delete the staff record
        await batch.commit();
        return { success: true };
    }
    
    const userData = userDoc.data() as UserProfile;
    
    // Find the relevant employment record and set its end date
    const updatedHistory = userData.employmentHistory?.map(record => {
        // Match the record for the current business that is still active (no end date)
        if (record.businessId === businessId && !record.endDate) {
            return { ...record, endDate: new Date() };
        }
        return record;
    }) || [];
    
    // 4. Add operations to the batch
    batch.delete(staffDocRef); // Delete from staff subcollection
    batch.update(userDocRef, { employmentHistory: updatedHistory }); // Update user's history

    // 5. Commit the batch
    await batch.commit();

    return { success: true };

  } catch (error: any) {
    console.error('Error in removeStaffMember server action:', error);
    return { success: false, error: error.message || 'An unexpected error occurred on the server.' };
  }
}

    
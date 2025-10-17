
'use server';

import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeAdminApp } from "@/firebase/auth/admin";
import { z } from 'zod';
import { UserProfile } from "@/lib/types";

const addStaffMemberSchema = z.object({
  inviterUid: z.string(),
  businessId: z.string(),
  businessName: z.string(),
  staff: z.object({
    email: z.string().email(),
    role: z.enum(["Dentist", "Receptionist", "Technician"]),
  }),
});

type AddStaffMemberInput = z.infer<typeof addStaffMemberSchema>;

interface AddStaffResult {
    success: boolean;
    error?: string;
    newUserCreated?: boolean;
    displayName?: string;
}

export async function addStaffMember(input: AddStaffMemberInput): Promise<AddStaffResult> {
  try {
    const { inviterUid, businessId, businessName, staff } = addStaffMemberSchema.parse(input);

    const adminApp = initializeAdminApp();
    const auth = getAuth(adminApp);
    const firestore = getFirestore(adminApp);
    
    let userRecord;
    let newUserCreated = false;
    let displayName = '';

    // 1. Check if user already exists in Firebase Auth
    try {
      userRecord = await auth.getUserByEmail(staff.email);
      displayName = userRecord.displayName || staff.email;
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        // User does not exist, so create them.
        const tempName = staff.email.split('@')[0]; // Temporary name
        displayName = tempName;
        userRecord = await auth.createUser({
          email: staff.email,
          displayName: tempName,
          emailVerified: true, // Mark as verified; they will set a password
        });
        newUserCreated = true;
      } else {
        // A different, unexpected error occurred
        throw error;
      }
    }

    if (!userRecord) {
        throw new Error('Could not retrieve or create user account.');
    }
    
    const batch = firestore.batch();
    const staffUserId = userRecord.uid;

    // 2. If new user, create their profile in 'users' collection
    if (newUserCreated) {
        const userProfileRef = firestore.collection('users').doc(staffUserId);
        batch.set(userProfileRef, {
            uid: staffUserId,
            email: staff.email,
            displayName: displayName,
            displayName_lowercase: displayName.toLowerCase(),
            phoneNumber: '',
            createdAt: FieldValue.serverTimestamp(),
            employmentHistory: [],
        });
    }

    // 3. Add to the business's 'staff' subcollection
    const staffCollectionRef = firestore.collection(`businesses/${businessId}/staff`);
    const newStaffDocRef = staffCollectionRef.doc(); // Create a new document reference
    batch.set(newStaffDocRef, {
        userId: staffUserId,
        businessId: businessId,
        role: staff.role,
        createdAt: FieldValue.serverTimestamp(),
    });
    
    // 4. Update the user's employment history
    const userDocRef = firestore.collection('users').doc(staffUserId);
    const employmentRecord = {
        businessId: businessId,
        businessName: businessName,
        role: staff.role,
        startDate: new Date(), // Use new Date() instead of serverTimestamp() for arrayUnion
        endDate: null,
    };
    batch.update(userDocRef, {
        employmentHistory: FieldValue.arrayUnion(employmentRecord)
    });

    await batch.commit();

    return { success: true, newUserCreated, displayName };

  } catch (error: any) {
    console.error('Error in addStaffMember server action:', error);
    // Provide more user-friendly error messages
    if (error.message.includes('A user with this email address already exists')) {
        return { success: false, error: 'This user is already a member of another team.' };
    }
    return { success: false, error: error.message || 'An unexpected error occurred on the server.' };
  }
}

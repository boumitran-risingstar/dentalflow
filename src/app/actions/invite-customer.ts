'use server';

import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeAdminApp } from "@/firebase/auth/admin";
import { z } from 'zod';
import { Resend } from 'resend';

// NOTE: This assumes you have RESEND_API_KEY in your environment variables.
const resend = new Resend(process.env.RESEND_API_KEY);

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

// This is a simplified email template. In a real app, you'd use a more robust templating engine.
const createInvitationEmailHtml = (customerName: string, resetLink: string) => `
  <h1>Welcome to DentalFlow, ${customerName}!</h1>
  <p>You've been invited to join our platform.</p>
  <p>Please click the link below to set your password and get started:</p>
  <a href="${resetLink}">Set Your Password</a>
  <p>If you did not expect this invitation, you can safely ignore this email.</p>
`;


export async function inviteCustomer(input: InviteCustomerInput): Promise<{ success: boolean; error?: string }> {
  try {
    const { inviterUid, businessId, customer } = inviteCustomerSchema.parse(input);

    const adminApp = await initializeAdminApp();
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
      emailVerified: true, // We are verifying via the invite link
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

    // 5. Generate password reset link
    // The redirect URL should point to your app's page for setting/resetting passwords
    const actionLink = await auth.generatePasswordResetLink(customer.email, {
        url: `${process.env.NEXT_PUBLIC_APP_URL}/login`, // Or a dedicated /set-password page
    });

    // 6. Send the invitation email using Resend
    // NOTE: This requires a verified domain on Resend.
    // Replace 'from' with your verified sender email.
    const { data, error } = await resend.emails.send({
      from: 'DentalFlow <onboarding@resend.dev>', // Replace with your "from" address
      to: [customer.email],
      subject: 'You have been invited to DentalFlow',
      html: createInvitationEmailHtml(customer.name, actionLink),
    });

    if (error) {
      // If email fails, we should ideally roll back the user creation or flag for manual retry.
      // For now, we'll log the error and inform the client.
      console.error('Resend API error:', error);
      return { success: false, error: `User created, but failed to send invitation email: ${error.message}` };
    }

    return { success: true };

  } catch (error: any) {
    console.error('Error in inviteCustomer server action:', error);
    // Return a generic error message to the client
    return { success: false, error: error.message || 'An unexpected error occurred on the server.' };
  }
}

'use server';

import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initializeAdminApp } from "@/firebase/auth/admin";
import { z } from 'zod';
import sgMail from '@sendgrid/mail';

// Initialize SendGrid with the API key from environment variables
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
} else {
  console.warn('SENDGRID_API_KEY environment variable not set. Email sending will be disabled.');
}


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
    const actionLink = await auth.generatePasswordResetLink(customer.email, {
        url: `${process.env.NEXT_PUBLIC_APP_URL}/login`,
    });

    // 6. Send the invitation email using SendGrid
    if (!process.env.SENDGRID_API_KEY) {
        console.error('SendGrid API Key not configured. Skipping email invitation.');
        // Still return success=true because the user was created, but log the email issue.
        return { success: true, error: 'User created, but email could not be sent. API key is missing.' };
    }

    const msg = {
        to: customer.email,
        from: 'DentalFlow <onboarding@your-verified-domain.com>', // IMPORTANT: Replace with your verified sender
        subject: 'You have been invited to DentalFlow',
        html: createInvitationEmailHtml(customer.name, actionLink),
    };

    try {
        await sgMail.send(msg);
    } catch (error: any) {
        console.error('SendGrid API error:', error);
        // If the error has response body, log it for more details
        if (error.response) {
            console.error(error.response.body);
        }
        return { success: false, error: `User created, but failed to send invitation email: ${error.message}` };
    }
    
    return { success: true };

  } catch (error: any) {
    console.error('Error in inviteCustomer server action:', error);
    return { success: false, error: error.message || 'An unexpected error occurred on the server.' };
  }
}

export interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    displayName_lowercase: string;
    phoneNumber: string;
    createdAt: any; // Firestore serverTimestamp
}

export interface StaffMember {
    userId: string;
    businessId: string;
    role: 'Dentist' | 'Receptionist' | 'Technician';
}

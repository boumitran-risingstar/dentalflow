import { Timestamp } from "firebase/firestore";

export interface BankDetails {
    bankName?: string;
    accountHolderName?: string;
    accountNumber?: string;
    ifscCode?: string;
}

export interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    displayName_lowercase: string;
    photoURL?: string;
    phoneNumber: string;
    profession?: string;
    qualification?: string[];
    dciRegistrationNumber?: string;
    employmentHistory?: EmploymentRecord[];
    bankDetails?: BankDetails;
    createdAt: any; // Firestore serverTimestamp
}

export interface EmploymentRecord {
    businessId: string;
    businessName: string;
    role: string;
    startDate: Timestamp | Date;
    endDate?: Timestamp | Date;
}

export interface BusinessProfile {
    id: string;
    userId: string;
    name: string;
    slug: string;
    email?: string;
    phoneNumber?: string;
    address?: string;
    category: 'Dental Clinic' | 'Dental Lab';
    logoUrl?: string;
    createdAt: any; // Firestore serverTimestamp
}

export type BusinessProfileData = Omit<BusinessProfile, 'id'>;


export interface StaffMember {
    userId: string;
    businessId: string;
    role: 'Dentist' | 'Receptionist' | 'Technician';
}

export interface Customer {
    businessId: string;
    name: string;
    email?: string;
    phoneNumber?: string;
    userId?: string; // UID if they are an app user
    createdAt: any; // Firestore serverTimestamp
    createdBy: string;
}

export interface ProductOrService {
    businessId: string;
    name: string;
    description?: string;
    price: number;
    type: 'Product' | 'Service';
    createdAt: any; // Firestore serverTimestamp
    createdBy: string;
}

export interface Appointment {
    businessId: string;
    patientName: string;
    customerId: string;
    service: string;
    serviceId: string;
    dateTime: any; // Firestore serverTimestamp
    status: 'Scheduled' | 'Completed' | 'Cancelled';
    createdAt: any; // Firestore serverTimestamp
    createdBy: string;
}


import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/auth/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2, Globe, Mail, Phone, User as UserIcon } from 'lucide-react';
import { BusinessProfile, BusinessProfileData, StaffMember, UserProfile } from '@/lib/types';
import { notFound } from 'next/navigation';
import { WithId } from '@/firebase';

// Revalidate this page every 60 seconds to keep staff list up-to-date
export const revalidate = 60;

async function getBusinesses() {
  initializeAdminApp();
  const firestore = getAdminFirestore();
  const businessesSnapshot = await firestore.collection('businesses').get();
  const businesses = businessesSnapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as BusinessProfileData) }));
  return businesses;
}

export async function generateStaticParams() {
    const businesses = await getBusinesses();
    return businesses.map((business) => ({
        businessSlug: business.slug,
    }));
}

async function getBusiness(slug: string): Promise<WithId<BusinessProfile> | null> {
  if (!slug) {
    return null;
  }
  initializeAdminApp();
  const firestore = getAdminFirestore();
  const businessesRef = firestore.collection('businesses');
  const q = businessesRef.where('slug', '==', slug);
  
  const querySnapshot = await q.get();
  
  if (querySnapshot.empty) {
    return null;
  }
  
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...(doc.data() as BusinessProfileData) };
}

type DetailedStaffMember = UserProfile & { role: StaffMember['role'] };

async function getStaffDetails(businessId: string): Promise<DetailedStaffMember[]> {
    if (!businessId) return [];
    
    initializeAdminApp();
    const firestore = getAdminFirestore();
    
    // 1. Get staff members for the business
    const staffSnapshot = await firestore.collection(`businesses/${businessId}/staff`).get();
    if (staffSnapshot.empty) {
        return [];
    }
    const staffMembers = staffSnapshot.docs.map(doc => doc.data() as StaffMember);
    const staffUserIds = staffMembers.map(staff => staff.userId);

    if (staffUserIds.length === 0) {
        return [];
    }

    // 2. Get user profiles for the staff members using getAll
    const userDocRefs = staffUserIds.map(id => firestore.collection('users').doc(id));
    const userDocs = await firestore.getAll(...userDocRefs);

    const userProfiles = userDocs.reduce((acc, doc) => {
        if (doc.exists) {
            // Firestore's .data() on a DocumentSnapshot doesn't include the 'uid' from our type,
            // so we cast to a version without it and then manually add it.
            const data = doc.data() as Omit<UserProfile, 'uid'>;
            acc[doc.id] = { ...data, uid: doc.id };
        }
        return acc;
    }, {} as { [key: string]: UserProfile });

    // 3. Combine staff role with user profile
    const detailedStaff = staffMembers.map(staffMember => {
        const userProfile = userProfiles[staffMember.userId];
        if (userProfile) {
            return {
                ...userProfile,
                role: staffMember.role,
            };
        }
        return null;
    }).filter((s): s is DetailedStaffMember => s !== null);

    return detailedStaff;
}


export default async function BusinessPublicPage({ params }: { params: { businessSlug: string } }) {
    const business = await getBusiness(params.businessSlug);

    if (!business) {
        notFound();
    }

    const staff = await getStaffDetails(business.id);

    return (
        <div className="bg-background min-h-screen">
            <header className="bg-card border-b py-4">
                <div className="container mx-auto flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={business.logoUrl} alt={business.name} />
                        <AvatarFallback><Building2 className="h-8 w-8" /></AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="text-3xl font-bold">{business.name}</h1>
                        <p className="text-muted-foreground">{business.category}</p>
                    </div>
                </div>
            </header>
            <main className="container mx-auto py-8 grid gap-8 md:grid-cols-3">
                <div className="md:col-span-2 space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle>Business Details</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="flex items-center gap-4">
                                <Globe className="h-5 w-5 text-muted-foreground" />
                                <span>{business.address}</span>
                            </div>
                            {business.phoneNumber && (
                                <div className="flex items-center gap-4">
                                    <Phone className="h-5 w-5 text-muted-foreground" />
                                    <span>{business.phoneNumber}</span>
                                </div>
                            )}
                            {business.email && (
                                <div className="flex items-center gap-4">
                                    <Mail className="h-5 w-5 text-muted-foreground" />
                                    <span>{business.email}</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
                <div className="md:col-span-1">
                    {staff.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Our Staff</CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-6">
                                {staff.map((staffMember) => (
                                    <div key={staffMember.uid} className="flex items-center gap-4">
                                        <Avatar>
                                            <AvatarImage src={staffMember.photoURL} alt={staffMember.displayName} />
                                            <AvatarFallback>
                                                {staffMember.displayName?.charAt(0).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-semibold">{staffMember.displayName}</p>
                                            <p className="text-sm text-muted-foreground">{staffMember.role}</p>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </main>
        </div>
    );
}

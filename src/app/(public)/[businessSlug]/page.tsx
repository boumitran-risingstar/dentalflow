
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { initializeAdminApp } from '@/firebase/auth/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2, Globe, Mail, Phone } from 'lucide-react';
import { BusinessProfile } from '@/lib/types';
import { notFound } from 'next/navigation';
import { WithId } from '@/firebase';

// Define the expected props shape for the page component
interface PageProps {
    params: {
        businessSlug: string;
    };
}

async function getBusinesses() {
  initializeAdminApp();
  const firestore = getAdminFirestore();
  const businessesSnapshot = await firestore.collection('businesses').get();
  const businesses = businessesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as BusinessProfile }));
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
  return { id: doc.id, ...(doc.data() as BusinessProfile) };
}


export default async function BusinessPublicPage({ params }: PageProps) {
    const business = await getBusiness(params.businessSlug);

    if (!business) {
        notFound();
    }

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
            <main className="container mx-auto py-8">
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
            </main>
        </div>
    );
}

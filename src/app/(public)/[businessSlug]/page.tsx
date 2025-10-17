'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, DocumentData } from 'firebase/firestore';
import { useFirestore, WithId } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Building2, Globe, Mail, Phone } from 'lucide-react';
import { BusinessProfile } from '@/lib/types';
import { notFound } from 'next/navigation';

// This function is not directly used by the client component but is kept for reference
// on how static paths would be generated in a full SSG/ISR setup.
// In a real App Router SSG/ISR scenario, you'd fetch slugs from a database here.
export async function generateStaticParams() {
    // In a real app, you'd fetch this from Firestore using the Admin SDK
    // For now, we'll assume no paths are pre-generated. They will be generated on-demand.
    return [];
}

async function getBusiness(slug: string, firestore: any): Promise<WithId<BusinessProfile> | null> {
  if (!slug || !firestore) {
    return null;
  }
  const businessesRef = collection(firestore, 'businesses');
  const q = query(businessesRef, where('slug', '==', slug));
  
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) {
    return null;
  }
  
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...(doc.data() as BusinessProfile) };
}


export default function BusinessPublicPage({ params }: { params: { businessSlug: string } }) {
    const firestore = useFirestore();
    const [business, setBusiness] = useState<WithId<BusinessProfile> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (params.businessSlug && firestore) {
            getBusiness(params.businessSlug, firestore)
                .then(data => {
                    if (data) {
                        setBusiness(data);
                    } else {
                        setError(true);
                    }
                })
                .catch(() => setError(true))
                .finally(() => setLoading(false));
        }
    }, [params.businessSlug, firestore]);

    if (loading) {
        return <div className="flex h-screen w-full items-center justify-center">Loading business profile...</div>;
    }
    
    if (error || !business) {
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
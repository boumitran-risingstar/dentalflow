'use client';

import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Loader2, Building2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const { user } = useUser();
  const firestore = useFirestore();

  const businessesQuery = useMemoFirebase(
    () =>
      user ? query(collection(firestore, 'businesses'), where('userId', '==', user.uid)) : null,
    [user, firestore]
  );
  const { data: businesses, isLoading: isLoadingBusinesses } = useCollection(businessesQuery);

  return (
    <div className="grid gap-6">
       <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <p className="text-muted-foreground">
                    An overview of your business profiles.
                </p>
            </div>
      </div>

       <div className="grid gap-4">
        <h2 className="text-xl font-semibold">Your Businesses</h2>
        {isLoadingBusinesses ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : businesses && businesses.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => (
              <Link href={`/business/${business.id}/dashboard`} key={business.id} className="group">
                <Card className="h-full flex flex-col transition-all duration-200 group-hover:border-primary group-hover:shadow-md">
                    <CardHeader>
                        <div className="flex justify-between items-start">
                             <CardTitle>{business.name}</CardTitle>
                             <Building2 className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <CardDescription>{business.category}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow">
                       <p className="text-sm text-muted-foreground line-clamp-2">{business.address}</p>
                    </CardContent>
                    <div className="p-6 pt-0 flex justify-end">
                        <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                </Card>
               </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center h-40 rounded-lg border border-dashed">
            <Building2 className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-lg font-semibold">No businesses found</p>
            <p className="text-sm text-muted-foreground">
              Create a business profile in the settings to get started.
            </p>
             <Button variant="link" asChild>
                <Link href="/settings">Go to Settings</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

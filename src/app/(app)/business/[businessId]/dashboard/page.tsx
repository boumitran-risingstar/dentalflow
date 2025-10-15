'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { Loader2 } from "lucide-react";

export default function BusinessDashboard({ params }: { params: { businessId: string } }) {
    const firestore = useFirestore();
    const businessRef = useMemoFirebase(
        () => (firestore ? doc(firestore, 'businesses', params.businessId) : null),
        [firestore, params.businessId]
    );
    const { data: business, isLoading } = useDoc(businessRef);

    if (isLoading) {
        return (
             <div className="flex h-full w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
             </div>
        )
    }

    if (!business) {
        return <div>Business not found.</div>
    }

  return (
    <div className="grid gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Welcome to {business.name}'s Dashboard</CardTitle>
                <CardDescription>
                    Business ID: {params.businessId}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p>This is the dashboard for your business. You can add business-specific components and data here.</p>
            </CardContent>
        </Card>
    </div>
  );
}

'use client';

import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, doc, Timestamp } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Building2, ArrowRight, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { UserProfile, BusinessProfile } from '@/lib/types';
import { formatDistanceToNow, format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function Dashboard() {
  const { user } = useUser();
  const firestore = useFirestore();

  const businessesQuery = useMemoFirebase(
    () =>
      user ? query(collection(firestore, 'businesses'), where('userId', '==', user.uid)) : null,
    [user, firestore]
  );
  const { data: businesses, isLoading: isLoadingBusinesses } = useCollection<BusinessProfile>(businessesQuery);

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isLoadingUserProfile } = useDoc<UserProfile>(userProfileRef);

  const activeEmployments = userProfile?.employmentHistory?.filter(job => !job.endDate) || [];
  const pastEmployments = userProfile?.employmentHistory?.filter(job => job.endDate) || [];
  
  const isLoading = isLoadingBusinesses || isLoadingUserProfile;

  return (
    <div className="grid gap-6">
       <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <p className="text-muted-foreground">
                    An overview of your business profiles and employment.
                </p>
            </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
       <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 grid gap-6">
             <Card>
                <CardHeader>
                    <CardTitle>Your Businesses</CardTitle>
                    <CardDescription>Manage your business profiles from here.</CardDescription>
                </CardHeader>
                <CardContent>
                    {businesses && businesses.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2">
                        {businesses.map((business) => (
                        <Link href={`/business/${business.id}/dashboard`} key={business.id} className="group">
                            <Card className="h-full flex flex-col transition-all duration-200 group-hover:border-primary group-hover:shadow-md">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-4">
                                            <Avatar>
                                                <AvatarImage src={business.logoUrl} alt={business.name} />
                                                <AvatarFallback><Building2 className="h-5 w-5 text-muted-foreground" /></AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <CardTitle>{business.name}</CardTitle>
                                                <CardDescription>{business.category}</CardDescription>
                                            </div>
                                        </div>
                                        
                                        <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1" />
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-grow pt-2">
                                <p className="text-sm text-muted-foreground line-clamp-2">{business.address}</p>
                                </CardContent>
                            </Card>
                        </Link>
                        ))}
                    </div>
                    ) : (
                    <div className="flex flex-col items-center justify-center text-center h-40 rounded-lg border border-dashed">
                        <Building2 className="h-10 w-10 text-muted-foreground mb-2" />
                        <p className="text-lg font-semibold">No businesses found</p>
                        <p className="text-sm text-muted-foreground">
                        Create a business profile to get started.
                        </p>
                        <Button variant="link" asChild>
                            <Link href="/settings?action=create-business">Create Business profile</Link>
                        </Button>
                    </div>
                    )}
                </CardContent>
             </Card>
        </div>

        <div className="lg:col-span-1 grid auto-rows-max gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Employment History</CardTitle>
                    <CardDescription>Your work experience at a glance.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="active">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="active">Active</TabsTrigger>
                            <TabsTrigger value="past">Past</TabsTrigger>
                        </TabsList>
                        <TabsContent value="active" className="mt-4">
                            {activeEmployments.length > 0 ? (
                                <div className="space-y-4">
                                    {activeEmployments.map((job, index) => (
                                        <div key={`${job.businessId}-${index}`} className="p-4 border rounded-lg">
                                            <div className="flex justify-between items-start">
                                                <h3 className="font-semibold text-base">{job.businessName}</h3>
                                                <Briefcase className="h-5 w-5 text-muted-foreground" />
                                            </div>
                                            <p className="text-sm text-muted-foreground">{job.role}</p>
                                            {job.startDate && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Started {formatDistanceToNow(job.startDate instanceof Timestamp ? job.startDate.toDate() : new Date(job.startDate), { addSuffix: true })}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center text-center py-8">
                                    <Briefcase className="h-8 w-8 text-muted-foreground mb-2" />
                                    <p className="font-semibold">No Active Employment</p>
                                    <p className="text-sm text-muted-foreground">
                                        Current roles will appear here.
                                    </p>
                                </div>
                            )}
                        </TabsContent>
                         <TabsContent value="past" className="mt-4">
                            {pastEmployments.length > 0 ? (
                                <div className="space-y-4">
                                    {pastEmployments.map((job, index) => (
                                        <div key={`${job.businessId}-${index}`} className="p-4 border rounded-lg bg-muted/40">
                                            <div className="flex justify-between items-start">
                                                <h3 className="font-semibold text-base">{job.businessName}</h3>
                                                <Briefcase className="h-5 w-5 text-muted-foreground" />
                                            </div>
                                            <p className="text-sm text-muted-foreground">{job.role}</p>
                                            {job.startDate && job.endDate && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {format(job.startDate instanceof Timestamp ? job.startDate.toDate() : new Date(job.startDate), "MMM yyyy")} - {format(job.endDate instanceof Timestamp ? job.endDate.toDate() : new Date(job.endDate), "MMM yyyy")}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                 <div className="flex flex-col items-center justify-center text-center py-8">
                                    <Briefcase className="h-8 w-8 text-muted-foreground mb-2" />
                                    <p className="font-semibold">No Past Employment</p>
                                    <p className="text-sm text-muted-foreground">
                                        Previous roles will appear here.
                                    </p>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
      </div>
    )}
    </div>
  );
}

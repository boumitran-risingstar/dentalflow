'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { Box, Calendar, IndianRupee, Loader2, PlusCircle, Tag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// Placeholder data
const placeholderProducts = [
    { name: 'Teeth Whitening Kit', type: 'Product', price: 75.00 },
    { name: 'Routine Check-up', type: 'Service', price: 150.00 },
    { name: 'Dental X-Ray', type: 'Service', price: 100.00 },
];

const placeholderAppointments = [
    { patientName: 'John Doe', time: '10:00 AM', service: 'Routine Check-up' },
    { patientName: 'Jane Smith', time: '11:30 AM', service: 'Teeth Whitening' },
    { patientName: 'Mike Johnson', time: '2:00 PM', service: 'Consultation' },
];

const placeholderStaff = [
    { name: 'Dr. Emily Carter', role: 'Dentist' },
    { name: 'David Lee', role: 'Receptionist' },
    { name: 'Sarah Chen', role: 'Technician' },
];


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
                    Here's an overview of your business activity.
                </CardDescription>
            </CardHeader>
        </Card>
        
        <div className="grid md:grid-cols-3 gap-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Products & Services</CardTitle>
                    <Button variant="outline" size="sm">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New
                    </Button>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {placeholderProducts.map((item, index) => (
                             <div key={index} className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2 rounded-md ${item.type === 'Service' ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-green-100 dark:bg-green-900/50'}`}>
                                        {item.type === 'Service' ? <Tag className="h-5 w-5 text-blue-600 dark:text-blue-300" /> : <Box className="h-5 w-5 text-green-600 dark:text-green-300" />}
                                    </div>
                                    <div>
                                        <p className="font-medium">{item.name}</p>
                                        <p className="text-sm text-muted-foreground">{item.type}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                                    <span>{item.price.toFixed(2)}</span>
                                </div>
                             </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Upcoming Appointments</CardTitle>
                    <Button variant="outline" size="sm">
                         <PlusCircle className="mr-2 h-4 w-4" />
                        Add New
                    </Button>
                </CardHeader>
                <CardContent>
                   <div className="space-y-4">
                        {placeholderAppointments.map((appt, index) => (
                             <div key={index} className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                   <Avatar>
                                        <AvatarFallback>{appt.patientName.charAt(0)}</AvatarFallback>
                                   </Avatar>
                                    <div>
                                        <p className="font-medium">{appt.patientName}</p>
                                        <p className="text-sm text-muted-foreground">{appt.service}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Calendar className="h-4 w-4" />
                                    <span>{appt.time}</span>
                                </div>
                             </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Staff Management</CardTitle>
                    <Button variant="outline" size="sm">
                         <PlusCircle className="mr-2 h-4 w-4" />
                        Add New
                    </Button>
                </CardHeader>
                <CardContent>
                   <div className="space-y-4">
                        {placeholderStaff.map((staff, index) => (
                             <div key={index} className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                   <Avatar>
                                        <AvatarFallback>{staff.name.charAt(0)}</AvatarFallback>
                                   </Avatar>
                                    <div>
                                        <p className="font-medium">{staff.name}</p>
                                        <p className="text-sm text-muted-foreground">{staff.role}</p>
                                    </div>
                                </div>
                                <Users className="h-5 w-5 text-muted-foreground" />
                             </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

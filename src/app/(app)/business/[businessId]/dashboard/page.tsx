'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDoc, useMemoFirebase } from "@/firebase";
import { collection, doc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { Activity, ArrowUpRight, Box, Calendar, DollarSign, Loader2, PlusCircle, Tag, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { ChartConfig } from "@/components/ui/chart";

// Placeholder data
const placeholderProducts = [
    { name: 'Teeth Whitening Kit', type: 'Product', price: 4999 },
    { name: 'Routine Check-up & Cleaning', type: 'Service', price: 1500 },
    { name: 'Dental X-Ray', type: 'Service', price: 800 },
    { name: 'Electric Toothbrush', type: 'Product', price: 2500 },
];

const placeholderAppointments = [
    { patientName: 'John Doe', time: '10:00 AM', service: 'Routine Check-up' },
    { patientName: 'Jane Smith', time: '11:30 AM', service: 'Teeth Whitening' },
    { patientName: 'Mike Johnson', time: '2:00 PM', service: 'Consultation' },
    { patientName: 'Emily White', time: '3:30 PM', service: 'Follow-up' },
];

const placeholderStaff = [
    { name: 'Dr. Emily Carter', role: 'Dentist' },
    { name: 'David Lee', role: 'Receptionist' },
    { name: 'Sarah Chen', role: 'Technician' },
];

const chartData = [
  { month: "January", revenue: 186000 },
  { month: "February", revenue: 305000 },
  { month: "March", revenue: 237000 },
  { month: "April", revenue: 73000 },
  { month: "May", revenue: 209000 },
  { month: "June", revenue: 214000 },
]

const chartConfig = {
  revenue: {
    label: "Revenue",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig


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
    <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">Welcome, {business.name}!</h1>
            <p className="text-muted-foreground">
                Here&apos;s a summary of your business performance and activities.
            </p>
        </div>
        
        <main className="grid flex-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="grid auto-rows-max items-start gap-6 lg:col-span-2">
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>This Month's Revenue</CardDescription>
                    <CardTitle className="text-4xl flex items-center">
                      <span className="text-2xl font-medium mr-1">₹</span>
                      45,231
                      </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground">
                      +12.5% from last month
                    </div>
                  </CardContent>
              </Card>
              <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Upcoming Appointments</CardDescription>
                    <CardTitle className="text-4xl">12</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground">
                      +4 scheduled this week
                    </div>
                  </CardContent>
              </Card>
               <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Active Staff</CardDescription>
                    <CardTitle className="text-4xl">3</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground">
                      1 Dentist, 2 Assistants
                    </div>
                  </CardContent>
              </Card>
            </div>
             <Card>
                <CardHeader>
                  <CardTitle>Revenue Overview</CardTitle>
                  <CardDescription>A summary of your revenue over the last 6 months.</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                        <BarChart accessibilityLayer data={chartData}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                            dataKey="month"
                            tickLine={false}
                            tickMargin={10}
                            axisLine={false}
                            tickFormatter={(value) => value.slice(0, 3)}
                            />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div className="grid gap-2">
                        <CardTitle>Products & Services</CardTitle>
                        <CardDescription>Manage the offerings for your business.</CardDescription>
                    </div>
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
                                    <div className={`p-2 rounded-lg ${item.type === 'Service' ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-green-100 dark:bg-green-900/50'}`}>
                                        {item.type === 'Service' ? <Tag className="h-5 w-5 text-blue-600 dark:text-blue-300" /> : <Box className="h-5 w-5 text-green-600 dark:text-green-300" />}
                                    </div>
                                    <div>
                                        <p className="font-medium">{item.name}</p>
                                        <p className="text-sm text-muted-foreground">{item.type}</p>
                                    </div>
                                </div>
                                <div className="font-semibold text-right">
                                  ₹{item.price.toLocaleString('en-IN')}
                                </div>
                             </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
          </div>
          <div className="grid auto-rows-max items-start gap-6 lg:col-span-1">
             <Card>
                <CardHeader>
                    <CardTitle>Upcoming Appointments</CardTitle>
                    <CardDescription>You have {placeholderAppointments.length} appointments today.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {placeholderAppointments.map((appt, index) => (
                        <div key={index} className="flex items-center gap-4">
                          <Avatar className="hidden h-9 w-9 sm:flex">
                              <AvatarFallback>{appt.patientName.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="grid gap-1">
                              <p className="text-sm font-medium leading-none">{appt.patientName}</p>
                              <p className="text-sm text-muted-foreground">{appt.service}</p>
                          </div>
                          <div className="ml-auto text-sm text-muted-foreground">{appt.time}</div>
                        </div>
                  ))}
                </CardContent>
                <CardContent>
                  <Button size="sm" className="w-full">
                      <PlusCircle className="mr-2" />
                      New Appointment
                  </Button>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Manage Staff</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6">
                   {placeholderStaff.map((staff, index) => (
                         <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <Avatar className="hidden h-9 w-9 sm:flex">
                                  <AvatarFallback>{staff.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                                <div className="grid gap-1">
                                    <p className="text-sm font-medium leading-none">{staff.name}</p>
                                    <p className="text-sm text-muted-foreground">{staff.role}</p>
                                </div>
                            </div>
                         </div>
                    ))}
                </CardContent>
                 <CardContent>
                    <Button size="sm" variant="outline" className="w-full">
                       <PlusCircle className="mr-2" />
                        Add Staff Member
                    </Button>
                </CardContent>
            </Card>
          </div>
        </main>
    </div>
  );
}

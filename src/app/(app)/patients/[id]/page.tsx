import {
  getPatient,
  getAppointmentsForPatient,
  getTreatmentPlansForPatient,
  getInvoicesForPatient,
} from '@/lib/data';
import { notFound } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, ClipboardList, Mail, Phone, User, Wallet } from 'lucide-react';
import { format } from 'date-fns';
import PatientSummary from './patient-summary';

export default function PatientDetailPage({ params }: { params: { id: string } }) {
  const patient = getPatient(params.id);
  if (!patient) {
    notFound();
  }

  const appointments = getAppointmentsForPatient(params.id);
  const treatmentPlans = getTreatmentPlansForPatient(params.id);
  const invoices = getInvoicesForPatient(params.id);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Paid':
      case 'Completed':
      case 'Scheduled':
        return 'default';
      case 'Due':
      case 'In Progress':
        return 'secondary';
      case 'Overdue':
      case 'Canceled':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <div className="grid gap-4 md:gap-8">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={patient.avatar} alt={patient.name} />
          <AvatarFallback>{patient.name.substring(0, 2)}</AvatarFallback>
        </Avatar>
        <div className="grid gap-1">
          <h1 className="text-2xl font-bold font-headline">{patient.name}</h1>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Mail className="h-4 w-4" /> {patient.email}
            </div>
            <div className="flex items-center gap-1">
              <Phone className="h-4 w-4" /> {patient.phone}
            </div>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
            <Button variant="outline">Edit Patient</Button>
            <Button>New Appointment</Button>
        </div>
      </div>
      
      <Tabs defaultValue="overview">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview"><User className="mr-2 h-4 w-4" />Overview</TabsTrigger>
          <TabsTrigger value="treatment"><ClipboardList className="mr-2 h-4 w-4" />Treatment Plans</TabsTrigger>
          <TabsTrigger value="appointments"><CalendarDays className="mr-2 h-4 w-4" />Appointments</TabsTrigger>
          <TabsTrigger value="billing"><Wallet className="mr-2 h-4 w-4" />Billing</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4">
          <PatientSummary patient={patient} />
        </TabsContent>
        <TabsContent value="treatment" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Treatment Plans</CardTitle>
              <CardDescription>All proposed and ongoing treatment plans.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Procedure</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Timeline</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {treatmentPlans.map(plan => (
                    <TableRow key={plan.id}>
                      <TableCell className="font-medium">{plan.procedure}</TableCell>
                      <TableCell><Badge variant={getStatusVariant(plan.status)}>{plan.status}</Badge></TableCell>
                      <TableCell>{plan.timeline}</TableCell>
                      <TableCell className="text-right">₹{plan.cost.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="appointments" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Appointment History</CardTitle>
              <CardDescription>Past and upcoming appointments.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Procedure</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(app => (
                    <TableRow key={app.id}>
                      <TableCell>{format(new Date(app.date), 'PPP p')}</TableCell>
                      <TableCell className="font-medium">{app.procedure}</TableCell>
                      <TableCell><Badge variant={getStatusVariant(app.status)}>{app.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="billing" className="mt-4">
           <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
              <CardDescription>All invoices for this patient.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(inv => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.id}</TableCell>
                      <TableCell>{format(new Date(inv.date), 'PPP')}</TableCell>
                      <TableCell><Badge variant={getStatusVariant(inv.status)}>{inv.status}</Badge></TableCell>
                      <TableCell className="text-right">₹{inv.amount.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

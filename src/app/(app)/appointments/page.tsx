'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { getAppointmentsForDate } from '@/lib/data';
import { type Appointment } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import Link from 'next/link';

export default function AppointmentsPage() {
  const [date, setDate] = React.useState<Date | undefined>(new Date());
  const [appointments, setAppointments] = React.useState<Appointment[]>([]);

  React.useEffect(() => {
    if (date) {
      setAppointments(getAppointmentsForDate(date));
    }
  }, [date]);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Schedule</CardTitle>
          <CardDescription>Select a date to view appointments.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            className="p-3"
            classNames={{
              day_selected:
                'bg-primary text-primary-foreground hover:bg-primary/90 focus:bg-primary/90',
            }}
          />
        </CardContent>
      </Card>
      <Card className="lg:col-span-3">
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle>Appointments for</CardTitle>
                <CardDescription>
                {date ? format(date, 'PPP') : 'No date selected'}
                </CardDescription>
            </div>
             <Button size="sm" className="ml-auto gap-1">
                <PlusCircle className="h-4 w-4" />
                Book Appointment
            </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          {appointments.length > 0 ? (
            appointments
              .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
              .map((app) => (
                <div
                  key={app.id}
                  className="flex items-center gap-4 p-2 rounded-lg hover:bg-muted"
                >
                  <Avatar className="hidden h-9 w-9 sm:flex">
                    <AvatarImage src={app.patientAvatar} alt={app.patientName} />
                    <AvatarFallback>{app.patientName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="grid gap-1">
                    <p className="text-sm font-medium leading-none">
                      {app.patientName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {app.procedure}
                    </p>
                  </div>
                  <div className="ml-auto font-medium text-sm">
                    <Badge variant={app.status === 'Scheduled' ? "default" : "secondary"}>
                        {format(new Date(app.date), 'p')}
                    </Badge>
                  </div>
                </div>
              ))
          ) : (
            <div className="text-center text-muted-foreground py-10">
              No appointments for this day.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

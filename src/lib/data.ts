import { subDays, addDays, formatISO } from 'date-fns';
import type { Appointment } from './types';
import { PlaceHolderImages } from './placeholder-images';

const now = new Date();

export const appointments: Appointment[] = [
  {
    id: '101',
    patientId: '1',
    patientName: 'John Doe',
    patientAvatar: '',
    procedure: 'Routine Check-up & Cleaning',
    date: formatISO(new Date().setHours(9, 0, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '102',
    patientId: '2',
    patientName: 'Jane Smith',
    patientAvatar: '',
    procedure: 'Maternity Dental Consultation',
    date: formatISO(new Date().setHours(10, 30, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '103',
    patientId: '3',
    patientName: 'Mike Johnson',
    patientAvatar: '',
    procedure: 'Night Guard Adjustment',
    date: formatISO(new Date().setHours(14, 0, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '104',
    patientId: '4',
    patientName: 'Emily Davis',
    patientAvatar: '',
    procedure: 'Gum Health Evaluation',
    date: formatISO(addDays(now, 1).setHours(11, 0, 0, 0)),
    status: 'Scheduled',
  },
   {
    id: '105',
    patientId: '1',
    patientName: 'John Doe',
    patientAvatar: '',
    procedure: 'Filling, Upper Right Molar',
    date: formatISO(addDays(now, 7).setHours(15, 0, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '106',
    patientId: '5',
    patientName: 'Chris Lee',
    patientAvatar: '',
    procedure: 'Periodontal Maintenance',
    date: formatISO(subDays(now, 14).setHours(9, 30, 0, 0)),
    status: 'Completed',
  },
   {
    id: '107',
    patientId: '2',
    patientName: 'Jane Smith',
    patientAvatar: '',
    procedure: 'Routine Check-up & Cleaning',
    date: formatISO(subDays(now, 90).setHours(13, 0, 0, 0)),
    status: 'Completed',
  },
  {
    id: '108',
    patientId: '3',
    patientName: 'Mike Johnson',
    patientAvatar: '',
    procedure: 'Routine Check-up & Cleaning',
    date: formatISO(subDays(now, 45).setHours(16, 0, 0, 0)),
    status: 'Canceled',
  },
];


export function getAppointmentsForDate(date: Date): Appointment[] {
    const selectedDate = date.toDateString();
    return appointments.filter(a => new Date(a.date).toDateString() === selectedDate);
}

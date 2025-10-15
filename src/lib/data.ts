import { subDays, addDays, formatISO } from 'date-fns';
import type { Patient, Appointment, TreatmentPlan, Invoice } from './types';
import { PlaceHolderImages } from './placeholder-images';

const now = new Date();

export const patients: Patient[] = [
  {
    id: '1',
    name: 'John Doe',
    avatar: PlaceHolderImages.find(img => img.id === 'patient-1')?.imageUrl || '',
    email: 'john.doe@example.com',
    dateOfBirth: '1985-05-20',
    medicalHistory: 'No known allergies. History of wisdom tooth extraction in 2010. Non-smoker. Occasional social drinker. Reports sensitivity to cold on upper right molar.',
    phone: '123-456-7890',
    address: '123 Main St, Anytown, USA',
  },
  {
    id: '2',
    name: 'Jane Smith',
    avatar: PlaceHolderImages.find(img => img.id === 'patient-2')?.imageUrl || '',
    email: 'jane.smith@example.com',
    dateOfBirth: '1992-08-15',
    medicalHistory: 'Allergic to penicillin. Requires pre-medication for dental procedures. History of orthodontic treatment. Currently pregnant (2nd trimester).',
    phone: '234-567-8901',
    address: '456 Oak Ave, Anytown, USA',
  },
  {
    id: '3',
    name: 'Mike Johnson',
    avatar: PlaceHolderImages.find(img => img.id === 'patient-3')?.imageUrl || '',
    email: 'mike.johnson@example.com',
    dateOfBirth: '1978-11-02',
    medicalHistory: 'Hypertension, managed with medication. Grinds teeth at night (bruxism), wears a night guard. Regular six-month check-ups.',
    phone: '345-678-9012',
    address: '789 Pine Ln, Anytown, USA',
  },
    {
    id: '4',
    name: 'Emily Davis',
    avatar: PlaceHolderImages.find(img => img.id === 'patient-4')?.imageUrl || '',
    email: 'emily.davis@example.com',
    dateOfBirth: '2005-03-30',
    medicalHistory: 'No significant medical history. Underwent sealant application on molars in 2015. Complains of occasional gum bleeding when brushing.',
    phone: '456-789-0123',
    address: '101 Maple Rd, Anytown, USA',
  },
  {
    id: '5',
    name: 'Chris Lee',
    avatar: PlaceHolderImages.find(img => img.id === 'patient-5')?.imageUrl || '',
    email: 'chris.lee@example.com',
    dateOfBirth: '1965-07-12',
    medicalHistory: 'Type 2 Diabetes, well-controlled. History of periodontal disease, currently in maintenance phase. Dry mouth (xerostomia) reported as a side effect of medication.',
    phone: '567-890-1234',
    address: '212 Birch Ct, Anytown, USA',
  }
];

export const appointments: Appointment[] = [
  {
    id: '101',
    patientId: '1',
    patientName: 'John Doe',
    patientAvatar: patients[0].avatar,
    procedure: 'Routine Check-up & Cleaning',
    date: formatISO(new Date().setHours(9, 0, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '102',
    patientId: '2',
    patientName: 'Jane Smith',
    patientAvatar: patients[1].avatar,
    procedure: 'Maternity Dental Consultation',
    date: formatISO(new Date().setHours(10, 30, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '103',
    patientId: '3',
    patientName: 'Mike Johnson',
    patientAvatar: patients[2].avatar,
    procedure: 'Night Guard Adjustment',
    date: formatISO(new Date().setHours(14, 0, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '104',
    patientId: '4',
    patientName: 'Emily Davis',
    patientAvatar: patients[3].avatar,
    procedure: 'Gum Health Evaluation',
    date: formatISO(addDays(now, 1).setHours(11, 0, 0, 0)),
    status: 'Scheduled',
  },
   {
    id: '105',
    patientId: '1',
    patientName: 'John Doe',
    patientAvatar: patients[0].avatar,
    procedure: 'Filling, Upper Right Molar',
    date: formatISO(addDays(now, 7).setHours(15, 0, 0, 0)),
    status: 'Scheduled',
  },
  {
    id: '106',
    patientId: '5',
    patientName: 'Chris Lee',
    patientAvatar: patients[4].avatar,
    procedure: 'Periodontal Maintenance',
    date: formatISO(subDays(now, 14).setHours(9, 30, 0, 0)),
    status: 'Completed',
  },
   {
    id: '107',
    patientId: '2',
    patientName: 'Jane Smith',
    patientAvatar: patients[1].avatar,
    procedure: 'Routine Check-up & Cleaning',
    date: formatISO(subDays(now, 90).setHours(13, 0, 0, 0)),
    status: 'Completed',
  },
  {
    id: '108',
    patientId: '3',
    patientName: 'Mike Johnson',
    patientAvatar: patients[2].avatar,
    procedure: 'Routine Check-up & Cleaning',
    date: formatISO(subDays(now, 45).setHours(16, 0, 0, 0)),
    status: 'Canceled',
  },
];

export const treatmentPlans: TreatmentPlan[] = [
    { id: 'tp1', patientId: '1', procedure: 'Crown on Upper Left Molar', timeline: '2 appointments over 3 weeks', cost: 120000, status: 'Proposed' },
    { id: 'tp2', patientId: '1', procedure: 'Filling on Upper Right Molar', timeline: '1 appointment', cost: 2500, status: 'In Progress' },
    { id: 'tp3', patientId: '2', procedure: 'Full set of pregnancy-safe X-rays', timeline: '1 appointment', cost: 1500, status: 'Completed' },
    { id: 'tp4', patientId: '3', procedure: 'New Custom Night Guard', timeline: '2 appointments over 2 weeks', cost: 6000, status: 'Proposed' },
    { id: 'tp5', patientId: '5', procedure: 'Quarterly Periodontal Scaling', timeline: 'Every 3 months', cost: 2000, status: 'In Progress' },
];

export const invoices: Invoice[] = [
    { id: 'inv1', patientId: '1', date: formatISO(subDays(now, 180)), amount: 1500, status: 'Paid' },
    { id: 'inv2', patientId: '2', date: formatISO(subDays(now, 90)), amount: 1500, status: 'Paid' },
    { id: 'inv3', patientId: '3', date: formatISO(subDays(now, 10)), amount: 6000, status: 'Due' },
    { id: 'inv4', patientId: '4', date: formatISO(subDays(now, 40)), amount: 750, status: 'Overdue' },
    { id: 'inv5', patientId: '5', date: formatISO(subDays(now, 14)), amount: 2000, status: 'Paid' },
    { id: 'inv6', patientId: '5', date: formatISO(subDays(now, 104)), amount: 2000, status: 'Paid' },
];

export function getPatient(id: string): Patient | undefined {
    return patients.find(p => p.id === id);
}

export function getAppointmentsForPatient(patientId: string): Appointment[] {
    return appointments.filter(a => a.patientId === patientId);
}

export function getAppointmentsForDate(date: Date): Appointment[] {
    const selectedDate = date.toDateString();
    return appointments.filter(a => new Date(a.date).toDateString() === selectedDate);
}

export function getTreatmentPlansForPatient(patientId:string): TreatmentPlan[] {
    return treatmentPlans.filter(tp => tp.patientId === patientId);
}

export function getInvoicesForPatient(patientId:string): Invoice[] {
    return invoices.filter(i => i.patientId === patientId);
}

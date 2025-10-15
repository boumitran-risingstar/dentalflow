export type Patient = {
  id: string;
  name: string;
  avatar: string;
  email: string;
  dateOfBirth: string;
  medicalHistory: string;
  phone: string;
  address: string;
};

export type Appointment = {
  id: string;
  patientId: string;
  patientName: string;
  patientAvatar: string;
  procedure: string;
  date: string; // ISO string
  status: 'Scheduled' | 'Completed' | 'Canceled';
};

export type TreatmentPlan = {
  id:string;
  patientId: string;
  procedure: string;
  timeline: string;
  cost: number;
  status: 'Proposed' | 'In Progress' | 'Completed';
};

export type Invoice = {
  id: string;
  patientId: string;
  date: string; // ISO string
  amount: number;
  status: 'Paid' | 'Due' | 'Overdue';
};

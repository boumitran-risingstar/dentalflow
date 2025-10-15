
export type Appointment = {
  id: string;
  patientId: string;
  patientName: string;
  patientAvatar: string;
  procedure: string;
  date: string; // ISO string
  status: 'Scheduled' | 'Completed' | 'Canceled';
};

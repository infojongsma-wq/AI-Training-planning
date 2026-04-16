export interface Training {
  id: number;
  title: string;
  description: string;
  date: string;
  time: string;
  duration: string;
  max_participants: number;
  requirements: string;
  registration_count: number;
  created_at: string;
}

export interface Registration {
  id: number;
  training_id: number;
  name: string;
  department: string;
  email: string | null;
  created_at: string;
}

export interface TrainingWithRegistrations extends Training {
  registrations: Registration[];
}

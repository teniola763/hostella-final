export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  email: string | null;
  username: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  student_id: string;
  department: string;
  year: string;
  gender: string;
  role: UserRole;
  created_at: string;
}

export interface QuestionnaireStep {
  key: string;
  question: string;
  options: string[];
}

export interface QuestionnaireResponse {
  id: string;
  user_id: string;
  responses: Record<string, unknown>;
  personality_tags: string[];
  created_at: string;
}

export type MatchStatus = 'pending' | 'accepted' | 'rejected';

export interface Match {
  id: string;
  user_id: string;
  matched_user_id: string;
  student1_id: string;
  student2_id: string;
  compatibility_score: number;
  score: number;
  status: MatchStatus;
  created_at: string;
  student1?: User;
  student2?: User;
  matched_user?: {
    id: string;
    full_name: string;
    department: string;
    year: string;
    gender: string;
  };
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  match_id: string;
  content: string;
  created_at: string;
  sender?: User;
}

export type AllocationStatus = 'pending' | 'approved' | 'rejected';

export interface Allocation {
  id: string;
  match_id: string;
  student1_id: string;
  student2_id: string;
  status: AllocationStatus;
  admin_id: string | null;
  admin_notes: string;
  reviewed_at: string | null;
  created_at: string;
  student1?: Profile;
  student2?: Profile;
  match?: Match;
}
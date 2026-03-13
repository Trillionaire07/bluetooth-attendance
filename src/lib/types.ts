export type UserRole = 'faculty' | 'student';
export type AttendanceStatus = 'present' | 'manual_override';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  bluetooth_device_id: string | null;
  created_at: string;
}

export interface Session {
  id: string;
  faculty_id: string;
  room_name: string;
  is_active: boolean;
  session_pin: string;
  created_at: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  session_id: string;
  status: AttendanceStatus;
  rssi_strength: number | null;
  timestamp: string;
}

export interface AttendanceWithStudent extends Attendance {
  users: Pick<User, 'full_name' | 'email'>;
}

export interface Database {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          role: UserRole;
          bluetooth_device_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          role?: UserRole;
          bluetooth_device_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: Session;
        Insert: {
          id?: string;
          faculty_id: string;
          room_name: string;
          is_active?: boolean;
          session_pin: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          faculty_id?: string;
          room_name?: string;
          is_active?: boolean;
          session_pin?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      attendance: {
        Row: Attendance;
        Insert: {
          id?: string;
          student_id: string;
          session_id: string;
          status?: AttendanceStatus;
          rssi_strength?: number | null;
          timestamp?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          session_id?: string;
          status?: AttendanceStatus;
          rssi_strength?: number | null;
          timestamp?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

from supabase import Client
from models.attendance import AttendanceRecord
from models.user import User


class AttendanceService:
    def __init__(self, supabase: Client):
        self.supabase = supabase

    def get_all_students(self) -> list[User]:
        """Fetch all students for the roster."""
        response = (
            self.supabase.table('users')
            .select('*')
            .eq('role', 'student')
            .order('full_name')
            .execute()
        )
        return [User.from_dict(d) for d in response.data]

    def get_session_attendance(self, session_id: str) -> list[AttendanceRecord]:
        """Fetch attendance records with student info for a session."""
        response = (
            self.supabase.table('attendance')
            .select('*, users(full_name, email)')
            .eq('session_id', session_id)
            .order('timestamp')
            .execute()
        )
        return [AttendanceRecord.from_dict(d) for d in response.data]

    def manual_mark(self, student_id: str, session_id: str):
        """Manually mark a student as present."""
        self.supabase.table('attendance').insert({
            'student_id': student_id,
            'session_id': session_id,
            'status': 'manual_override',
            'rssi_strength': None,
        }).execute()

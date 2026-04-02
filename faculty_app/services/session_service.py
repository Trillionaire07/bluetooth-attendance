from typing import Optional
from supabase import Client
from models.session import Session
from utils.pin_generator import generate_pin


class SessionService:
    def __init__(self, supabase: Client, faculty_id: str):
        self.supabase = supabase
        self.faculty_id = faculty_id

    def get_active_session(self) -> Optional[Session]:
        """Fetch the current active session for this faculty."""
        response = (
            self.supabase.table('sessions')
            .select('*')
            .eq('faculty_id', self.faculty_id)
            .eq('is_active', True)
            .order('created_at', desc=True)
            .limit(1)
            .execute()
        )
        if response.data:
            return Session.from_dict(response.data[0])
        return None

    def start_session(self, room_name: str) -> Session:
        """Create a new session with a random PIN."""
        pin = generate_pin()
        response = (
            self.supabase.table('sessions')
            .insert({
                'faculty_id': self.faculty_id,
                'room_name': room_name,
                'session_pin': pin,
                'is_active': True,
            })
            .execute()
        )
        return Session.from_dict(response.data[0])

    def end_session(self, session_id: str):
        """End (deactivate) a session."""
        self.supabase.table('sessions').update(
            {'is_active': False}
        ).eq('id', session_id).execute()
